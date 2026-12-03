/**
 * invoice.read.controller.js - Invoices Retrieval Controller
 * Fetches sales invoices with comprehensive dynamic filters:
 * customer, employee, session, invoice ID, delivery method, and date ranges.
 */

const Invoice = require('../models/invoice.model');

/**
 * Retrieves invoices matching provided query filter criteria.
 * Supports date, startDate, endDate, sessionId, customerName, customerMobileNumber, etc.
 * 
 * @param {import('express').Request} req - Express request
 * @param {import('express').Response} res - Express response
 */
const readInvoices = async (req, res) => {
    try {
        const {
            employeeCategory,
            customerName,
            customerMobileNumber,
            invoiceId,
            date,
            startDate,
            endDate,
            employeeName,
            deliveredThrough,
            sessionId
        } = req.query;
        
        let filter = {};
        
        // Exact and regex matches
        if (employeeCategory) filter.employeeCategory = employeeCategory;
        if (customerName) filter.customerName = new RegExp(customerName.trim(), 'i');
        if (customerMobileNumber) {
            const mobileRegex = new RegExp(customerMobileNumber.trim(), 'i');
            filter.$or = [
                { customerMobileNumber1: mobileRegex },
                { customerMobileNumber2: mobileRegex }
            ];
        }
        if (invoiceId) filter.invoiceId = new RegExp(invoiceId.trim(), 'i');
        if (employeeName) filter.employeeName = employeeName;
        if (deliveredThrough) filter.deliveredThrough = deliveredThrough;
        if (sessionId) filter.sessionId = sessionId;
        
        // Accurate date filters (handling full-day boundaries)
        if (date) {
            const queryDate = new Date(date);
            filter.createdAt = {
                $gte: new Date(queryDate.setHours(0, 0, 0, 0)),
                $lte: new Date(queryDate.setHours(23, 59, 59, 999))
            };
        } else if (startDate && endDate) {
            filter.createdAt = {
                $gte: new Date(new Date(startDate).setHours(0, 0, 0, 0)),
                $lte: new Date(new Date(endDate).setHours(23, 59, 59, 999))
            };
        } else if (startDate) {
            filter.createdAt = {
                $gte: new Date(new Date(startDate).setHours(0, 0, 0, 0))
            };
        } else if (endDate) {
            filter.createdAt = {
                $lte: new Date(new Date(endDate).setHours(23, 59, 59, 999))
            };
        }
        
        const invoices = await Invoice.find(filter).sort({ createdAt: -1 });
        
        res.status(200).json({
            message: 'Invoices retrieved successfully',
            count: invoices.length,
            data: invoices
        });
    } catch (error) {
        res.status(500).json({
            message: 'Error reading invoices',
            error: error.message
        });
    }
};

module.exports = readInvoices;
