const app = require('../backend/app');
const { connect } = require('../backend/db');

module.exports = async function handler(req, res) {
  try {
    await connect();
  } catch (error) {
    return res.status(500).json({ error: 'Database connection failed.' });
  }
  return app(req, res);
};
