
# Painel Spotify

Um painel estilo "dashboard" para deixar numa tela dedicada: relógio grande, o que está tocando no Spotify quase em tempo real, as próximas músicas da fila, temperatura da sua cidade, uso de CPU/RAM do computador e uma frase nova a cada dia — tudo num visual **minimalista noturno**, preto e branco, com fundos que trocam sozinhos.

![Captura de tela do painel](docs/screenshot.png)

Ele foi feito para rodar **no seu próprio computador (localhost)**, não precisa de servidor. E tudo o que é pessoal (nome, cidade, coordenadas, chaves do Spotify, fundos) fica em **um único arquivo: `config.js`**.

## O que ele mostra

- **Relógio e data** grandes, em fonte fina, com os segundos pequenos ao lado
- **Fundos rotativos** — jogue suas imagens em `public/backgrounds` e elas alternam sozinhas, com uma transição suave (fade). O intervalo e a duração do fade são configurados no `config.js`
- **Tocando agora** — capa do álbum (em preto e branco), música, artista, barra de progresso e tempos (decorridos e restantes)
  - A barra de progresso anda sozinha, de forma suave, entre as consultas ao Spotify
  - O botão central troca sozinho entre **pause** (tocando) e **play** (pausado)
  - Os botões ⏮ e ⏭ são **só decorativos** — o painel apenas lê o que está tocando, não controla nada
  - Barrinhas discretas e lentas ao lado dos botões, que se movem enquanto toca e param quando pausa
- **Em foco** — as 3 próximas músicas da fila do Spotify
- **Hoje** — a data por extenso e uma **frase do dia**: são 100 frases em um arquivo à parte, e uma nova aparece sempre à meia-noite
- **Temperatura** da cidade que você configurar, com ícone que muda conforme o tempo (sol, lua, nuvem ou chuva) — via Open-Meteo, API gratuita e sem chave
- **Uso de CPU e RAM** do computador onde o painel está rodando
- **Aviso na tela** se o Spotify limitar as consultas ("Spotify em pausa até HH:MM")

Tudo é desenhado num **palco fixo de 1920×1080** que escala automaticamente para qualquer tela. Em telas 16:9 (como 1600×900) ocupa tudo; em outras proporções sobram bordas com o fundo.

## Pré-requisitos

- [Node.js](https://nodejs.org/) versão 18 ou mais recente
- Uma conta Spotify (gratuita ou Premium, tanto faz — o painel só *lê* o que está tocando, não controla nada)

## Passo a passo de instalação

### 1. Clonar o repositório

```bash
git clone https://github.com/LuanAlthaus/spotify-dashboard
cd spotify-dashboard
```

### 2. Instalar as dependências

```bash
npm install
```

### 3. Criar um app no Spotify Developer Dashboard

O painel precisa de credenciais suas para poder consultar "o que está tocando agora" na sua conta.

1. Acesse https://developer.spotify.com/dashboard e faça login com sua conta Spotify
2. Clique em **Create app**
3. Preencha:
   - **App name**: qualquer nome (ex: "Meu Painel")
   - **App description**: qualquer descrição
   - **Redirect URI**: `http://127.0.0.1:4123/callback`
     - ⚠️ Precisa ser **exatamente** esse endereço (incluindo a porta `4123`), com `127.0.0.1` e não `localhost`, porque o Spotify não aceita `localhost` nesse campo. Se você mudar a `porta` no `config.js` mais tarde, precisa atualizar aqui também.
4. Marque a opção **Web API**, marque a caixa de concordância e clique em **Save**
5. Dentro do app criado, clique em **Settings** e copie o **Client ID** e o **Client Secret**

### 4. Criar e preencher o `config.js`

Crie o seu `config.js` a partir do modelo.

Windows (PowerShell):

```powershell
Copy-Item config.example.js config.js
```

Mac / Linux:

```bash
cp config.example.js config.js
```

Abra o `config.js` em um editor de texto e preencha:

```javascript
module.exports = {
  // --- Dados da pessoa ---
  nome: "seu_nome",          // Nome mostrado no topo
  cidade: "Sua Cidade",      // Cidade mostrada abaixo da temperatura
  latitude: -25.4284,        // Latitude da sua cidade
  longitude: -49.2733,       // Longitude da sua cidade

  // --- Spotify API ---
  spotifyClientId: "COLE_AQUI",
  spotifyClientSecret: "COLE_AQUI",

  // --- Servidor local ---
  porta: 4123,

  // --- Fundos ---
  trocaFundoHoras: 2,        // De quantas em quantas horas o fundo muda
  fadeSegundos: 2            // Duração da transição entre fundos
};
```

| Campo                                         | O que colocar                                                                        |
| --------------------------------------------- | ------------------------------------------------------------------------------------ |
| `nome`                                      | O nome mostrado no topo do painel                                                    |
| `cidade`                                    | A cidade mostrada abaixo da temperatura                                              |
| `latitude` / `longitude`                  | Coordenadas da sua cidade, com **ponto** decimal e sem aspas (ex.: `-27.33`) |
| `spotifyClientId` / `spotifyClientSecret` | Os dados copiados no passo 3                                                         |
| `porta`                                     | Porta do servidor (padrão `4123`)                                                 |
| `trocaFundoHoras`                           | Intervalo entre trocas de fundo, em horas (aceita decimais, ex.: `0.5`)            |
| `fadeSegundos`                              | Duração da transição entre fundos, em segundos                                   |

Para achar a latitude/longitude da sua cidade, pesquise por "[nome da sua cidade] coordenadas" no Google, ou use https://www.latlong.net/.

> O `config.js` está no `.gitignore`: seus dados e chaves **não vão para o GitHub**, e você pode atualizar o projeto com `git pull` sem conflitos.

### 5. Rodar o painel

```bash
npm start
```

Você verá no terminal:

```
Painel rodando em http://localhost:4123
Se ainda não conectou o Spotify, acesse http://localhost:4123/login uma vez.
```

### 6. Conectar sua conta Spotify (só na primeira vez)

Abra no navegador: **http://127.0.0.1:4123/login**

Você será redirecionado para autorizar o app na sua conta Spotify. Depois de autorizar, vai aparecer uma mensagem de sucesso — pode fechar essa aba. Isso cria um arquivo `tokens.json` na pasta do projeto, que guarda sua autorização (você não precisa fazer login de novo depois disso).

### 7. Abrir o painel

Acesse **http://127.0.0.1:4123** no navegador. Pronto — o painel está funcionando.

> Sempre que você editar o `config.js`, pare o servidor com `Ctrl+C` e rode `npm start` de novo, depois recarregue a página com `Ctrl+F5`.

## Estrutura do projeto

```
spotify-dashboard/
├── server.js                # Backend: autenticação Spotify, now-playing, fila, CPU/RAM e lista de fundos
├── config.example.js        # Modelo da configuração (copie para config.js)
├── config.js                # Sua configuração (criado por você, fora do GitHub)
├── tokens.json              # Autorização do Spotify (criado no login, fora do GitHub)
├── package.json
├── docs/
│   └── screenshot.png       # Captura de tela usada neste README
└── public/
    ├── index.html           # Estrutura da página (palco 1920x1080) e rodízio de fundos
    ├── style.css            # Visual (cores, fontes, posições)
    ├── script.js            # Lógica: relógio, now-playing, fila, barrinhas, clima, CPU/RAM
    ├── frases.js            # As 100 frases do dia
    ├── backgrounds/         # Suas imagens de fundo (jpg, png ou webp)
    └── fonts/               # Fontes locais (funciona sem internet)
```

## Personalização

- **Nome, cidade, coordenadas e fundos (tempo)**: `config.js` (passo 4 acima)
- **Frases do dia**: `public/frases.js` — é uma lista simples, edite, troque ou acrescente frases à vontade (o ideal é até uns 45 caracteres, para caberem em 2 linhas). O painel mostra uma por dia, na ordem, e troca à meia-noite.
- **Fundos**: coloque suas imagens (`.jpg`, `.png` ou `.webp`) na pasta `public/backgrounds`. Elas entram no rodízio em ordem alfabética (nomeie como `01-...`, `02-...` para controlar a ordem). De preferência imagens escuras, em 1920×1080 ou maior, porque o painel já aplica uma camada escura por cima. Para ver a próxima foto na hora, aperte a seta → do teclado (← volta). Imagens novas entram depois de recarregar a página.
- **Cores**: variáveis `:root` no topo de `public/style.css` (`--ink`, `--void`, `--mid`, `--line`)
- **Fontes**: Manrope (relógio e títulos), Inter (textos) e IBM Plex Mono (data e legendas), todas em `public/fonts/` e declaradas no topo do `style.css`. As três são livres (licença SIL OFL).
- **Frequência de atualização**:
  - Spotify: `INTERVALO_MS` (3 s tocando) e `INTERVALO_PAUSADO_MS` (6 s pausado ou sem música), no começo do bloco "Tocando agora" do `public/script.js`
  - Fila "Em foco": ao trocar de música e a cada 60 s
  - Clima a cada 10 min, CPU/RAM a cada 5 s
  - Fundos: `trocaFundoHoras` e `fadeSegundos` no `config.js`

## Rodando em tela cheia (opcional)

Se você quiser deixar isso ligado numa tela dedicada (tipo um monitor extra ou tablet), abra o navegador em modo kiosk/tela cheia apontando pra `http://127.0.0.1:4123`. No Chrome/Chromium, isso pode ser feito com a flag `--kiosk`. O cursor do mouse fica escondido na página. Esse modo de uso é opcional — o painel funciona normalmente como uma aba comum do navegador.

## Atualizando o projeto

```bash
git pull
```

O seu `config.js` e o `tokens.json` não são tocados pelo `git pull`. Se o `server.js` mudou, reinicie o processo Node (`Ctrl+C` e `npm start` de novo). Mudanças só no `public/` precisam apenas de recarregar a página (`Ctrl+Shift+R`, para ignorar o cache). Depois de atualizar, rode `npm install` caso o `package.json` tenha mudado.

Se uma versão nova pedir campos novos no `config.js`, compare com o `config.example.js` e copie os campos que faltam.

## Privacidade

Estes arquivos ficam só no seu computador e **não vão para o GitHub** (estão no `.gitignore`):

- `config.js` (seu nome, cidade e chaves do Spotify)
- `tokens.json` (o acesso à sua conta do Spotify)

Nunca compartilhe o seu Client Secret nem o `tokens.json`.

## Prevenção de bugs (Troubleshooting)

### Erro "Cannot find module './config'" ao rodar npm start

Você ainda não criou o `config.js`. Veja o passo 4: copie o `config.example.js` para `config.js` na raiz do projeto (ao lado do `server.js`) e preencha.

### "INVALID_CLIENT: Invalid redirect URI" ao acessar /login

A Redirect URI no Spotify Dashboard (passo 3) precisa ser **idêntica, caractere por caractere**, a `http://127.0.0.1:` + a `porta` do seu `config.js` + `/callback`. Confira se não tem `/` sobrando no final, se a porta bate, se é `http` (não `https`) e se é `127.0.0.1` (não `localhost`).

### A tela mostra "Spotify em pausa até HH:MM"

O Spotify limita quantas consultas cada app pode fazer (erro 429) e mandou o painel esperar. O painel para de consultar sozinho e volta no horário indicado — não precisa fazer nada, e recarregar a página não adianta. Para evitar isso, mantenha os intervalos do `public/script.js` em 3 s ou mais; se mesmo assim acontecer, aumente o `INTERVALO_MS`. O limite exato não é divulgado pelo Spotify e é mais baixo para apps em modo desenvolvimento.

### O painel mostra "Silêncio no momento" mesmo com música tocando

- Confirme que o Spotify está **realmente tocando** em algum dispositivo (celular, PC, alto-falante) — a API só retorna dados se houver reprodução ativa
- Sessões privadas do Spotify (modo anônimo) não aparecem na API
- Confirme que você já fez o login em `/login` (passo 6)
- Espere alguns segundos — o painel atualiza a cada 3 segundos

### A tela fica sem nome ou em branco, ou o console mostra "CONFIG is not defined"

- Abra o painel pelo endereço do servidor (`http://127.0.0.1:4123`), **não** dando duplo clique no `index.html`
- Confirme que o servidor está rodando (`npm start`) e que `http://127.0.0.1:4123/config.js` mostra uma linha começando com `const CONFIG =`
- Se você acabou de editar o `config.js`, reinicie o servidor e recarregue com `Ctrl+F5`

### O fundo não aparece ou fica só preto

- Confirme que existe a pasta `public/backgrounds` com pelo menos uma imagem `.jpg`, `.png` ou `.webp`
- Abra `http://127.0.0.1:4123/api/backgrounds`: deve aparecer uma lista tipo `["1.png","2.jpg"]`. Se aparecer `[]`, a pasta está vazia
- Se a rota `/api/backgrounds` der erro 404, o `server.js` está desatualizado: reinicie o processo Node (`Ctrl+C` e `npm start`)
- Se a pasta estiver vazia, o painel mostra só uma cor escura de fundo

### O bloco "Em foco" não aparece

Ele só aparece quando há música tocando e o Spotify devolve músicas na fila. Se a fila estiver vazia, o bloco fica escondido.

### Erro "NOT_AUTHENTICATED" no terminal

O arquivo `tokens.json` não existe ou está inválido. Acesse `/login` de novo (passo 6) para gerar um novo. Se o problema continuar, apague o `tokens.json` e repita o login.

### CPU e RAM sempre mostram "--%"

O backend (`server.js`) precisa estar rodando a versão mais recente do código. Diferente do frontend (que só precisa de F5 na página), mudanças no `server.js` exigem **reiniciar o processo Node** (`Ctrl+C` e `npm start` de novo).

### A temperatura sempre mostra "--°C"

- Confirme que `latitude` e `longitude` no `config.js` (passo 4) foram preenchidas corretamente, com ponto decimal, sem aspas e com o sinal de menos quando aplicável (ex: `-25.4284`, não `25.4284`)
- Confirme que o computador tem acesso à internet — a API do clima (Open-Meteo) precisa de conexão externa

### A temperatura mostrada é um pouco difer# Painel Spotify

### Um painel estilo "dashboard" para deixar numa tela dedicada: relógio grande, o que está tocando no Spotify quase em tempo real, as próximas músicas da fila, temperatura da sua cidade, uso de CPU/RAM do computador e uma frase nova a cada dia — tudo num visual **minimalista noturno**, preto e branco, com fundos que trocam sozinhos.

### ![Captura de tela do painel](docs/screenshot.png)

### Ele foi feito para rodar **no seu próprio computador (localhost)**, não precisa de servidor. E tudo o que é pessoal (nome, cidade, coordenadas, chaves do Spotify, fundos) fica em **um único arquivo: `config.js`**.

### ## O que ele mostra

### - **Relógio e data** grandes, em fonte fina, com os segundos pequenos ao lado

### - **Fundos rotativos** — jogue suas imagens em `public/backgrounds` e elas alternam sozinhas, com uma transição suave (fade). O intervalo e a duração do fade são configurados no `config.js`

### - **Tocando agora** — capa do álbum (em preto e branco), música, artista, barra de progresso e tempos (decorridos e restantes)

###   - A barra de progresso anda sozinha, de forma suave, entre as consultas ao Spotify

###   - O botão central troca sozinho entre **pause** (tocando) e **play** (pausado)

###   - Os botões ⏮ e ⏭ são **só decorativos** — o painel apenas lê o que está tocando, não controla nada

###   - Barrinhas discretas e lentas ao lado dos botões, que se movem enquanto toca e param quando pausa

### - **Em foco** — as 3 próximas músicas da fila do Spotify

### - **Hoje** — a data por extenso e uma **frase do dia**: são 100 frases em um arquivo à parte, e uma nova aparece sempre à meia-noite

### - **Temperatura** da cidade que você configurar, com ícone que muda conforme o tempo (sol, lua, nuvem ou chuva) — via Open-Meteo, API gratuita e sem chave

### - **Uso de CPU e RAM** do computador onde o painel está rodando

### - **Aviso na tela** se o Spotify limitar as consultas ("Spotify em pausa até HH:MM")

### Tudo é desenhado num **palco fixo de 1920×1080** que escala automaticamente para qualquer tela. Em telas 16:9 (como 1600×900) ocupa tudo; em outras proporções sobram bordas com o fundo.

### ## Pré-requisitos

### - [Node.js](https://nodejs.org/) versão 18 ou mais recente

### - Uma conta Spotify (gratuita ou Premium, tanto faz — o painel só *lê* o que está tocando, não controla nada)

### ## Passo a passo de instalação

### ### 1. Clonar o repositório

### ```bash

### git clone https://github.com/LuanAlthaus/spotify-dashboard

### cd spotify-dashboard

### ```

### ### 2. Instalar as dependências

### ```bash

### npm install

### ```

### ### 3. Criar um app no Spotify Developer Dashboard

### O painel precisa de credenciais suas para poder consultar "o que está tocando agora" na sua conta.

### 1. Acesse https://developer.spotify.com/dashboard e faça login com sua conta Spotify

### 2. Clique em **Create app**

### 3. Preencha:

###    - **App name**: qualquer nome (ex: "Meu Painel")

###    - **App description**: qualquer descrição

###    - **Redirect URI**: `http://127.0.0.1:4123/callback`

###      - ⚠️ Precisa ser **exatamente** esse endereço (incluindo a porta `4123`), com `127.0.0.1` e não `localhost`, porque o Spotify não aceita `localhost` nesse campo. Se você mudar a `porta` no `config.js` mais tarde, precisa atualizar aqui também.

### 4. Marque a opção **Web API**, marque a caixa de concordância e clique em **Save**

### 5. Dentro do app criado, clique em **Settings** e copie o **Client ID** e o **Client Secret**

### ### 4. Criar e preencher o `config.js`

### Crie o seu `config.js` a partir do modelo.

### Windows (PowerShell):

### ```powershell

### Copy-Item config.example.js config.js

### ```

### Mac / Linux:

### ```bash

### cp config.example.js config.js

### ```

### Abra o `config.js` em um editor de texto e preencha:

### ```javascript

### module.exports = {

###   // --- Dados da pessoa ---

###   nome: "seu_nome",          // Nome mostrado no topo

###   cidade: "Sua Cidade",      // Cidade mostrada abaixo da temperatura

###   latitude: -25.4284,        // Latitude da sua cidade

###   longitude: -49.2733,       // Longitude da sua cidade

###   // --- Spotify API ---

###   spotifyClientId: "COLE_AQUI",

###   spotifyClientSecret: "COLE_AQUI",

###   // --- Servidor local ---

###   porta: 4123,

###   // --- Fundos ---

###   trocaFundoHoras: 2,        // De quantas em quantas horas o fundo muda

###   fadeSegundos: 2            // Duração da transição entre fundos

### };

### ```

### | Campo | O que colocar |

### | --- | --- |

### | `nome` | O nome mostrado no topo do painel |

### | `cidade` | A cidade mostrada abaixo da temperatura |

### | `latitude` / `longitude` | Coordenadas da sua cidade, com **ponto** decimal e sem aspas (ex.: `-27.33`) |

### | `spotifyClientId` / `spotifyClientSecret` | Os dados copiados no passo 3 |

### | `porta` | Porta do servidor (padrão `4123`) |

### | `trocaFundoHoras` | Intervalo entre trocas de fundo, em horas (aceita decimais, ex.: `0.5`) |

### | `fadeSegundos` | Duração da transição entre fundos, em segundos |

### Para achar a latitude/longitude da sua cidade, pesquise por "[nome da sua cidade] coordenadas" no Google, ou use https://www.latlong.net/.

### > O `config.js` está no `.gitignore`: seus dados e chaves **não vão para o GitHub**, e você pode atualizar o projeto com `git pull` sem conflitos.

### ### 5. Rodar o painel

### ```bash

### npm start

### ```

### Você verá no terminal:

### ```

### Painel rodando em http://localhost:4123

### Se ainda não conectou o Spotify, acesse http://localhost:4123/login uma vez.

### ```

### ### 6. Conectar sua conta Spotify (só na primeira vez)

### Abra no navegador: **http://127.0.0.1:4123/login**

### Você será redirecionado para autorizar o app na sua conta Spotify. Depois de autorizar, vai aparecer uma mensagem de sucesso — pode fechar essa aba. Isso cria um arquivo `tokens.json` na pasta do projeto, que guarda sua autorização (você não precisa fazer login de novo depois disso).

### ### 7. Abrir o painel

### Acesse **http://127.0.0.1:4123** no navegador. Pronto — o painel está funcionando.

### > Sempre que você editar o `config.js`, pare o servidor com `Ctrl+C` e rode `npm start` de novo, depois recarregue a página com `Ctrl+F5`.

### ## Estrutura do projeto

### ```

### spotify-dashboard/

### ├── server.js                # Backend: autenticação Spotify, now-playing, fila, CPU/RAM e lista de fundos

### ├── config.example.js        # Modelo da configuração (copie para config.js)

### ├── config.js                # Sua configuração (criado por você, fora do GitHub)

### ├── tokens.json              # Autorização do Spotify (criado no login, fora do GitHub)

### ├── package.json

### ├── docs/

### │   └── screenshot.png       # Captura de tela usada neste README

### └── public/

###     ├── index.html           # Estrutura da página (palco 1920x1080) e rodízio de fundos

###     ├── style.css            # Visual (cores, fontes, posições)

###     ├── script.js            # Lógica: relógio, now-playing, fila, barrinhas, clima, CPU/RAM

###     ├── frases.js            # As 100 frases do dia

###     ├── backgrounds/         # Suas imagens de fundo (jpg, png ou webp)

###     └── fonts/               # Fontes locais (funciona sem internet)

### ```

### ## Personalização

### - **Nome, cidade, coordenadas e fundos (tempo)**: `config.js` (passo 4 acima)

### - **Frases do dia**: `public/frases.js` — é uma lista simples, edite, troque ou acrescente frases à vontade (o ideal é até uns 45 caracteres, para caberem em 2 linhas). O painel mostra uma por dia, na ordem, e troca à meia-noite.

### - **Fundos**: coloque suas imagens (`.jpg`, `.png` ou `.webp`) na pasta `public/backgrounds`. Elas entram no rodízio em ordem alfabética (nomeie como `01-...`, `02-...` para controlar a ordem). De preferência imagens escuras, em 1920×1080 ou maior, porque o painel já aplica uma camada escura por cima. Para ver a próxima foto na hora, aperte a seta → do teclado (← volta). Imagens novas entram depois de recarregar a página.

### - **Cores**: variáveis `:root` no topo de `public/style.css` (`--ink`, `--void`, `--mid`, `--line`)

### - **Fontes**: Manrope (relógio e títulos), Inter (textos) e IBM Plex Mono (data e legendas), todas em `public/fonts/` e declaradas no topo do `style.css`. As três são livres (licença SIL OFL).

### - **Frequência de atualização**:

###   - Spotify: `INTERVALO_MS` (3 s tocando) e `INTERVALO_PAUSADO_MS` (6 s pausado ou sem música), no começo do bloco "Tocando agora" do `public/script.js`

###   - Fila "Em foco": ao trocar de música e a cada 60 s

###   - Clima a cada 10 min, CPU/RAM a cada 5 s

###   - Fundos: `trocaFundoHoras` e `fadeSegundos` no `config.js`

### ## Rodando em tela cheia (opcional)

### Se você quiser deixar isso ligado numa tela dedicada (tipo um monitor extra ou tablet), abra o navegador em modo kiosk/tela cheia apontando pra `http://127.0.0.1:4123`. No Chrome/Chromium, isso pode ser feito com a flag `--kiosk`. O cursor do mouse fica escondido na página. Esse modo de uso é opcional — o painel funciona normalmente como uma aba comum do navegador.

### ## Atualizando o projeto

### ```bash

### git pull

### ```

### O seu `config.js` e o `tokens.json` não são tocados pelo `git pull`. Se o `server.js` mudou, reinicie o processo Node (`Ctrl+C` e `npm start` de novo). Mudanças só no `public/` precisam apenas de recarregar a página (`Ctrl+Shift+R`, para ignorar o cache). Depois de atualizar, rode `npm install` caso o `package.json` tenha mudado.

### Se uma versão nova pedir campos novos no `config.js`, compare com o `config.example.js` e copie os campos que faltam.

### ## Privacidade

### Estes arquivos ficam só no seu computador e **não vão para o GitHub** (estão no `.gitignore`):

### - `config.js` (seu nome, cidade e chaves do Spotify)

### - `tokens.json` (o acesso à sua conta do Spotify)

### Nunca compartilhe o seu Client Secret nem o `tokens.json`.

### ## Prevenção de bugs (Troubleshooting)

### ### Erro "Cannot find module './config'" ao rodar npm start

### Você ainda não criou o `config.js`. Veja o passo 4: copie o `config.example.js` para `config.js` na raiz do projeto (ao lado do `server.js`) e preencha.

### ### "INVALID_CLIENT: Invalid redirect URI" ao acessar /login

### A Redirect URI no Spotify Dashboard (passo 3) precisa ser **idêntica, caractere por caractere**, a `http://127.0.0.1:` + a `porta` do seu `config.js` + `/callback`. Confira se não tem `/` sobrando no final, se a porta bate, se é `http` (não `https`) e se é `127.0.0.1` (não `localhost`).

### ### A tela mostra "Spotify em pausa até HH:MM"

### O Spotify limita quantas consultas cada app pode fazer (erro 429) e mandou o painel esperar. O painel para de consultar sozinho e volta no horário indicado — não precisa fazer nada, e recarregar a página não adianta. Para evitar isso, mantenha os intervalos do `public/script.js` em 3 s ou mais; se mesmo assim acontecer, aumente o `INTERVALO_MS`. O limite exato não é divulgado pelo Spotify e é mais baixo para apps em modo desenvolvimento.

### ### O painel mostra "Silêncio no momento" mesmo com música tocando

### - Confirme que o Spotify está **realmente tocando** em algum dispositivo (celular, PC, alto-falante) — a API só retorna dados se houver reprodução ativa

### - Sessões privadas do Spotify (modo anônimo) não aparecem na API

### - Confirme que você já fez o login em `/login` (passo 6)

### - Espere alguns segundos — o painel atualiza a cada 3 segundos

### ### A tela fica sem nome ou em branco, ou o console mostra "CONFIG is not defined"

### - Abra o painel pelo endereço do servidor (`http://127.0.0.1:4123`), **não** dando duplo clique no `index.html`

### - Confirme que o servidor está rodando (`npm start`) e que `http://127.0.0.1:4123/config.js` mostra uma linha começando com `const CONFIG =`

### - Se você acabou de editar o `config.js`, reinicie o servidor e recarregue com `Ctrl+F5`

### ### O fundo não aparece ou fica só preto

### - Confirme que existe a pasta `public/backgrounds` com pelo menos uma imagem `.jpg`, `.png` ou `.webp`

### - Abra `http://127.0.0.1:4123/api/backgrounds`: deve aparecer uma lista tipo `["1.png","2.jpg"]`. Se aparecer `[]`, a pasta está vazia

### - Se a rota `/api/backgrounds` der erro 404, o `server.js` está desatualizado: reinicie o processo Node (`Ctrl+C` e `npm start`)

### - Se a pasta estiver vazia, o painel mostra só uma cor escura de fundo

### ### O bloco "Em foco" não aparece

### Ele só aparece quando há música tocando e o Spotify devolve músicas na fila. Se a fila estiver vazia, o bloco fica escondido.

### ### Erro "NOT_AUTHENTICATED" no terminal

### O arquivo `tokens.json` não existe ou está inválido. Acesse `/login` de novo (passo 6) para gerar um novo. Se o problema continuar, apague o `tokens.json` e repita o login.

### ### CPU e RAM sempre mostram "--%"

### O backend (`server.js`) precisa estar rodando a versão mais recente do código. Diferente do frontend (que só precisa de F5 na página), mudanças no `server.js` exigem **reiniciar o processo Node** (`Ctrl+C` e `npm start` de novo).

### ### A temperatura sempre mostra "--°C"

### - Confirme que `latitude` e `longitude` no `config.js` (passo 4) foram preenchidas corretamente, com ponto decimal, sem aspas e com o sinal de menos quando aplicável (ex: `-25.4284`, não `25.4284`)

### - Confirme que o computador tem acesso à internet — a API do clima (Open-Meteo) precisa de conexão externa

### ### A temperatura mostrada é um pouco diferente de outros apps de clima

### Isso é normal — cada serviço meteorológico usa modelos de previsão diferentes, então uma diferença de 1-2°C entre fontes é esperada. Não indica erro.

### ### Erro "EADDRINUSE" ou "porta já em uso" ao rodar npm start

### Outra coisa já está usando a porta 4123. Ou feche o que está usando essa porta, ou mude o valor de `porta` no `config.js` (lembrando de atualizar também o Redirect URI no Spotify Dashboard para bater com a nova porta).

### ### npm install falha ou dá erro de versão

### Confirme que está usando Node.js 18 ou mais recente: `node --version`. Versões mais antigas podem não suportar alguns recursos usados no projeto.

### ## Licença

### Sinta-se livre para usar, modificar e distribuir este projeto.ente de outros apps de clima

Isso é normal — cada serviço meteorológico usa modelos de previsão diferentes, então uma diferença de 1-2°C entre fontes é esperada. Não indica erro.

### Erro "EADDRINUSE" ou "porta já em uso" ao rodar npm start

Outra coisa já está usando a porta 4123. Ou feche o que está usando essa porta, ou mude o valor de `porta` no `config.js` (lembrando de atualizar também o Redirect URI no Spotify Dashboard para bater com a nova porta).

### npm install falha ou dá erro de versão

Confirme que está usando Node.js 18 ou mais recente: `node --version`. Versões mais antigas podem não suportar alguns recursos usados no projeto.

## Licença

Sinta-se livre para usar, modificar e distribuir este projeto.
