// Meus ingressos (participante)
LU.pages.ingressos = async (el) => {
  const inscricoes = await LU.api.minhasInscricoes();
  const agora = new Date();
  const proximos = inscricoes.filter((i) => i.status === 'VALIDO');
  const outros = inscricoes.filter((i) => i.status !== 'VALIDO');
  const nfcSuportado = 'NDEFReader' in window;

  const ticket = (i) => {
    const { dia, mes } = LU.dataBloco(i.evento.dataInicio);
    const hoje = new Date(i.evento.dataInicio).toDateString() === agora.toDateString();
    return `
    <article class="ticket ${i.status !== 'VALIDO' ? 'used' : ''}">
      <div class="ticket-main">
        <div class="ticket-head">
          ${LU.badge(LU.STATUS_INGRESSO, i.status)}
          ${hoje && i.status === 'VALIDO' ? '<span class="badge badge-live">É hoje!</span>' : ''}
        </div>
        <a href="#/evento/${i.evento.id}"><h3>${LU.esc(i.evento.titulo)}</h3></a>
        <p class="event-meta">${LU.esc(i.evento.local)}</p>
        <div class="ticket-facts">
          <div><small>Data</small><strong>${dia} ${mes}</strong></div>
          <div><small>Horário</small><strong>${LU.fmtHora(i.evento.dataInicio)}</strong></div>
          <div><small>Lote</small><strong>${LU.esc(i.loteIngresso.nome)}</strong></div>
          <div><small>Valor</small><strong>${LU.fmtMoeda(i.loteIngresso.preco)}</strong></div>
        </div>
        ${i.checkinEm ? `<p class="small muted">Check-in em ${LU.fmtDataHora(i.checkinEm)}</p>` : ''}
      </div>
      <div class="ticket-stub">
        ${LU.barcode(i.tokenNfc)}
        <code class="token" data-token="${LU.esc(i.tokenNfc)}">${LU.esc(i.tokenNfc.slice(0, 8))}••••${LU.esc(i.tokenNfc.slice(-4))}</code>
        <div class="stub-actions">
          <button class="btn btn-ghost btn-sm" data-copiar="${LU.esc(i.tokenNfc)}">Copiar código</button>
          ${nfcSuportado && i.status === 'VALIDO' ? `<button class="btn btn-ghost btn-sm" data-nfc="${LU.esc(i.tokenNfc)}">Gravar em tag NFC</button>` : ''}
        </div>
      </div>
    </article>`;
  };

  el.innerHTML = `
  <section class="container page">
    <div class="page-head">
      <div><span class="eyebrow">Minha conta</span><h1>Meus ingressos</h1></div>
      <a href="#/" class="btn btn-ghost">Explorar eventos</a>
    </div>
    ${!inscricoes.length
      ? LU.vazio('Você ainda não tem ingressos', 'Encontre um evento e garanta o seu.', '<a href="#/" class="btn btn-primary">Ver eventos</a>')
      : `
      ${proximos.length ? `<h2 class="sub">Válidos <span class="count">${proximos.length}</span></h2>
        <div class="tickets">${proximos.map(ticket).join('')}</div>` : ''}
      ${outros.length ? `<h2 class="sub">Histórico <span class="count">${outros.length}</span></h2>
        <div class="tickets">${outros.map(ticket).join('')}</div>` : ''}
      <p class="muted small hint">Na entrada, a equipe lê o código do seu ingresso (via NFC ou digitado) para liberar o acesso.</p>`}
  </section>`;

  el.querySelectorAll('[data-copiar]').forEach((b) => b.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(b.dataset.copiar);
      LU.toast('Código copiado!');
    } catch {
      LU.modal(`<h2>Código do ingresso</h2><code class="token-full">${LU.esc(b.dataset.copiar)}</code>`);
    }
  }));

  el.querySelectorAll('[data-nfc]').forEach((b) => b.addEventListener('click', async () => {
    try {
      LU.toast('Aproxime a tag NFC do celular...', 'info');
      await new window.NDEFReader().write(b.dataset.nfc);
      LU.toast('Ingresso gravado na tag!');
    } catch (erro) {
      LU.toast(`NFC: ${erro.message}`, 'err');
    }
  }));
};
