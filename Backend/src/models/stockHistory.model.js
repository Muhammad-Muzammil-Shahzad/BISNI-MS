/**
 * stockHistory.model.js - Stock Audit Trail Model
 * Maintains an immutable log of inventory adjustments, creations, deletions,
 * invoice sales deductions, and returns.
 */

const mongoose = require('mongoose');

const stockHistorySchema = new mongoose.Schema({
    actionType: {
        type: String,
        required: true,
        enum: ['CREATE', 'UPDATE', 'DELETE', 'SALE', 'RESTORE'],
        index: true
    },
    productName: {
        type: String,
        required: true,
        trim: true,
        index: true
    },
    productCategory: {
        type: String,
        required: true,
        trim: true,
        index: true
    },
    productColor: {
        type: String,
        required: true,
        trim: true,
        index: true
    },
    productPurchasePrice: {
        type: Number,
        required: true
    },
    productQuantity: {
        type: Number,
        required: true
    },
    productStatus: {
        type: String,
        required: true
    },
    stockId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Stock'
    },
    previousValues: {
        productName: String,
        productCategory: String,
        productColor: String,
        productPurchasePrice: Number,
        productQuantity: Number,
        productStatus: String
    },
    changesSummary: {
        type: String,
        default: ''
    }
}, { timestamps: true });

const StockHistory = mongoose.model('StockHistory', stockHistorySchema);
module.exports = StockHistory;
