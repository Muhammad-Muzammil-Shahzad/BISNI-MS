/**
 * server.js - Main Application Entry Point
 * Initializes environment configuration, connects to MongoDB database,
 * and starts the HTTP server on the configured port.
 */

require("dotenv").config();
const app = require("./src/app");
const connectDB = require("./src/db/db");

// Initialize MongoDB connection
connectDB();

// Determine server port from environment variables or default to 5000
const port = process.env.PORT || 5000;

// Start Express server listener
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
