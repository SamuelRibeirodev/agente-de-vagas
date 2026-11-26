/**
 * ============================================================
 *  Main.gs — A "RECEITA" DO AGENTE
 * ============================================================
 * Este é o arquivo que junta todas as peças. Leia a função
 * executarAgente() de cima para baixo: ela é o passo a passo do
 * agente, escrito quase em português.
 *
 *   GATILHO  ->  LÊ (Gmail)  ->  IA DECIDE  ->  AGE (etiqueta + planilha)  ->  AVISA (Telegram)
 *
 * Funções que você vai usar:
 *   - instalarGatilho()     -> rode UMA vez para ligar o agente
 *   - desligarAgente()      -> remove os gatilhos (desliga tudo)
 *   - executarAgente()      -> o gatilho chama a cada 30 min (pode rodar na mão também)
 *   - enviarResumoDiario()  -> o gatilho chama uma vez por dia
 */


/**
 * O TRABALHO PRINCIPAL. Roda a cada 30 minutos.
 */
function executarAgente() {
  // 1. Está no horário de trabalho? Se não, vai embora.
  if (!estaNoHorarioDeTrabalho()) {
    console.log('Fora do horário de trabalho (' + HORA_INICIO + 'h às ' + HORA_FIM + 'h). Nada a fazer.');
    return;
  }

  // 2. Garante que não existem duas cópias do agente rodando ao mesmo tempo
  //    (ex.: você rodou na mão bem na hora em que o gatilho disparou).
  const trava = LockService.getScriptLock();
  if (!trava.tryLock(1000)) {
    console.log('Outra execução já está em andamento. Saindo.');
    return;
  }

  try {
    // 3. LÊ: busca os emails novos com cara de vaga.
    const emails = buscarEmailsNovos();
    if (emails.length === 0) {
      console.log('Nenhum email novo. Até a próxima!');
      return;
    }

    const vagasParaAvisar = [];

    // 4. Para cada email: IA decide -> agente age.
    for (let i = 0; i < emails.length; i++) {
      const email = emails[i];

      try {
        // 4a. IA DECIDE: é vaga? quais? qual a nota?
        const resultado = analisarEmailComIA(email);

        // 4b. AGE: se for vaga, grava na planilha e etiqueta no Gmail.
        if (resultado.ehVaga) {
          const vagasNovas = gravarVagas(resultado.vagas, email);
          marcarComoVaga(email.conversa);

          vagasNovas.forEach(function (vaga) {
            if (vaga.nota >= NOTA_MINIMA_AVISO) vagasParaAvisar.push(vaga);
          });
        }

        // 4c. Marca como processado (vaga ou não) -> nunca mais será analisado.
        marcarComoProcessado(email.conversa);
        somarContador('EMAILS_LIDOS');
        console.log('OK: "' + email.assunto + '" -> ' +
                    (resultado.ehVaga ? resultado.vagas.length + ' vaga(s)' : 'não é vaga'));

      } catch (erro) {
        // Deu errado? NÃO marca como processado: tenta de novo na próxima execução.
        console.log('ERRO no email "' + email.assunto + '": ' + erro.message);
        somarContador('ERROS');

        // Se a IA disse "limite atingido", não adianta insistir agora.
        if (erro.message.indexOf('429') !== -1) {
          console.log('Limite da IA atingido. Paramos por aqui nesta execução.');
          break;
        }
      }

      // Pausa entre emails para respeitar o limite de chamadas da IA.
      if (i < emails.length - 1) {
        Utilities.sleep(PAUSA_ENTRE_CHAMADAS_MS);
      }
    }

    // 5. AVISA: manda as vagas boas no Telegram, tudo numa mensagem só.
    if (vagasParaAvisar.length > 0) {
      enviarTelegram(montarMensagemVagas(vagasParaAvisar));
    }

  } finally {
    trava.releaseLock();
  }
}


/**
 * RESUMO DO DIA. O gatilho diário chama esta função.
 * Manda no máximo UM resumo por dia, mesmo se for chamada mais vezes.
 *
 * Ele também é o "sinal de vida" do agente: se o resumo chegou,
 * o agente está ligado. Se não chegou até as 21h, algo está errado.
 */
function enviarResumoDiario() {
  const propriedades = PropertiesService.getScriptProperties();
  const hoje = dataDeHoje();

  if (propriedades.getProperty('ULTIMO_RESUMO') === hoje) {
    console.log('O resumo de hoje já foi enviado.');
    return;
  }

  const mensagem = montarMensagemResumo(
    lerContadorDeHoje('EMAILS_LIDOS'),
    lerVagasDeHoje(),
    lerContadorDeHoje('ERROS')
  );

  // Só registra "enviado" se o Telegram confirmou. Se falhou,
  // dá para rodar esta função de novo na mão.
  if (enviarTelegram(mensagem)) {
    propriedades.setProperty('ULTIMO_RESUMO', hoje);
    console.log('Resumo do dia enviado.');
  }
}


// ------------------------------------------------------------
// LIGAR E DESLIGAR O AGENTE
// ------------------------------------------------------------

/**
 * RODE UMA VEZ para ligar o agente.
 * Remove os gatilhos antigos (para não duplicar) e cria dois:
 *   - executarAgente      a cada 30 minutos
 *   - enviarResumoDiario  todo dia, entre HORA_RESUMO:00 e HORA_RESUMO:59
 */
function instalarGatilho() {
  desligarAgente();

  ScriptApp.newTrigger('executarAgente')
    .timeBased()
    .everyMinutes(30)
    .create();

  ScriptApp.newTrigger('enviarResumoDiario')
    .timeBased()
    .everyDays(1)
    .atHour(HORA_RESUMO)
    .inTimezone(FUSO_HORARIO)
    .create();

  console.log('Agente ligado! Gatilhos criados: a cada 30 min + resumo diário às ' + HORA_RESUMO + 'h.');

  if (Session.getScriptTimeZone() !== FUSO_HORARIO) {
    console.log('ATENÇÃO: o fuso do projeto é ' + Session.getScriptTimeZone() +
                '. Troque para ' + FUSO_HORARIO + ' em Configurações do projeto.');
  }
}

/** Remove os gatilhos do agente (desliga tudo). */
function desligarAgente() {
  const nossasFuncoes = ['executarAgente', 'enviarResumoDiario'];
  let removidos = 0;

  ScriptApp.getProjectTriggers().forEach(function (gatilho) {
    if (nossasFuncoes.indexOf(gatilho.getHandlerFunction()) !== -1) {
      ScriptApp.deleteTrigger(gatilho);
      removidos++;
    }
  });

  console.log('Gatilhos removidos: ' + removidos);
}


// ------------------------------------------------------------
// AJUDANTES
// ------------------------------------------------------------

/** true se agora (em São Paulo) está entre HORA_INICIO e HORA_FIM. */
function estaNoHorarioDeTrabalho() {
  const hora = Number(Utilities.formatDate(new Date(), FUSO_HORARIO, 'H'));
  return hora >= HORA_INICIO && hora < HORA_FIM;
}

/** Data de hoje em São Paulo, no formato 2026-11-26. */
function dataDeHoje() {
  return Utilities.formatDate(new Date(), FUSO_HORARIO, 'yyyy-MM-dd');
}

/**
 * CONTADORES DO DIA (para o resumo).
 * Ficam guardados nas Propriedades do script e zeram sozinhos quando o dia muda.
 *   'EMAILS_LIDOS' -> emails que a IA analisou com sucesso
 *   'ERROS'        -> emails que deram erro (serão tentados de novo)
 */
function somarContador(nome) {
  PropertiesService.getScriptProperties().setProperties({
    [nome + '_DATA']: dataDeHoje(),
    [nome + '_QTD']:  String(lerContadorDeHoje(nome) + 1)
  });
}

function lerContadorDeHoje(nome) {
  const propriedades = PropertiesService.getScriptProperties();
  if (propriedades.getProperty(nome + '_DATA') !== dataDeHoje()) {
    return 0; // o contador é de outro dia: conta como zero
  }
  return Number(propriedades.getProperty(nome + '_QTD')) || 0;
}
