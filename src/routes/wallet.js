const express = require('express');
const router = express.Router();
const validateClient = require('../middleware/validateClient');
const { getBalance } = require('../controllers/walletController');

router.get('/balance', validateClient, getBalance);

module.exports = router;