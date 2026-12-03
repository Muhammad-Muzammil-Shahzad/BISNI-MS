/**
 * session.model.js - Sales Session Model
 * Tracks time-delimited selling sessions, aggregating total sales, items sold,
 * commission earned, and individual employee sales performance.
 */

const mongoose = require('mongoose');

const productSoldSchema = new mongoose.Schema({
    productName: { type: String, required: true },
    productCategory: { type: String, required: true },
    productColor: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    salePrice: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 }
}, { _id: false });

const employeeSalesDetailSchema = new mongoose.Schema({
    employeeCategory: { type: String, required: true },
    employeeName: { type: String, required: true },
    employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
    itemsSold: { type: Number, default: 0 },
    itemsSalesAmount: { type: Number, default: 0 },
    itemsSalesTotal: { type: Number, default: 0 },
    grandTotalAmount: { type: Number, default: 0 },
    commissionEarned: { type: Number, default: 0 },
    productsSold: [productSoldSchema]
}, { _id: false });

const sessionSchema = new mongoose.Schema({
    sessionIdentifier: {
        type: String,
        unique: true,
        trim: true
    },
    sessionStartDateTime: {
        type: Date,
        default: Date.now,
        required: true
    },
    sessionEndDateTime: {
        type: Date
    },
    sessionStatus: {
        type: String,
        enum: ['Active', 'Completed'],
        default: 'Active',
        index: true
    },
    totalSales: {
        type: Number,
        default: 0,
        min: 0
    },
    totalItemsSold: {
        type: Number,
        default: 0,
        min: 0
    },
    totalCommission: {
        type: Number,
        default: 0,
        min: 0
    },
    salesDetails: [employeeSalesDetailSchema]
}, { timestamps: true });

/**
 * Auto-generate readable session identifier if not supplied before save
 */
sessionSchema.pre('save', function(next) {
    if (!this.sessionIdentifier) {
        const d = new Date(this.sessionStartDateTime || Date.now());
        const dateStr = d.getFullYear().toString() +
                       (d.getMonth() + 1).toString().padStart(2, '0') +
                       d.getDate().toString().padStart(2, '0');
        const timeStr = d.getHours().toString().padStart(2, '0') +
                       d.getMinutes().toString().padStart(2, '0');
        this.sessionIdentifier = `SES-${dateStr}-${timeStr}-${Math.floor(100 + Math.random() * 900)}`;
    }
    if (typeof next === 'function') next();
});

const Session = mongoose.model('Session', sessionSchema);
module.exports = Session;
