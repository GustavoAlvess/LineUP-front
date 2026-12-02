LU.pages.monitor = (el) => {
  const { API_URL, DEMO } = window.LINEUP_CONFIG;
  const usuarioId = LU.auth.usuario().id;
  let encerrarConexao;
  let timer;

  el.innerHTML = `
    <section class="monitor" aria-label="Monitor de acesso">
      <div class="monitor-toolbar">
        <a href="#/checkin" class="btn btn-ghost">Voltar ao check-in</a>
        <form class="monitor-form">
          <label class="field"><span>Ponto de acesso</span>
            <input name="ponto" required maxlength="150" placeholder="Ex.: Portão A"
              value="${LU.esc(localStorage.getItem('lineup_ponto') || '')}"></label>
          <button class="btn btn-primary" type="submit">Conectar</button>
        </form>
        <button class="btn btn-ghost" type="button" data-tela-cheia>Tela cheia</button>
      </div>
      <div class="monitor-result" role="status" aria-atomic="true">
        <span class="monitor-icon" aria-hidden="true"></span>
        <h1>Monitor de acesso</h1>
        <p>Conecte o monitor ao ponto de acesso do leitor.</p>
      </div>
    </section>`;

  const painel = el.querySelector('.monitor');
  const form = painel.querySelector('form');
  const pontoInput = form.elements.ponto;
  const titulo = painel.querySelector('h1');
  const mensagem = painel.querySelector('.monitor-result p');
  const icone = painel.querySelector('.monitor-icon');

  function mostrar(texto, detalhe = '', estado = '') {
    clearTimeout(timer);
    painel.dataset.estado = estado;
    icone.textContent = estado === 'liberado' ? '✓' : estado === 'negado' ? '×' : '';
    titulo.textContent = texto;
    mensagem.textContent = detalhe;
  }

  const aguardar = (ponto) => mostrar('Aguardando leitura...', ponto);

  function receber(dados, ponto) {
    mostrar(dados.liberado ? 'Acesso Liberado' : 'Acesso Negado', dados.mensagem,
      dados.liberado ? 'liberado' : 'negado');
    timer = setTimeout(() => aguardar(ponto), 4000);
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const ponto = pontoInput.value.trim();
    if (!ponto) {
      mostrar('Informe o ponto de acesso');
      return;
    }
    encerrarConexao?.();
    localStorage.setItem('lineup_ponto', ponto);

    if (DEMO) {
      const canal = LU.abrirCanalCheckinDemo(usuarioId, ponto);
      canal.onmessage = ({ data }) => receber(data, ponto);
      encerrarConexao = () => canal.close();
      aguardar(ponto);
      return;
    }

    mostrar('Conectando...', ponto);
    const script = document.createElement('script');
    let socket;
    let ativo = true;
    encerrarConexao = () => {
      ativo = false;
      script.remove();
      socket?.disconnect();
    };
    script.src = API_URL.replace(/\/$/, '') + '/socket.io/socket.io.min.js';
    script.onerror = () => {
      if (ativo) mostrar('Monitor indisponível', 'Verifique a conexão e tente conectar novamente.');
    };
    script.onload = () => {
      if (!ativo) return;
      socket = window.io(API_URL, {
        auth: (callback) => callback({ token: LU.auth.token(), ponto }),
      });
      socket.on('connect', () => aguardar(ponto));
      socket.on('checkin:resultado', (dados) => receber(dados, ponto));
      socket.on('connect_error', (erro) => {
        if (socket.active) mostrar('Reconectando...', ponto);
        else mostrar('Conexão recusada', erro.message);
      });
      socket.on('disconnect', (motivo) => {
        if (!ativo) return;
        if (motivo === 'io server disconnect') mostrar('Monitor desconectado', 'Entre novamente para continuar.');
        else mostrar('Reconectando...', ponto);
      });
    };
    document.head.append(script);
  });

  const telaCheia = painel.querySelector('[data-tela-cheia]');
  telaCheia.hidden = !document.fullscreenEnabled;
  telaCheia.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await painel.requestFullscreen();
    } catch {
      LU.toast('Não foi possível alternar a tela cheia.', 'err');
    }
  });

  window.addEventListener('hashchange', () => {
    clearTimeout(timer);
    encerrarConexao?.();
  }, { once: true });

  if (pontoInput.value.trim()) form.requestSubmit();
};
