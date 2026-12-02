// Roteador (hash) + barra de navegação
const ROTAS = [
  { re: /^\/$/, page: 'home' },
  { re: /^\/evento\/([^/]+)$/, page: 'evento' },
  { re: /^\/login$/, page: 'login' },
  { re: /^\/cadastro$/, page: 'cadastro' },
  { re: /^\/ingressos$/, page: 'ingressos', perfis: ['PARTICIPANTE'] },
  { re: /^\/painel$/, page: 'painel', perfis: ['ORGANIZADOR'] },
  { re: /^\/painel\/novo$/, page: 'eventoForm', perfis: ['ORGANIZADOR'] },
  { re: /^\/painel\/evento\/([^/]+)(?:\/(\w+))?$/, page: 'gerenciar', perfis: ['ORGANIZADOR'] },
  { re: /^\/checkin$/, page: 'checkin', perfis: ['ORGANIZADOR', 'EQUIPE'] },
  { re: /^\/monitor$/, page: 'monitor', perfis: ['ORGANIZADOR', 'EQUIPE'] },
];

LU.renderNav = () => {
  const u = LU.auth.usuario();
  const links = [['#/', 'Eventos']];
  if (u?.perfil === 'PARTICIPANTE') links.push(['#/ingressos', 'Meus ingressos']);
  if (u?.perfil === 'ORGANIZADOR') links.push(['#/painel', 'Painel'], ['#/checkin', 'Check-in']);
  if (u?.perfil === 'EQUIPE') links.push(['#/checkin', 'Check-in']);
  if (LU.auth.tem('ORGANIZADOR', 'EQUIPE')) links.push(['#/monitor', 'Monitor']);

  const atual = location.hash || '#/';
  document.getElementById('nav-links').innerHTML = links.map(([href, txt]) => {
    const ativo = href === '#/' ? atual === '#/' || atual.startsWith('#/evento') : atual.startsWith(href);
    return `<a href="${href}" class="${ativo ? 'active' : ''}">${txt}</a>`;
  }).join('');

  document.getElementById('nav-user').innerHTML = u
    ? `<div class="user-chip">
         <span class="avatar">${LU.esc(u.nome.trim()[0] || '?').toUpperCase()}</span>
         <span class="user-info"><strong>${LU.esc(u.nome.split(' ')[0])}</strong><small>${LU.esc(u.perfil.toLowerCase())}</small></span>
       </div>
       <button class="btn btn-ghost btn-sm" id="btn-sair">Sair</button>`
    : `<a href="#/login" class="btn btn-ghost btn-sm">Entrar</a>
       <a href="#/cadastro" class="btn btn-primary btn-sm">Criar conta</a>`;
  document.getElementById('btn-sair')?.addEventListener('click', () => LU.auth.sair());
};

async function navegar() {
  const caminho = (location.hash || '#/').slice(1) || '/';
  const app = document.getElementById('app');
  document.body.classList.remove('menu-open');
  LU.renderNav();
  window.scrollTo(0, 0);

  const rota = ROTAS.find((r) => r.re.test(caminho));
  if (!rota) {
    app.innerHTML = LU.vazio('Página não encontrada', 'O endereço acessado não existe.', '<a class="btn btn-primary" href="#/">Ver eventos</a>');
    return;
  }

  if (rota.perfis) {
    const usuario = LU.auth.usuario();
    if (!usuario) {
      sessionStorage.setItem('lineup_voltar', location.hash);
      LU.toast('Faça login para continuar.', 'info');
      location.hash = '#/login';
      return;
    }
    if (!rota.perfis.includes(usuario.perfil)) {
      app.innerHTML = LU.vazio('Acesso restrito', 'Seu perfil não tem permissão para acessar esta página.', `<a class="btn btn-primary" href="${LU.auth.home()}">Voltar</a>`);
      return;
    }
  }

  const params = caminho.match(rota.re).slice(1);
  app.innerHTML = LU.loading();
  try {
    await LU.pages[rota.page](app, ...params);
  } catch (erro) {
    console.error(erro);
    app.innerHTML = `<section class="container page">${LU.erroBox(erro)}
      <a class="btn btn-ghost" href="#/">Voltar ao início</a></section>`;
  }
}

window.addEventListener('hashchange', navegar);
window.addEventListener('DOMContentLoaded', () => {
  if (window.LINEUP_CONFIG.DEMO) {
    document.getElementById('demo-bar').hidden = false;
  }
  document.getElementById('menu-toggle').addEventListener('click', () => document.body.classList.toggle('menu-open'));
  navegar();
});
