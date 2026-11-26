/**
 * ============================================================
 *  Config.gs — AS CONFIGURAÇÕES DO AGENTE
 * ============================================================
 * Este arquivo é o "painel de controle" do agente.
 * Tudo que você talvez queira mudar (horário, perfil, nomes de
 * etiquetas, modelo da IA) fica AQUI, num lugar só.
 *
 * IMPORTANTE: senhas e chaves NÃO ficam aqui.
 * Elas ficam guardadas nas "Propriedades do script"
 * (Configurações do projeto > Propriedades do script),
 * e são lidas pela função lerSegredos() no final deste arquivo.
 * Assim dá para mostrar o código na tela sem expor nada.
 */


// ------------------------------------------------------------
// 1) HORÁRIO DE TRABALHO
// ------------------------------------------------------------
// O gatilho acorda o agente a cada 30 minutos, o dia todo.
// Mas ele só trabalha de verdade dentro deste intervalo.
// Emails que chegam fora do horário NÃO se perdem: ficam
// esperando e são analisados na primeira execução do dia.
const FUSO_HORARIO = 'America/Sao_Paulo';
const HORA_INICIO  = 8;   // começa às 08:00
const HORA_FIM     = 20;  // para às 20:00 (20:00 em diante já não trabalha)

// Hora do resumo diário no Telegram.
// Obs.: o Google roda gatilhos diários "em algum momento dentro
// dessa hora" (ex.: entre 20:00 e 20:59), não no minuto exato.
const HORA_RESUMO  = 20;


// ------------------------------------------------------------
// 2) MEU PERFIL (a IA usa isto para dar a nota de 0 a 10)
// ------------------------------------------------------------
// Escreva como se estivesse explicando para um recrutador.
// Quanto mais claro, melhores as notas.
const PERFIL_CANDIDATO = `
- Busco ESTÁGIO em desenvolvimento de software: front-end, back-end, full stack ou dados.
- Curso: Análise e Desenvolvimento de Sistemas na FIAP (1º ano).
- Estudo: Java, Python, HTML, CSS, JavaScript, React e banco de dados relacional (SQL).
- Localização: aceito remoto, híbrido ou presencial em São Paulo (capital), Taubaté ou São José dos Campos.
- Vagas em São Paulo tendem a ser as mais prováveis para mim.
- Vagas de nível pleno ou sênior NÃO combinam comigo (nota baixa).
- Vagas presenciais fora das cidades acima NÃO combinam comigo (nota baixa).
`;

// A partir de qual nota a vaga ganha destaque no Telegram.
const NOTA_DESTAQUE = 7;

// Nota mínima para a vaga ser AVISADA no Telegram.
// Vagas abaixo disso vão só para a planilha (para não encher o celular
// de vaga ruim e você acabar ignorando as notificações).
const NOTA_MINIMA_AVISO = 5;


// ------------------------------------------------------------
// 3) ETIQUETAS DO GMAIL
// ------------------------------------------------------------
// A barra "/" cria uma etiqueta dentro de outra:
// "agente/processado" aparece como "processado" dentro de "agente".
const ETIQUETA_VAGAS      = 'Vagas Dev';
const ETIQUETA_PROCESSADO = 'agente/processado';


// Nome da aba da planilha onde as vagas são gravadas.
const NOME_ABA_VAGAS = 'Vagas';


// ------------------------------------------------------------
// 4) FILTRO DO GMAIL (o "porteiro" antes da IA)
// ------------------------------------------------------------
// A IA NÃO lê todos os seus emails. Primeiro, a própria busca do
// Gmail separa só os que TÊM CARA de vaga (por remetente ou assunto).
// Só esses vão para a IA, que dá a palavra final.
// Vantagens: privacidade (banco, faculdade etc. não saem do Gmail)
// e economia (menos chamadas à IA).
//
// Para incluir um site novo de vagas, basta adicionar na lista.
const REMETENTES_DE_VAGAS = [
  'linkedin.com',
  'gupy.io',
  'vagas.com.br',
  'indeed.com',
  'ciee.org.br',
  'nube.com.br',
  'catho.com.br',
  'infojobs.com.br',
  'glassdoor.com',
  'programathor.com.br'
];

const PALAVRAS_NO_ASSUNTO = [
  'vaga',
  'vagas',
  'estágio',
  'estagio',
  'oportunidade',
  '"processo seletivo"'
];

// Só olha emails dos últimos X dias (evita analisar a caixa inteira
// na primeira vez que o agente rodar).
const DIAS_PARA_TRAS = 7;


// ------------------------------------------------------------
// 5) LIMITES (para não estourar cotas do Google e da IA)
// ------------------------------------------------------------
const MAX_EMAILS_POR_EXECUCAO = 15;

// Quantos caracteres do corpo do email mandamos para a IA.
// Alertas do LinkedIn são longos (vários links enormes), então
// recebem um limite maior para não cortar vagas no meio.
const MAX_CARACTERES_CORPO          = 4000;
const MAX_CARACTERES_CORPO_LINKEDIN = 8000;


// ------------------------------------------------------------
// 6) INTELIGÊNCIA ARTIFICIAL (Gemini)
// ------------------------------------------------------------
// Nome do modelo. Se o Google lançar um novo, troque só esta linha.
// Confira os modelos disponíveis em: https://ai.google.dev/gemini-api/docs/models
const MODELO_GEMINI = 'gemini-3.5-flash-lite';

// Pausa entre uma chamada à IA e outra (em milissegundos).
// O plano gratuito limita quantas chamadas podem ser feitas por minuto.
const PAUSA_ENTRE_CHAMADAS_MS = 5000;


// ------------------------------------------------------------
// 7) SEGREDOS (lidos das Propriedades do script)
// ------------------------------------------------------------
// Nomes exatos que você deve cadastrar nas Propriedades do script:
const NOMES_DOS_SEGREDOS = [
  'GEMINI_API_KEY',      // chave do Google AI Studio
  'TELEGRAM_BOT_TOKEN',  // token que o @BotFather te deu
  'TELEGRAM_CHAT_ID',    // seu número de chat no Telegram
  'PLANILHA_ID'          // ID da planilha (está no link dela)
];

/**
 * Lê os segredos das Propriedades do script.
 * Se faltar algum, para tudo e diz exatamente qual falta,
 * em vez de dar um erro confuso lá na frente.
 *
 * Uso: const segredos = lerSegredos();
 *      segredos.GEMINI_API_KEY
 */
function lerSegredos() {
  const propriedades = PropertiesService.getScriptProperties();
  const segredos = {};
  const faltando = [];

  NOMES_DOS_SEGREDOS.forEach(function (nome) {
    const valor = propriedades.getProperty(nome);
    if (!valor) {
      faltando.push(nome);
    } else {
      segredos[nome] = valor.trim();
    }
  });

  if (faltando.length > 0) {
    throw new Error(
      'Faltam estas Propriedades do script: ' + faltando.join(', ') +
      '. Cadastre em Configurações do projeto > Propriedades do script.'
    );
  }

  return segredos;
}
