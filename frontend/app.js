// Elementos da interface e estado temporário da seleção (não é um banco de dados).
const formulario = document.querySelector("#formEntrega");
const campoId = document.querySelector("#entregaId");
const campoSituacao = document.querySelector("#situacao");
const listaEntregas = document.querySelector("#listaEntregas");
const mensagem = document.querySelector("#mensagem");
const resultado = document.querySelector("#resultado");
const botaoConsultar = document.querySelector("#consultar");
const botaoAtualizar = document.querySelector("#atualizar");
const botaoColetar = document.querySelector("#coletar");
const botaoConcluir = document.querySelector("#concluir");

// Traduz as situações recebidas da API para textos exibidos na interface.
const situacoes = {
  aguardando_coleta: "Aguardando coleta",
  em_transporte: "Em transporte",
  entregue: "Entregue",
};

let selecionada = null;
let ocupado = false;

// Exibe na interface o endereço utilizado para acessar a API.
document.querySelector("#enderecoApi").textContent = URL_API;

// Exibe mensagens de sucesso ou erro para o usuário.
function mostrarMensagem(texto, erro = false) {
  mensagem.textContent = texto;
  mensagem.className = erro ? "erro" : "sucesso";
}

// Controla os botões conforme a situação da entrega e o estado das requisições.
function atualizarBotoes() {
  botaoConsultar.disabled = ocupado;
  botaoAtualizar.disabled = ocupado;
  campoId.disabled = ocupado;
  botaoColetar.disabled =
    ocupado || selecionada?.situacao !== "aguardando_coleta";
  botaoConcluir.disabled = ocupado || selecionada?.situacao !== "em_transporte";
  listaEntregas
    .querySelectorAll("button")
    .forEach((botao) => (botao.disabled = ocupado));
}

// Seleciona uma entrega e atualiza os campos e destaques da interface.
function selecionar(entrega) {
  selecionada = entrega;
  if (entrega) campoId.value = entrega.id;
  campoSituacao.value = entrega
    ? situacoes[entrega.situacao]
    : "Selecione uma entrega";

  // Destaca visualmente a linha correspondente à entrega selecionada.
  listaEntregas
    .querySelectorAll("tr")
    .forEach((linha) =>
      linha.classList.toggle(
        "selecionada",
        !!entrega && linha.dataset.id === String(entrega.id),
      ),
    );

  atualizarBotoes();
}

// Realiza requisições HTTP para o Web Service com limite de tempo e tratamento de erros.
async function requisitar(metodo, rota, dados) {
  const url = URL_API.replace(/\/$/, "") + rota;
  const controlador = new AbortController();

  // Cancela a requisição caso ultrapasse 8 segundos.
  const limite = setTimeout(() => controlador.abort(), 8000);

  resultado.textContent = `${metodo} ${url}\nAguardando resposta...`;

  try {
    const opcoes = {
      method: metodo,
      signal: controlador.signal,
      cache: "no-store",
    };

    // Envia os dados no formato JSON quando necessário.
    if (dados !== undefined) {
      opcoes.headers = { "Content-Type": "application/json" };
      opcoes.body = JSON.stringify(dados);
    }

    const resposta = await fetch(url, opcoes);
    const texto = await resposta.text();

    // Exibe os detalhes da comunicação HTTP para facilitar os testes.
    resultado.textContent = `${metodo} ${url}\nHTTP ${resposta.status}\n${texto}`;

    let json;

    // Converte a resposta recebida para JSON.
    try {
      json = JSON.parse(texto);
    } catch {
      throw new Error("Resposta da API não é JSON válido.");
    }

    if (!resposta.ok)
      throw new Error(json?.mensagem || `Falha HTTP ${resposta.status}.`);

    return json;
  } catch (erro) {
    // Identifica problemas de conexão ou tempo limite excedido.
    if (erro.name === "AbortError" || erro instanceof TypeError) {
      const texto =
        erro.name === "AbortError"
          ? "Tempo de resposta excedido."
          : "Não foi possível conectar ao Web Service. Confira IP, porta e rede.";

      resultado.textContent = `${metodo} ${url}\n${texto}`;
      throw new Error(texto);
    }

    throw erro;
  } finally {
    // Limpa o temporizador independentemente do resultado da requisição.
    clearTimeout(limite);
  }
}

// Valida os dados recebidos da API antes de utilizá-los na interface.
function entregaValida(entrega) {
  return (
    entrega &&
    Number.isSafeInteger(entrega.id) &&
    entrega.id > 0 &&
    Number.isSafeInteger(entrega.pedidoId) &&
    typeof entrega.cliente === "string" &&
    typeof entrega.endereco === "string" &&
    Object.hasOwn(situacoes, entrega.situacao)
  );
}

// Monta a tabela de entregas utilizando os dados recebidos do Web Service.
function renderizarLista(entregas) {
  // Verifica se a resposta possui o formato esperado.
  if (!Array.isArray(entregas) || !entregas.every(entregaValida))
    throw new Error("Resposta fora do contrato da API.");

  listaEntregas.replaceChildren();

  // Exibe uma mensagem quando não existem entregas cadastradas.
  if (!entregas.length) {
    const celula = listaEntregas.insertRow().insertCell();
    celula.colSpan = 5;
    celula.textContent = "Nenhuma entrega recebida.";
  }

  // Percorre as entregas e cria uma linha para cada registro.
  for (const entrega of entregas) {
    const linha = listaEntregas.insertRow();
    linha.dataset.id = entrega.id;

    // Cria um botão para selecionar a entrega pelo ID.
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "id-botao";
    botao.textContent = entrega.id;
    botao.setAttribute("aria-label", `Selecionar entrega ${entrega.id}`);
    botao.addEventListener("click", () => selecionar(entrega));
    linha.insertCell().append(botao);

    // Adiciona os dados principais da entrega na tabela.
    for (const valor of [entrega.pedidoId, entrega.cliente, entrega.endereco])
      linha.insertCell().textContent = valor;

    // Cria um indicador visual para a situação atual da entrega.
    const selo = document.createElement("span");
    selo.className = `situacao ${entrega.situacao}`;
    selo.textContent = situacoes[entrega.situacao];
    linha.insertCell().append(selo);
  }

  // Mantém a seleção anterior, caso a entrega ainda exista na lista.
  selecionar(
    entregas.find((entrega) => entrega.id === selecionada?.id) || null,
  );
}

// Centraliza a execução das ações, impedindo cliques simultâneos e tratando erros.
async function executar(acao) {
  if (ocupado) return;

  ocupado = true;
  atualizarBotoes();

  try {
    await acao();
  } catch (erro) {
    selecionar(null);
    mostrarMensagem(erro.message, true);
  } finally {
    // Libera os controles após o término da operação.
    ocupado = false;
    atualizarBotoes();
  }
}

// Consulta a API e atualiza a tabela com todas as entregas.
function consultarLista() {
  return executar(async () => {
    renderizarLista(await requisitar("GET", "/entregas"));
    mostrarMensagem("Lista atualizada com sucesso.");
  });
}

// Trata o envio do formulário para consultar uma entrega pelo ID.
formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();

  const id = Number(campoId.value);

  // Verifica se o ID informado é um número inteiro positivo.
  if (!Number.isSafeInteger(id) || id < 1)
    return mostrarMensagem("Informe um ID válido.", true);

  executar(async () => {
    const entrega = await requisitar("GET", `/entregas/${id}`);

    if (!entregaValida(entrega)) throw new Error("Resposta fora do contrato.");

    selecionar(entrega);
    mostrarMensagem(`Entrega #${id} consultada.`);
  });
});

// Remove a seleção quando o usuário altera manualmente o ID.
campoId.addEventListener("input", () => selecionar(null));

// Atualiza a situação da entrega selecionada.
// O servidor é responsável por validar a sequência de situações.
function alterarSituacao(situacao) {
  if (!selecionada) return;

  const id = selecionada.id;

  executar(async () => {
    // Envia a nova situação para a API utilizando o método PATCH.
    const entrega = await requisitar("PATCH", `/entregas/${id}`, { situacao });

    if (!entregaValida(entrega))
      throw new Error("Resposta fora do contrato. Consulte novamente.");

    selecionar(entrega);

    // Guarda a resposta da atualização antes de consultar a lista novamente.
    const respostaPatch = resultado.textContent;
    const confirmacao = `Entrega #${id}: ${situacoes[entrega.situacao]}.`;

    try {
      // Atualiza a tabela para apresentar os dados mais recentes.
      renderizarLista(await requisitar("GET", "/entregas"));
      mostrarMensagem(confirmacao);
    } catch (erro) {
      mostrarMensagem(
        confirmacao + " Lista não atualizada: " + erro.message,
        true,
      );
    }

    // Mantém no painel os detalhes da atualização e da consulta.
    resultado.textContent = respostaPatch + "\n\n" + resultado.textContent;
  });
}

// Associa os botões às respectivas operações da API.
botaoAtualizar.addEventListener("click", consultarLista);
botaoColetar.addEventListener("click", () => alterarSituacao("em_transporte"));
botaoConcluir.addEventListener("click", () => alterarSituacao("entregue"));

// Realiza a primeira consulta para carregar as entregas do Web Service.
consultarLista();
