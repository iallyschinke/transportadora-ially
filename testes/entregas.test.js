const { test } = require('node:test');
const assert = require('node:assert/strict');
const { criarRepositorio } = require('../backend/entregas');
const pedido = { pedidoId: 101, cliente: ' Cliente fictício ', endereco: ' Rua Central, 150 ' };
test('Cria entrega com ID, situação inicial e campos normalizados', () => {
  const repo = criarRepositorio();
  assert.deepEqual(repo.solicitar(pedido), { id: 1, pedidoId: 101, cliente: 'Cliente fictício', endereco: 'Rua Central, 150', situacao: 'aguardando_coleta' });
  assert.equal(repo.solicitar({ ...pedido, pedidoId: 102 }).id, 2);
  assert.equal(repo.listar().length, 2);
});
test('Rejeita dados inválidos e duplicidade', () => {
  const repo = criarRepositorio();
  for (const dados of [null, {}, {...pedido, pedidoId: '101'}, {...pedido, cliente: ' '}, {...pedido, endereco: 'x'.repeat(201)}, {...pedido, pedidoId: 1000000000000}]) assert.throws(() => repo.solicitar(dados), { codigo: 400 });
  repo.solicitar(pedido); assert.throws(() => repo.solicitar(pedido), { codigo: 409 });
});
test('Consulta por ID e valida o fluxo de entrega', () => {
  const repo = criarRepositorio(); repo.solicitar(pedido);
  assert.throws(() => repo.consultar(99), { codigo: 404 });
  assert.throws(() => repo.atualizar(1, { situacao: 'entregue' }), { codigo: 409 });
  assert.throws(() => repo.atualizar(1, { situacao: 'cancelada' }), { codigo: 400 });
  assert.equal(repo.atualizar(1, { situacao: 'em_transporte' }).situacao, 'em_transporte');
  assert.equal(repo.atualizar(1, { situacao: 'entregue' }).situacao, 'entregue');
  assert.throws(() => repo.atualizar(1, { situacao: 'em_transporte' }), { codigo: 409 });
  assert.equal(repo.consultar(1).situacao, 'entregue');
});
test('Reinício e isolamento do array', () => {
  const repo = criarRepositorio(); repo.solicitar(pedido); repo.listar()[0].situacao = 'entregue';
  assert.equal(repo.consultar(1).situacao, 'aguardando_coleta');
  assert.deepEqual(criarRepositorio().listar(), []);
});
