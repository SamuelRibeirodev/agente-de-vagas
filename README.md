# 🤖 Agente de Vagas

Um agente que lê os emails de vaga que chegam no seu Gmail, pede para uma IA (Gemini) analisar cada um e:

- coloca a etiqueta **Vagas Dev** no Gmail;
- grava cada vaga numa **Google Planilha** (com nota de 0 a 10 de quanto combina com você);
- te avisa no **Telegram** das vagas boas;
- manda um **resumo do dia** às 20h.

Tudo roda de graça, na nuvem do Google, mesmo com o computador desligado.

```
[Gatilho a cada 30 min]
        │
        ▼
  Gmail: busca emails com cara de vaga (ainda não analisados)
        │
        ▼
  IA (Gemini): "é vaga? quais? qual a nota?"
        │
        ├──► Planilha: 1 linha por vaga
        ├──► Gmail: etiquetas "Vagas Dev" e "agente/processado"
        └──► Telegram: aviso das vagas com nota ≥ 5

[Gatilho diário, 20h] ──► Telegram: resumo do dia
```

---

## Sumário

1. [Criar o projeto e colar os arquivos](#1-criar-o-projeto-e-colar-os-arquivos)
2. [Ajustar o fuso horário](#2-ajustar-o-fuso-horário)
3. [Gerar a chave do Gemini](#3-gerar-a-chave-do-gemini)
4. [Criar o bot do Telegram e descobrir seu chat_id](#4-criar-o-bot-do-telegram-e-descobrir-seu-chat_id)
5. [Criar a planilha e pegar o ID](#5-criar-a-planilha-e-pegar-o-id)
6. [Cadastrar tudo nas Propriedades do script](#6-cadastrar-tudo-nas-propriedades-do-script)
7. [Rodar os testes e autorizar as permissões](#7-rodar-os-testes-e-autorizar-as-permissões)
8. [Ligar o agente](#8-ligar-o-agente)
9. [Ativar os alertas de vaga por email](#9-ativar-os-alertas-de-vaga-por-email)
10. [Personalizar](#10-personalizar)
11. [Problemas comuns](#11-problemas-comuns)
12. [Privacidade: leia antes de ligar](#12-privacidade-leia-antes-de-ligar)

---

## 1. Criar o projeto e colar os arquivos

1. Acesse **https://script.google.com** com a conta Google do Gmail que vai receber as vagas.
2. Clique em **Novo projeto**.
3. No topo, clique em **Projeto sem título** e renomeie para `Agente de Vagas`.
4. Já existe um arquivo `Código.gs`. Renomeie para `Config` (clique nos 3 pontinhos ao lado do nome → **Renomear**). Digite só `Config`: o Apps Script acrescenta o `.gs` sozinho e **mostra** `Config.gs` na lista. Isso é o certo, não tente tirar.
5. Apague o conteúdo dele e cole o conteúdo de `Config.gs`.
6. Para cada um dos outros arquivos, clique no **+** ao lado de "Arquivos" → **Script**, dê o nome (sem `.gs`) e cole o conteúdo:
   - `Main`
   - `Gmail`
   - `IA`
   - `Planilha`
   - `Telegram`
   - `Testes`
7. Clique no ícone de **disquete** (ou `Ctrl + S`) para salvar.

> A ordem dos arquivos não importa: no Apps Script, todos os arquivos "enxergam" uns aos outros.

## 2. Ajustar o fuso horário

O agente usa o horário de São Paulo para saber quando trabalhar.

1. No menu da esquerda, clique na **engrenagem** (⚙️ Configurações do projeto).
2. Em **Fuso horário**, escolha **(GMT-03:00) Horário de Brasília – São Paulo** (`America/Sao_Paulo`).

## 3. Gerar a chave do Gemini

A "chave de API" é a senha que permite ao seu código usar a IA do Google.

1. Acesse **https://aistudio.google.com** com sua conta Google.
2. Clique em **Get API key** (ou "Criar chave de API").
3. Crie a chave (se pedir, deixe ele criar um projeto novo) e **copie**.
4. Guarde num lugar seguro por enquanto. Ela vai para as Propriedades do script no passo 6.

**Confira o nome do modelo:** ainda no AI Studio, veja a lista de modelos disponíveis no plano gratuito. O código usa `gemini-3.5-flash-lite` (constante `MODELO_GEMINI` em `Config.gs`). Se esse nome não aparecer para você, troque pelo modelo **Flash-Lite** ou **Flash** mais recente da lista.

> ⚠️ Nunca cole a chave no código nem mande para ninguém. Quem tiver a chave usa a IA em seu nome.

## 4. Criar o bot do Telegram e descobrir seu chat_id

### 4.1 Criar o bot

1. No Telegram, procure **@BotFather** (tem o selo azul de verificado).
2. Mande `/newbot`.
3. Ele pede um **nome** (ex.: `Meu Agente de Vagas`) e um **usuário** que termine em `bot` (ex.: `meu_agente_vagas_bot`).
4. Ele responde com um **token**, parecido com `123456789:AAH...`. **Copie.** Esse é o `TELEGRAM_BOT_TOKEN`.

### 4.2 Descobrir seu chat_id

O chat_id é o "número" da sua conversa com o bot. O bot só consegue mandar mensagem para quem falou com ele antes.

1. Abra a conversa com o seu bot novo (o BotFather manda o link) e envie qualquer mensagem, tipo `oi`.
2. No navegador, abra este endereço, trocando `SEU_TOKEN` pelo token do passo anterior:
   ```
   https://api.telegram.org/botSEU_TOKEN/getUpdates
   ```
3. Vai aparecer um texto cheio de chaves. Procure algo como:
   ```
   "chat":{"id":987654321, ...
   ```
4. Esse número (`987654321`) é o seu `TELEGRAM_CHAT_ID`.

> Se aparecer só `{"ok":true,"result":[]}`, mande outra mensagem para o bot e recarregue a página.
>
> ⚠️ Esse endereço contém o token do bot. Não faça este passo com a tela compartilhada.

## 5. Criar a planilha e pegar o ID

1. Acesse **https://sheets.new** para criar uma planilha nova. Dê um nome, ex.: `Vagas - Agente`.
2. Olhe o endereço na barra do navegador:
   ```
   https://docs.google.com/spreadsheets/d/1AbCdEfGh...XyZ/edit#gid=0
   ```
3. O **ID** é o trecho entre `/d/` e `/edit`: `1AbCdEfGh...XyZ`. Copie.

Não precisa criar colunas: o agente cria a aba **Vagas** e o cabeçalho sozinho.

## 6. Cadastrar tudo nas Propriedades do script

As "Propriedades do script" são um cofre do projeto: guardam as chaves **fora do código**. Assim você pode mostrar o código para qualquer pessoa sem expor nada.

1. No Apps Script, clique na **engrenagem** (⚙️ Configurações do projeto).
2. Role até **Propriedades do script** → **Adicionar propriedade do script**.
3. Cadastre estas 4, com os nomes **exatamente** assim:

| Propriedade | Valor |
|---|---|
| `GEMINI_API_KEY` | a chave do passo 3 |
| `TELEGRAM_BOT_TOKEN` | o token do passo 4.1 |
| `TELEGRAM_CHAT_ID` | o número do passo 4.2 |
| `PLANILHA_ID` | o ID do passo 5 |

4. Clique em **Salvar propriedades do script**.

> Se faltar alguma, o agente avisa no registro qual é.
>
> Com o tempo vão aparecer outras propriedades sozinhas (`ULTIMO_RESUMO`, `EMAILS_LIDOS_DATA`, `EMAILS_LIDOS_QTD`, `ERROS_DATA`, `ERROS_QTD`). É o agente guardando os contadores do dia. Não apague.

## 7. Rodar os testes e autorizar as permissões

Teste cada peça separadamente antes de ligar o agente.

1. Abra o arquivo **Testes**.
2. Na **barra logo acima do código** (a mesma dos botões de desfazer ↶ e salvar 💾) ficam, da esquerda para a direita: **▷ Executar**, **Depurar** e uma **caixinha com o nome de uma função** ▾. Se não aparecerem, a janela está estreita: maximize o navegador ou diminua o zoom (`Ctrl -`).
   - Clique na caixinha ▾ e escolha a função (ex.: `testarBuscaGmail`).
   - Clique em **▷ Executar**.
3. O resultado aparece embaixo, em **Registro de execução**.

### Na primeira vez: autorização

O Google vai pedir permissão para o script ler seu Gmail, mexer na planilha e acessar a internet.

1. Clique em **Revisar permissões** e escolha sua conta.
2. Vai aparecer **"O Google não verificou este app"**. É normal: o app é seu e não passou pela revisão do Google (que é para apps públicos).
3. Clique em **Avançado** → **Acessar Agente de Vagas (não seguro)** → **Permitir**.

> O "não seguro" aparece porque o Google não conhece o código. Você conhece: ele está na sua frente.

### A ordem dos testes

| # | Função | O que esperar |
|---|---|---|
| 1 | `testarBuscaGmail` | Mostra a busca e a lista de emails encontrados. Cole a busca na barra do Gmail e confira se faz sentido. |
| 2 | `testarIA` | Um JSON com 3 vagas: as duas primeiras com nota alta e a de Java Sênior em Curitiba com nota baixa. |
| 3 | `testarIAComEmailReal` | A análise de um email seu de verdade. **Confira:** a quantidade de vagas bate com o email? Abra 2 ou 3 links: eles funcionam? |
| 4 | `testarPlanilha` | Uma linha `[TESTE]` na aba **Vagas**. Apague a linha depois. |
| 5 | `testarTelegram` | Uma mensagem de teste no seu Telegram, com "C&A" e "<React>" aparecendo certinho. |
| 6 | `testarResumo` | Um resumo de teste no Telegram. |

Nenhum teste coloca etiqueta no Gmail.

## 8. Ligar o agente

1. Abra o arquivo **Main**.
2. Escolha a função `instalarGatilho` e clique em **Executar**.
3. No registro deve aparecer: `Agente ligado! Gatilhos criados...`
4. Para conferir, clique no **relógio** (⏰ Acionadores) no menu da esquerda: devem existir 2 gatilhos.

A partir daí:

- **A cada 30 minutos**, das 8h às 20h, o agente analisa os emails novos.
- **Entre 20h e 21h**, sai o resumo do dia (o Google não garante o minuto exato).
- Emails que chegam à noite são analisados na primeira rodada do dia seguinte. Nada se perde.

Para **desligar**, rode `desligarAgente` (em Main). Para ver o que ele fez, clique em **Execuções** (☰ com seta) no menu da esquerda.

> Quer forçar uma rodada agora? Rode `executarAgente` na mão. (Fora do horário 8h–20h ele não faz nada, de propósito.)

### 8.1 Como saber se o agente está funcionando

Depois de ligado, o agente trabalha sozinho e em silêncio. Você confere por 4 sinais, do mais fácil ao mais detalhado:

| Sinal | Onde olhar | O que significa |
|---|---|---|
| 📊 **Resumo das 20h** | Telegram | **É o sinal de vida.** Chegou = o agente está ligado. Ele também diz quantos emails leu e se houve erros. **Se não chegou até as 21h, algo está errado.** |
| 🔎 **Avisos de vaga** | Telegram | Só chegam quando há vaga nova com nota ≥ 5. Dia sem aviso não quer dizer que o agente parou. |
| 🏷️ **Etiqueta `agente/processado`** | Gmail, menu da esquerda | Clique nela: os emails que o agente já analisou aparecem ali. Se a lista cresce ao longo do dia, ele está lendo. |
| 📋 **Execuções** | Apps Script, menu da esquerda (ícone ☰ com seta) | Lista **cada vez que o agente acordou**, com horário e status. Clique numa linha para ver o registro completo do que ele fez. |

**Lendo a tela de Execuções:**

- Uma linha `executarAgente` a cada ~30 minutos = os gatilhos estão funcionando.
- Fora das 8h–20h, o registro diz `Fora do horário de trabalho`. É normal.
- Status **Concluída** com `ERRO no email ...` no registro: a execução rodou, mas aquele email falhou e será tentado de novo. Se o mesmo email falhar várias vezes seguidas, veja a seção [Problemas comuns](#11-problemas-comuns).
- Status **Falha**: a execução inteira quebrou (ex.: uma propriedade apagada, permissão revogada). O Google também manda um **email automático** avisando de falhas em gatilhos.

**Primeiro dia:** na primeira rodada dentro do horário, o agente analisa os emails dos últimos 7 dias (15 por vez), então é normal chegar uma leva de vagas de uma vez. Depois disso, só chegam as novas.

## 9. Ativar os alertas de vaga por email

O agente **não entra no LinkedIn**. Ele só lê os emails de alerta que o próprio LinkedIn te manda. Então é preciso ligar esses alertas.

> As telas do LinkedIn mudam com frequência; os nomes dos botões podem estar um pouco diferentes.

1. No LinkedIn, vá em **Vagas** e pesquise, por exemplo, `estágio desenvolvedor`.
2. Em localização, coloque `São Paulo`. Use os filtros (ex.: **Nível de experiência → Estágio**).
3. Ative o botão **Criar alerta de vaga** / **Alerta de vaga** na página de resultados.
4. Repita para outras buscas que fazem sentido para você, por exemplo:
   - `estágio desenvolvedor` em `São José dos Campos`
   - `estágio desenvolvedor` em `Taubaté`
   - `estágio dados` em `São Paulo`
   - `estágio` com filtro **Remoto**
5. Vá em **Vagas → Preferências / Gerenciar alertas de vaga** e confirme que cada alerta está com **notificação por email** ligada (frequência **diária** é o suficiente).

**Também vale ativar alertas por email** em sites de estágio: **CIEE**, **Nube**, **Gupy** e **Vagas.com**. Eles já estão na lista de remetentes do agente.

Se receber vagas de um site que não está na lista, adicione o domínio em `REMETENTES_DE_VAGAS` (arquivo Config).

## 10. Personalizar

Tudo que você talvez queira mudar está no arquivo **Config**:

| O quê | Constante |
|---|---|
| Seu perfil (base para a nota) | `PERFIL_CANDIDATO` |
| Horário de trabalho | `HORA_INICIO`, `HORA_FIM` |
| Horário do resumo | `HORA_RESUMO` (depois de mudar, rode `instalarGatilho` de novo) |
| Nota mínima para avisar no Telegram | `NOTA_MINIMA_AVISO` |
| Nota que ganha ⭐ | `NOTA_DESTAQUE` |
| Sites de vaga monitorados | `REMETENTES_DE_VAGAS` |
| Palavras no assunto | `PALAVRAS_NO_ASSUNTO` |
| Modelo da IA | `MODELO_GEMINI` |

A planilha tem uma coluna **Status**, vazia, para você preencher à mão: `candidatei`, `descartei`, `entrevista`... Use. A planilha vira o controle das suas candidaturas.

## 11. Problemas comuns

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| `Faltam estas Propriedades do script: ...` | Faltou cadastrar ou o nome está diferente | Confira o passo 6 (nomes em MAIÚSCULAS, iguais à tabela). |
| `Gemini respondeu com erro 404` | Nome do modelo não existe (ou não está disponível para você) | Troque `MODELO_GEMINI` pelo modelo Flash-Lite/Flash que aparece no AI Studio. |
| `Gemini respondeu com erro 400` citando `responseSchema` | A API mudou o nome desse campo | Em `IA.gs`, troque `responseSchema:` por `responseJsonSchema:`. |
| `Gemini respondeu com erro 400` citando a chave (`API key not valid`) | Chave errada ou com espaço | Gere de novo no AI Studio e cole sem espaços. |
| `limite de uso atingido (429)` | Muitas chamadas seguidas no plano gratuito | Normal de vez em quando: os emails são tentados de novo. Se for frequente, aumente `PAUSA_ENTRE_CHAMADAS_MS` ou diminua `MAX_EMAILS_POR_EXECUCAO`. |
| `Telegram falhou (400): chat not found` | chat_id errado ou você nunca mandou mensagem ao bot | Refaça o passo 4.2. |
| `Telegram falhou (401)` | Token errado | Confira o token no @BotFather (`/mybots`). |
| Telegram falha com erro de HTML (`can't parse entities`) | Algum caractere especial escapou do tratamento | Me mande o registro: é um bug do código. |
| `testarBuscaGmail` lista email já processado | A busca não reconheceu a etiqueta `agente/processado` | O código tem uma segunda checagem e não reprocessa, mas avise: dá para corrigir a busca. |
| Alerta do LinkedIn tem 10 vagas e a IA devolveu 5 | O texto foi cortado no limite | Aumente `MAX_CARACTERES_CORPO_LINKEDIN` (ex.: 12000). |
| Link da vaga não abre | A IA alterou o link | Me avise: dá para pegar os links direto do email, sem passar pela IA. |
| Não chega nada no Telegram, mas a planilha enche | Todas as vagas tiveram nota menor que `NOTA_MINIMA_AVISO` | Confira as notas na planilha; ajuste o perfil ou a nota mínima. |

## 12. Privacidade: leia antes de ligar

- **O que vai para a IA:** só os emails que passam pelo filtro do Gmail (remetentes de sites de vaga ou palavras como "vaga" e "estágio" no assunto). Esses emails saem da sua conta e vão para a API do Gemini.
- **Plano gratuito do Gemini:** pelos termos do Google, no plano **gratuito** o Google pode usar o conteúdo enviado para melhorar os produtos dele (no plano pago, não). Para emails de vaga, isso é aceitável. **Não amplie o filtro** para pegar emails pessoais, de banco ou da faculdade. Confira os termos atuais em https://ai.google.dev/gemini-api/terms.
- **Chaves e tokens:** ficam só nas Propriedades do script, nunca no código. Se algum vazar:
  - **Gemini:** apague a chave no AI Studio e crie outra.
  - **Telegram:** no @BotFather, `/mybots` → seu bot → **API Token** → **Revoke**.
- **Quem pode ver:** o projeto do Apps Script é privado, só seu. Se compartilhar o projeto com alguém como editor, essa pessoa consegue ver as Propriedades do script.
