// Leitor de ingressos da portaria, com envio manual ou por Web NFC.
LU.pages.checkin = (el) => {
  const nfcSuportado = 'NDEFReader' in window;
  const ua = navigator.userAgent;
  const so = /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Mac/i.test(ua) ? 'macOS' : 'Linux';
  let leitor;
  let enviando = false;

  el.innerHTML = `
    <section class="container page narrow">
      <div class="page-head"><div><span class="eyebrow">Portaria</span><h1>Leitor de ingressos</h1></div></div>
      <div class="block">
        <form>
          <label class="field"><span>Ponto de acesso</span>
            <input name="ponto" required maxlength="150" placeholder="Ex.: Portão A" value="${LU.esc(localStorage.getItem('lineup_ponto') || '')}"></label>
          <label class="field"><span>Código do ingresso (token NFC)</span>
            <input name="token" required autocomplete="off" spellcheck="false" placeholder="Cole ou aproxime a tag NFC" class="mono"></label>
          <div class="checkin-actions">
            ${nfcSuportado ? '<button type="button" class="btn btn-ghost" id="btn-nfc">Ler NFC</button>' : ''}
            <button class="btn btn-primary grow" type="submit">Enviar leitura</button>
          </div>
          ${nfcSuportado ? '' : '<p class="muted small">Use o Chrome para Android para ler por NFC. Você também pode digitar ou colar o código.</p>'}
          <p class="muted small checkin-feedback" role="status"></p>
        </form>
      </div>
    </section>`;

  const form = el.querySelector('form');
  const pontoInput = form.elements.ponto;
  const tokenInput = form.elements.token;
  const feedback = form.querySelector('[role=status]');
  const enviar = form.querySelector('[type=submit]');

  async function enviarLeitura(token) {
    const ponto = pontoInput.value.trim();
    if (enviando || !token) return;
    if (!ponto) {
      feedback.textContent = 'Informe o ponto de acesso.';
      pontoInput.focus();
      return;
    }
    localStorage.setItem('lineup_ponto', ponto);

    enviando = true;
    enviar.disabled = true;
    feedback.textContent = 'Enviando…';
    let processada = false;
    try {
      await LU.api.validarCheckin({
        token_nfc: token, nome_ponto_acesso: ponto, plataforma_dispositivo: `Web · ${so}`,
      });
      processada = true;
    } catch (erro) {
      processada = erro.leituraProcessada;
      if (!processada) {
        feedback.textContent = erro.status === 401
          ? 'Sessão expirada. Entre novamente.'
          : 'Não foi possível confirmar o envio. Verifique a conexão e a sessão.';
      }
    } finally {
      enviando = false;
      enviar.disabled = false;
    }
    if (processada && form.isConnected) {
      feedback.textContent = 'Leitura enviada';
      navigator.vibrate?.(60);
      if (tokenInput.value.trim() === token) tokenInput.value = '';
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    enviarLeitura(tokenInput.value.trim());
  });

  el.querySelector('#btn-nfc')?.addEventListener('click', async (event) => {
    const botao = event.currentTarget;
    if (leitor) {
      leitor.abort();
      leitor = null;
      botao.textContent = 'Ler NFC';
      return;
    }
    if (!pontoInput.value.trim()) {
      pontoInput.reportValidity();
      return;
    }

    const sessao = new AbortController();
    leitor = sessao;
    try {
      const ndef = new window.NDEFReader();
      ndef.onreading = ({ message }) => {
        if (sessao.signal.aborted || enviando) return;
        const registro = message.records.find((r) => r.recordType === 'text');
        if (!registro) return;
        const token = new TextDecoder(registro.encoding || 'utf-8').decode(registro.data).trim();
        enviarLeitura(token);
      };
      ndef.onreadingerror = () => { feedback.textContent = 'Não foi possível ler a tag NFC.'; };
      await ndef.scan({ signal: sessao.signal });
      if (sessao.signal.aborted) return;
      botao.textContent = 'Parar leitura';
      feedback.textContent = 'Leitor NFC ativo. Aproxime o ingresso.';
    } catch (erro) {
      if (sessao.signal.aborted) return;
      leitor = null;
      feedback.textContent = `NFC: ${erro.message}`;
    }
  });

  window.addEventListener('hashchange', () => leitor?.abort(), { once: true });
  (pontoInput.value ? tokenInput : pontoInput).focus();
};
