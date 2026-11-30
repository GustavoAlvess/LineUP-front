// Sessão do usuário (token JWT + dados básicos) guardada no localStorage
LU.auth = {
  CHAVE_TOKEN: 'lineup_token',
  CHAVE_USUARIO: 'lineup_usuario',

  token() {
    const token = localStorage.getItem(this.CHAVE_TOKEN);
    if (token && this.expirado(token)) {
      this.limpar();
      return null;
    }
    return token;
  },

  usuario() {
    if (!this.token()) return null;
    try {
      return JSON.parse(localStorage.getItem(this.CHAVE_USUARIO));
    } catch {
      return null;
    }
  },

  perfil() {
    return this.usuario()?.perfil || null;
  },

  tem(...perfis) {
    return perfis.includes(this.perfil());
  },

  salvar({ token, usuario }) {
    localStorage.setItem(this.CHAVE_TOKEN, token);
    localStorage.setItem(this.CHAVE_USUARIO, JSON.stringify(usuario));
  },

  limpar() {
    localStorage.removeItem(this.CHAVE_TOKEN);
    localStorage.removeItem(this.CHAVE_USUARIO);
  },

  sair(avisar = true) {
    this.limpar();
    LU.renderNav();
    if (avisar) LU.toast('Você saiu da sua conta.');
    location.hash = '#/';
  },

  // Lê o campo exp do JWT (sem validar assinatura — isso é papel do backend)
  expirado(token) {
    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      return payload.exp ? payload.exp * 1000 < Date.now() : false;
    } catch {
      return false;
    }
  },

  // Rota inicial de cada perfil após login
  home() {
    const perfil = this.perfil();
    if (perfil === 'ORGANIZADOR') return '#/painel';
    if (perfil === 'EQUIPE') return '#/checkin';
    return '#/';
  },
};

// Favoritos da programação: a API não tem rota para listar, então
// guardamos localmente quais itens o usuário favoritou.
LU.favoritos = {
  chave() {
    return `lineup_favoritos_${LU.auth.usuario()?.id || 'anon'}`;
  },
  lista() {
    try {
      return new Set(JSON.parse(localStorage.getItem(this.chave())) || []);
    } catch {
      return new Set();
    }
  },
  definir(itemId, ativo) {
    const set = this.lista();
    if (ativo) set.add(itemId); else set.delete(itemId);
    localStorage.setItem(this.chave(), JSON.stringify([...set]));
  },
};
