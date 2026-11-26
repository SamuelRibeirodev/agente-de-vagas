/**
 * ============================================================
 *  Gmail.gs — OS "OLHOS E MÃOS" DO AGENTE NO GMAIL
 * ============================================================
 * Este arquivo faz duas coisas:
 *   1. LER: busca os emails novos que têm cara de vaga e prepara
 *      um resumo de cada um (assunto, remetente, trecho do texto)
 *      para entregar à IA.
 *   2. AGIR: coloca etiquetas nos emails ("Vagas Dev" e
 *      "agente/processado").
 *
 * Ele NÃO decide nada. Quem decide se é vaga é a IA (IA.gs).
 *
 * Observação: o Gmail agrupa emails em "conversas" (threads).
 * Etiquetas são colocadas na conversa inteira. Por isso trabalhamos
 * com conversas e analisamos sempre a mensagem MAIS RECENTE de cada uma.
 */


/**
 * Monta o texto da busca do Gmail, igualzinho ao que você digitaria
 * na barra de pesquisa. Exemplo do resultado:
 *
 *   (from:(linkedin.com OR gupy.io) OR subject:(vaga OR estágio))
 *   newer_than:7d -label:agente-processado -in:spam -in:trash
 *
 * Dica: rode testarBuscaGmail() (em Testes.gs) para ver a busca
 * gerada e colar na barra do Gmail para conferir.
 */
function montarBuscaGmail() {
  const remetentes = REMETENTES_DE_VAGAS.join(' OR ');
  const palavras   = PALAVRAS_NO_ASSUNTO.join(' OR ');

  // Na busca do Gmail, a barra "/" e os espaços do nome da etiqueta
  // viram hífen: "agente/processado" -> "agente-processado".
  const etiquetaNaBusca = ETIQUETA_PROCESSADO.replace(/[\/\s]/g, '-');

  return '(from:(' + remetentes + ') OR subject:(' + palavras + '))' +
         ' newer_than:' + DIAS_PARA_TRAS + 'd' +
         ' -label:' + etiquetaNaBusca +
         ' -in:spam -in:trash';
}


/**
 * Busca os emails que ainda não foram analisados.
 * Devolve uma lista de objetos, um por conversa, assim:
 *   {
 *     conversa:  (a conversa do Gmail, usada depois para pôr etiquetas),
 *     assunto:   'Estágio em Desenvolvimento - Empresa X',
 *     remetente: 'Gupy <noreply@gupy.io>',
 *     data:      (data do email),
 *     corpo:     'texto do email, já cortado no tamanho máximo'
 *   }
 */
function buscarEmailsNovos() {
  const busca = montarBuscaGmail();
  const conversas = GmailApp.search(busca, 0, MAX_EMAILS_POR_EXECUCAO);
  const etiquetaProcessado = obterOuCriarEtiqueta(ETIQUETA_PROCESSADO);

  const emails = [];

  conversas.forEach(function (conversa) {
    // Segurança extra: se a conversa já tem a etiqueta "processado",
    // pula. (Garante que nada é analisado duas vezes, mesmo que a
    // busca acima falhe por algum detalhe do Gmail.)
    if (conversaTemEtiqueta(conversa, etiquetaProcessado)) {
      return;
    }

    const mensagens = conversa.getMessages();
    const ultima = mensagens[mensagens.length - 1];
    const remetente = ultima.getFrom();

    emails.push({
      conversa:  conversa,
      assunto:   ultima.getSubject(),
      remetente: remetente,
      data:      ultima.getDate(),
      corpo:     prepararCorpo(ultima.getPlainBody(), remetente)
    });
  });

  console.log('Busca no Gmail: ' + busca);
  console.log('Emails novos encontrados: ' + emails.length);
  return emails;
}


/**
 * Limpa e corta o texto do email antes de mandar para a IA.
 * Mandar menos texto = mais rápido, mais barato e menos chance de erro.
 */
function prepararCorpo(texto, remetente) {
  let limpo = texto || '';

  // Links do LinkedIn vêm com um "rabo" enorme de rastreamento:
  //   https://www.linkedin.com/comm/jobs/view/123456?trackingId=...&refId=...
  // Tudo depois do "?" é só rastreamento. Cortamos esse pedaço:
  //   https://www.linkedin.com/comm/jobs/view/123456
  // O link continua funcionando e cabem muito mais vagas no limite.
  limpo = limpo.replace(/(https?:\/\/[^\s?]*linkedin\.com[^\s?]*)\?\S*/g, '$1');

  // Junta espaços e linhas em branco repetidos.
  limpo = limpo.replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n');

  // Corta no tamanho máximo (LinkedIn tem limite maior).
  const ehLinkedIn = remetente.toLowerCase().indexOf('linkedin.com') !== -1;
  const limite = ehLinkedIn ? MAX_CARACTERES_CORPO_LINKEDIN : MAX_CARACTERES_CORPO;

  return limpo.trim().substring(0, limite);
}


// ------------------------------------------------------------
// ETIQUETAS
// ------------------------------------------------------------

/** Coloca a etiqueta "Vagas Dev" na conversa. */
function marcarComoVaga(conversa) {
  conversa.addLabel(obterOuCriarEtiqueta(ETIQUETA_VAGAS));
}

/** Coloca a etiqueta "agente/processado" na conversa (nunca mais será analisada). */
function marcarComoProcessado(conversa) {
  conversa.addLabel(obterOuCriarEtiqueta(ETIQUETA_PROCESSADO));
}

/**
 * Pega a etiqueta pelo nome. Se ela ainda não existe no Gmail, cria.
 * Para nomes com "/" (ex.: "agente/processado"), cria primeiro a
 * etiqueta "mãe" ("agente") para a estrutura ficar certinha.
 */
function obterOuCriarEtiqueta(nome) {
  const existente = GmailApp.getUserLabelByName(nome);
  if (existente) {
    return existente;
  }

  if (nome.indexOf('/') !== -1) {
    const nomeMae = nome.substring(0, nome.lastIndexOf('/'));
    obterOuCriarEtiqueta(nomeMae);
  }

  console.log('Criando etiqueta no Gmail: ' + nome);
  return GmailApp.createLabel(nome);
}

/** Diz se a conversa já tem determinada etiqueta. */
function conversaTemEtiqueta(conversa, etiqueta) {
  const nomeProcurado = etiqueta.getName();
  return conversa.getLabels().some(function (e) {
    return e.getName() === nomeProcurado;
  });
}
