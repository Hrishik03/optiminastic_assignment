const pool = require('../db/index');
const axios = require('axios');

exports.createOrder = async (req, res) => {
  const { amount } = req.body;
  const clientId = req.client.id;
  if (!amount || amount <= 0) return res.status(400).json({ error: 'Invalid amount' });

  try {
    await pool.query('BEGIN');
    const wallet = await pool.query('SELECT * FROM wallets WHERE client_id = $1 FOR UPDATE', [clientId]);
    if (wallet.rows.length === 0) { await pool.query('ROLLBACK'); return res.status(404).json({ error: 'Wallet not found' }); }
    if (parseFloat(wallet.rows[0].balance) < amount) { await pool.query('ROLLBACK'); return res.status(400).json({ error: 'Insufficient funds' }); }

    await pool.query('UPDATE wallets SET balance = balance - $1, updated_at = NOW() WHERE client_id = $2', [amount, clientId]);
    const order = await pool.query(
      'INSERT INTO orders (client_id, amount, status) VALUES ($1, $2, $3) RETURNING *',
      [clientId, amount, 'PENDING']
    );
    const orderId = order.rows[0].id;

    let fulfillmentId = null;
    let status = 'FULFILLED';
    try {
      const response = await axios.post('https://jsonplaceholder.typicode.com/posts', {
        userId: clientId,
        title: String(orderId)
      });
      fulfillmentId = String(response.data.id);
    } catch {
      status = 'FAILED';
    }

    const updated = await pool.query(
      'UPDATE orders SET status = $1, fulfillment_id = $2 WHERE id = $3 RETURNING *',
      [status, fulfillmentId, orderId]
    );
    await pool.query('INSERT INTO ledger (client_id, type, amount) VALUES ($1, $2, $3)', [clientId, 'DEBIT', amount]);
    await pool.query('COMMIT');
    res.status(201).json(updated.rows[0]);
  } catch (err) {
    await pool.query('ROLLBACK');
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getOrder = async (req, res) => {
  const { order_id } = req.params;
  const clientId = req.client.id;
  try {
    const result = await pool.query('SELECT * FROM orders WHERE id = $1', [order_id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Order not found' });
    if (result.rows[0].client_id !== clientId) return res.status(403).json({ error: 'Unauthorized' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
};