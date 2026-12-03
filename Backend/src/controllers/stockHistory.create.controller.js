/**
 * stockHistory.create.controller.js - Stock Audit Logging Controller
 * Provides functions to record, format, and persist inventory transactions
 * including manual additions, updates, deletions, invoice sales, and returns.
 */

const StockHistory = require('../models/stockHistory.model');

/**
 * Creates and persists a new stock history document.
 * 
 * @param {Object} historyData - Historical record payload
 * @returns {Promise<Object>} The saved StockHistory document
 */
const createStockHistory = async (historyData) => {
    try {
        const history = new StockHistory(historyData);
        await history.save();
        return history;
    } catch (error) {
        console.error('Error creating stock history:', error);
        throw error;
    }
};

/**
 * Generates a human-readable text summary of inventory changes.
 * 
 * @param {string} actionType - 'CREATE' | 'UPDATE' | 'DELETE' | 'SALE' | 'RESTORE'
 * @param {Object} currentData - Current state of stock record
 * @param {Object|null} previousData - Previous state before modification (if applicable)
 * @returns {string} Formatted narrative summary of the action
 */
const generateChangesSummary = (actionType, currentData, previousData = null) => {
    if (actionType === 'CREATE') {
        return `New stock added: ${currentData.productName} (${currentData.productCategory}, ${currentData.productColor}) - Qty: ${currentData.productQuantity}`;
    }
    
    if (actionType === 'DELETE') {
        return `Stock deleted: ${currentData.productName} (${currentData.productCategory}, ${currentData.productColor}) - Final Qty: ${currentData.productQuantity}`;
    }

    if (actionType === 'SALE') {
        const deducted = previousData ? previousData.productQuantity - currentData.productQuantity : 'N/A';
        return `Stock sold via invoice: ${currentData.productName} (${currentData.productCategory}, ${currentData.productColor}) - Deducted: ${deducted}, Remaining: ${currentData.productQuantity}`;
    }

    if (actionType === 'RESTORE') {
        const restored = previousData ? currentData.productQuantity - previousData.productQuantity : 'N/A';
        return `Stock restored via recovery delete: ${currentData.productName} (${currentData.productCategory}, ${currentData.productColor}) - Restored: +${restored}, New Qty: ${currentData.productQuantity}`;
    }
    
    if (actionType === 'UPDATE' && previousData) {
        const changes = [];
        
        if (previousData.productName !== currentData.productName) {
            changes.push(`Name: "${previousData.productName}" → "${currentData.productName}"`);
        }
        if (previousData.productCategory !== currentData.productCategory) {
            changes.push(`Category: "${previousData.productCategory}" → "${currentData.productCategory}"`);
        }
        if (previousData.productColor !== currentData.productColor) {
            changes.push(`Color: "${previousData.productColor}" → "${currentData.productColor}"`);
        }
        if (previousData.productPurchasePrice !== currentData.productPurchasePrice) {
            changes.push(`Price: Rs. ${previousData.productPurchasePrice} → Rs. ${currentData.productPurchasePrice}`);
        }
        if (previousData.productQuantity !== currentData.productQuantity) {
            const diff = currentData.productQuantity - previousData.productQuantity;
            const diffText = diff > 0 ? `+${diff}` : `${diff}`;
            changes.push(`Quantity: ${previousData.productQuantity} → ${currentData.productQuantity} (${diffText})`);
        }
        if (previousData.productStatus !== currentData.productStatus) {
            changes.push(`Status: "${previousData.productStatus}" → "${currentData.productStatus}"`);
        }
        
        return changes.length > 0 ? changes.join('; ') : 'No significant changes';
    }
    
    return 'Action performed';
};

/**
 * Controller helper to log a stock event without throwing errors that interrupt the main business flow.
 * 
 * @param {string} actionType - 'CREATE' | 'UPDATE' | 'DELETE' | 'SALE' | 'RESTORE'
 * @param {Object} stockData - Current stock data
 * @param {Object|null} previousData - Previous values before update
 * @returns {Promise<Object|null>} Saved history entry or null
 */
const logStockHistory = async (actionType, stockData, previousData = null) => {
    try {
        const historyData = {
            actionType,
            productName: stockData.productName,
            productCategory: stockData.productCategory,
            productColor: stockData.productColor,
            productPurchasePrice: stockData.productPurchasePrice,
            productQuantity: stockData.productQuantity,
            productStatus: stockData.productStatus || 'In Stock',
            stockId: stockData._id || stockData.stockId,
            changesSummary: generateChangesSummary(actionType, stockData, previousData)
        };
        
        if ((actionType === 'UPDATE' || actionType === 'SALE' || actionType === 'RESTORE') && previousData) {
            historyData.previousValues = {
                productName: previousData.productName,
                productCategory: previousData.productCategory,
                productColor: previousData.productColor,
                productPurchasePrice: previousData.productPurchasePrice,
                productQuantity: previousData.productQuantity,
                productStatus: previousData.productStatus
            };
        }
        
        return await createStockHistory(historyData);
    } catch (error) {
        console.error('Error logging stock history:', error);
        // Do not throw to avoid crashing parent operation
        return null;
    }
};

module.exports = { createStockHistory, logStockHistory, generateChangesSummary };
