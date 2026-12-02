// Cliente HTTP da API LineUP. Todas as chamadas ao backend passam por aqui.
class ApiError extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }
}
LU.ApiError = ApiError;

LU.api = {
  async req(metodo, caminho, corpo) {
    const { API_URL, DEMO } = window.LINEUP_CONFIG;
    if (DEMO) return LU.mock.handle(metodo, caminho, corpo, LU.auth.usuario());

    const multipart = corpo instanceof FormData;
    const headers = multipart ? {} : { 'Content-Type': 'application/json' };
    const token = LU.auth.token();
    if (token) headers.Authorization = `Bearer ${token}`;

    let resposta;
    try {
      resposta = await fetch(API_URL + caminho, {
        method: metodo,
        headers,
        body: corpo === undefined || multipart ? corpo : JSON.stringify(corpo),
      });
    } catch {
      throw new ApiError(0, `Não foi possível conectar à API (${API_URL}). Verifique se o backend está rodando.`);
    }

    if (resposta.status === 204) return null;
    const dados = await resposta.json().catch(() => null);

    if (!resposta.ok) {
      if (resposta.status === 401 && token) {
        LU.auth.limpar();
        LU.renderNav();
      }
      const erro = new ApiError(resposta.status, dados?.erro || `Erro ${resposta.status}`);
      erro.leituraProcessada = resposta.headers.get('X-LineUP-Leitura-Processada') === '1';
      throw erro;
    }
    return dados;
  },

  get(c) { return this.req('GET', c); },
  post(c, b = {}) { return this.req('POST', c, b); },
  put(c, b) { return this.req('PUT', c, b); },
  del(c) { return this.req('DELETE', c); },

  // Autenticação
  login: (dados) => LU.api.post('/auth/login', dados),
  cadastro: (dados) => LU.api.post('/auth/cadastro', dados),

  // Eventos públicos
  eventos: () => LU.api.get('/eventos'),
  evento: (id) => LU.api.get(`/eventos/${id}`),

  // Eventos do organizador
  meusEventos: () => LU.api.get('/eventos/gerenciar'),
  meuEvento: (id) => LU.api.get(`/eventos/gerenciar/${id}`),
  criarEvento: (dados) => LU.api.post('/eventos', dados),
  atualizarEvento: (id, dados) => LU.api.put(`/eventos/${id}`, dados),
  removerEvento: (id) => LU.api.del(`/eventos/${id}`),

  // Ingressos
  lotes: (eventoId) => LU.api.get(`/ingressos/eventos/${eventoId}/lotes`),
  criarLote: (eventoId, dados) => LU.api.post(`/ingressos/eventos/${eventoId}/lotes`, dados),
  comprar: (loteId) => LU.api.post(`/ingressos/lotes/${loteId}/comprar`),
  minhasInscricoes: () => LU.api.get('/ingressos/minhas-inscricoes'),

  // Programação
  programacao: (eventoId) => LU.api.get(`/programacao/eventos/${eventoId}`),
  criarItem: (eventoId, dados) => LU.api.post(`/programacao/eventos/${eventoId}`, dados),
  favoritar: (itemId) => LU.api.post(`/programacao/itens/${itemId}/favoritos`),
  desfavoritar: (itemId) => LU.api.del(`/programacao/itens/${itemId}/favoritos`),

  // Check-in e relatório
  validarCheckin: (dados) => LU.api.post('/checkin/validar', dados),
  relatorio: (eventoId) => LU.api.get(`/relatorios/${eventoId}`),
};
