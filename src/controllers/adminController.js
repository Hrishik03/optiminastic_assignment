const pool = require('../db/index');

exports.creditWallet = async (req, res) => {
  const { client_id, amount } = req.body;
  if (!client_id || !amount || amount <= 0) return res.status(400).json({ error: 'Invalid input' });

  try {
    await pool.query('BEGIN');
    const result = await pool.query(
      'UPDATE wallets SET balance = balance + $1, updated_at = NOW() WHERE client_id = $2 RETURNING *',
      [amount, client_id]
    );
    if (result.rows.length === 0) { await pool.query('ROLLBACK'); return res.status(404).json({ error: 'Wallet not found' }); }
    await pool.query('INSERT INTO ledger (client_id, type, amount) VALUES ($1, $2, $3)', [client_id, 'CREDIT', amount]);
    await pool.query('COMMIT');
    res.json({ balance: result.rows[0].balance });
  } catch (err) {
    await pool.query('ROLLBACK');
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.debitWallet = async (req, res) => {
  const { client_id, amount } = req.body;
  if (!client_id || !amount || amount <= 0) return res.status(400).json({ error: 'Invalid input' });

  try {
    await pool.query('BEGIN');
    const wallet = await pool.query('SELECT * FROM wallets WHERE client_id = $1 FOR UPDATE', [client_id]);
    if (wallet.rows.length === 0) { await pool.query('ROLLBACK'); return res.status(404).json({ error: 'Wallet not found' }); }
    if (parseFloat(wallet.rows[0].balance) < amount) { await pool.query('ROLLBACK'); return res.status(400).json({ error: 'Insufficient funds' }); }
    const result = await pool.query(
      'UPDATE wallets SET balance = balance - $1, updated_at = NOW() WHERE client_id = $2 RETURNING *',
      [amount, client_id]
    );
    await pool.query('INSERT INTO ledger (client_id, type, amount) VALUES ($1, $2, $3)', [client_id, 'DEBIT', amount]);
    await pool.query('COMMIT');
    res.json({ balance: result.rows[0].balance });
  } catch (err) {
    await pool.query('ROLLBACK');
    res.status(500).json({ error: 'Internal server error' });
  }
};