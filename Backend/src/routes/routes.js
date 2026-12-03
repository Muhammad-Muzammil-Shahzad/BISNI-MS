/**
 * routes.js - Centralized API Routes Configuration
 * Defines REST endpoints for Stock, Stock History, Employees,
 * Invoices, Sessions, and System Statistics.
 */

const express = require('express');
const router = express.Router();
const attachActiveSession = require('../middleware/activeSession');

// Stock Controllers
const createStock = require('../controllers/stock.create.controller');
const readStocks = require('../controllers/stock.read.controller');
const updateStock = require('../controllers/stock.update.controller');
const deleteStock = require('../controllers/stock.delete.controller');

// Employee Controllers
const createEmployee = require('../controllers/employee.create.controller');
const readEmployees = require('../controllers/employee.read.controller');
const updateEmployee = require('../controllers/employee.update.controller');
const deleteEmployee = require('../controllers/employee.delete.controller');

// Invoice Controllers
const createInvoice = require('../controllers/invoice.create.controller');
const readInvoices = require('../controllers/invoice.read.controller');
const updateInvoice = require('../controllers/invoice.update.controller');
const recoveryDeleteInvoices = require('../controllers/invoice.recoveryDelete.controller');
const deleteInvoices = require('../controllers/invoice.delete.controller');

// Session Controllers
const { 
    startSession, 
    endSession, 
    readSession, 
    deleteSession, 
    readAllSessions, 
    readSessionDetails 
} = require('../controllers/session.controller');

// Statistics Controller
const getStats = require('../controllers/stats.read.controller');

// Stock History Controllers
const { 
    readStockHistory, 
    readStockHistoryById, 
    getHistoryFilterOptions, 
    deleteStockHistory 
} = require('../controllers/stockHistory.read.controller');

/**
 * ==========================================
 * Stock Inventory Routes
 * ==========================================
 */
router.post('/stock', createStock);
router.get('/stock', readStocks);
router.put('/stock/:id', updateStock);
router.delete('/stock/:id', deleteStock);

/**
 * ==========================================
 * Stock Audit History Routes
 * ==========================================
 */
router.get('/stock-history', readStockHistory);
router.get('/stock-history/filters', getHistoryFilterOptions);
router.get('/stock-history/:id', readStockHistoryById);
router.delete('/stock-history', deleteStockHistory);

/**
 * ==========================================
 * Employee Management Routes
 * ==========================================
 */
router.post('/employee', createEmployee);
router.get('/employee', readEmployees);
router.put('/employee/:id', updateEmployee);
router.delete('/employee/:id', deleteEmployee);

/**
 * ==========================================
 * Sales Invoice Routes
 * ==========================================
 */
router.post('/invoice', attachActiveSession, createInvoice);
router.get('/invoice', readInvoices);
router.put('/invoice', updateInvoice);
router.delete('/invoice', deleteInvoices);
router.delete('/invoicerecovery', recoveryDeleteInvoices);

/**
 * ==========================================
 * Sales Session Routes
 * ==========================================
 */
router.post('/session/start', startSession);
router.post('/session/end', endSession);
router.get('/sessions', readAllSessions);
router.get('/session/details/:sessionId', readSessionDetails);
router.get('/session/:sessionId', readSession);
router.get('/session', readSession);
router.delete('/session/:sessionId', deleteSession);

/**
 * ==========================================
 * Analytics & Statistics Routes
 * ==========================================
 */
router.get('/stats', getStats);

module.exports = router;
