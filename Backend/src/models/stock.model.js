/**
 * stock.model.js - Stock / Inventory Data Model
 * Defines schema and status calculation logic for company products inventory.
 */

const mongoose = require('mongoose');

/**
 * Calculates stock status based on numeric quantity.
 * @param {number} quantity - Product quantity in stock
 * @returns {string} 'Out of Stock' | 'Low Stock' | 'In Stock'
 */
const calculateStockStatus = (quantity) => {
    const qty = Number(quantity) || 0;
    if (qty <= 0) return 'Out of Stock';
    if (qty <= 10) return 'Low Stock';
    return 'In Stock';
};

const stockSchema = new mongoose.Schema({
    productName: {
        type: String,
        required: [true, 'Product name is required'],
        trim: true
    },
    productCategory: {
        type: String,
        required: [true, 'Product category is required'],
        trim: true
    },
    productColor: {
        type: String,
        required: [true, 'Product color is required'],
        trim: true
    },
    productPurchasePrice: {
        type: Number,
        required: [true, 'Purchase price is required'],
        min: [0, 'Purchase price cannot be negative']
    },
    productQuantity: {
        type: Number,
        required: [true, 'Quantity is required'],
        min: [0, 'Quantity cannot be negative']
    },
    productStatus: {
        type: String,
        enum: ['In Stock', 'Low Stock', 'Out of Stock'],
        default: 'In Stock'
    }
}, { timestamps: true });

/**
 * Pre-save middleware to automatically synchronize productStatus with productQuantity
 */
stockSchema.pre('save', function(next) {
    this.productStatus = calculateStockStatus(this.productQuantity);
    if (typeof next === 'function') {
        next();
    }
});

// Attach helper as static method for reuse in controllers
stockSchema.statics.calculateStatus = calculateStockStatus;

const Stock = mongoose.model('Stock', stockSchema);
module.exports = Stock;
