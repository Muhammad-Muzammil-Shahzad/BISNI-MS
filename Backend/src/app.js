/**
 * app.js - Express Application Configuration
 * Sets up middleware (CORS, JSON body parsing, URL encoding), API routing,
 * health check endpoints, and centralized 404 / error handlers.
 */

const express = require('express');
const cors = require('cors');
require('dotenv').config();

const routes = require('./routes/routes');

const app = express();

/**
 * Configure global middleware
 */
app.use(cors({
  origin: '*', // Allow connections from frontend (localhost / configured clients)
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

/**
 * API Routes - mounts all application endpoints under /api
 */
app.use('/api', routes);

/**
 * Health check endpoint to monitor server uptime and status
 */
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'OK',
        message: 'Server is running smoothly',
        timestamp: new Date()
    });
});

/**
 * 404 Catch-all handler for undefined routes
 */
app.use((req, res) => {
    res.status(404).json({
        message: `Route not found: ${req.method} ${req.originalUrl}`
    });
});

/**
 * Global centralized error handling middleware
 */
app.use((err, req, res, next) => {
    console.error('Unhandled Application Error:', err.stack || err);
    res.status(err.status || 500).json({
        message: err.message || 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
});

module.exports = app;
