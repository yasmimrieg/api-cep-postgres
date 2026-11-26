const express = require('express');
const { normalizarCep, buscarCep } = require('../services/viacep');

const router = express.Router();

// GET /api/cep/:cep  ->  ex: /api/cep/01001000 ou /api/cep/01001-000
router.get('/:cep', async (req, res) => {
  const cep = normalizarCep(req.params.cep);
  if (!cep) {
    return res.status(400).json({ erro: 'CEP inválido. Informe 8 dígitos.' });
  }

  try {
    const endereco = await buscarCep(cep);
    if (!endereco) return res.status(404).json({ erro: 'CEP não encontrado.' });
    return res.json(endereco);
  } catch (err) {
    console.error('Erro ao consultar CEP:', err.message);
    return res.status(502).json({ erro: 'Erro ao consultar o serviço de CEP.' });
  }
});

module.exports = router;
