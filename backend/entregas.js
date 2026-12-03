// Regras de negócio e armazenamento exclusivo do Web Service.

// Cria o repositório responsável por armazenar e controlar as entregas.
function criarRepositorio() {
  // Array que armazena todas as entregas cadastradas.
  const entregas = [];

  // Contador responsável por gerar um ID único para cada entrega.
  let proximoId = 1;

  // Função responsável por gerar erros personalizados.
  // Recebe o código HTTP e a mensagem que será apresentada.
  function falhar(codigo, mensagem) {
    throw Object.assign(new Error(mensagem), { codigo });
  }

  // Busca uma entrega pelo seu ID.
  function consultar(id) {
    // Procura no array uma entrega cujo ID seja igual ao informado.
    // Number(id) garante que o identificador seja comparado como número.
    const entrega = entregas.find((item) => item.id === Number(id));

    // Caso a entrega não exista, retorna um erro 404 (não encontrada).
    if (!entrega) falhar(404, "Entrega não encontrada.");

    // Retorna os dados da entrega encontrada.
    return entrega;
  }

  // Cadastra uma nova solicitação de entrega.
  function solicitar(dados) {
    // Extrai os dados necessários para cadastrar a entrega.
    const { pedidoId, cliente, endereco } = dados || {};

    // Valida os dados recebidos antes de permitir o cadastro.
    if (
      // Verifica se o ID do pedido é um número inteiro seguro.
      !Number.isSafeInteger(pedidoId) ||
      // O ID do pedido precisa ser maior que zero.
      pedidoId < 1 ||
      // Impede IDs de pedidos maiores que o limite estabelecido.
      pedidoId > 999999999999 ||
      // Verifica se o nome do cliente é uma string.
      typeof cliente !== "string" ||
      // Impede que o nome do cliente esteja vazio.
      !cliente.trim() ||
      // Limita o nome do cliente a 120 caracteres.
      cliente.trim().length > 120 ||
      // Verifica se o endereço é uma string.
      typeof endereco !== "string" ||
      // Impede que o endereço esteja vazio.
      !endereco.trim() ||
      // Limita o endereço a 200 caracteres.
      endereco.trim().length > 200
    ) {
      // Retorna erro 400 quando os dados são inválidos.
      falhar(400, "Informe um pedido válido, cliente e endereço.");
    }

    // Verifica se já existe uma entrega cadastrada com o mesmo ID de pedido.
    // O método some() retorna true quando encontra uma correspondência.
    if (entregas.some((item) => item.pedidoId === pedidoId))
      // Retorna erro 409 quando o pedido já está cadastrado.
      falhar(409, "Pedido já cadastrado.");

    // Cria o objeto que representa a nova entrega.
    const entrega = {
      // Gera um ID exclusivo e incrementa o contador para o próximo cadastro.
      id: proximoId++,

      // Armazena o identificador do pedido recebido.
      pedidoId,

      // Armazena o nome do cliente sem espaços desnecessários nas extremidades.
      cliente: cliente.trim(),

      // Armazena o endereço sem espaços desnecessários nas extremidades.
      endereco: endereco.trim(),

      // Define a situação inicial de toda nova entrega.
      situacao: "aguardando_coleta",
    };

    // Adiciona a nova entrega ao array de armazenamento.
    entregas.push(entrega);

    // Retorna uma cópia do objeto para evitar alterações externas no original.
    return { ...entrega };
  }

  // Atualiza a situação de uma entrega existente.
  function atualizar(id, dados) {
    // Verifica se os dados foram enviados corretamente.
    if (
      // Impede o recebimento de dados vazios ou inexistentes.
      !dados ||
      // Permite somente uma propriedade no objeto recebido.
      Object.keys(dados).length !== 1 ||
      // Aceita somente as situações permitidas para atualização.
      !["em_transporte", "entregue"].includes(dados.situacao)
    )
      // Retorna erro 400 caso os dados ou a situação sejam inválidos.
      falhar(400, "Situação inválida.");

    // Localiza a entrega que será atualizada.
    const entrega = consultar(id);

    // Define qual é a próxima situação permitida.
    // Cada situação possui somente uma transição possível.
    const proxima = {
      // Uma entrega aguardando coleta pode passar para em transporte.
      aguardando_coleta: "em_transporte",

      // Uma entrega em transporte pode passar para entregue.
      em_transporte: "entregue",
    }[entrega.situacao];

    // Verifica se a nova situação respeita a sequência permitida.
    if (dados.situacao !== proxima)
      // Retorna erro 409 quando a transição não é permitida.
      falhar(409, "Transição de situação não permitida.");

    // Atualiza a situação da entrega.
    entrega.situacao = proxima;

    // Retorna uma cópia da entrega atualizada.
    return { ...entrega };
  }

  // Disponibiliza as operações do repositório para outras partes do sistema.
  return {
    // Permite cadastrar uma nova solicitação de entrega.
    solicitar,

    // Permite atualizar a situação de uma entrega.
    atualizar,

    // Lista todas as entregas cadastradas.
    // O map() cria uma cópia de cada objeto antes de retornar os dados.
    listar: () => entregas.map((item) => ({ ...item })),

    // Consulta uma entrega específica pelo ID.
    // Também retorna uma cópia para proteger os dados originais.
    consultar: (id) => ({ ...consultar(id) }),
  };
}

// Exporta a função para que outros arquivos do Web Service possam utilizá-la.
module.exports = { criarRepositorio };
