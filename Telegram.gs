/**
 * ============================================================
 *  Telegram.gs — A "VOZ" DO AGENTE
 * ============================================================
 * É por aqui que o agente te avisa, no celular, pelo Telegram.
 *
 * Funções:
 *   - enviarTelegram()        -> envia um texto qualquer
 *   - montarMensagemVagas()   -> monta o aviso das vagas novas
 *   - montarMensagemResumo()  -> monta o resumo do dia
 *
 * Regra importante: enviarTelegram() NUNCA lança erro.
 * Se o Telegram estiver fora do ar, o agente só registra no log e
 * continua (a planilha já foi preenchida antes).
 */

// O Telegram aceita no máximo 4096 caracteres por mensagem.
// Usamos 4000 para ter folga.
const LIMITE_MENSAGEM_TELEGRAM = 4000;


/**
 * Envia um texto (em HTML simples) para o seu chat no Telegram.
 * Mensagens grandes são divididas em partes automaticamente.
 * Devolve true se deu tudo certo, false se algo falhou.
 */
function enviarTelegram(textoHtml) {
  try {
    const segredos = lerSegredos();
    const url = 'https://api.telegram.org/bot' + segredos.TELEGRAM_BOT_TOKEN + '/sendMessage';
    const partes = dividirMensagem(textoHtml);
    let tudoCerto = true;

    partes.forEach(function (parte) {
      const resposta = UrlFetchApp.fetch(url, {
        method: 'post',
        contentType: 'application/json',
        payload: JSON.stringify({
          chat_id: segredos.TELEGRAM_CHAT_ID,
          text: parte,
          parse_mode: 'HTML',
          disable_web_page_preview: true // sem "prévia" gigante de cada link
        }),
        muteHttpExceptions: true
      });

      if (resposta.getResponseCode() !== 200) {
        tudoCerto = false;
        // Atenção: NÃO registramos a URL, porque ela contém o token do bot.
        console.log('Telegram falhou (' + resposta.getResponseCode() + '): ' +
                    resposta.getContentText().substring(0, 300));
      }
    });

    return tudoCerto;
  } catch (erro) {
    console.log('Telegram falhou: ' + erro.message);
    return false;
  }
}


/**
 * Monta a mensagem com as vagas novas, da maior nota para a menor.
 * Vagas com nota >= NOTA_DESTAQUE ganham uma estrela.
 *
 * Exemplo do resultado no celular:
 *   🔎 3 vagas novas
 *
 *   ⭐ 9/10 — Estágio Desenvolvimento Front-end
 *   Empresa X · estágio · híbrido · São Paulo
 *   Pede React e JS, nível estágio em SP.
 *   Abrir vaga
 */
function montarMensagemVagas(vagas) {
  const ordenadas = vagas.slice().sort(function (a, b) { return b.nota - a.nota; });

  const titulo = '🔎 <b>' + ordenadas.length + (ordenadas.length === 1 ? ' vaga nova' : ' vagas novas') + '</b>';
  const blocos = ordenadas.map(formatarVaga);

  return titulo + '\n\n' + blocos.join('\n\n');
}


/**
 * Monta o resumo do dia.
 *   emailsLidos -> quantos emails a IA analisou hoje
 *   vagasDeHoje -> vagas gravadas hoje (vêm da planilha)
 *   erros       -> quantos emails deram erro hoje
 */
function montarMensagemResumo(emailsLidos, vagasDeHoje, erros) {
  // Só entram no "top 3" vagas com nota boa o suficiente para avisar.
  const top3 = vagasDeHoje
    .filter(function (v) { return v.nota >= NOTA_MINIMA_AVISO; })
    .sort(function (a, b) { return b.nota - a.nota; })
    .slice(0, 3);

  let texto = '📊 <b>Resumo do dia</b>\n\n' +
              '📬 Emails analisados: <b>' + emailsLidos + '</b>\n' +
              '💼 Vagas encontradas: <b>' + vagasDeHoje.length + '</b>';

  if (erros > 0) {
    texto += '\n⚠️ Erros: <b>' + erros + '</b> (veja "Execuções" no Apps Script)';
  } else {
    texto += '\n✅ Nenhum erro';
  }

  if (top3.length > 0) {
    texto += '\n\n🏆 <b>As 3 melhores</b>\n\n' + top3.map(formatarVaga).join('\n\n');
  } else {
    texto += vagasDeHoje.length > 0
      ? '\n\nNenhuma vaga com nota ' + NOTA_MINIMA_AVISO + ' ou mais hoje (estão todas na planilha).'
      : '\n\nNenhuma vaga nova hoje.';
  }

  return texto;
}


// ------------------------------------------------------------
// AJUDANTES
// ------------------------------------------------------------

/** Transforma uma vaga em um bloquinho de texto para o Telegram. */
function formatarVaga(vaga) {
  const estrela = vaga.nota >= NOTA_DESTAQUE ? '⭐ ' : '';

  const detalhes = [vaga.empresa, vaga.nivel, vaga.modalidade, vaga.cidade]
    .filter(function (d) { return d && d !== 'não informado'; })
    .map(escaparHtml)
    .join(' · ');

  let bloco = estrela + '<b>' + vaga.nota + '/10</b> — ' + escaparHtml(vaga.cargo);
  if (detalhes)    bloco += '\n' + detalhes;
  if (vaga.motivo) bloco += '\n<i>' + escaparHtml(vaga.motivo) + '</i>';

  // Só aceitamos links que começam com http (segurança).
  if (/^https?:\/\//i.test(vaga.link)) {
    bloco += '\n<a href="' + escaparHtml(vaga.link) + '">Abrir vaga</a>';
  }

  return bloco;
}

/**
 * No modo HTML, o Telegram entende <, > e & como comandos.
 * Se o nome da vaga tiver "C&A" ou "<Dev>", a mensagem quebraria.
 * Esta função troca esses caracteres pelos "códigos" seguros.
 */
function escaparHtml(texto) {
  return String(texto || '')
    .replace(/&/g, '&amp;')   // o & tem que ser o primeiro!
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Divide um texto longo em partes de até LIMITE_MENSAGEM_TELEGRAM,
 * sempre cortando entre blocos de vagas (linha em branco), para não
 * quebrar uma tag HTML no meio.
 */
function dividirMensagem(texto) {
  if (texto.length <= LIMITE_MENSAGEM_TELEGRAM) return [texto];

  const partes = [];
  let atual = '';

  texto.split('\n\n').forEach(function (bloco) {
    const candidato = atual ? atual + '\n\n' + bloco : bloco;
    if (candidato.length > LIMITE_MENSAGEM_TELEGRAM && atual) {
      partes.push(atual);
      atual = bloco;
    } else {
      atual = candidato;
    }
  });
  if (atual) partes.push(atual);

  return partes;
}
