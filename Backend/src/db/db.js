/**
 * db.js - Database Connection Configuration
 * Establishes and manages the connection to MongoDB using Mongoose.
 */

const mongoose = require("mongoose");

/**
 * Connects to the MongoDB database using the DATABASE_URI specified in environment variables.
 * Logs success message on connection or error details on failure.
 * @returns {Promise<void>}
 */
async function connectDB() {
  try {
    if (!process.env.DATABASE_URI) {
      throw new Error("DATABASE_URI is not defined in environment variables");
    }

    await mongoose.connect(process.env.DATABASE_URI);
    console.log("Database is Connected successfully");
  } catch (error) {
    console.error("Database Connection Error: ", error.message || error);
  }
}

module.exports = connectDB;
