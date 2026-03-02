const pool = require('../db/index');

exports.getBalance = async (req, res) => {
  try {
    const result = await pool.query('SELECT balance FROM wallets WHERE client_id = $1', [req.client.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Wallet not found' });
    res.json({ balance: result.rows[0].balance });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
};