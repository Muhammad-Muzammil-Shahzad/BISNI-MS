/**
 * stock.update.controller.js - Stock Update Controller
 * Modifies an existing stock item, recalculates inventory status based on new quantity,
 * and records the update diff in StockHistory.
 */

const Stock = require('../models/stock.model');
const { logStockHistory } = require('./stockHistory.create.controller');

/**
 * Updates a specific stock item by ID.
 * Automatically recalculates productStatus if productQuantity is updated.
 * Logs changes to StockHistory.
 * 
 * @param {import('express').Request} req - Express request with ID param and updateData body
 * @param {import('express').Response} res - Express response with updated item
 */
const updateStock = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = { ...req.body };
        
        // Retrieve original stock record prior to update
        const originalStock = await Stock.findById(id);
        
        if (!originalStock) {
            return res.status(404).json({
                message: 'Stock not found'
            });
        }
        
        // Save previous snapshot for history diffing
        const previousValues = originalStock.toObject();
        
        // Synchronize productStatus if productQuantity is provided
        if (updateData.productQuantity !== undefined) {
            updateData.productStatus = Stock.calculateStatus(updateData.productQuantity);
        }
        
        // Perform update and return new document
        const stock = await Stock.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        );
        
        // Record audit trail
        await logStockHistory('UPDATE', stock.toObject(), previousValues);
        
        res.status(200).json({
            message: 'Stock updated successfully',
            data: stock
        });
    } catch (error) {
        res.status(500).json({
            message: 'Error updating stock',
            error: error.message
        });
    }
};

module.exports = updateStock;
