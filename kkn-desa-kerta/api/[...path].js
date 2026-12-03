/**
 * VERCEL CATCH-ALL SERVERLESS FUNCTION
 * Menangani semua endpoint /api/* secara dinamis
 */
const handleRequest = require('../server.js');

module.exports = async (req, res) => {
  return handleRequest(req, res);
};

// File data harus ikut ke function (dibaca server.js via fs)
module.exports.config = {
  includeFiles: ['data/*.json', 'data/*.js'],
};
