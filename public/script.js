// Os dados pessoais (nome, cidade, coordenadas) ficam em config.js

// ---------- Palco fixo 1920x1080 (escala para qualquer tela) ----------
const stageEl = document.getElementById('stage');

function ajustarPalco() {
  const escala = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
  stageEl.style.transform = `translate(-50%, -50%) scale(${escala})`;
}
ajustarPalco();
window.addEventListener('resize', ajustarPalco);

// ---------- Relógio e data ----------
const clockEl = document.getElementById('clock');
const dateEl = document.getElementById('date');

const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

function tickClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  clockEl.innerHTML = `${hh}:${mm}<span class="clock-sec">:${ss}</span>`;
  dateEl.textContent = `${DIAS[now.getDay()]}, ${now.getDate()} de ${MESES[now.getMonth()]}`;
}
tickClock();
setInterval(tickClock, 1000);

// ---------- Tocando agora ----------
const npIdle = document.getElementById('np-idle');
const npActive = document.getElementById('np-active');
const npArt = document.getElementById('np-art');
const npTrack = document.getElementById('np-track');
const npArtist = document.getElementById('np-artist');
const npProgress = document.getElementById('np-progress');
const npTimeNow = document.getElementById('np-time-now');
const npTimeLeft = document.getElementById('np-time-left');
const iconPause = document.getElementById('icon-pause');
const iconPlay = document.getElementById('icon-play');
const queueEl = document.getElementById('queue');
const queueList = document.getElementById('queue-list');

const INTERVALO_MS = 3000;          // tocando
const INTERVALO_PAUSADO_MS = 6000;  // pausado ou sem música

let temMusica = false;
let tocando = false;
let progressoMs = 0;
let duracaoMs = 0;
let recebidoEm = 0;
let musicaId = null;
let timerConsulta = null;

function formatarTempo(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const min = Math.floor(total / 60);
  const seg = String(total % 60).padStart(2, '0');
  return `${min}:${seg}`;
}

function agendarConsulta(ms) {
  clearTimeout(timerConsulta);
  timerConsulta = setTimeout(fetchNowPlaying, ms);
}

function mostrarSilencio(texto) {
  npIdle.textContent = texto || 'Silêncio no momento';
  temMusica = false;
  tocando = false;
  musicaId = null;
  npIdle.hidden = false;
  npActive.hidden = true;
  queueEl.hidden = true;
}

function mostrarPlayPause() {
  iconPause.style.display = tocando ? 'block' : 'none';
  iconPlay.style.display = tocando ? 'none' : 'block';
}

async function fetchNowPlaying() {
  let proxima = INTERVALO_MS;
  try {
    const res = await fetch('/api/now-playing');
    const data = await res.json();

    if (data.rateLimited) {
      proxima = ((data.retryAfter || 5) + 1) * 1000;
      const volta = new Date(Date.now() + proxima);
      const hh = String(volta.getHours()).padStart(2, '0');
      const mm = String(volta.getMinutes()).padStart(2, '0');
      mostrarSilencio(`Spotify em pausa até ${hh}:${mm}`);
    } else if (!data.track) {
      mostrarSilencio();
      proxima = INTERVALO_PAUSADO_MS;
    } else {
      temMusica = true;
      tocando = data.playing;
      progressoMs = data.progressMs;
      duracaoMs = data.durationMs;
      recebidoEm = performance.now();

      npIdle.hidden = true;
      npActive.hidden = false;

      if (data.id !== musicaId) {
        musicaId = data.id;
        npTrack.textContent = data.track;
        npArtist.textContent = data.artist;
        if (data.albumArt) npArt.src = data.albumArt;
        fetchQueue();
      }

      mostrarPlayPause();

      if (!tocando) proxima = INTERVALO_PAUSADO_MS;

      const falta = duracaoMs - progressoMs;
      if (tocando && falta > 0 && falta < 1000) proxima = falta + 250;
    }
  } catch (err) {
    console.error('Erro ao buscar now-playing:', err);
    proxima = 3000;
  }
  agendarConsulta(proxima);
}

function atualizarProgresso() {
  if (!temMusica) return;
  let atual = progressoMs;
  if (tocando) atual += performance.now() - recebidoEm;
  atual = Math.min(atual, duracaoMs);

  npProgress.style.width = `${(atual / duracaoMs) * 100}%`;
  npTimeNow.textContent = formatarTempo(atual);
  npTimeLeft.textContent = '-' + formatarTempo(duracaoMs - atual);
}
setInterval(atualizarProgresso, 200);

fetchNowPlaying();

// ---------- Em seguida (fila) ----------
async function fetchQueue() {
  try {
    const res = await fetch('/api/queue');
    const data = await res.json();
    desenharFila(data.queue || []);
  } catch (err) {
    console.error('Erro ao buscar fila:', err);
  }
}

function desenharFila(lista) {
  queueList.innerHTML = '';
  queueEl.hidden = lista.length === 0;

  lista.forEach((item) => {
    const linha = document.createElement('div');
    linha.className = 'queue-item';

    const img = document.createElement('img');
    if (item.albumArt) img.src = item.albumArt;
    img.alt = '';

    const texto = document.createElement('div');
    texto.className = 'queue-text';

    const titulo = document.createElement('div');
    titulo.className = 'queue-title';
    titulo.textContent = item.track;

    const artista = document.createElement('div');
    artista.className = 'queue-artist';
    artista.textContent = item.artist;

    texto.appendChild(titulo);
    texto.appendChild(artista);
    linha.appendChild(img);
    linha.appendChild(texto);
    queueList.appendChild(linha);
  });
}

setInterval(() => { if (temMusica) fetchQueue(); }, 60000);

// ---------- Clima ----------
const ATTR = 'fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"';
const ICONES = {
  sol: `<svg viewBox="0 0 24 24" ${ATTR}><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`,
  lua: `<svg viewBox="0 0 24 24" ${ATTR}><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>`,
  nuvem: `<svg viewBox="0 0 24 24" ${ATTR}><path d="M7 18h10.5a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.3 9.6 4.2 4.2 0 0 0 7 18z"/></svg>`,
  chuva: `<svg viewBox="0 0 24 24" ${ATTR}><path d="M7 15h10.5a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.3 6.6 4.2 4.2 0 0 0 7 15z"/><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/></svg>`,
};

async function updateWeather() {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${CONFIG.latitude}&longitude=${CONFIG.longitude}&current=temperature_2m,apparent_temperature,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&timezone=auto`;
    const res = await fetch(url);
    const data = await res.json();
    const c = data.current;
    const d = data.daily;

    document.getElementById('weather-temp').textContent = Math.round(c.temperature_2m) + '°C';
    document.getElementById('weather-extra').textContent =
      `Sensação ${Math.round(c.apparent_temperature)}°C  ·  ↑ ${Math.round(d.temperature_2m_max[0])}°  ↓ ${Math.round(d.temperature_2m_min[0])}°`;

    let icone = ICONES.nuvem;
    if (c.weather_code <= 1) icone = c.is_day ? ICONES.sol : ICONES.lua;
    if (c.weather_code >= 51) icone = ICONES.chuva;
    document.getElementById('weather-icon').innerHTML = icone;
  } catch (err) {
    console.error('Erro ao buscar clima:', err);
  }
}
updateWeather();
setInterval(updateWeather, 10 * 60 * 1000);

// ---------- Sistema e rede ----------
const MAX_PONTOS = 60;
const historicoRede = { down: [], up: [] };

function formatarUptime(segundos) {
  if (segundos == null) return '--';
  const d = Math.floor(segundos / 86400);
  const h = Math.floor((segundos % 86400) / 3600);
  const m = Math.floor((segundos % 3600) / 60);
  return `${String(d).padStart(2, '0')}d ${h}h ${m}m`;
}

function atualizarBarra(id, valor) {
  const el = document.getElementById(id);
  el.style.width = (valor ?? 0) + '%';
  el.classList.toggle('hot', valor >= 85);
}

function desenharSpark(id, lista) {
  const max = Math.max(1, ...lista);
  const pontos = lista
    .map((v, i) => `${((i * 300) / (MAX_PONTOS - 1)).toFixed(1)},${(58 - (v / max) * 54).toFixed(1)}`)
    .join(' ');
  document.getElementById(id).querySelector('polyline').setAttribute('points', pontos);
}

function atualizarRede(down, up) {
  document.getElementById('net-down').textContent = down == null ? '--' : down.toFixed(1);
  document.getElementById('net-up').textContent = up == null ? '--' : up.toFixed(1);

  if (down != null) {
    historicoRede.down.push(down);
    if (historicoRede.down.length > MAX_PONTOS) historicoRede.down.shift();
    desenharSpark('spark-down', historicoRede.down);
  }
  if (up != null) {
    historicoRede.up.push(up);
    if (historicoRede.up.length > MAX_PONTOS) historicoRede.up.shift();
    desenharSpark('spark-up', historicoRede.up);
  }
}

async function updateSystemStats() {
  try {
    const d = await (await fetch('/api/system-stats')).json();

    document.getElementById('stat-cpu').textContent = d.cpu + '%';
    document.getElementById('stat-ram').textContent = d.ram + '%';
    document.getElementById('stat-disk').textContent = d.disk == null ? '--' : d.disk + '%';
    atualizarBarra('bar-cpu', d.cpu);
    atualizarBarra('bar-ram', d.ram);
    atualizarBarra('bar-disk', d.disk);

    document.getElementById('stat-uptime').textContent = formatarUptime(d.uptime);
    document.getElementById('stat-temp').textContent = d.temp == null ? '--' : d.temp + '°C';

    document.getElementById('net-ping').textContent = d.net.ping ?? '--';
    atualizarRede(d.net.down, d.net.up);
  } catch (err) {
    console.error('Erro ao buscar stats do servidor:', err);
  }
}
updateSystemStats();
setInterval(updateSystemStats, 5000);

// ---------- Serviços (Docker) ----------
const ICONES_SERVICO = {
  homeassistant: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z"/></svg>`,
  minecraft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M12 12l9-5M12 12v10M12 12L3 7"/></svg>`,
  filebrowser: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M3 6h6l2 2h10v11H3z"/></svg>`,
};

const SLOTS_VAZIOS = 3;

async function updateDocker() {
  const grid = document.getElementById('svc-grid');
  const statusEl = document.getElementById('status-text');
  let lista = [];
  let erro = false;

  try {
    const d = await (await fetch('/api/docker')).json();
    lista = d.services || [];
    erro = !!d.error;
  } catch (err) {
    erro = true;
  }

  grid.innerHTML = '';
  lista.forEach((s) => {
    const el = document.createElement('div');
    el.className = 'slot ' + (s.running ? 'on' : 'off');
    el.title = s.nome;
    el.innerHTML = ICONES_SERVICO[s.key] || '';
    grid.appendChild(el);
  });
  for (let i = 0; i < SLOTS_VAZIOS; i++) {
    const el = document.createElement('div');
    el.className = 'slot empty';
    grid.appendChild(el);
  }

  const ativos = lista.filter((s) => s.running).length;
  document.getElementById('svc-count').textContent = `${ativos} / ${lista.length}`;

  if (erro) {
    statusEl.textContent = 'DOCKER INDISPONÍVEL';
    statusEl.className = 'status-text warn';
  } else if (lista.length && ativos === lista.length) {
    statusEl.textContent = 'TODOS OS SERVIÇOS OK';
    statusEl.className = 'status-text';
  } else {
    statusEl.textContent = `${lista.length - ativos} SERVIÇO(S) PARADO(S)`;
    statusEl.className = 'status-text warn';
  }
}
updateDocker();
setInterval(updateDocker, 10000);

// ---------- Cidade (vem do config.js) ----------
document.getElementById('weather-city').textContent = CONFIG.cityName;

// ---------- Nome (vem do config.js) ----------
document.getElementById('user-name').textContent = CONFIG.displayName;