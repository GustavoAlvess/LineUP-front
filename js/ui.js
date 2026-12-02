// Utilitários de interface compartilhados por todas as páginas
window.LU = window.LU || {};
LU.pages = {};

LU.esc = (valor) => String(valor ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

LU.fmtData = (d) => new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
LU.fmtHora = (d) => new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
LU.fmtDataHora = (d) => `${LU.fmtData(d)} · ${LU.fmtHora(d)}`;
LU.fmtDia = (d) => new Date(d).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });
LU.fmtMoeda = (v) => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

LU.dataBloco = (d) => {
  const data = new Date(d);
  return {
    dia: String(data.getDate()).padStart(2, '0'),
    mes: data.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '').toUpperCase(),
  };
};

// Converte uma data ISO para o formato aceito por <input type="datetime-local">
LU.paraInputLocal = (d) => {
  if (!d) return '';
  const data = new Date(d);
  const off = data.getTimezoneOffset() * 60000;
  return new Date(data.getTime() - off).toISOString().slice(0, 16);
};
LU.deInputLocal = (v) => (v ? new Date(v).toISOString() : undefined);

LU.STATUS_EVENTO = {
  RASCUNHO: { label: 'Rascunho', cls: 'muted' },
  PUBLICADO: { label: 'Publicado', cls: 'info' },
  AO_VIVO: { label: 'Ao vivo', cls: 'live' },
  FINALIZADO: { label: 'Finalizado', cls: 'muted' },
};
LU.STATUS_INGRESSO = {
  VALIDO: { label: 'Válido', cls: 'ok' },
  UTILIZADO: { label: 'Utilizado', cls: 'muted' },
  CANCELADO: { label: 'Cancelado', cls: 'err' },
};
LU.badge = (mapa, status) => {
  const s = mapa[status] || { label: status, cls: 'muted' };
  return `<span class="badge badge-${s.cls}">${LU.esc(s.label)}</span>`;
};

LU.urlCapa = (valor) => {
  if (!valor) return '';
  if (/^\/eventos\/capas\/[0-9a-f-]{36}$/.test(valor)) {
    return window.LINEUP_CONFIG.API_URL.replace(/\/$/, '') + valor;
  }
  if (window.LINEUP_CONFIG.DEMO && /^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(valor)) {
    return valor;
  }
  try {
    const url = new URL(valor);
    if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password) return url.href;
  } catch { /* Sem capa válida */ }
  return '';
};

// Cor de capa gerada a partir do id, para eventos sem imagem
LU.capa = (evento) => {
  const url = LU.urlCapa(evento.bannerUrl);
  if (url) {
    return `background-image:url(${LU.esc(JSON.stringify(url))})`;
  }
  let h = 0;
  for (const c of String(evento.id || evento.titulo)) h = (h * 31 + c.charCodeAt(0)) % 360;
  return `background-image:linear-gradient(135deg,hsl(${h} 80% 55%),hsl(${(h + 70) % 360} 85% 35%))`;
};

LU.loading = (texto = 'Carregando...') => `<div class="loading"><span class="spinner"></span>${LU.esc(texto)}</div>`;
LU.vazio = (titulo, texto = '', acao = '') => `
  <div class="empty">
    <div class="empty-icon">◎</div>
    <h3>${LU.esc(titulo)}</h3>
    ${texto ? `<p>${LU.esc(texto)}</p>` : ''}
    ${acao}
  </div>`;
LU.erroBox = (erro) => `<div class="alert alert-err">${LU.esc(erro.message || erro)}</div>`;

LU.toast = (mensagem, tipo = 'ok') => {
  const area = document.getElementById('toasts');
  const t = document.createElement('div');
  t.className = `toast toast-${tipo}`;
  t.textContent = mensagem;
  area.appendChild(t);
  setTimeout(() => t.classList.add('out'), 3200);
  setTimeout(() => t.remove(), 3700);
};

// Modal simples. Retorna o elemento para que a página adicione listeners.
LU.modal = (html) => {
  const fundo = document.createElement('div');
  fundo.className = 'modal-bg';
  fundo.innerHTML = `<div class="modal" role="dialog" aria-modal="true">
    <button class="modal-close" aria-label="Fechar">×</button>${html}</div>`;
  const fechar = () => fundo.remove();
  fundo.addEventListener('click', (e) => { if (e.target === fundo) fechar(); });
  fundo.querySelector('.modal-close').addEventListener('click', fechar);
  document.body.appendChild(fundo);
  fundo.fechar = fechar;
  return fundo;
};

LU.confirmar = (titulo, texto, botao = 'Confirmar', perigo = false) => new Promise((resolve) => {
  const m = LU.modal(`<h2>${LU.esc(titulo)}</h2><p class="muted">${LU.esc(texto)}</p>
    <div class="modal-actions">
      <button class="btn btn-ghost" data-r="0">Cancelar</button>
      <button class="btn ${perigo ? 'btn-danger' : 'btn-primary'}" data-r="1">${LU.esc(botao)}</button>
    </div>`);
  m.querySelectorAll('[data-r]').forEach((b) => b.addEventListener('click', () => {
    m.fechar();
    resolve(b.dataset.r === '1');
  }));
  m.querySelector('.modal-close').addEventListener('click', () => resolve(false));
});

// Trava o botão enquanto uma ação assíncrona roda
LU.carregando = async (botao, fn) => {
  const texto = botao.innerHTML;
  botao.disabled = true;
  botao.innerHTML = '<span class="spinner sm"></span>';
  try {
    return await fn();
  } finally {
    botao.disabled = false;
    botao.innerHTML = texto;
  }
};

LU.formDados = (form) => Object.fromEntries(new FormData(form).entries());

// Código de barras decorativo gerado a partir do token NFC
LU.barcode = (token) => {
  const hex = String(token || '').slice(0, 48);
  let x = 0;
  const barras = [];
  for (const c of hex) {
    const v = parseInt(c, 16) || 1;
    const w = (v % 3) + 1;
    barras.push(`<rect x="${x}" y="0" width="${w}" height="40"/>`);
    x += w + ((v >> 2) % 2) + 1;
  }
  return `<svg class="barcode" viewBox="0 0 ${x} 40" preserveAspectRatio="none">${barras.join('')}</svg>`;
};
