// Check-in (organizador e equipe): valida o token NFC do ingresso
LU.pages.checkin = (el) => {
  const nfcSuportado = 'NDEFReader' in window;
  const plataforma = (() => {
    const ua = navigator.userAgent;
    const so = /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Mac/i.test(ua) ? 'macOS' : 'Linux';
    return `Web · ${so}`;
  })();
  const historico = [];
  let leitor = null;

  el.innerHTML = `
  <section class="container page narrow">
    <div class="page-head"><div><span class="eyebrow">Portaria</span><h1>Check-in</h1></div></div>
    <div class="checkin-grid">
      <div class="block">
        <form id="form-checkin" novalidate>
          <label class="field"><span>Ponto de acesso</span>
            <input name="ponto" required maxlength="150" placeholder="Ex.: Portão A" value="${LU.esc(localStorage.getItem('lineup_ponto') || '')}"></label>
          <label class="field"><span>Código do ingresso (token NFC)</span>
            <input name="token" required autocomplete="off" spellcheck="false" placeholder="Cole ou aproxime a tag NFC" class="mono"></label>
          <div class="checkin-actions">
            ${nfcSuportado ? '<button type="button" class="btn btn-ghost" id="btn-nfc">📶 Ler NFC</button>' : ''}
            <button class="btn btn-primary grow" type="submit">Validar entrada</button>
          </div>
          ${nfcSuportado ? '' : '<p class="muted small">Leitura NFC disponível no Chrome para Android. Aqui, digite ou cole o código.</p>'}
        </form>
      </div>
      <div class="result idle" id="resultado">
        <div class="result-icon">⌁</div>
        <strong>Aguardando leitura</strong>
        <span>Aproxime ou digite o código do ingresso</span>
      </div>
    </div>
    <div class="block">
      <h2>Leituras desta sessão</h2>
      <div id="historico"><p class="muted">Nenhuma leitura ainda.</p></div>
    </div>
  </section>`;

  const form = el.querySelector('form');
  const resultado = el.querySelector('#resultado');

  const mostrar = (tipo, titulo, texto) => {
    const icones = { ok: '✓', warn: '!', err: '✕' };
    resultado.className = `result ${tipo}`;
    resultado.innerHTML = `<div class="result-icon">${icones[tipo]}</div><strong>${LU.esc(titulo)}</strong><span>${LU.esc(texto)}</span>`;
    if (navigator.vibrate) navigator.vibrate(tipo === 'ok' ? 80 : [60, 60, 60]);
  };

  const renderHistorico = () => {
    el.querySelector('#historico').innerHTML = historico.length
      ? `<ul class="history">${historico.map((h) => `
        <li><span class="badge badge-${h.tipo}">${LU.esc(h.titulo)}</span>
          <code>${LU.esc(h.token.slice(0, 10))}…</code><span class="muted">${LU.esc(h.ponto)}</span>
          <span class="muted">${LU.fmtHora(h.em)}</span></li>`).join('')}</ul>`
      : '<p class="muted">Nenhuma leitura ainda.</p>';
  };

  const validar = async () => {
    const ponto = form.ponto.value.trim();
    const token = form.token.value.trim();
    if (!ponto) { form.ponto.focus(); LU.toast('Informe o ponto de acesso.', 'err'); return; }
    if (!token) { form.token.focus(); return; }
    localStorage.setItem('lineup_ponto', ponto);

    let tipo; let titulo; let texto;
    try {
      await LU.carregando(form.querySelector('[type=submit]'), () => LU.api.validarCheckin({
        token_nfc: token, nome_ponto_acesso: ponto, plataforma_dispositivo: plataforma,
      }));
      [tipo, titulo, texto] = ['ok', 'Entrada liberada', `Check-in registrado em ${ponto}.`];
    } catch (erro) {
      if (erro.status === 400 && /utilizado/i.test(erro.message)) {
        [tipo, titulo, texto] = ['warn', 'Ingresso já utilizado', erro.message];
      } else if (erro.status === 404) {
        [tipo, titulo, texto] = ['err', 'Ingresso inválido', 'Código não encontrado ou cancelado.'];
      } else {
        [tipo, titulo, texto] = ['err', 'Erro na validação', erro.message];
      }
    }
    mostrar(tipo, titulo, texto);
    historico.unshift({ tipo, titulo, token, ponto, em: new Date() });
    renderHistorico();
    form.token.value = '';
    form.token.focus();
  };

  form.addEventListener('submit', (e) => { e.preventDefault(); validar(); });

  el.querySelector('#btn-nfc')?.addEventListener('click', async (e) => {
    const b = e.currentTarget;
    if (leitor) { leitor.abort(); leitor = null; b.textContent = '📶 Ler NFC'; return; }
    try {
      leitor = new AbortController();
      const ndef = new window.NDEFReader();
      await ndef.scan({ signal: leitor.signal });
      b.textContent = '■ Parar leitura';
      LU.toast('Leitor NFC ativo. Aproxime o ingresso.', 'info');
      ndef.onreading = ({ message }) => {
        const registro = message.records.find((r) => r.recordType === 'text');
        if (!registro) return;
        form.token.value = new TextDecoder(registro.encoding || 'utf-8').decode(registro.data).trim();
        validar();
      };
    } catch (erro) {
      leitor = null;
      LU.toast(`NFC: ${erro.message}`, 'err');
    }
  });

  // Ao sair da página, desliga o leitor NFC
  window.addEventListener('hashchange', () => leitor?.abort(), { once: true });
  form[form.ponto.value ? 'token' : 'ponto'].focus();
};
