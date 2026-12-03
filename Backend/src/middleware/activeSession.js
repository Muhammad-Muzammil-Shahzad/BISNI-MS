/**
 * activeSession.js - Active Session Verification Middleware
 * Ensures an active selling session exists prior to allowing invoice creation,
 * and attaches active session identifiers to the request context.
 */

const Session = require('../models/session.model');

/**
 * Middleware function that checks for a currently active session.
 * If none exists, rejects with HTTP 400.
 * If found, attaches session info to req.activeSession.
 * 
 * @param {import('express').Request} req - Express request object
 * @param {import('express').Response} res - Express response object
 * @param {import('express').NextFunction} next - Express next middleware function
 */
const attachActiveSession = async (req, res, next) => {
    try {
        const activeSession = await Session.findOne({ sessionStatus: 'Active' });
        
        if (!activeSession) {
            return res.status(400).json({
                message: 'No active session found. Please start a session first before creating invoices.'
            });
        }
        
        // Attach active session data to request object
        req.activeSession = {
            _id: activeSession._id,
            sessionIdentifier: activeSession.sessionIdentifier,
            sessionStartDateTime: activeSession.sessionStartDateTime
        };
        
        next();
    } catch (error) {
        res.status(500).json({
            message: 'Error checking active session status',
            error: error.message
        });
    }
};

module.exports = attachActiveSession;
