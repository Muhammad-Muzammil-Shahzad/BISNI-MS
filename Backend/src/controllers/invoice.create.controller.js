/**
 * invoice.create.controller.js - Sales Invoice Creation Controller
 * Handles invoice creation with stock verification, atomic stock deduction,
 * stock status updates, stock history audit logging, employee commission calculation,
 * and active session sales aggregation.
 */

const Invoice = require('../models/invoice.model');
const Stock = require('../models/stock.model');
const Employee = require('../models/employee.model');
const Session = require('../models/session.model');
const { logStockHistory } = require('./stockHistory.create.controller');

/**
 * Creates a new invoice, deducts sold quantities from stock, recalculates stock status,
 * logs inventory sales deductions in stock history, and updates the active session.
 * 
 * @param {import('express').Request} req - Express request with invoiceData and req.activeSession
 * @param {import('express').Response} res - Express response with created invoice and commission breakdown
 */
const createInvoice = async (req, res) => {
    try {
        const invoiceData = req.body;

        if (!invoiceData.products || !Array.isArray(invoiceData.products) || invoiceData.products.length === 0) {
            return res.status(400).json({
                message: 'Invoice must contain at least one product'
            });
        }

        // Validate that the assigned employee exists
        const employee = await Employee.findOne({
            employeeName: invoiceData.employeeName,
            employeeMobileNumber: invoiceData.employeeMobileNumber
        });

        if (!employee) {
            return res.status(400).json({
                message: 'Employee not found. Please register employee first.'
            });
        }

        // Validate stock availability for each product in the invoice
        const matchedStockItems = [];
        for (let product of invoiceData.products) {
            const stockItem = await Stock.findOne({
                productName: product.productName,
                productCategory: product.productCategory,
                productColor: product.productColor
            });

            if (!stockItem) {
                return res.status(400).json({
                    message: `Product "${product.productName}" (${product.productCategory}, ${product.productColor}) not found in stock inventory`
                });
            }

            if (stockItem.productQuantity < product.productQuantity) {
                return res.status(400).json({
                    message: `Insufficient stock for "${product.productName}". Available: ${stockItem.productQuantity}, Requested: ${product.productQuantity}`
                });
            }

            if (stockItem.productStatus === 'Out of Stock') {
                return res.status(400).json({
                    message: `"${product.productName}" is currently out of stock`
                });
            }

            matchedStockItems.push(stockItem);
        }

        // Auto-fill sale price from employee's category-specific pricing if not explicitly set
        let autoFilledDeliveryMethod = invoiceData.deliveredThrough || '';

        for (let product of invoiceData.products) {
            const empCommission = employee.employeeCommission.find(
                comm => comm.productName === product.productName
            );

            if (empCommission) {
                if (!product.productSalePrice || parseFloat(product.productSalePrice) <= 0) {
                    const catPrice = (empCommission.categoryPrices || []).find(
                        cp => cp.productCategory === product.productCategory
                    );
                    if (catPrice && catPrice.productSalePrice > 0) {
                        product.productSalePrice = catPrice.productSalePrice;
                    }
                }

                if (!autoFilledDeliveryMethod && empCommission.deliveryMethod) {
                    autoFilledDeliveryMethod = empCommission.deliveryMethod;
                }
            }
        }

        // Calculate delivery charges based on total quantity per product name
        let autoFilledDeliveryCharges = 0;
        const productQuantityMap = {};
        for (let product of invoiceData.products) {
            const key = product.productName;
            productQuantityMap[key] = (productQuantityMap[key] || 0) + (parseInt(product.productQuantity) || 0);
        }

        for (const [productName, totalQty] of Object.entries(productQuantityMap)) {
            const empCommission = employee.employeeCommission.find(
                comm => comm.productName === productName
            );

            if (empCommission && empCommission.deliveryCharges && empCommission.deliveryCharges.length > 0) {
                const tier = empCommission.deliveryCharges.find(
                    t => totalQty >= t.minQuantity && totalQty <= t.maxQuantity
                );

                if (tier) {
                    autoFilledDeliveryCharges += tier.charges;
                } else {
                    const highestTier = empCommission.deliveryCharges[empCommission.deliveryCharges.length - 1];
                    if (highestTier) autoFilledDeliveryCharges += highestTier.charges;
                }
            }
        }

        if (invoiceData.deliveryCharges === undefined || invoiceData.deliveryCharges === null || invoiceData.deliveryCharges === '' || isNaN(parseFloat(invoiceData.deliveryCharges))) {
            invoiceData.deliveryCharges = autoFilledDeliveryCharges;
        } else {
            invoiceData.deliveryCharges = Math.max(0, parseFloat(invoiceData.deliveryCharges));
        }

        invoiceData.deliveredThrough = invoiceData.deliveredThrough || autoFilledDeliveryMethod || '';
        invoiceData.note = invoiceData.note || '';

        // Auto-generate sequential Invoice ID: INV-YYYYMMDD-XXXX
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const datePrefix = `${year}${month}${day}`;

        const lastInvoice = await Invoice.findOne({
            invoiceId: new RegExp(`^INV-${datePrefix}`)
        }).sort({ createdAt: -1 });

        let sequentialNumber = 1;
        if (lastInvoice && lastInvoice.invoiceId) {
            const parts = lastInvoice.invoiceId.split('-');
            if (parts.length >= 3) {
                const parsed = parseInt(parts[2], 10);
                if (!isNaN(parsed)) sequentialNumber = parsed + 1;
            }
        }

        const formattedSequential = String(sequentialNumber).padStart(4, '0');
        const invoiceId = `INV-${datePrefix}-${formattedSequential}`;

        // Deduct stock, update status & record audit history for each sold product
        for (let i = 0; i < invoiceData.products.length; i++) {
            const product = invoiceData.products[i];
            const stockItem = matchedStockItems[i];
            const previousValues = stockItem.toObject();

            const newQuantity = Math.max(0, stockItem.productQuantity - product.productQuantity);
            const newStatus = Stock.calculateStatus(newQuantity);

            const updatedStock = await Stock.findByIdAndUpdate(
                stockItem._id,
                {
                    productQuantity: newQuantity,
                    productStatus: newStatus
                },
                { new: true }
            );

            // Log SALE stock history
            await logStockHistory('SALE', updatedStock.toObject(), previousValues);
        }

        // Calculate item line totals and grand total
        invoiceData.products = invoiceData.products.map(product => ({
            ...product,
            productSalePrice: parseFloat(product.productSalePrice) || 0,
            productQuantity: parseInt(product.productQuantity) || 1,
            productTotalAmount: (parseFloat(product.productSalePrice) || 0) * (parseInt(product.productQuantity) || 1)
        }));

        const productsTotal = invoiceData.products.reduce(
            (sum, product) => sum + product.productTotalAmount, 0
        );
        invoiceData.grandTotalAmount = productsTotal + (invoiceData.deliveryCharges || 0);

        invoiceData.invoiceId = invoiceId;
        invoiceData.sessionId = req.activeSession._id;
        invoiceData.sessionIdentifier = req.activeSession.sessionIdentifier;

        const invoice = new Invoice(invoiceData);
        await invoice.save();

        // Update active session with sales and commissions
        const session = await Session.findById(req.activeSession._id);

        let totalCommission = 0;
        const commissionDetails = [];
        for (let product of invoiceData.products) {
            const commissionRecord = employee.employeeCommission.find(
                comm => comm.productName === product.productName
            );
            if (commissionRecord) {
                const commissionAmount = commissionRecord.commissionAmount * product.productQuantity;
                totalCommission += commissionAmount;
                commissionDetails.push({
                    productName: product.productName,
                    productCategory: product.productCategory,
                    productColor: product.productColor,
                    quantity: product.productQuantity,
                    commissionPerUnit: commissionRecord.commissionAmount,
                    totalCommission: commissionAmount
                });
            }
        }

        const employeeSalesIndex = session.salesDetails.findIndex(
            sale => sale.employeeName === invoiceData.employeeName
        );

        const newProductsSold = invoiceData.products.map(p => ({
            productName: p.productName,
            productCategory: p.productCategory,
            productColor: p.productColor,
            quantity: p.productQuantity,
            salePrice: p.productSalePrice,
            totalAmount: p.productTotalAmount
        }));

        const totalSoldQtyInInvoice = invoiceData.products.reduce((sum, p) => sum + p.productQuantity, 0);

        if (employeeSalesIndex > -1) {
            session.salesDetails[employeeSalesIndex].itemsSold += totalSoldQtyInInvoice;
            session.salesDetails[employeeSalesIndex].itemsSalesAmount += productsTotal;
            session.salesDetails[employeeSalesIndex].itemsSalesTotal += productsTotal;
            session.salesDetails[employeeSalesIndex].grandTotalAmount += invoiceData.grandTotalAmount;
            session.salesDetails[employeeSalesIndex].commissionEarned += totalCommission;
            session.salesDetails[employeeSalesIndex].productsSold.push(...newProductsSold);
        } else {
            session.salesDetails.push({
                employeeCategory: invoiceData.employeeCategory,
                employeeName: invoiceData.employeeName,
                employeeId: employee._id,
                itemsSold: totalSoldQtyInInvoice,
                itemsSalesAmount: productsTotal,
                itemsSalesTotal: productsTotal,
                grandTotalAmount: invoiceData.grandTotalAmount,
                commissionEarned: totalCommission,
                productsSold: newProductsSold
            });
        }

        session.totalSales += invoiceData.grandTotalAmount;
        session.totalItemsSold += totalSoldQtyInInvoice;
        session.totalCommission += totalCommission;

        await session.save();

        res.status(201).json({
            message: 'Invoice created successfully',
            data: {
                ...invoice.toObject(),
                commissionDetails: commissionDetails.length > 0 ? commissionDetails : 'No commission applicable',
                sessionInfo: {
                    sessionId: req.activeSession._id,
                    sessionIdentifier: req.activeSession.sessionIdentifier
                }
            }
        });
    } catch (error) {
        console.error('Error in createInvoice:', error);
        res.status(500).json({
            message: 'Error creating invoice',
            error: error.message
        });
    }
};

module.exports = createInvoice;
