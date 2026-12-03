const { test } = require('node:test');
const assert = require('node:assert/strict');
let criarApi;
try { ({ criarApi } = require('../backend/web-service')); } catch (erro) { if (erro.code !== 'MODULE_NOT_FOUND' || !erro.message.includes("'express'")) throw erro; }
test('Integração HTTP real do contrato e CORS', { skip: !criarApi && 'Express ainda não instalado' }, async () => {
  const servidor = criarApi().listen(0, '127.0.0.1');
  try {
    await new Promise((resolver, rejeitar) => { servidor.once('listening', resolver); servidor.once('error', rejeitar); });
    const base = `http://127.0.0.1:${servidor.address().port}`;
    const chamar = (rota, metodo = 'GET', dados) => fetch(base + rota, { method: metodo, headers: { Origin: 'http://localhost:3001', 'Content-Type': 'application/json' }, body: dados === undefined ? undefined : JSON.stringify(dados) });
    const pedido = { pedidoId: 101, cliente: 'Cliente teste', endereco: 'Rua fictícia' };
    const preflight = await chamar('/entregas', 'OPTIONS'); assert.equal(preflight.status, 204); assert.equal(preflight.headers.get('access-control-allow-origin'), 'http://localhost:3001');
    assert.deepEqual(await (await chamar('/entregas')).json(), []);
    const criada = await chamar('/entregas', 'POST', pedido); assert.equal(criada.status, 201); assert.equal((await criada.json()).id, 1);
    assert.equal((await chamar('/entregas', 'POST', pedido)).status, 409);
    assert.equal((await chamar('/entregas', 'POST', {})).status, 400);
    assert.equal((await chamar('/entregas/9')).status, 404);
    assert.equal((await chamar('/entregas/1', 'PATCH', {situacao:'entregue'})).status, 409);
    assert.equal((await chamar('/entregas/1', 'PATCH', {situacao:'em_transporte'})).status, 200);
    assert.equal((await chamar('/entregas/1', 'PATCH', {situacao:'entregue'})).status, 200);
    assert.equal((await (await chamar('/entregas/1')).json()).situacao, 'entregue');
    assert.equal((await chamar('/entregas/1','DELETE')).status,405);
  } finally { await new Promise(resolver => servidor.close(resolver)); }
});
