// Remove tudo que não for número e valida 8 dígitos
function normalizarCep(cep) {
  const limpo = String(cep || '').replace(/\D/g, '');
  return /^\d{8}$/.test(limpo) ? limpo : null;
}

// Consulta o ViaCEP. Retorna o endereço ou null se o CEP não existir.
// Lança erro se o serviço falhar.
async function buscarCep(cep) {
  const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
  if (!resposta.ok) throw new Error('Falha ao consultar o serviço de CEP.');

  const dados = await resposta.json();
  if (dados.erro) return null;

  return {
    cep: dados.cep,
    logradouro: dados.logradouro,
    complemento: dados.complemento,
    bairro: dados.bairro,
    cidade: dados.localidade,
    estado: dados.uf,
    ibge: dados.ibge,
    ddd: dados.ddd,
  };
}

module.exports = { normalizarCep, buscarCep };
