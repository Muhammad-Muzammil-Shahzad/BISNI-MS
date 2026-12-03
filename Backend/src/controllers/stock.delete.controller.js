/**
 * stock.delete.controller.js - Stock Deletion Controller
 * Deletes a stock item by its ID, capturing a snapshot to log the deletion in StockHistory.
 */

const Stock = require('../models/stock.model');
const { logStockHistory } = require('./stockHistory.create.controller');

/**
 * Deletes a stock item by MongoDB _id.
 * Records a DELETE event in StockHistory prior to removal.
 * 
 * @param {import('express').Request} req - Express request containing stock ID in params
 * @param {import('express').Response} res - Express response with deleted stock details
 */
const deleteStock = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Retrieve stock snapshot before deleting
        const stock = await Stock.findById(id);
        
        if (!stock) {
            return res.status(404).json({
                message: 'Stock not found'
            });
        }
        
        // Log history entry prior to deletion
        await logStockHistory('DELETE', stock.toObject());
        
        // Delete stock item from collection
        await Stock.findByIdAndDelete(id);
        
        res.status(200).json({
            message: 'Stock deleted successfully',
            data: stock
        });
    } catch (error) {
        res.status(500).json({
            message: 'Error deleting stock',
            error: error.message
        });
    }
};

module.exports = deleteStock;
