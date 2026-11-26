const API = '/api/enderecos';

const form = document.getElementById('form-endereco');
const campos = {
  nome: document.getElementById('nome'),
  cep: document.getElementById('cep'),
  numero: document.getElementById('numero'),
  complemento: document.getElementById('complemento'),
};
const btnSalvar = document.getElementById('btn-salvar');
const btnCancelar = document.getElementById('btn-cancelar');
const mensagem = document.getElementById('mensagem');
const lista = document.getElementById('lista');

let editandoId = null;

// Máscara simples: 00000-000
campos.cep.addEventListener('input', () => {
  let v = campos.cep.value.replace(/\D/g, '').slice(0, 8);
  if (v.length > 5) v = v.slice(0, 5) + '-' + v.slice(5);
  campos.cep.value = v;
});

function mostrarMensagem(texto, erro = false) {
  mensagem.textContent = texto;
  mensagem.className = erro ? 'erro' : '';
}

// Evita injeção de HTML ao montar a tabela
function esc(valor) {
  const div = document.createElement('div');
  div.textContent = valor ?? '';
  return div.innerHTML;
}

// READ
async function carregar() {
  const resposta = await fetch(API);
  const enderecos = await resposta.json();

  if (enderecos.length === 0) {
    lista.innerHTML = '<tr><td colspan="6">Nenhum endereço cadastrado.</td></tr>';
    return;
  }

  lista.innerHTML = enderecos.map((e) => `
    <tr>
      <td>${e.id}</td>
      <td>${esc(e.nome)}</td>
      <td>${esc(e.cep)}</td>
      <td>${esc(e.logradouro)}${e.numero ? ', ' + esc(e.numero) : ''}${e.complemento ? ' - ' + esc(e.complemento) : ''}<br><small>${esc(e.bairro)}</small></td>
      <td>${esc(e.cidade)}/${esc(e.estado)}</td>
      <td>
        <button onclick="editar(${e.id})">Editar</button>
        <button onclick="excluir(${e.id})">Excluir</button>
      </td>
    </tr>
  `).join('');
}

// CREATE / UPDATE
form.addEventListener('submit', async (ev) => {
  ev.preventDefault();

  const body = {
    nome: campos.nome.value,
    cep: campos.cep.value,
    numero: campos.numero.value,
    complemento: campos.complemento.value,
  };

  const url = editandoId ? `${API}/${editandoId}` : API;
  const method = editandoId ? 'PUT' : 'POST';

  mostrarMensagem('Salvando...');
  const resposta = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const dados = await resposta.json();

  if (!resposta.ok) {
    mostrarMensagem(dados.erro, true);
    return;
  }

  mostrarMensagem(editandoId ? 'Endereço atualizado!' : 'Endereço cadastrado!');
  limparFormulario();
  carregar();
});

// Preenche o formulário para edição
async function editar(id) {
  const resposta = await fetch(`${API}/${id}`);
  const e = await resposta.json();

  campos.nome.value = e.nome || '';
  campos.cep.value = e.cep || '';
  campos.numero.value = e.numero || '';
  campos.complemento.value = e.complemento || '';

  editandoId = id;
  btnSalvar.textContent = 'Salvar alterações';
  btnCancelar.style.display = 'inline-block';
  mostrarMensagem(`Editando endereço #${id}`);
}

// DELETE
async function excluir(id) {
  if (!confirm(`Excluir o endereço #${id}?`)) return;

  const resposta = await fetch(`${API}/${id}`, { method: 'DELETE' });
  if (resposta.status === 204) {
    mostrarMensagem('Endereço excluído.');
    if (editandoId === id) limparFormulario();
    carregar();
  } else {
    const dados = await resposta.json();
    mostrarMensagem(dados.erro, true);
  }
}

function limparFormulario() {
  form.reset();
  editandoId = null;
  btnSalvar.textContent = 'Cadastrar';
  btnCancelar.style.display = 'none';
}

btnCancelar.addEventListener('click', () => {
  limparFormulario();
  mostrarMensagem('');
});

carregar();
