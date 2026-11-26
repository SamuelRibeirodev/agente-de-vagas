/**
 * ============================================================
 *  Planilha.gs — A "MEMÓRIA" DO AGENTE
 * ============================================================
 * Toda vaga encontrada vira uma linha na Google Planilha.
 * A planilha é o histórico oficial: dá para filtrar, ordenar
 * por nota e marcar em quais você já se candidatou.
 *
 * Funções:
 *   - gravarVagas()       -> adiciona as vagas novas (ignora repetidas)
 *   - lerVagasDeHoje()    -> usada pelo resumo diário
 *   - abrirAbaDeVagas()   -> abre a aba e cria o cabeçalho se precisar
 */

// Ordem das colunas da planilha.
const CABECALHO = [
  'Data', 'Empresa', 'Cargo', 'Nível', 'Modalidade',
  'Cidade', 'Nota', 'Motivo', 'Link', 'Assunto do email',
  'Status'  // preenchida por você, à mão: "candidatei", "descartei"...
];

// Posição (começando em 0) das colunas que o código precisa ler de volta.
const COLUNA_DATA = 0;
const COLUNA_NOTA = 6;
const COLUNA_LINK = 8;


/**
 * Abre a aba de vagas. Se ela não existir, cria.
 * Se estiver vazia, escreve o cabeçalho em negrito e "congela" a
 * primeira linha (ela fica parada quando você rola a planilha).
 */
function abrirAbaDeVagas() {
  const segredos = lerSegredos();
  const planilha = SpreadsheetApp.openById(segredos.PLANILHA_ID);

  let aba = planilha.getSheetByName(NOME_ABA_VAGAS);
  if (!aba) {
    aba = planilha.insertSheet(NOME_ABA_VAGAS);
  }

  if (aba.getLastRow() === 0) {
    aba.appendRow(CABECALHO);
    aba.getRange(1, 1, 1, CABECALHO.length).setFontWeight('bold');
    aba.setFrozenRows(1);
  }

  return aba;
}


/**
 * Grava as vagas de um email na planilha.
 * Vagas cujo link JÁ está na planilha são ignoradas (o LinkedIn
 * costuma repetir a mesma vaga em alertas de dias diferentes).
 *
 * Devolve só as vagas NOVAS, para o Telegram não avisar repetido.
 */
function gravarVagas(vagas, email) {
  const aba = abrirAbaDeVagas();
  const linksJaGravados = lerLinksGravados(aba);
  const agora = new Date();

  const vagasNovas = vagas.filter(function (vaga) {
    // Sem link não dá para saber se é repetida: grava assim mesmo.
    if (!vaga.link) return true;
    if (linksJaGravados[vaga.link]) return false;
    linksJaGravados[vaga.link] = true; // evita repetida dentro do mesmo email
    return true;
  });

  if (vagasNovas.length === 0) {
    console.log('Nenhuma vaga nova (todas já estavam na planilha).');
    return [];
  }

  const linhas = vagasNovas.map(function (vaga) {
    return [
      agora,
      protegerTexto(vaga.empresa),
      protegerTexto(vaga.cargo),
      vaga.nivel,
      vaga.modalidade,
      protegerTexto(vaga.cidade),
      vaga.nota,
      protegerTexto(vaga.motivo),
      protegerTexto(vaga.link),
      protegerTexto(email.assunto),
      ''  // Status: começa vazio
    ];
  });

  // Grava todas as linhas de uma vez (muito mais rápido que uma por uma).
  const primeiraLinhaLivre = aba.getLastRow() + 1;
  aba.getRange(primeiraLinhaLivre, 1, linhas.length, CABECALHO.length).setValues(linhas);
  aba.getRange(primeiraLinhaLivre, 1, linhas.length, 1).setNumberFormat('dd/MM/yyyy HH:mm');

  console.log('Vagas gravadas na planilha: ' + linhas.length);
  return vagasNovas;
}


/**
 * Lê as vagas gravadas HOJE (fuso de São Paulo).
 * Devolve uma lista no mesmo formato das vagas da IA (só os campos
 * que o resumo usa).
 */
function lerVagasDeHoje() {
  const aba = abrirAbaDeVagas();
  if (aba.getLastRow() < 2) return []; // só tem cabeçalho

  const hoje = Utilities.formatDate(new Date(), FUSO_HORARIO, 'yyyy-MM-dd');
  const dados = aba.getRange(2, 1, aba.getLastRow() - 1, CABECALHO.length).getValues();

  return dados
    .filter(function (linha) {
      const data = linha[COLUNA_DATA];
      return data instanceof Date &&
             Utilities.formatDate(data, FUSO_HORARIO, 'yyyy-MM-dd') === hoje;
    })
    .map(function (linha) {
      return {
        empresa:    linha[1],
        cargo:      linha[2],
        nivel:      linha[3],
        modalidade: linha[4],
        cidade:     linha[5],
        nota:       Number(linha[COLUNA_NOTA]),
        motivo:     linha[7],
        link:       linha[COLUNA_LINK]
      };
    });
}


// ------------------------------------------------------------
// AJUDANTES
// ------------------------------------------------------------

/** Devolve um "dicionário" com todos os links já gravados. */
function lerLinksGravados(aba) {
  const links = {};
  if (aba.getLastRow() < 2) return links;

  aba.getRange(2, COLUNA_LINK + 1, aba.getLastRow() - 1, 1)
    .getValues()
    .forEach(function (linha) {
      if (linha[0]) links[linha[0]] = true;
    });
  return links;
}

/**
 * Segurança: se um texto vindo do email começar com "=", "+", "-" ou "@",
 * a planilha acharia que é uma FÓRMULA e tentaria executá-la.
 * Colocar um apóstrofo na frente faz ela tratar como texto puro.
 */
function protegerTexto(texto) {
  const t = String(texto || '');
  return /^[=+\-@]/.test(t) ? "'" + t : t;
}
