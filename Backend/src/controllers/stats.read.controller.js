/**
 * stats.read.controller.js - Dashboard Analytics & Statistics Controller
 * Calculates high-level metrics including total revenue, order count, items sold,
 * commission by employee category, live stock health, and top selling products.
 */

const Invoice = require('../models/invoice.model');
const Stock = require('../models/stock.model');
const Employee = require('../models/employee.model');
const Session = require('../models/session.model');

/**
 * Calculates dashboard statistics with optional date and employee filters.
 * 
 * @param {import('express').Request} req - Express request
 * @param {import('express').Response} res - Express response
 */
const getStats = async (req, res) => {
    try {
        const { date, startDate, endDate, employeeCategory, employeeName } = req.query;
        
        let dateFilter = {};
        if (date) {
            const queryDate = new Date(date);
            dateFilter.createdAt = {
                $gte: new Date(queryDate.setHours(0, 0, 0, 0)),
                $lte: new Date(queryDate.setHours(23, 59, 59, 999))
            };
        } else if (startDate && endDate) {
            dateFilter.createdAt = {
                $gte: new Date(new Date(startDate).setHours(0, 0, 0, 0)),
                $lte: new Date(new Date(endDate).setHours(23, 59, 59, 999))
            };
        } else if (startDate) {
            dateFilter.createdAt = {
                $gte: new Date(new Date(startDate).setHours(0, 0, 0, 0))
            };
        } else if (endDate) {
            dateFilter.createdAt = {
                $lte: new Date(new Date(endDate).setHours(23, 59, 59, 999))
            };
        }
        
        let invoiceFilter = { ...dateFilter };
        if (employeeCategory) invoiceFilter.employeeCategory = employeeCategory;
        if (employeeName) invoiceFilter.employeeName = employeeName;
        
        // Retrieve all invoices matching filter
        const invoices = await Invoice.find(invoiceFilter);
        
        // Calculate core totals
        const totalOrders = invoices.length;
        const totalRevenue = invoices.reduce((sum, inv) => sum + (inv.grandTotalAmount || 0), 0);
        const totalItemsSold = invoices.reduce((sum, inv) => 
            sum + (inv.products || []).reduce((pSum, p) => pSum + (p.productQuantity || 0), 0), 0);
        
        // Compute commission by employee category
        const employees = await Employee.find();
        const commissionByCategory = {};
        
        for (let employee of employees) {
            if (!commissionByCategory[employee.employeeCategory]) {
                commissionByCategory[employee.employeeCategory] = {
                    totalCommission: 0,
                    totalSales: 0,
                    employeeCount: 0,
                    employees: []
                };
            }
            
            const employeeInvoices = invoices.filter(
                inv => inv.employeeName === employee.employeeName
            );
            
            const employeeSales = employeeInvoices.reduce(
                (sum, inv) => sum + (inv.grandTotalAmount || 0), 0
            );
            
            const employeeItemsSold = employeeInvoices.reduce(
                (sum, inv) => sum + (inv.products || []).reduce((pSum, p) => pSum + (p.productQuantity || 0), 0), 0
            );
            
            let employeeCommission = 0;
            for (let invoice of employeeInvoices) {
                for (let product of (invoice.products || [])) {
                    const commissionRecord = (employee.employeeCommission || []).find(
                        comm => comm.productName === product.productName
                    );
                    if (commissionRecord) {
                        employeeCommission += commissionRecord.commissionAmount * product.productQuantity;
                    }
                }
            }
            
            commissionByCategory[employee.employeeCategory].totalCommission += employeeCommission;
            commissionByCategory[employee.employeeCategory].totalSales += employeeSales;
            commissionByCategory[employee.employeeCategory].employeeCount += 1;
            commissionByCategory[employee.employeeCategory].employees.push({
                employeeName: employee.employeeName,
                sales: employeeSales,
                itemsSold: employeeItemsSold,
                commission: employeeCommission
            });
        }
        
        // Get live stock counts
        const allStocks = await Stock.find().select('productQuantity productStatus');
        let outOfStock = 0;
        let lowStock = 0;
        let inStock = 0;

        for (const stock of allStocks) {
            const status = Stock.calculateStatus(stock.productQuantity);
            if (status === 'Out of Stock') outOfStock++;
            else if (status === 'Low Stock') lowStock++;
            else inStock++;
        }
        
        // Retrieve active session details
        const activeSession = await Session.findOne({ sessionStatus: 'Active' });
        
        // Compute top selling products
        const productSales = {};
        invoices.forEach(invoice => {
            (invoice.products || []).forEach(product => {
                if (!productSales[product.productName]) {
                    productSales[product.productName] = {
                        productName: product.productName,
                        productCategory: product.productCategory,
                        totalQuantitySold: 0,
                        totalRevenue: 0
                    };
                }
                productSales[product.productName].totalQuantitySold += product.productQuantity || 0;
                productSales[product.productName].totalRevenue += product.productTotalAmount || 0;
            });
        });
        
        const topProducts = Object.values(productSales)
            .sort((a, b) => b.totalQuantitySold - a.totalQuantitySold)
            .slice(0, 10);
        
        res.status(200).json({
            message: 'Statistics retrieved successfully',
            data: {
                overview: {
                    totalOrders,
                    totalRevenue,
                    totalItemsSold,
                    averageOrderValue: totalOrders > 0 ? totalRevenue / totalOrders : 0
                },
                stockStatus: {
                    outOfStock,
                    lowStock,
                    inStock,
                    totalProducts: outOfStock + lowStock + inStock
                },
                commissionByCategory,
                topSellingProducts: topProducts,
                activeSession: activeSession ? {
                    sessionId: activeSession._id,
                    sessionIdentifier: activeSession.sessionIdentifier,
                    startTime: activeSession.sessionStartDateTime,
                    totalSales: activeSession.totalSales,
                    totalItemsSold: activeSession.totalItemsSold,
                    totalCommission: activeSession.totalCommission
                } : null
            }
        });
    } catch (error) {
        res.status(500).json({
            message: 'Error fetching statistics',
            error: error.message
        });
    }
};

module.exports = getStats;
