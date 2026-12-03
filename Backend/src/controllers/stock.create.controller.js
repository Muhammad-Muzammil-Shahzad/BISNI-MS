/**
 * stock.create.controller.js - Stock Creation Controller
 * Handles creation of single or bulk inventory items, assigns computed statuses,
 * and records stock creation audit history.
 */

const Stock = require('../models/stock.model');
const { logStockHistory } = require('./stockHistory.create.controller');

/**
 * Creates single or multiple stock records in the inventory.
 * Automatically computes productStatus based on productQuantity.
 * Logs creation events to the StockHistory collection.
 * 
 * @param {import('express').Request} req - Express request containing stockData in body
 * @param {import('express').Response} res - Express response returning created stock records
 */
const createStock = async (req, res) => {
    try {
        const stockData = req.body;
        
        // Handle bulk creation if an array is received
        if (Array.isArray(stockData)) {
            if (stockData.length === 0) {
                return res.status(400).json({
                    message: 'Cannot create empty stock array'
                });
            }

            // Ensure status is correctly computed for each bulk item
            const preparedItems = stockData.map(item => ({
                ...item,
                productStatus: Stock.calculateStatus(item.productQuantity)
            }));

            const stocks = await Stock.insertMany(preparedItems);
            
            // Log audit history for each created stock entry
            for (const stock of stocks) {
                await logStockHistory('CREATE', stock.toObject());
            }
            
            return res.status(201).json({
                message: `${stocks.length} stocks created successfully`,
                data: stocks
            });
        }
        
        // Handle single stock creation
        const singleItem = {
            ...stockData,
            productStatus: Stock.calculateStatus(stockData.productQuantity)
        };

        const stock = new Stock(singleItem);
        await stock.save();
        
        // Log history entry
        await logStockHistory('CREATE', stock.toObject());
        
        res.status(201).json({
            message: 'Stock created successfully',
            data: stock
        });
    } catch (error) {
        res.status(500).json({
            message: 'Error creating stock',
            error: error.message
        });
    }
};

module.exports = createStock;
