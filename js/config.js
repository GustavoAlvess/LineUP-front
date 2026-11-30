// Configuração do front-end LineUP
// API_URL: endereço onde o backend (LineUP-back) está rodando.
// DEMO: true usa dados falsos em memória (útil para apresentar sem backend).
//       Também dá para ativar abrindo a página com ?demo na URL.
window.LINEUP_CONFIG = {
  API_URL: 'https://lineup-api-4uep.onrender.com',
  DEMO: new URLSearchParams(location.search).has('demo'),
};
