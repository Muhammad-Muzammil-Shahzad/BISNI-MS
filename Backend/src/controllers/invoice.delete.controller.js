/**
 * invoice.delete.controller.js - Direct Invoice Deletion Controller
 * Deletes sales invoices matching specific query parameters without stock restoration.
 */

const Invoice = require('../models/invoice.model');

/**
 * Deletes invoices matching filter criteria.
 * Requires at least one query filter parameter to prevent accidental bulk wipeout.
 * 
 * @param {import('express').Request} req - Express request
 * @param {import('express').Response} res - Express response
 */
const deleteInvoices = async (req, res) => {
    try {
        const {
            employeeCategory,
            customerName,
            customerMobileNumber,
            invoiceId,
            date,
            startDate,
            endDate,
            employeeName
        } = req.query;
        
        let filter = {};
        
        if (employeeCategory) filter.employeeCategory = employeeCategory;
        if (customerName) filter.customerName = new RegExp(customerName.trim(), 'i');
        if (customerMobileNumber) filter.customerMobileNumber1 = customerMobileNumber.trim();
        if (invoiceId) filter.invoiceId = invoiceId.trim();
        if (employeeName) filter.employeeName = employeeName;
        
        // Date filters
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
            filter.createdAt = { $gte: new Date(new Date(startDate).setHours(0, 0, 0, 0)) };
        } else if (endDate) {
            filter.createdAt = { $lte: new Date(new Date(endDate).setHours(23, 59, 59, 999)) };
        }
        
        // Safety guard against empty filter
        if (Object.keys(filter).length === 0) {
            return res.status(400).json({
                message: 'Please provide at least one filter criterion (e.g. invoiceId, customerName, date range) to delete invoices'
            });
        }
        
        const result = await Invoice.deleteMany(filter);
        
        res.status(200).json({
            message: 'Invoices deleted successfully',
            deletedCount: result.deletedCount
        });
    } catch (error) {
        res.status(500).json({
            message: 'Error deleting invoices',
            error: error.message
        });
    }
};

module.exports = deleteInvoices;
