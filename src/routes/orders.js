const express = require('express');
const router = express.Router();
const validateClient = require('../middleware/validateClient');
const { createOrder, getOrder } = require('../controllers/orderController');

router.post('/', validateClient, createOrder);
router.get('/:order_id', validateClient, getOrder);

module.exports = router;