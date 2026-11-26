/**
 * ============================================================
 *  Testes.gs — TESTAR CADA PEÇA ANTES DE LIGAR O AGENTE
 * ============================================================
 * Rode estas funções UMA POR UMA, nesta ordem, e veja o resultado em
 * "Registro de execução" (aparece embaixo do editor).
 *
 *   1. testarBuscaGmail()       -> o que o agente vai ler?
 *   2. testarIA()               -> a IA entende um email de vaga?
 *   3. testarIAComEmailReal()   -> e com um email seu de verdade?
 *   4. testarPlanilha()         -> grava na planilha?
 *   5. testarTelegram()         -> chega no celular?
 *   6. testarResumo()           -> como fica o resumo do dia?
 *
 * NENHUM teste coloca etiqueta no seu Gmail.
 * Só depois de tudo funcionar, rode instalarGatilho() (em Main.gs).
 */


/** 1. Mostra a busca do Gmail e os emails que ela encontra. Não chama a IA. */
function testarBuscaGmail() {
  console.log('Cole esta busca na barra do Gmail para conferir:\n' + montarBuscaGmail());

  const emails = buscarEmailsNovos();
  emails.forEach(function (email, i) {
    console.log((i + 1) + '. ' + email.assunto +
                '\n   De: ' + email.remetente +
                '\n   Tamanho do texto enviado à IA: ' + email.corpo.length + ' caracteres');
  });
}


/** 2. Manda um email FALSO (estilo alerta do LinkedIn, com 3 vagas) para a IA. */
function testarIA() {
  const emailFalso = {
    conversa:  null,
    assunto:   'Novas vagas para "Estágio desenvolvedor" em São Paulo',
    remetente: 'Alertas de vagas do LinkedIn <jobalerts-noreply@linkedin.com>',
    data:      new Date(),
    corpo: [
      'Suas vagas recomendadas',
      '',
      'Estágio em Desenvolvimento Front-end',
      'TechNova Soluções',
      'São Paulo, SP (Híbrido)',
      'Procuramos estudante de ADS/Computação com conhecimento em React, HTML, CSS e JavaScript.',
      'https://www.linkedin.com/comm/jobs/view/1111111111',
      '',
      'Estagiário(a) de Dados',
      'Banco Horizonte',
      'São José dos Campos, SP (Presencial)',
      'Python e SQL. Cursando a partir do 1º ano.',
      'https://www.linkedin.com/comm/jobs/view/2222222222',
      '',
      'Desenvolvedor Java Sênior',
      'MegaCorp',
      'Curitiba, PR (Presencial)',
      'Mínimo 8 anos de experiência com Java, Spring e microsserviços.',
      'https://www.linkedin.com/comm/jobs/view/3333333333'
    ].join('\n')
  };

  const resultado = analisarEmailComIA(emailFalso);
  console.log(JSON.stringify(resultado, null, 2));

  // O que esperar: ehVaga = true, 3 vagas, notas altas nas duas primeiras
  // e nota baixa na sênior de Curitiba. Os links devem estar idênticos aos acima.
}


/**
 * 3. Pega o PRIMEIRO email real que a busca encontrar e manda para a IA.
 *    Serve para ver se as vagas de um alerta de verdade cabem no limite
 *    de caracteres e se os links vêm certos. Não coloca etiqueta.
 */
function testarIAComEmailReal() {
  const emails = buscarEmailsNovos();
  if (emails.length === 0) {
    console.log('A busca não encontrou nenhum email. Rode testarBuscaGmail() primeiro.');
    return;
  }

  const email = emails[0];
  console.log('Analisando: ' + email.assunto + ' (' + email.corpo.length + ' caracteres)');
  console.log(JSON.stringify(analisarEmailComIA(email), null, 2));
  console.log('Confira: a quantidade de vagas bate com o email? Abra 2 ou 3 links e veja se funcionam.');
}


/** 4. Grava uma vaga de teste na planilha. Apague a linha depois. */
function testarPlanilha() {
  const vagaTeste = {
    empresa: '[TESTE] Empresa Exemplo',
    cargo: '[TESTE] Estágio em Desenvolvimento',
    nivel: 'estágio',
    modalidade: 'híbrido',
    cidade: 'São Paulo',
    link: 'https://exemplo.com/vaga-teste-' + new Date().getTime(), // link único a cada teste
    resumo: 'Vaga fictícia para testar a planilha.',
    nota: 8,
    motivo: 'Apenas um teste.'
  };

  const gravadas = gravarVagas([vagaTeste], { assunto: '[TESTE] Email de exemplo' });
  console.log(gravadas.length === 1
    ? 'Linha de teste gravada! Abra a planilha, aba "' + NOME_ABA_VAGAS + '".'
    : 'Nada foi gravado. Veja as mensagens acima.');
}


/** 5. Manda uma mensagem de exemplo no Telegram. */
function testarTelegram() {
  const vagasFalsas = [
    { empresa: 'C&A Tecnologia', cargo: 'Estágio Front-end <React>', nivel: 'estágio',
      modalidade: 'híbrido', cidade: 'São Paulo', link: 'https://exemplo.com/1',
      nota: 9, motivo: 'Estágio com React em SP, igual ao seu perfil.' },
    { empresa: 'Empresa Média', cargo: 'Desenvolvedor Júnior Python', nivel: 'júnior',
      modalidade: 'remoto', cidade: '', link: 'https://exemplo.com/2',
      nota: 6, motivo: 'Usa Python, mas pede júnior, não estágio.' }
  ];
  // Os caracteres "&" e "<React>" estão aí de propósito: testam o escape do HTML.

  const ok = enviarTelegram('🧪 <b>Teste do agente</b>\n\n' + montarMensagemVagas(vagasFalsas));
  console.log(ok ? 'Mensagem enviada! Olhe o Telegram.' : 'Falhou. Veja o erro acima.');
}


/**
 * 6. Mostra como fica o resumo do dia, com os dados reais de hoje.
 *    Diferente de enviarResumoDiario(), NÃO registra o envio,
 *    então o resumo de verdade das 20h continua saindo normalmente.
 */
function testarResumo() {
  const ok = enviarTelegram('🧪 <b>Teste</b>\n\n' + montarMensagemResumo(lerContadorDeHoje('EMAILS_LIDOS'), lerVagasDeHoje(), lerContadorDeHoje('ERROS')));
  console.log(ok ? 'Resumo de teste enviado!' : 'Falhou. Veja o erro acima.');
}
