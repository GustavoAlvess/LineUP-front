// Detalhe do evento: informações, lotes de ingresso e programação

// Situação de venda de um lote
LU.situacaoLote = (l) => {
  const agora = new Date();
  const restantes = l.quantidadeTotal - l.quantidadeVendida;
  if (restantes <= 0) return { ok: false, label: 'Esgotado', cls: 'err' };
  if (agora < new Date(l.inicioVendas)) return { ok: false, label: `Vendas a partir de ${LU.fmtData(l.inicioVendas)}`, cls: 'muted' };
  if (agora > new Date(l.fimVendas)) return { ok: false, label: 'Vendas encerradas', cls: 'muted' };
  return { ok: true, label: restantes <= 20 ? `Últimos ${restantes}!` : `${restantes} disponíveis`, cls: restantes <= 20 ? 'warn' : 'ok' };
};

// Programação agrupada por dia
LU.renderProgramacao = (itens, { favoritavel = false } = {}) => {
  if (!itens.length) return LU.vazio('Programação em breve', 'Os horários ainda não foram divulgados.');
  const favs = LU.favoritos.lista();
  const porDia = {};
  itens.forEach((i) => {
    const chave = new Date(i.horarioInicio).toDateString();
    (porDia[chave] = porDia[chave] || []).push(i);
  });
  const agora = new Date();
  return Object.values(porDia).map((lista) => `
    <div class="sched-day">
      <h4>${LU.fmtDia(lista[0].horarioInicio)}</h4>
      ${lista.map((i) => {
        const rolando = agora >= new Date(i.horarioInicio) && agora <= new Date(i.horarioFim);
        return `
        <div class="sched-item ${rolando ? 'now' : ''}" data-palco="${LU.esc(i.palcoOuSala)}">
          <div class="sched-time">${LU.fmtHora(i.horarioInicio)}<small>${LU.fmtHora(i.horarioFim)}</small></div>
          <div class="sched-info">
            <strong>${LU.esc(i.titulo)}</strong>
            ${i.palestranteOuAtracao ? `<span>${LU.esc(i.palestranteOuAtracao)}</span>` : ''}
            <div class="sched-tags">
              <span class="tag">${LU.esc(i.palcoOuSala)}</span>
              ${i.capacidade ? `<span class="tag">${i.capacidade} lugares</span>` : ''}
              ${rolando ? '<span class="tag tag-live">Agora</span>' : ''}
            </div>
          </div>
          ${favoritavel ? `<button class="fav ${favs.has(i.id) ? 'on' : ''}" data-fav="${i.id}" aria-label="Favoritar">
            <svg viewBox="0 0 24 24"><path d="M12 17.3 18.2 21l-1.6-7L22 9.2l-7.2-.6L12 2 9.2 8.6 2 9.2 7.4 14l-1.6 7z"/></svg></button>` : ''}
        </div>`;
      }).join('')}
    </div>`).join('');
};

LU.pages.evento = async (el, id) => {
  const [evento, lotesR, progR] = await Promise.all([
    LU.api.evento(id),
    LU.api.lotes(id).catch(() => []),
    LU.api.programacao(id).catch(() => []),
  ]);
  const lotes = lotesR;
  const itens = progR;
  const usuario = LU.auth.usuario();
  const podeFavoritar = usuario?.perfil === 'PARTICIPANTE';
  const palcos = [...new Set(itens.map((i) => i.palcoOuSala))];
  const disponiveis = lotes.filter((l) => LU.situacaoLote(l).ok);
  const menorPreco = disponiveis.length ? Math.min(...disponiveis.map((l) => Number(l.preco))) : null;

  el.innerHTML = `
  <section class="event-hero" style="${LU.capa(evento)}">
    <div class="event-hero-shade"></div>
    <div class="container event-hero-inner">
      <a href="#/" class="back">← Eventos</a>
      <div class="pills">
        <span class="cat-pill static">${LU.esc(evento.categoria)}</span>
        ${evento.status === 'AO_VIVO' ? '<span class="live-pill static"><i></i>Ao vivo</span>' : ''}
      </div>
      <h1>${LU.esc(evento.titulo)}</h1>
      <div class="event-facts">
        <div><small>Quando</small><strong>${LU.fmtDataHora(evento.dataInicio)}</strong><span>até ${LU.fmtDataHora(evento.dataFim)}</span></div>
        <div><small>Onde</small><strong>${LU.esc(evento.local)}</strong></div>
        ${menorPreco !== null ? `<div><small>A partir de</small><strong>${LU.fmtMoeda(menorPreco)}</strong></div>` : ''}
      </div>
    </div>
  </section>

  <section class="container page event-layout">
    <div class="event-main">
      ${evento.descricao ? `<div class="block"><h2>Sobre o evento</h2><p class="desc">${LU.esc(evento.descricao)}</p></div>` : ''}
      <div class="block">
        <div class="section-head tight">
          <h2>Programação</h2>
          ${palcos.length > 1 ? `<div class="chips" id="palcos">
            <button class="chip active" data-palco="">Todos</button>
            ${palcos.map((p) => `<button class="chip" data-palco="${LU.esc(p)}">${LU.esc(p)}</button>`).join('')}
          </div>` : ''}
        </div>
        ${podeFavoritar && itens.length ? '<p class="muted small">Toque na ★ para salvar atrações na sua agenda.</p>' : ''}
        <div id="programacao">${LU.renderProgramacao(itens, { favoritavel: podeFavoritar })}</div>
      </div>
    </div>

    <aside class="event-side" id="ingressos">
      <div class="block sticky">
        <h2>Ingressos</h2>
        ${lotes.length ? lotes.map((l) => {
          const s = LU.situacaoLote(l);
          const pct = Math.min(100, Math.round((l.quantidadeVendida / l.quantidadeTotal) * 100));
          return `
          <div class="lote ${s.ok ? '' : 'off'}">
            <div class="lote-top">
              <div><strong>${LU.esc(l.nome)}</strong><span class="badge badge-${s.cls}">${LU.esc(s.label)}</span></div>
              <div class="price">${Number(l.preco) === 0 ? 'Grátis' : LU.fmtMoeda(l.preco)}</div>
            </div>
            <div class="bar"><i style="width:${pct}%"></i></div>
            <button class="btn ${s.ok ? 'btn-primary' : 'btn-ghost'} btn-block" data-lote="${l.id}" ${s.ok ? '' : 'disabled'}>
              ${s.ok ? 'Comprar' : 'Indisponível'}</button>
          </div>`;
        }).join('') : '<p class="muted">Nenhum lote à venda no momento.</p>'}
        ${usuario && usuario.perfil !== 'PARTICIPANTE' ? '<p class="muted small">Apenas contas de participante podem comprar ingressos.</p>' : ''}
      </div>
    </aside>
  </section>`;

  // Filtro por palco
  el.querySelectorAll('#palcos .chip').forEach((b) => b.addEventListener('click', () => {
    el.querySelectorAll('#palcos .chip').forEach((x) => x.classList.toggle('active', x === b));
    el.querySelectorAll('.sched-item').forEach((it) => {
      it.hidden = !!b.dataset.palco && it.dataset.palco !== b.dataset.palco;
    });
    el.querySelectorAll('.sched-day').forEach((d) => {
      d.hidden = ![...d.querySelectorAll('.sched-item')].some((it) => !it.hidden);
    });
  }));

  // Favoritar
  el.querySelectorAll('[data-fav]').forEach((b) => b.addEventListener('click', async () => {
    const ativo = !b.classList.contains('on');
    b.disabled = true;
    try {
      if (ativo) await LU.api.favoritar(b.dataset.fav); else await LU.api.desfavoritar(b.dataset.fav);
      LU.favoritos.definir(b.dataset.fav, ativo);
      b.classList.toggle('on', ativo);
      LU.toast(ativo ? 'Adicionado à sua agenda.' : 'Removido da agenda.');
    } catch (erro) {
      LU.toast(erro.message, 'err');
    } finally {
      b.disabled = false;
    }
  }));

  // Compra
  el.querySelectorAll('[data-lote]').forEach((b) => b.addEventListener('click', async () => {
    const u = LU.auth.usuario();
    if (!u) {
      sessionStorage.setItem('lineup_voltar', location.hash);
      LU.toast('Entre na sua conta para comprar.', 'info');
      location.hash = '#/login';
      return;
    }
    if (u.perfil !== 'PARTICIPANTE') {
      LU.toast('Apenas participantes podem comprar ingressos.', 'err');
      return;
    }
    const lote = lotes.find((l) => l.id === b.dataset.lote);
    const ok = await LU.confirmar('Confirmar compra',
      `${lote.nome} — ${LU.fmtMoeda(lote.preco)} para "${evento.titulo}".`, 'Comprar ingresso');
    if (!ok) return;
    try {
      const inscricao = await LU.carregando(b, () => LU.api.comprar(lote.id));
      const m = LU.modal(`
        <div class="success-icon">✓</div>
        <h2>Ingresso garantido!</h2>
        <p class="muted">${LU.esc(inscricao.evento.titulo)} · ${LU.esc(inscricao.loteIngresso.nome)}</p>
        <div class="mini-ticket">${LU.barcode(inscricao.tokenNfc)}<code>${LU.esc(inscricao.tokenNfc.slice(0, 16))}…</code></div>
        <div class="modal-actions">
          <button class="btn btn-ghost" data-x>Continuar aqui</button>
          <a class="btn btn-primary" href="#/ingressos">Ver meus ingressos</a>
        </div>`);
      m.querySelector('[data-x]').addEventListener('click', () => { m.fechar(); LU.pages.evento(el, id); });
      m.querySelector('a').addEventListener('click', () => m.fechar());
    } catch (erro) {
      LU.toast(erro.message, 'err');
    }
  }));
};
