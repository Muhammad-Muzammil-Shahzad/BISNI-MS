/**
 * invoice.model.js - Sales Invoice Data Model
 * Represents customer invoices, multiple items sold, delivery charges,
 * associated employee, active session reference, and auto-generated unique ID.
 */

const mongoose = require('mongoose');

const productItemSchema = new mongoose.Schema({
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
    productSalePrice: {
        type: Number,
        required: [true, 'Sale price is required'],
        min: [0, 'Sale price cannot be negative']
    },
    productQuantity: {
        type: Number,
        required: [true, 'Product quantity is required'],
        min: [1, 'Quantity must be at least 1']
    },
    productTotalAmount: {
        type: Number,
        required: [true, 'Product total amount is required'],
        min: [0, 'Total cannot be negative']
    }
}, { _id: false });

const invoiceSchema = new mongoose.Schema({
    invoiceId: {
        type: String,
        unique: true,
        required: true,
        trim: true,
        index: true
    },
    employeeCategory: {
        type: String,
        required: [true, 'Employee category is required'],
        trim: true
    },
    employeeName: {
        type: String,
        required: [true, 'Employee name is required'],
        trim: true,
        index: true
    },
    employeeAddress: {
        type: String,
        required: [true, 'Employee address is required'],
        trim: true
    },
    employeeMobileNumber: {
        type: String,
        required: [true, 'Employee mobile number is required'],
        trim: true
    },
    customerName: {
        type: String,
        required: [true, 'Customer name is required'],
        trim: true,
        index: true
    },
    customerMobileNumber1: {
        type: String,
        required: [true, 'Primary customer mobile number is required'],
        trim: true,
        index: true
    },
    customerMobileNumber2: {
        type: String,
        trim: true,
        default: ''
    },
    customerAddress: {
        type: String,
        required: [true, 'Customer address is required'],
        trim: true
    },
    products: {
        type: [productItemSchema],
        validate: {
            validator: (arr) => Array.isArray(arr) && arr.length > 0,
            message: 'Invoice must contain at least one product'
        }
    },
    deliveryCharges: {
        type: Number,
        default: 0,
        min: [0, 'Delivery charges cannot be negative']
    },
    grandTotalAmount: {
        type: Number,
        required: [true, 'Grand total amount is required'],
        min: [0, 'Grand total cannot be negative']
    },
    deliveredThrough: {
        type: String,
        trim: true,
        default: ''
    },
    note: {
        type: String,
        trim: true,
        default: ''
    },
    sessionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Session',
        required: [true, 'Associated session ID is required'],
        index: true
    },
    sessionIdentifier: {
        type: String,
        trim: true
    }
}, { timestamps: true });

/**
 * Pre-save middleware to generate unique invoice ID in format INV-YYYYMMDD-XXXX
 * if not already generated.
 */
invoiceSchema.pre('save', async function(next) {
    try {
        if (!this.invoiceId) {
            const date = new Date();
            const dateStr = date.getFullYear().toString() +
                           (date.getMonth() + 1).toString().padStart(2, '0') +
                           date.getDate().toString().padStart(2, '0');
            
            const count = await mongoose.model('Invoice').countDocuments({
                invoiceId: new RegExp('^INV-' + dateStr)
            });
            
            this.invoiceId = 'INV-' + dateStr + '-' + (count + 1).toString().padStart(4, '0');
        }
        if (typeof next === 'function') next();
    } catch (err) {
        if (typeof next === 'function') next(err);
        else throw err;
    }
});

const Invoice = mongoose.model('Invoice', invoiceSchema);
module.exports = Invoice;
