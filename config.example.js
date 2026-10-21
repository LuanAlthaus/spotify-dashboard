// config.example.js
// Copie este arquivo para "config.js" e preencha com os seus dados.
module.exports = {
  // --- Dados da pessoa ---
  nome: "SEU_NOME",
  cidade: "SUA_CIDADE",
  latitude: 0,
  longitude: 0,

  // --- Spotify API (https://developer.spotify.com/dashboard) ---
  // Redirect URI a cadastrar no painel: http://127.0.0.1:4123/callback
  spotifyClientId: "COLE_AQUI",
  spotifyClientSecret: "COLE_AQUI",

  // --- Servidor local ---
  porta: 4123,

  // --- Fundos ---
  trocaFundoHoras: 2,
  fadeSegundos: 2
};