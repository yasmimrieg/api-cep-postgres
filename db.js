const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'cep_db',     // confirme se esse é o nome exato do banco no pgAdmin
  password: 'senai',   // coloque a senha do seu PostgreSQL
  port: 5432,
});

module.exports = pool;