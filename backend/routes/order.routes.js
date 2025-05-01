const express = require('express');
const router = express.Router();
const orderController = require('../controllers/order.controller');
const authMiddleware = require('../middlewares/auth.middleware');

router.post('/api/order', [authMiddleware.verifyToken], orderController.createOrder);

router.get('/api/orders', [authMiddleware.verifyToken], orderController.getAllOrders);

router.get('/api/order/customer/:customerId', [authMiddleware.verifyToken], orderController.getOrdersByCustomer);

module.exports = router;
