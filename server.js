const express = require('express');
const path = require('path');
const cepRoutes = require('./routes/cep');
const enderecosRoutes = require('./routes/enderecos');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Arquivos estáticos (index.html, script.js)
app.use(express.static(path.join(__dirname, 'public')));

// Rotas da API
app.use('/api/cep', cepRoutes);
app.use('/api/enderecos', enderecosRoutes);

// Rota não encontrada
app.use('/api', (req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada' });
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
