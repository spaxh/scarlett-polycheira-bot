# 🏡 Scarlett Polycheira

A anfitriã do **Home**, o cantinho do Spaxh no Discord. Meiga, acolhedora e sempre com um chazinho pronto 🍵

## O que ela faz

### 🕯️ Conversa e memória (o coração dela)

Um canal particular onde só o dono fala com ela, como numa IA. Sem comandos:

- manda uma imagem ou arquivo → ela salva na hora como **pendente**, diz o que viu e pergunta como identificar
- responde → ela guarda com nome, descrição e etiquetas (`#12`)
- "guarda isso: …" → vira uma nota
- "me manda aquela foto do setup" → ela procura e devolve o arquivo original
- apagar só com confirmação
- "publica no memorial: …" → ela posta no canal público certo (pode levar uma foto guardada junto)
- depois de 30 min sem conversa (`AI_CLEAN_MINUTES`) ela limpa o canal; o que foi guardado continua guardado e mensagens fixadas ficam

### 🏡 A casa

`npm run casa:montar` cria (ou completa) a estrutura, sem apagar nada:

- 🏡 entrada: boas-vindas, sobre-a-casa
- ✨ projetos: anúncios automáticos do GitHub (feed de atividades, 1 consulta a cada 10 min, sem token)
- 🕯️ memorial: linha-do-tempo (gerada dos repositórios), memórias
- 🔒 meu-quarto: o canal particular com a Scarlett

Nos canais públicos os membros só leem e reagem; só a Scarlett publica.

### 🪧 Painéis dos canais

`npm run paineis:montar` publica (ou atualiza) as mensagens fixas da Scarlett:

- **🚪 entrada**: 🗺️ tour pela casa com o que está acontecendo agora (pescaria aberta?, quem está no lofi, data especial), 🎨 cor do nome (8 cargos pastel), 🎂 aniversário do morador (festa no dia, ali mesmo) e 🔔 avisos de projetos novos
- **📢 oficina**: vitrine com arte (o Biscoito dorme no teclado), projetos, estrelas, linguagens, "mexendo agora", lista completa; atualiza a cada 3h
- **📜 linha do tempo**: refeita sozinha quando aparece projeto novo
- **💌 memórias**: "neste dia": quando um projeto faz aniversário, ela acende uma velinha
- **📔 diário** e **🎧 lofi** (no chat da call: o que está tocando, quantos ouvem, trocar de rádio)

### 🛋️ A sala (viva o ano todo)

Uma mensagem de webhook no canal da sala que muda sozinha:

- **hora do dia**: manhã com sol e nuvens, fim de tarde laranjinha, noite com lua e lareira acesa
- **datas especiais**, cada uma com decoração, ícone do servidor, nome do canal e brincadeiras:
  - dias comuns: ☕ fazer um chá, 🐈 carinho no Biscoito (o gato da casa), 🪟 olhar pela janela, contagem para a próxima data
  - 🎄 Natal (1/12 a 6/1): colocar a estrela, pendurar desejos, tocar o sino
  - 🐰 Páscoa (calculada todo ano): caça aos ovos com ranking e ovo dourado
  - 🎂 aniversário do Spaxh (`OWNER_BIRTHDAY`, a festa começa 3 dias antes): deixar parabéns, soltar confete
  - 🔥 Festa Junina (junho): pular a fogueira, comidinhas
  - 🎃 Halloween (25/10 a 1/11): doces ou travessuras, histórias
- `SALA_FORCAR=pascoa` no `.env` mostra uma data para testar

### 🌳 Quintal

`npm run quintal:montar` cria o lago, a call de lofi e o diário.

- **🎣 Lago**: a pescaria abre das 16h às 19h. 23 peixes com raridade (comum → lendário), peixe do dia em dobro, peixes que só aparecem nas datas especiais, cartas em garrafas, balde, guia e ranking. Avisa quando abre e apaga o aviso quando fecha.
- **🎧 Lofi**: a Scarlett entra na call quando alguém chega e sai quando esvazia. Rádio → ffmpeg (pela entrada padrão) → Opus, com rádios de reserva (`LOFI_STREAMS`).

### 🕯️ Rotina

- status que muda com a hora e a data (dormindo de madrugada, pescando à tarde, tocando lofi…)
- descrição do perfil dela sincronizada no Discord
- **diário**: todo dia às 21h ela escreve uma página em 📔・diario com o que aconteceu na casa

### 🎄 Sala de Natal

`npm run natal:montar` cria o canal 🎄・sala com o webhook "Sala de Natal" e a árvore em pixel art:

- a sala começa escura, só com a neve na janela e a lareira; o botão **⭐ Coloque a estrela**
- quem clica põe a estrela no topo: ela desce, brilha e os pisca-piscas acendem de cima para baixo
- depois ficam os botões **🎁 Pendurar um desejo** (cada pessoa escreve o seu) e **🔔 Tocar o sino**
- a contagem para o Natal se atualiza sozinha todo dia; a temporada vai até o Dia de Reis
- na conversa, a Scarlett conta quem colocou a estrela e quais desejos foram pendurados

Toda a arte é pixel art gerada por código em `scripts/arte/` (sala, natal, lago, oficina, boas-vindas, ícones), com Pillow.

- **A própria Scarlett** também é pixel art (`scripts/arte/scarlett.py`): avatar 64x64 e banner animado 200x80 (o retrato dela no quadro, o Biscoito dormindo, as luzinhas piscando). Em cada data ela troca de roupa sozinha: gorro de Noel, orelhinhas de coelho, chapéu de festa, chapéu de palha e chapéu de bruxa. O avatar também vira o ícone do app (`src/visual`).
- **Ícone do servidor**: uma casinha pixel 32x32 que se enfeita conforme a data (`scripts/arte/icones.py`).
- **Fonte pixel da casa** (`scripts/arte/fonte.py` → `assets/fonte/pixel.json`), com acentos, usada no banner e no cartão de boas-vindas (`src/pixel/fonte.js`). Emoji e outros alfabetos são "pixelizados" na hora.

Os arquivos ficam no disco (`data/arquivos/AAAA-MM/`, ou `STORAGE_DIR`) e o índice no Mongo. O cérebro é o Gemini (`GEMINI_API_KEY`); o cliente fica isolado em `src/ai/gemini.js`.

### Extras (comandos de barra, desligados por padrão: `SLASH_COMMANDS=true`)

- **Boas-vindas** com cartão em pixel art: a porta aberta, o avatar da pessoa como retratinho no quadro dourado, nome e número do morador; no Natal o cartão ganha festão e guirlanda e a mensagem convida para a sala. Quem sai e volta em menos de 6h não é recebido de novo. Peça "mostra a prévia das boas-vindas" para a Scarlett ver como está.
- **Anúncios de projetos**: repositórios e releases novos do GitHub aparecem sozinhos no canal de projetos
- **Aniversários**: parabeniza cada morador no dia certo (horário de Brasília)
- **Carinho**: `/abraco`, `/cafune`, `/carinho dar|diario|ranking`
- **Perfil**: `/perfil ver|bio|aniversario`
- **Casa**: `/oi`, `/sobre`, `/projetos`
- **Configuração** (só o dono): `/casa canal|cargo|ver|github`

## Estrutura

```
src/
  index.js            entrada: .env, logs, erros globais
  bot.js              client + carrega handlers e conecta o banco
  config/             configuração estática (cores, emojis, GitHub, donos)
  handlers/*.js       (client) => {...}: comandos, eventos, respostas (client.reply/ok/fail)
  commands/<cat>/*.js { data: SlashCommandBuilder, run(client, interaction), owner?, cooldown? }
  events/<evento>.js  nome do arquivo = evento do discord.js
  ai/                 conversa: cliente Gemini, prompt, ferramentas (guardar/buscar/enviar…)
  services/           tarefas de fundo (GitHub, aniversários) e armazenamento de arquivos
  persona/            todas as falas da Scarlett
  database/           conexão e models (mongoose)
scripts/              check (npm test), limpar-cargos, service.sh
```

## Rodando

```bash
cp .env.example .env   # preencha DISCORD_TOKEN e MONGO_TOKEN
npm ci
npm test
npm start
```

Como serviço (systemd do usuário): `npm run service:install`, depois `npm run service:restart` / `service:logs`.

Para montar a sua própria casa, preencha no `.env` o `GUILD_ID` do seu servidor, o seu id em `OWNER_IDS`, a `GEMINI_API_KEY` (para a conversa) e, se quiser a festa de aniversário, o `OWNER_BIRTHDAY`. Depois rode `npm run casa:montar`, `npm run natal:montar`, `npm run quintal:montar` e `npm run paineis:montar`. As artes podem ser refeitas com `python3 scripts/arte/<nome>.py` (precisa de Pillow).

## Contribuindo

Ideias, bugs e pull requests são bem-vindos: abra uma issue contando o que você pensou. Nunca coloque tokens ou chaves em commits; eles ficam só no `.env`, que é ignorado pelo git.

## Licença

[MIT](LICENSE) © spaxh
