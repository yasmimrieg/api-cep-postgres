const express = require('express');
const pool = require('../db');
const { normalizarCep, buscarCep } = require('../services/viacep');

const router = express.Router();

const CAMPOS_EDITAVEIS = ['nome', 'numero', 'complemento', 'logradouro', 'bairro', 'cidade', 'estado'];

// Formata a linha do banco (snake_case) para o padrão esperado pelo front-end (camelCase)
function formatarEndereco(row) {
  return {
    id: row.id,
    nome: row.nome,
    cep: row.cep,
    logradouro: row.logradouro,
    numero: row.numero,
    complemento: row.complemento,
    bairro: row.bairro,
    cidade: row.cidade,
    estado: row.estado,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}  

// READ - lista todos (GET /api/enderecos?cidade=São Paulo)
router.get('/', async (req, res) => {
  const { cidade, estado } = req.query;
  const condicoes = [];
  const valores = [];

  if (cidade) {
    valores.push(cidade);
    condicoes.push(`LOWER(cidade) = LOWER($${valores.length})`);
  }
  if (estado) {
    valores.push(estado);
    condicoes.push(`LOWER(estado) = LOWER($${valores.length})`);
  }

  const where = condicoes.length > 0 ? `WHERE ${condicoes.join(' AND ')}` : '';

  try {
    const result = await pool.query(`SELECT * FROM enderecos ${where} ORDER BY id ASC`, valores);
    res.json(result.rows.map(formatarEndereco));
  } catch (err) {
    console.error('Erro ao listar endereços:', err.message);
    res.status(500).json({ erro: 'Erro ao buscar endereços no banco de dados.' });
  }
});

// READ - busca por id (GET /api/enderecos/1)
router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM enderecos WHERE id = $1', [Number(req.params.id)]);
    if (result.rows.length === 0) {
      return res.status(404).json({ erro: 'Endereço não encontrado.' });
    }
    res.json(formatarEndereco(result.rows[0]));
  } catch (err) {
    console.error('Erro ao buscar endereço:', err.message);
    res.status(500).json({ erro: 'Erro ao buscar endereço no banco de dados.' });
  }
});

// CREATE (POST /api/enderecos)
router.post('/', async (req, res) => {
  const { cep, nome = '', numero = '', complemento } = req.body || {};
  const cepLimpo = normalizarCep(cep);
  if (!cepLimpo) return res.status(400).json({ erro: 'CEP inválido. Informe 8 dígitos.' });

  try {
    const dadosCep = await buscarCep(cepLimpo);
    if (!dadosCep) return res.status(404).json({ erro: 'CEP não encontrado.' });

    const complementoFinal = complemento ?? dadosCep.complemento ?? '';

    const query = `
      INSERT INTO enderecos (nome, cep, logradouro, numero, complemento, bairro, cidade, estado)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;
    const valores = [
      nome,
      dadosCep.cep,
      dadosCep.logradouro,
      numero,
      complementoFinal,
      dadosCep.bairro,
      dadosCep.cidade,
      dadosCep.estado,
    ];

    const result = await pool.query(query, valores);
    res.status(201).json(formatarEndereco(result.rows[0]));
  } catch (err) {
    console.error('Erro ao cadastrar endereço:', err.message);
    res.status(502).json({ erro: 'Erro ao consultar o serviço de CEP ou salvar no banco.' });
  }
});

// UPDATE (PUT /api/enderecos/1)
router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const body = req.body || {};

  try {
    const busca = await pool.query('SELECT * FROM enderecos WHERE id = $1', [id]);
    if (busca.rows.length === 0) {
      return res.status(404).json({ erro: 'Endereço não encontrado.' });
    }

    const atual = busca.rows[0];
    let dadosAtualizados = { ...atual };

    if (body.cep !== undefined) {
      const cepLimpo = normalizarCep(body.cep);
      if (!cepLimpo) return res.status(400).json({ erro: 'CEP inválido. Informe 8 dígitos.' });

      if (cepLimpo !== atual.cep.replace(/\D/g, '')) {
        const dadosCep = await buscarCep(cepLimpo);
        if (!dadosCep) return res.status(404).json({ erro: 'CEP não encontrado.' });
        Object.assign(dadosAtualizados, dadosCep);
      }
    }

    for (const campo of CAMPOS_EDITAVEIS) {
      if (body[campo] !== undefined) {
        dadosAtualizados[campo] = body[campo];
      }
    }

    const query = `
      UPDATE enderecos
      SET nome = $1, cep = $2, logradouro = $3, numero = $4, complemento = $5,
          bairro = $6, cidade = $7, estado = $8, atualizado_em = CURRENT_TIMESTAMP
      WHERE id = $9
      RETURNING *
    `;
    const valores = [
      dadosAtualizados.nome,
      dadosAtualizados.cep,
      dadosAtualizados.logradouro,
      dadosAtualizados.numero,
      dadosAtualizados.complemento,
      dadosAtualizados.bairro,
      dadosAtualizados.cidade,
      dadosAtualizados.estado,
      id,
    ];

    const result = await pool.query(query, valores);
    res.json(formatarEndereco(result.rows[0]));
  } catch (err) {
    console.error('Erro ao atualizar endereço:', err.message);
    res.status(502).json({ erro: 'Erro ao atualizar o endereço.' });
  }
});

// DELETE (DELETE /api/enderecos/1)
router.delete('/:id', async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM enderecos WHERE id = $1 RETURNING id', [Number(req.params.id)]);
    if (result.rows.length === 0) {
      return res.status(404).json({ erro: 'Endereço não encontrado.' });
    }
    res.status(204).send();
  } catch (err) {
    console.error('Erro ao deletar endereço:', err.message);
    res.status(500).json({ erro: 'Erro ao deletar endereço no banco de dados.' });
  }
});

module.exports = router;