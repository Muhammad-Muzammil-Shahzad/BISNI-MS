/**
 * employee.model.js - Employee & Commission Configuration Model
 * Stores employee profiles with category, contact details, and product commission configurations.
 */

const mongoose = require('mongoose');

const categoryPriceSchema = new mongoose.Schema({
    productCategory: {
        type: String,
        required: [true, 'Product category is required'],
        trim: true
    },
    productSalePrice: {
        type: Number,
        required: [true, 'Sale price is required'],
        min: [0, 'Sale price cannot be negative']
    }
}, { _id: false });

const deliveryChargeTierSchema = new mongoose.Schema({
    minQuantity: {
        type: Number,
        required: [true, 'Minimum quantity is required'],
        min: [1, 'Minimum quantity must be at least 1']
    },
    maxQuantity: {
        type: Number,
        required: [true, 'Maximum quantity is required'],
        min: [1, 'Maximum quantity must be at least 1']
    },
    charges: {
        type: Number,
        required: [true, 'Delivery charges amount is required'],
        min: [0, 'Charges cannot be negative']
    }
}, { _id: false });

const employeeCommissionSchema = new mongoose.Schema({
    productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Stock',
        required: [true, 'Stock product ID reference is required']
    },
    productName: {
        type: String,
        required: [true, 'Product name is required'],
        trim: true
    },
    commissionAmount: {
        type: Number,
        required: [true, 'Commission amount is required'],
        min: [0, 'Commission cannot be negative']
    },
    categoryPrices: [categoryPriceSchema],
    deliveryMethod: {
        type: String,
        trim: true,
        default: ''
    },
    deliveryCharges: [deliveryChargeTierSchema]
}, { _id: false });

const employeeSchema = new mongoose.Schema({
    employeeCategory: {
        type: String,
        required: [true, 'Employee category is required'],
        trim: true,
        index: true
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
        trim: true,
        index: true
    },
    employeeCommission: [employeeCommissionSchema]
}, { timestamps: true });

const Employee = mongoose.model('Employee', employeeSchema);
module.exports = Employee;
