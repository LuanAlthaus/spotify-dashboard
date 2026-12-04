// server.js
// Backend simples: autentica no Spotify (uma vez, via /login),
// guarda o refresh_token, e expõe as rotas que o painel consulta.

const express = require('express');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFile } = require('child_process');
const { promisify } = require('util');
const config = require('./config');

const execFileP = promisify(execFile);
const app = express();
const PORT = config.porta;

const CLIENT_ID = config.spotifyClientId;
const CLIENT_SECRET = config.spotifyClientSecret;
const REDIRECT_URI = `http://127.0.0.1:${PORT}/callback`;
const TOKEN_FILE = path.join(__dirname, 'tokens.json');
const PLATAFORMA = os.platform(); // 'linux', 'win32', etc.

// Serviços que aparecem no painel (ícones com slots).
// tipo 'docker': procura um container pelo nome ou imagem (campo "match").
// tipo 'systemd': procura uma unidade do systemd pelo nome (campo "unidade").
const SERVICOS = [
  { key: 'homeassistant', nome: 'Home Assistant', tipo: 'docker', match: ['homeassistant', 'home-assistant'] },
  { key: 'minecraft', nome: 'Minecraft', tipo: 'processo', busca: 'server.jar' },
  { key: 'filebrowser', nome: 'Filebrowser', tipo: 'systemd', unidade: 'filebrowser' },
];

// Verifica uma unidade do systemd (ex.: filebrowser.service)
async function statusSystemd(unidade) {
  try {
    const { stdout: existe } = await execFileP(
      'systemctl', ['list-unit-files', `${unidade}.service`, '--no-legend'], { timeout: 3000 }
    );
    if (!existe.trim()) return { found: false, running: false };

    // "is-active" sai com código de erro quando o serviço está parado,
    // por isso pegamos a saída mesmo assim
    const { stdout } = await execFileP(
      'systemctl', ['is-active', `${unidade}.service`], { timeout: 3000 }
    ).catch((err) => ({ stdout: err.stdout || '' }));

    return { found: true, running: stdout.trim() === 'active' };
  } catch (err) {
    return { found: false, running: false };
  }
}

// Verifica se um processo com o texto dado está rodando (ex.: server.jar do Minecraft)
async function statusProcesso(textoBusca) {
  try {
    const { stdout } = await execFileP('pgrep', ['-f', textoBusca], { timeout: 3000 });
    return { found: true, running: stdout.trim().length > 0 };
  } catch (err) {
    // pgrep sai com erro quando não acha nada: o serviço está parado
    return { found: true, running: false };
  }
}

function saveTokens(tokens) {
  fs.writeFileSync(TOKEN_FILE, JSON.stringify(tokens, null, 2));
}

function loadTokens() {
  if (!fs.existsSync(TOKEN_FILE)) return null;
  return JSON.parse(fs.readFileSync(TOKEN_FILE, 'utf-8'));
}

// Gera o config.js que o index.html pede (só dados públicos, sem segredos)
app.get('/config.js', (req, res) => {
  const publico = {
    displayName: config.nome,
    cityName: config.cidade,
    latitude: config.latitude,
    longitude: config.longitude,
    trocaFundoHoras: config.trocaFundoHoras,
    fadeSegundos: config.fadeSegundos
  };
  res.type('application/javascript');
  res.send('const CONFIG = ' + JSON.stringify(publico) + ';');
});

app.use(express.static(path.join(__dirname, 'public')));

// Passo 1: abrir esta rota no navegador UMA VEZ para autorizar o app
app.get('/login', (req, res) => {
  const scope = 'user-read-currently-playing user-read-playback-state';
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: CLIENT_ID,
    scope,
    redirect_uri: REDIRECT_URI,
  });
  res.redirect(`https://accounts.spotify.com/authorize?${params.toString()}`);
});

// Passo 2: Spotify redireciona pra cá com o código de autorização
app.get('/callback', async (req, res) => {
  const code = req.query.code;
  if (!code) return res.status(400).send('Código de autorização ausente.');

  try {
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: REDIRECT_URI,
    });

    const authHeader = Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64');

    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${authHeader}`,
      },
      body,
    });

    const data = await response.json();
    if (data.error) throw new Error(data.error_description || data.error);

    saveTokens({ refresh_token: data.refresh_token });
    res.send('<h2>Conectado ao Spotify com sucesso! Pode fechar esta aba e abrir o painel.</h2>');
  } catch (err) {
    console.error(err);
    res.status(500).send('Erro ao autenticar: ' + err.message);
  }
});

// Guarda o access_token em memória (vale ~1h) para não renovar a cada consulta
let accessToken = null;
let accessTokenExpiraEm = 0;

// Se o Spotify limitar as consultas (429), guardamos até quando e não insistimos
let bloqueadoAte = 0;

async function getAccessToken() {
  if (accessToken && Date.now() < accessTokenExpiraEm) return accessToken;

  const tokens = loadTokens();
  if (!tokens || !tokens.refresh_token) {
    throw new Error('NOT_AUTHENTICATED');
  }

  const authHeader = Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64');
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: tokens.refresh_token,
  });

  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${authHeader}`,
    },
    body,
  });

  const data = await response.json();
  if (data.error) throw new Error(data.error_description || data.error);

  accessToken = data.access_token;
  accessTokenExpiraEm = Date.now() + (data.expires_in - 60) * 1000;
  if (data.refresh_token) saveTokens({ refresh_token: data.refresh_token });
  return accessToken;
}

// Faz um GET na API do Spotify já com o token
async function spotifyGet(url) {
  if (Date.now() < bloqueadoAte) {
    const erro = new Error('RATE_LIMITED');
    erro.retryAfter = Math.ceil((bloqueadoAte - Date.now()) / 1000);
    throw erro;
  }
  const token = await getAccessToken();
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (response.status === 401) accessToken = null; // força renovar na próxima
  if (response.status === 429) {
    const espera = Number(response.headers.get('retry-after')) || 5;
    bloqueadoAte = Date.now() + espera * 1000;
  }
  return response;
}

// Rota que o painel consulta a cada ~1 segundo
app.get('/api/now-playing', async (req, res) => {
  try {
    const response = await spotifyGet('https://api.spotify.com/v1/me/player/currently-playing');

    if (response.status === 429) {
      return res.json({ playing: false, rateLimited: true, retryAfter: Number(response.headers.get('retry-after')) || 5 });
    }
    if (response.status === 204 || response.status === 202 || !response.ok) {
      return res.json({ playing: false });
    }

    const data = await response.json();
    if (!data || !data.item) {
      return res.json({ playing: false });
    }

    res.json({
      playing: data.is_playing,
      id: data.item.id,
      track: data.item.name,
      artist: data.item.artists.map((a) => a.name).join(', '),
      album: data.item.album.name,
      albumArt: data.item.album.images[0]?.url || null,
      progressMs: data.progress_ms,
      durationMs: data.item.duration_ms,
    });
  } catch (err) {
    if (err.message === 'RATE_LIMITED') {
      return res.json({ playing: false, rateLimited: true, retryAfter: err.retryAfter });
    }
    if (err.message === 'NOT_AUTHENTICATED') {
      return res.json({ playing: false, needsAuth: true });
    }
    console.error(err);
    res.status(500).json({ playing: false, error: err.message });
  }
});

// Próximas músicas da fila (o painel mostra as 3 primeiras em "Em foco")
app.get('/api/queue', async (req, res) => {
  try {
    const response = await spotifyGet('https://api.spotify.com/v1/me/player/queue');
    if (!response.ok) return res.json({ queue: [] });

    const data = await response.json();
    const queue = (data.queue || []).slice(0, 3).map((item) => ({
      track: item.name,
      artist: (item.artists || []).map((a) => a.name).join(', '),
      albumArt: item.album?.images?.[1]?.url || item.album?.images?.[0]?.url || null,
    }));
    res.json({ queue });
  } catch (err) {
    console.error(err);
    res.json({ queue: [] });
  }
});

// ---------- Estatísticas do servidor ----------

function getCpuUsage() {
  return new Promise((resolve) => {
    const start = os.cpus();
    setTimeout(() => {
      const end = os.cpus();
      let idleDiff = 0;
      let totalDiff = 0;
      for (let i = 0; i < start.length; i++) {
        const s = start[i].times;
        const e = end[i].times;
        const idle = e.idle - s.idle;
        const total = (e.user - s.user) + (e.nice - s.nice) + (e.sys - s.sys) + (e.idle - s.idle) + (e.irq - s.irq);
        idleDiff += idle;
        totalDiff += total;
      }
      const usage = Math.round(100 - (100 * idleDiff / totalDiff));
      resolve(usage);
    }, 200);
  });
}

// Disco: porcentagem usada da unidade onde o projeto está
async function medirDisco() {
  try {
    const raiz = PLATAFORMA === 'win32' ? path.parse(__dirname).root : '/';
    const s = await fs.promises.statfs(raiz);
    const total = s.blocks * s.bsize;
    const livre = s.bavail * s.bsize;
    return Math.round(100 * (total - livre) / total);
  } catch (err) {
    return null;
  }
}

// Temperatura do processador (só Linux; no Windows volta null)
function lerTemperatura() {
  if (PLATAFORMA !== 'linux') return null;
  try {
    const miligraus = Number(fs.readFileSync('/sys/class/thermal/thermal_zone0/temp', 'utf-8'));
    return Math.round(miligraus / 1000);
  } catch (err) {
    return null;
  }
}

// Rede: lê os bytes recebidos/enviados (só Linux) e calcula Mbps
// desde a última consulta. A primeira consulta sempre mostra 0.
let ultimaRede = null;

function lerContadoresRede() {
  const linhas = fs.readFileSync('/proc/net/dev', 'utf-8').split('\n').slice(2);
  let rx = 0;
  let tx = 0;
  for (const linha of linhas) {
    const [nome, resto] = linha.split(':');
    if (!resto || nome.trim() === 'lo') continue;
    const campos = resto.trim().split(/\s+/);
    rx += Number(campos[0]);
    tx += Number(campos[8]);
  }
  return { rx, tx };
}

async function medirRede() {
  if (PLATAFORMA !== 'linux') return { down: null, up: null };
  try {
    const agora = Date.now();
    const atual = lerContadoresRede();
    let down = 0;
    let up = 0;
    if (ultimaRede) {
      const segundos = (agora - ultimaRede.t) / 1000;
      if (segundos > 0) {
        down = ((atual.rx - ultimaRede.rx) * 8) / segundos / 1e6;
        up = ((atual.tx - ultimaRede.tx) * 8) / segundos / 1e6;
      }
    }
    ultimaRede = { ...atual, t: agora };
    return { down: Math.max(0, +down.toFixed(1)), up: Math.max(0, +up.toFixed(1)) };
  } catch (err) {
    return { down: null, up: null };
  }
}

// Ping: manda 1 pacote para 1.1.1.1 e lê o tempo de resposta
async function medirPing() {
  const args = PLATAFORMA === 'win32'
    ? ['-n', '1', '-w', '1000', '1.1.1.1']
    : ['-c', '1', '-W', '1', '1.1.1.1'];
  try {
    const { stdout } = await execFileP('ping', args, { timeout: 3000 });
    const m = stdout.match(/(?:time|tempo|tiempo)[=<]\s*([\d.]+)\s*ms/i);
    return m ? Math.round(Number(m[1])) : null;
  } catch (err) {
    return null;
  }
}

// Rota que o painel consulta pra mostrar uso do servidor
app.get('/api/system-stats', async (req, res) => {
  const [cpu, disk, rede, ping] = await Promise.all([
    getCpuUsage(),
    medirDisco(),
    medirRede(),
    medirPing(),
  ]);
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const ram = Math.round(100 * (totalMem - freeMem) / totalMem);

  res.json({
    cpu,
    ram,
    disk,
    uptime: Math.floor(os.uptime()),
    temp: lerTemperatura(),
    net: { down: rede.down, up: rede.up, ping },
  });
});

// ---------- Serviços (Docker e systemd) ----------

// Status dos serviços. Se o Docker não estiver disponível, os serviços
// do tipo docker voltam como "não encontrados", e os do systemd continuam funcionando.
app.get('/api/docker', async (req, res) => {
  let containers = [];
  let dockerOk = true;
  try {
    const { stdout } = await execFileP(
      'docker',
      ['ps', '-a', '--format', '{{.Names}}|{{.Image}}|{{.State}}'],
      { timeout: 5000 }
    );
    containers = stdout
      .split('\n')
      .filter(Boolean)
      .map((linha) => {
        const [name, image, state] = linha.split('|');
        return { name, image, state };
      });
  } catch (err) {
    dockerOk = false;
  }

    const services = await Promise.all(SERVICOS.map(async (s) => {
    if (s.tipo === 'processo') {
      const st = await statusProcesso(s.busca);
      return { key: s.key, nome: s.nome, ...st };
    }
    
    if (s.tipo === 'systemd') {
      const st = await statusSystemd(s.unidade);
      return { key: s.key, nome: s.nome, ...st };
    }

    if (!dockerOk) {
      return { key: s.key, nome: s.nome, found: false, running: false };
    }

    const container = containers.find((c) => {
      const texto = `${c.name} ${c.image}`.toLowerCase();
      return s.match.some((palavra) => texto.includes(palavra));
    });
    return {
      key: s.key,
      nome: s.nome,
      found: !!container,
      running: container ? container.state === 'running' : false,
    };
  }));

  res.json(dockerOk ? { services } : { error: 'DOCKER_UNAVAILABLE', services });
});

// Lista as imagens da pasta public/backgrounds para o painel trocar o fundo
app.get('/api/backgrounds', (req, res) => {
  const pasta = path.join(__dirname, 'public', 'backgrounds');
  if (!fs.existsSync(pasta)) return res.json([]);
  const arquivos = fs.readdirSync(pasta)
    .filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f))
    .sort();
  res.json(arquivos);
});

app.listen(PORT, () => {
  console.log(`Painel rodando em http://localhost:${PORT}`);
  console.log(`Se ainda não conectou o Spotify, acesse http://localhost:${PORT}/login uma vez.`);
});