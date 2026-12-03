// API REST compartilhada pelos dois sistemas. Não serve a interface.

// Importa o Express e o repositório responsável pelo controle das entregas.
const express = require("express");
const { criarRepositorio } = require("./entregas");

// Cria e configura a API, permitindo receber um repositório personalizado.
function criarApi(repositorio = criarRepositorio()) {
  const api = express();

  // Desativa o cabeçalho que identifica o Express.
  api.disable("x-powered-by");

  // Autoriza somente as origens locais das interfaces. CORS não é autenticação.
  const origens = new Set([
    "http://localhost:3001",
    "http://127.0.0.1:3001",
    "http://localhost:3002",
    "http://127.0.0.1:3002",
    ...(process.env.ORIGENS_PERMITIDAS || "")
      .split(",")
      .map((valor) => valor.trim())
      .filter(Boolean),
  ]);

  // Configura o CORS para controlar quais interfaces podem acessar a API.
  api.use((requisicao, resposta, proximo) => {
    const origem = requisicao.get("Origin");

    // Evita o armazenamento de respostas em cache.
    resposta.vary("Origin");
    resposta.set("Cache-Control", "no-store");

    // Bloqueia requisições provenientes de origens não autorizadas.
    if (origem && !origens.has(origem))
      return resposta.status(403).json({ mensagem: "Origem não autorizada." });

    // Permite o acesso da origem autorizada.
    if (origem) resposta.set("Access-Control-Allow-Origin", origem);

    // Define os métodos HTTP e cabeçalhos permitidos.
    resposta.set("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS");
    resposta.set("Access-Control-Allow-Headers", "Content-Type");

    // Responde às requisições de verificação do navegador (preflight).
    if (requisicao.method === "OPTIONS") return resposta.sendStatus(204);

    proximo();
  });

  // Permite receber e interpretar dados enviados no formato JSON.
  // O limite de 16 KB evita o recebimento de requisições muito grandes.
  api.use(express.json({ limit: "16kb" }));

  // Rotas conforme o contrato da lanchonete.

  // GET: retorna a lista de todas as entregas cadastradas.
  api.get("/entregas", (requisicao, resposta) =>
    resposta.json(repositorio.listar()),
  );

  // POST: cadastra uma nova entrega e retorna o status 201 (criado).
  api.post("/entregas", (requisicao, resposta) =>
    resposta.status(201).json(repositorio.solicitar(requisicao.body)),
  );

  // GET: consulta uma entrega específica utilizando seu ID.
  api.get("/entregas/:id", (requisicao, resposta) =>
    resposta.json(repositorio.consultar(requisicao.params.id)),
  );

  // PATCH: atualiza a situação de uma entrega existente.
  api.patch("/entregas/:id", (requisicao, resposta) =>
    resposta.json(repositorio.atualizar(requisicao.params.id, requisicao.body)),
  );

  // Impede o uso de métodos HTTP não permitidos na rota de listagem e cadastro.
  api.all("/entregas", (requisicao, resposta) =>
    resposta
      .set("Allow", "GET, POST, OPTIONS")
      .status(405)
      .json({ mensagem: "Método não permitido." }),
  );

  // Impede métodos não permitidos na consulta e atualização por ID.
  api.all("/entregas/:id", (requisicao, resposta) =>
    resposta
      .set("Allow", "GET, PATCH, OPTIONS")
      .status(405)
      .json({ mensagem: "Método não permitido." }),
  );

  // Retorna erro 404 quando uma rota solicitada não existe.
  api.use((requisicao, resposta) =>
    resposta.status(404).json({ mensagem: "Rota não encontrada." }),
  );

  // Padroniza os erros em JSON, inclusive quando o JSON recebido é inválido.
  api.use((erro, requisicao, resposta, proximo) => {
    // Encaminha o erro caso os cabeçalhos da resposta já tenham sido enviados.
    if (resposta.headersSent) return proximo(erro);

    // Define o código HTTP conforme o tipo de erro ocorrido.
    const codigo =
      erro.codigo || (erro.status === 400 || erro.status === 413 ? 400 : 500);

    // Retorna uma mensagem padronizada para o cliente.
    resposta.status(codigo).json({
      mensagem:
        codigo === 500
          ? "Erro interno do servidor."
          : erro.codigo
            ? erro.message
            : "JSON inválido ou muito grande.",
    });
  });

  // Retorna a API configurada para ser iniciada pelo servidor.
  return api;
}

// Exporta a função para utilização em outros arquivos.
module.exports = { criarApi };
