/**
 * stock.read.controller.js - Stock Retrieval Controller
 * Retrieves inventory stocks with optional filtering by search query,
 * category, and status.
 */

const Stock = require('../models/stock.model');

/**
 * Fetches stock inventory items.
 * Supports optional query params: search, category, status, sortBy, sortOrder.
 * 
 * @param {import('express').Request} req - Express request
 * @param {import('express').Response} res - Express response
 */
const readStocks = async (req, res) => {
    try {
        const { search, category, status, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
        
        const filter = {};
        
        if (category && category !== 'all') {
            filter.productCategory = category;
        }
        
        if (status && status !== 'all') {
            filter.productStatus = status;
        }
        
        if (search && search.trim()) {
            const regex = new RegExp(search.trim(), 'i');
            filter.$or = [
                { productName: regex },
                { productCategory: regex },
                { productColor: regex }
            ];
        }
        
        const sortOptions = {};
        sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;
        
        const stocks = await Stock.find(filter).sort(sortOptions);
        
        res.status(200).json({
            message: 'Stocks retrieved successfully',
            count: stocks.length,
            data: stocks
        });
    } catch (error) {
        res.status(500).json({
            message: 'Error reading stocks',
            error: error.message
        });
    }
};

module.exports = readStocks;
