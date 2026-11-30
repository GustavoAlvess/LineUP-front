// Login e cadastro
function telaAuth(el, modo) {
  const login = modo === 'login';
  el.innerHTML = `
  <section class="auth">
    <div class="auth-art">
      <div class="auth-art-inner">
        <span class="eyebrow">LineUP</span>
        <h2>Seu ingresso.<br>Sua agenda.<br><em>Seu evento.</em></h2>
        <p>Compre ingressos, monte sua programação favorita e entre no evento com um toque NFC.</p>
      </div>
    </div>
    <div class="auth-form-wrap">
      <form class="auth-form" novalidate>
        <h1>${login ? 'Entrar' : 'Criar conta'}</h1>
        <p class="muted">${login ? 'Bem-vindo de volta! Acesse sua conta.' : 'Cadastre-se para comprar ingressos.'}</p>
        ${login ? '' : `
        <label class="field"><span>Nome completo</span>
          <input name="nome" required maxlength="255" autocomplete="name" placeholder="Seu nome"></label>`}
        <label class="field"><span>E-mail</span>
          <input name="email" type="email" required autocomplete="email" placeholder="voce@email.com"></label>
        <label class="field"><span>Senha</span>
          <input name="senha" type="password" required minlength="8" maxlength="72"
            autocomplete="${login ? 'current-password' : 'new-password'}" placeholder="${login ? '••••••••' : 'Mínimo de 8 caracteres'}"></label>
        <div class="form-erro"></div>
        <button class="btn btn-primary btn-block" type="submit">${login ? 'Entrar' : 'Criar conta'}</button>
        <p class="auth-switch">${login
          ? 'Ainda não tem conta? <a href="#/cadastro">Cadastre-se</a>'
          : 'Já tem conta? <a href="#/login">Entrar</a>'}</p>
        ${window.LINEUP_CONFIG.DEMO && login ? `
        <div class="demo-contas">
          <small>Contas de teste (senha 12345678):</small>
          ${['participante', 'organizador', 'equipe'].map((p) => `<button type="button" class="chip" data-email="${p}@lineup.com">${p}</button>`).join('')}
        </div>` : ''}
      </form>
    </div>
  </section>`;

  const form = el.querySelector('form');
  form.querySelectorAll('[data-email]').forEach((b) => b.addEventListener('click', () => {
    form.email.value = b.dataset.email;
    form.senha.value = '12345678';
  }));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const dados = LU.formDados(form);
    const caixaErro = form.querySelector('.form-erro');
    caixaErro.innerHTML = '';

    if (!login && dados.nome.trim().length < 2) {
      caixaErro.innerHTML = LU.erroBox('Informe seu nome.');
      return;
    }
    if (!dados.email.includes('@')) {
      caixaErro.innerHTML = LU.erroBox('Informe um e-mail válido.');
      return;
    }
    if (dados.senha.length < 8) {
      caixaErro.innerHTML = LU.erroBox('A senha deve ter pelo menos 8 caracteres.');
      return;
    }

    try {
      const resp = await LU.carregando(form.querySelector('[type=submit]'),
        () => (login ? LU.api.login(dados) : LU.api.cadastro(dados)));
      LU.auth.salvar(resp);
      LU.toast(login ? `Olá, ${resp.usuario.nome.split(' ')[0]}!` : 'Conta criada com sucesso!');
      const voltar = sessionStorage.getItem('lineup_voltar');
      sessionStorage.removeItem('lineup_voltar');
      location.hash = voltar || LU.auth.home();
    } catch (erro) {
      caixaErro.innerHTML = LU.erroBox(erro);
    }
  });
}

LU.pages.login = (el) => {
  if (LU.auth.usuario()) { location.hash = LU.auth.home(); return; }
  telaAuth(el, 'login');
};
LU.pages.cadastro = (el) => {
  if (LU.auth.usuario()) { location.hash = LU.auth.home(); return; }
  telaAuth(el, 'cadastro');
};
