/**
 * VERCEL SERVERLESS FUNCTION HANDLER
 * Mengarahkan seluruh request API Vercel ke handler server Jelajah Desa Kerta
 */
const handleRequest = require('../server.js');

module.exports = async (req, res) => {
  return handleRequest(req, res);
};

// File data harus ikut ke function (dibaca server.js via fs)
module.exports.config = {
  includeFiles: ['data/*.json', 'data/*.js'],
};
