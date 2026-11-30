// Página inicial: lista de eventos públicos
LU.cardEvento = (e, href = `#/evento/${e.id}`) => {
  const { dia, mes } = LU.dataBloco(e.dataInicio);
  return `
  <a class="event-card" href="${href}">
    <div class="event-cover" style="${LU.capa(e)}">
      ${e.status === 'AO_VIVO' ? '<span class="live-pill"><i></i>Ao vivo</span>' : ''}
      <span class="cat-pill">${LU.esc(e.categoria)}</span>
    </div>
    <div class="event-body">
      <div class="date-block"><strong>${dia}</strong><span>${mes}</span></div>
      <div>
        <h3>${LU.esc(e.titulo)}</h3>
        <p class="event-meta">${LU.esc(e.local)}</p>
        <p class="event-meta">${LU.fmtHora(e.dataInicio)} · ${LU.fmtData(e.dataInicio)}</p>
      </div>
    </div>
  </a>`;
};

LU.pages.home = async (el) => {
  const eventos = await LU.api.eventos();
  const aoVivo = eventos.filter((e) => e.status === 'AO_VIVO');
  const categorias = [...new Set(eventos.map((e) => e.categoria))].sort();

  el.innerHTML = `
  <section class="hero">
    <div class="container hero-inner">
      <span class="eyebrow">Eventos · Ingressos · Check-in NFC</span>
      <h1>Encontre o próximo<br><span class="grad">evento da sua vida.</span></h1>
      <p class="hero-sub">Shows, palestras, festivais e muito mais. Garanta seu ingresso e monte sua programação.</p>
      <div class="search">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
        <input id="busca" type="search" placeholder="Buscar por evento ou local...">
      </div>
      <div class="hero-stats">
        <div><strong>${eventos.length}</strong><span>eventos abertos</span></div>
        <div><strong>${categorias.length}</strong><span>categorias</span></div>
        <div><strong>${aoVivo.length}</strong><span>acontecendo agora</span></div>
      </div>
    </div>
  </section>

  <section class="container page">
    ${aoVivo.length ? `
    <div class="section-head"><h2><span class="dot-live"></span>Acontecendo agora</h2></div>
    <div class="grid-events">${aoVivo.map((e) => LU.cardEvento(e)).join('')}</div>` : ''}

    <div class="section-head">
      <h2>Próximos eventos</h2>
      <div class="chips" id="filtros">
        <button class="chip active" data-cat="">Todos</button>
        ${categorias.map((c) => `<button class="chip" data-cat="${LU.esc(c)}">${LU.esc(c)}</button>`).join('')}
      </div>
    </div>
    <div class="grid-events" id="lista"></div>
  </section>`;

  let categoria = '';
  const lista = el.querySelector('#lista');
  const busca = el.querySelector('#busca');

  const render = () => {
    const termo = busca.value.trim().toLowerCase();
    const filtrados = eventos.filter((e) => (categoria || termo || e.status !== 'AO_VIVO') && (!categoria || e.categoria === categoria) &&
      (!termo || `${e.titulo} ${e.local} ${e.categoria}`.toLowerCase().includes(termo)));
    lista.innerHTML = filtrados.length
      ? filtrados.map((e) => LU.cardEvento(e)).join('')
      : `<div class="span-all">${LU.vazio('Nenhum evento encontrado', 'Tente outro termo ou categoria.')}</div>`;
  };

  busca.addEventListener('input', render);
  el.querySelectorAll('#filtros .chip').forEach((b) => b.addEventListener('click', () => {
    el.querySelectorAll('#filtros .chip').forEach((x) => x.classList.toggle('active', x === b));
    categoria = b.dataset.cat;
    render();
  }));
  render();
};
