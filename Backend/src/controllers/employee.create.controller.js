/**
 * employee.create.controller.js - Employee Registration Controller
 * Registers a new employee along with category pricing, commissions, delivery methods,
 * and quantity-based delivery charges.
 */

const Employee = require('../models/employee.model');
const Stock = require('../models/stock.model');

/**
 * Creates a new employee record after validating commission product references
 * and delivery charge tier boundaries.
 * 
 * @param {import('express').Request} req - Express request
 * @param {import('express').Response} res - Express response
 */
const createEmployee = async (req, res) => {
    try {
        const employeeData = req.body;

        if (!employeeData.employeeName || !employeeData.employeeCategory || !employeeData.employeeMobileNumber) {
            return res.status(400).json({
                message: 'Employee name, category, and mobile number are required'
            });
        }

        // Validate that commission products exist in inventory
        if (employeeData.employeeCommission && employeeData.employeeCommission.length > 0) {
            for (let commission of employeeData.employeeCommission) {
                const stockExists = await Stock.findById(commission.productId);
                if (!stockExists) {
                    return res.status(400).json({
                        message: `Product with ID ${commission.productId} not found in stock inventory`
                    });
                }
                commission.productName = stockExists.productName;

                // Validate category prices
                if (commission.categoryPrices && commission.categoryPrices.length > 0) {
                    for (let cp of commission.categoryPrices) {
                        if (!cp.productCategory || cp.productSalePrice === undefined || cp.productSalePrice === null || cp.productSalePrice < 0) {
                            return res.status(400).json({
                                message: `Invalid category price for "${commission.productName}"`
                            });
                        }
                    }
                }

                // Validate quantity-based delivery charge tiers
                if (commission.deliveryCharges && commission.deliveryCharges.length > 0) {
                    for (let tier of commission.deliveryCharges) {
                        if (tier.minQuantity > tier.maxQuantity) {
                            return res.status(400).json({
                                message: `Invalid delivery tier for "${commission.productName}": minQuantity (${tier.minQuantity}) cannot exceed maxQuantity (${tier.maxQuantity})`
                            });
                        }
                    }
                    commission.deliveryCharges.sort((a, b) => a.minQuantity - b.minQuantity);
                }
            }
        }

        const employee = new Employee(employeeData);
        await employee.save();

        res.status(201).json({
            message: 'Employee created successfully',
            data: employee
        });
    } catch (error) {
        res.status(500).json({
            message: 'Error creating employee',
            error: error.message
        });
    }
};

module.exports = createEmployee;
