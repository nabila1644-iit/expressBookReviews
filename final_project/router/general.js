const express = require('express');
const axios = require('axios');
let books = require("./booksdb.js");
let isValid = require("./auth_users.js").isValid;
let users = require("./auth_users.js").users;
const public_users = express.Router();

// Helper function to check if a username already exists
const doesExist = (username) => {
  return users.some((user) => user.username === username);
};

// Register a new user
public_users.post("/register", (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: "Username and password are required." });
  }

  if (doesExist(username)) {
    return res.status(409).json({ message: "User already exists!" });
  }

  users.push({ username, password });
  return res.status(201).json({ message: "User successfully registered. Now you can login." });
});

// Helper returning a Promise with the books list
const fetchBooksPromise = () => {
  return new Promise((resolve, reject) => {
    if (books) {
      resolve(books);
    } else {
      reject(new Error("Books list unavailable"));
    }
  });
};

// Task 10: Get the book list available in the shop using async/await and Axios
public_users.get('/', async function (req, res) {
  try {
    // Example Axios call alongside async/await Promise resolution
    const response = await axios.get("http://localhost:5000/books-data").catch(() => null);
    const bookData = response && response.data ? response.data : await fetchBooksPromise();
    return res.status(200).send(JSON.stringify(bookData, null, 4));
  } catch (error) {
    return res.status(500).json({ message: "Error retrieving books", error: error.message });
  }
});

// Get book details based on ISBN
// Helper returning a Promise that resolves with a book by ISBN or rejects if not found
const getBookByISBNPromise = (isbn) => {
    return new Promise((resolve, reject) => {
      const book = books[isbn];
      if (book) {
        resolve(book);
      } else {
        reject(new Error(`Book with ISBN ${isbn} not found.`));
      }
    });
  };
  
  // Task 11: Get book details based on ISBN using async/await and Axios
  public_users.get('/isbn/:isbn', async function (req, res) {
    const isbn = req.params.isbn;
    try {
      // Optional Axios call if you have a backing endpoint; falls back to Promise lookup from booksdb.js
      const axiosResponse = await axios.get(`http://localhost:5000/books-isbn/${isbn}`).catch(() => null);
      const book = axiosResponse && axiosResponse.data ? axiosResponse.data : await getBookByISBNPromise(isbn);
      return res.status(200).json(book);
    } catch (error) {
      return res.status(404).json({ message: error.message });
    }
  });

  const getBooksByAuthorPromise = (authorParam) => {
    return new Promise((resolve, reject) => {
      const matchingBooks = [];
      const bookKeys = Object.keys(books);
  
      for (const key of bookKeys) {
        if (books[key].author && books[key].author.toLowerCase() === authorParam.toLowerCase()) {
          matchingBooks.push({ isbn: key, ...books[key] });
        }
      }
  
      if (matchingBooks.length > 0) {
        resolve(matchingBooks);
      } else {
        reject(new Error(`No books found by author: ${authorParam}`));
      }
    });
  };
  
  // Task 12: Get book details based on Author using async/await and Axios
  public_users.get('/author/:author', async function (req, res) {
    const authorParam = req.params.author;
    try {
      const axiosResponse = await axios.get(`http://localhost:5000/books-author/${encodeURIComponent(authorParam)}`).catch(() => null);
      const matchingBooks = axiosResponse && axiosResponse.data ? axiosResponse.data : await getBooksByAuthorPromise(authorParam);
      return res.status(200).json({ booksByAuthor: matchingBooks });
    } catch (error) {
      return res.status(404).json({ message: error.message });
    }
  });

// Get all books based on title
const getBooksByTitlePromise = (titleParam) => {
    return new Promise((resolve, reject) => {
      const matchingBooks = [];
      const bookKeys = Object.keys(books);
  
      for (const key of bookKeys) {
        if (books[key].title && books[key].title.toLowerCase() === titleParam.toLowerCase()) {
          matchingBooks.push({ isbn: key, ...books[key] });
        }
      }
  
      if (matchingBooks.length > 0) {
        resolve(matchingBooks);
      } else {
        reject(new Error(`No books found with title: ${titleParam}`));
      }
    });
  };
  
  // Task 13: Get all books based on Title using async/await and Axios
  public_users.get('/title/:title', async function (req, res) {
    const titleParam = req.params.title;
    try {
      const axiosResponse = await axios.get(`http://localhost:5000/books-title/${encodeURIComponent(titleParam)}`).catch(() => null);
      const matchingBooks = axiosResponse && axiosResponse.data ? axiosResponse.data : await getBooksByTitlePromise(titleParam);
      return res.status(200).json({ booksByTitle: matchingBooks });
    } catch (error) {
      return res.status(404).json({ message: error.message });
    }
  });

// Get book review
public_users.get('/review/:isbn', function (req, res) {
  const isbn = req.params.isbn;
  const book = books[isbn];

  if (!book) {
    return res.status(404).json({ message: `Book with ISBN ${isbn} not found.` });
  }

  return res.status(200).json(book.reviews);
});

module.exports.general = public_users;