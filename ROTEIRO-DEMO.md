# 🎤 Roteiro da demonstração (5 minutos)

Objetivo: seu amigo sair entendendo **o que é um agente** e **onde isso ajudaria a imobiliária dele**. Não é para ele entender código.

---

## Antes de chamar ele (preparação, 10 min)

- [ ] Faça a demonstração **entre 8h e 20h** (fora disso o agente não trabalha, de propósito).
- [ ] Rode `desligarAgente` antes, para o gatilho não processar o email de teste antes da hora.
- [ ] De outro email seu, mande para o seu Gmail um **email de vaga fictício**, com assunto tipo `Vaga de Estágio em Desenvolvimento - São Paulo` e 2 ou 3 linhas descrevendo a vaga, com um link qualquer.
- [ ] Deixe abertas 4 abas, nesta ordem:
  1. **Gmail** (caixa de entrada, com o email fictício visível)
  2. **Apps Script**, no arquivo `Main`, com `executarAgente` selecionado
  3. **A planilha**, na aba Vagas
  4. **Telegram** (no celular, em cima da mesa, ou no Telegram Web)
- [ ] ⚠️ **Não abra** a engrenagem de Configurações do projeto na frente dele: lá estão as chaves.
- [ ] Depois da demonstração, rode `instalarGatilho` para religar.

---

## 0:00 – 1:00 · A ideia (sem tela)

> "Sabe aquele funcionário bom, que você não precisa ficar mandando? Um agente de IA é isso, só que é um programa. Ele tem cinco hábitos:"

Fale contando nos dedos:

1. **Acorda sozinho.** De meia em meia hora, ninguém precisa lembrar.
2. **Lê.** Abre a caixa de email e separa o que interessa.
3. **Decide.** Essa é a parte da inteligência artificial: ela lê o email como uma pessoa leria e responde "isso é uma vaga? é boa para mim?".
4. **Age.** Organiza: etiqueta o email e anota numa planilha.
5. **Avisa.** Manda mensagem no celular só do que importa.

> "O meu cuida de vagas de emprego. Mas guarda esses cinco passos, porque no final eu vou te mostrar que eles servem igualzinho para a imobiliária."

---

## 1:00 – 3:00 · Funcionando, ao vivo

**Aba 1: Gmail.**
> "Olha esse email que acabou de chegar. É uma vaga. Normalmente eu teria que abrir, ler, ver se combina comigo, anotar... Isso todo dia, com dezenas de emails."

**Aba 2: Apps Script.** Clique em **Executar**.
> "Esse é o agente. Ele acorda sozinho a cada meia hora, mas vou apertar o botão para você não esperar."

Enquanto roda (uns 10 segundos), aponte o registro aparecendo embaixo:
> "Olha ele contando o que está fazendo: achou o email, mandou para a IA, a IA disse que é vaga..."

**Aba 3: Planilha.**
> "Apareceu aqui sozinho: a empresa, o cargo, se é remoto, a cidade. E olha essa coluna: **nota 8 de 10, e o motivo**. A IA comparou a vaga com o meu perfil, que eu escrevi uma vez só, em português normal."

**Celular: Telegram.**
> "E o aviso chegou no celular. Só vaga com nota boa me avisa. As ruins ficam só na planilha, para não encher o saco."

**Volte na aba 1: Gmail.** Atualize a página.
> "E o email ganhou uma etiqueta. Ficou organizado, e o agente sabe que já leu esse, então não vai ler de novo."

---

## 3:00 – 4:30 · E na imobiliária?

> "Agora troca 'vaga de emprego' por qualquer coisa que chega por email na imobiliária. Os cinco passos são os mesmos, só muda o que a IA procura."

**1. Leads que chegam dos portais e do site** *(o mais forte, comece por ele)*
> "Chega um interessado num apartamento. O agente lê na hora e anota nome, telefone, qual imóvel, se é compra ou aluguel, se parece urgente. Dá uma nota: 'esse quer visitar esta semana, nota 9'. E avisa o corretor no celular na hora. Quem responde primeiro geralmente fecha. Hoje, quanto tempo um lead espera até alguém ver?"

*(Faça essa pergunta e deixe ele responder. É aí que ele se convence.)*

**2. Pedidos de manutenção dos inquilinos**
> "'Tá vazando água no teto' e 'a maçaneta tá frouxa' chegam do mesmo jeito, no mesmo email. O agente separa: vazamento é urgente e avisa já; maçaneta vai para a lista da semana."

**3. Documentos de locação**
> "O candidato a inquilino manda documentos por email. O agente confere o que chegou e o que falta, e anota na planilha: 'falta comprovante de renda'. Ninguém precisa abrir anexo por anexo para saber em que pé está."

---

## 4:30 – 5:00 · Fechamento

> "Isso custou zero real e roda no Google, mesmo com o meu computador desligado. O que dá trabalho não é a tecnologia: é **decidir exatamente o que você quer que ele separe e avise**. Se você me disser qual desses três te dói mais, a gente monta a versão da imobiliária."

---

## Perguntas que vão aparecer (respostas prontas)

**"E se a IA errar?"**
> "Ela erra às vezes, como um estagiário erraria. Por isso ela não decide nada sozinha que seja importante: ela **separa e avisa**, e quem decide é você. E tudo fica anotado na planilha, então dá para conferir. Começa só avisando; se depois de um mês estiver acertando bem, aí a gente pensa em dar mais tarefa para ela."

**"Ela responde o cliente sozinha?"**
> "Poderia, mas eu não recomendo começar assim. Uma resposta errada para um cliente custa caro. Primeiro ela avisa o corretor; responder é um segundo passo, com regras bem claras."

**"Quanto custa?"**
> "Para testar, nada. Para usar com dados de cliente de verdade, o certo é usar o plano pago da IA, que é barato para esse volume. É coisa de alguns reais por mês, mas eu confirmo o valor certinho antes."

**"Ela lê todos os meus emails?"**
> "Não. Antes da IA tem um filtro simples: só passam emails de certos remetentes ou com certas palavras no assunto. O resto nem chega nela."

**"Precisa de programador para manter?"**
> "Para montar, sim. Depois, para ajustar (trocar o horário, a nota mínima, quem recebe o aviso), basta mudar uma linha escrita em português no topo de um arquivo."

---

## Notas só para você (não fale na demonstração)

- **Dados de clientes = plano pago do Gemini.** No plano gratuito, o Google pode usar o conteúdo enviado para melhorar os produtos dele. Para os seus emails de vaga, tudo bem. Para nome, telefone e documentos de clientes da imobiliária, não: isso esbarra na LGPD. Na versão dele, use o plano pago (que não usa os dados para treinar) e confira os termos atuais antes.
- **Documentos (exemplo 3) é o mais difícil.** Ler anexo (PDF, foto de RG) é bem mais complexo que ler texto de email. Se ele escolher esse, avise que vem depois dos outros dois.
- **Leads (exemplo 1) é o melhor primeiro projeto.** É quase igual ao seu agente: troca o perfil por "o que é um bom lead", troca os campos da planilha e troca o filtro de remetentes pelos portais que ele usa. Uma ressalva: o aviso deveria ir para o **corretor responsável**, não só para o dono. Isso muda o Telegram (um chat_id por corretor ou um grupo).
- **Não prometa prazo nem valor na hora.** Diga "vou montar uma versão de teste com os emails de uma semana sua" e meça antes.
