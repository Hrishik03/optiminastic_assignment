const pool = require('../db/index');

const validateClient = async (req, res, next) => {
  const clientId = req.headers['client-id'];
  if (!clientId) return res.status(401).json({ error: 'client-id header missing' });

  try {
    const result = await pool.query('SELECT * FROM clients WHERE id = $1', [clientId]);
    if (result.rows.length === 0) return res.status(401).json({ error: 'Invalid client' });
    req.client = result.rows[0];
    next();
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = validateClient;