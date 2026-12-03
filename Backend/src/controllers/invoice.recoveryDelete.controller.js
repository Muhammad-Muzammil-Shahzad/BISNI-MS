/**
 * invoice.recoveryDelete.controller.js - Invoice Recovery Deletion Controller
 * Deletes invoices while automatically restoring stock quantities, updating product statuses,
 * recording restoration in StockHistory, and reversing session sales metrics.
 */

const Invoice = require('../models/invoice.model');
const Stock = require('../models/stock.model');
const Session = require('../models/session.model');
const { logStockHistory } = require('./stockHistory.create.controller');

/**
 * Deletes matching invoices with automatic stock quantity restoration and session recalculation.
 * 
 * @param {import('express').Request} req - Express request
 * @param {import('express').Response} res - Express response
 */
const recoveryDeleteInvoices = async (req, res) => {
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
        
        // Safety guard
        if (Object.keys(filter).length === 0) {
            return res.status(400).json({
                message: 'Please provide at least one filter criterion to safely perform recovery delete'
            });
        }
        
        // 1. Locate all invoices that match the criteria
        const invoicesToDelete = await Invoice.find(filter);
        
        if (invoicesToDelete.length === 0) {
            return res.status(200).json({
                message: 'No invoices found matching the criteria',
                deletedCount: 0,
                stockRestored: 0,
                sessionsUpdated: 0
            });
        }

        // 2. Restore stock for all products across matching invoices
        let stockRestoredCount = 0;
        for (const invoice of invoicesToDelete) {
            for (const product of (invoice.products || [])) {
                const stockItem = await Stock.findOne({
                    productName: product.productName,
                    productCategory: product.productCategory,
                    productColor: product.productColor
                });

                if (stockItem) {
                    const previousValues = stockItem.toObject();
                    const newQuantity = stockItem.productQuantity + product.productQuantity;
                    const newStatus = Stock.calculateStatus(newQuantity);

                    const updatedStock = await Stock.findByIdAndUpdate(
                        stockItem._id,
                        {
                            productQuantity: newQuantity,
                            productStatus: newStatus
                        },
                        { new: true }
                    );

                    // Log RESTORE event in StockHistory
                    await logStockHistory('RESTORE', updatedStock.toObject(), previousValues);
                    stockRestoredCount += product.productQuantity;
                }
            }
        }

        // 3. Update sessions: deduct sales and item counts from session aggregations
        let sessionsUpdatedCount = 0;
        const sessionIds = [...new Set(invoicesToDelete.map(inv => inv.sessionId?.toString()).filter(Boolean))];

        for (const sessionId of sessionIds) {
            const session = await Session.findById(sessionId);
            if (!session) continue;

            const sessionInvoices = invoicesToDelete.filter(
                inv => inv.sessionId?.toString() === sessionId
            );

            let sessionTotalDeduction = 0;
            let sessionItemsDeduction = 0;

            for (const invoice of sessionInvoices) {
                const grandTotal = invoice.grandTotalAmount || 0;
                const itemsCount = (invoice.products || []).reduce((sum, p) => sum + (p.productQuantity || 0), 0);

                sessionTotalDeduction += grandTotal;
                sessionItemsDeduction += itemsCount;

                // Adjust employee's entry in salesDetails if present
                const empIndex = session.salesDetails.findIndex(sd => sd.employeeName === invoice.employeeName);
                if (empIndex > -1) {
                    session.salesDetails[empIndex].itemsSold = Math.max(0, session.salesDetails[empIndex].itemsSold - itemsCount);
                    session.salesDetails[empIndex].grandTotalAmount = Math.max(0, session.salesDetails[empIndex].grandTotalAmount - grandTotal);
                    session.salesDetails[empIndex].itemsSalesAmount = Math.max(0, session.salesDetails[empIndex].itemsSalesAmount - (invoice.products || []).reduce((s, p) => s + (p.productTotalAmount || 0), 0));
                    session.salesDetails[empIndex].itemsSalesTotal = session.salesDetails[empIndex].itemsSalesAmount;
                }
            }

            session.totalSales = Math.max(0, session.totalSales - sessionTotalDeduction);
            session.totalItemsSold = Math.max(0, session.totalItemsSold - sessionItemsDeduction);

            await session.save();
            sessionsUpdatedCount++;
        }

        // 4. Finally, delete the invoices from the database
        const deleteResult = await Invoice.deleteMany(filter);

        res.status(200).json({
            message: `Successfully recovery-deleted ${deleteResult.deletedCount} invoice(s), restored ${stockRestoredCount} items to stock, and updated ${sessionsUpdatedCount} session(s)`,
            deletedCount: deleteResult.deletedCount,
            stockRestored: stockRestoredCount,
            sessionsUpdated: sessionsUpdatedCount
        });
    } catch (error) {
        console.error('Error in recoveryDeleteInvoices:', error);
        res.status(500).json({
            message: 'Error executing recovery delete',
            error: error.message
        });
    }
};

module.exports = recoveryDeleteInvoices;
