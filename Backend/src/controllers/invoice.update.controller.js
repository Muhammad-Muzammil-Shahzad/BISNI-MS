/**
 * invoice.update.controller.js - Invoice Update Controller
 * Allows updating invoice details including customer contact information,
 * delivery details, notes, and product line items.
 */

const Invoice = require('../models/invoice.model');

/**
 * Updates an existing invoice identified by invoiceId, customerName, or customerMobileNumber.
 * 
 * @param {import('express').Request} req - Express request
 * @param {import('express').Response} res - Express response
 */
const updateInvoice = async (req, res) => {
    try {
        const { invoiceId, customerName, customerMobileNumber } = req.query;
        const updateData = { ...req.body };
        
        let filter = {};
        if (invoiceId) filter.invoiceId = invoiceId;
        else if (customerName) filter.customerName = customerName;
        else if (customerMobileNumber) filter.customerMobileNumber1 = customerMobileNumber;
        
        if (Object.keys(filter).length === 0) {
            return res.status(400).json({
                message: 'Please provide an invoice ID, customer name, or customer mobile number to locate the invoice'
            });
        }
        
        // Handle optional deliveredThrough and note
        if (updateData.deliveredThrough !== undefined) {
            updateData.deliveredThrough = updateData.deliveredThrough || '';
        }
        if (updateData.note !== undefined) {
            updateData.note = updateData.note || '';
        }
        
        const invoice = await Invoice.findOneAndUpdate(
            filter,
            updateData,
            { new: true, runValidators: true }
        );
        
        if (!invoice) {
            return res.status(404).json({
                message: 'Invoice not found matching the criteria'
            });
        }
        
        res.status(200).json({
            message: 'Invoice updated successfully',
            data: invoice
        });
    } catch (error) {
        res.status(500).json({
            message: 'Error updating invoice',
            error: error.message
        });
    }
};

module.exports = updateInvoice;
