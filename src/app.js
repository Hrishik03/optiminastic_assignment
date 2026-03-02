const express = require('express');
require('dotenv').config();
const bodyParser = require('body-parser');

const adminRoutes = require('./routes/admin');
const orderRoutes = require('./routes/orders');
const walletRoutes = require('./routes/wallet');

const app = express();

app.use(bodyParser.json());

app.use('/admin', adminRoutes);
app.use('/orders', orderRoutes);
app.use('/wallet', walletRoutes);

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;