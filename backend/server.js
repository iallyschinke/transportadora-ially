// Importação dos módulos.
const express = require("express");
const path = require("node:path");
const { criarApi } = require("./web-service");

// Configuração das portas e localização do frontend.
const PORTA_INTERFACE = 3002;
const PORTA_API = 3000;
const pastaFrontend = path.join(__dirname, "..", "frontend");

// Configuração da interface web.
const interfaceWeb = express();

interfaceWeb.disable("x-powered-by");
interfaceWeb.use(express.static(pastaFrontend));

// Envia a página personalizada de acordo com o erro HTTP.
function enviarPaginaErro(resposta, codigo) {
  resposta
    .status(codigo)
    .sendFile(path.join(pastaFrontend, `${codigo}.html`), (erro) => {
      if (erro && !resposta.headersSent) {
        resposta.status(codigo).type("text/plain").send(`Erro ${codigo}`);
      } else if (erro) {
        resposta.destroy();
      }
    });
}

// Tratamento de páginas não encontradas.
interfaceWeb.use((requisicao, resposta) => {
  enviarPaginaErro(resposta, 404);
});

// Tratamento de erros internos da interface.
interfaceWeb.use((erro, requisicao, resposta, proximo) => {
  if (resposta.headersSent) {
    return proximo(erro);
  }

  const codigo = [400, 403, 404, 405].includes(erro.status) ? erro.status : 500;

  console.error("Erro na interface:", erro.message);

  enviarPaginaErro(resposta, codigo);
});

// Inicialização da interface da transportadora.
const servidorInterface = interfaceWeb.listen(
  PORTA_INTERFACE,
  "127.0.0.1",
  () => console.log("Transportadora: http://localhost:" + PORTA_INTERFACE),
);

// Inicialização do Web Service com acesso pela rede local.
const servidorApi = criarApi().listen(PORTA_API, "0.0.0.0", () =>
  console.log("Web Service na porta " + PORTA_API),
);

// Tratamento de falhas dos servidores.
for (const servidor of [servidorInterface, servidorApi]) {
  servidor.on("error", (erro) => {
    console.error("Falha ao iniciar:", erro.message);
    process.exit(1);
  });
}
