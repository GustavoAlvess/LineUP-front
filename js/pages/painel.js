// Área do organizador: lista de eventos, criação/edição, lotes, programação e relatório

LU.pages.painel = async (el) => {
  const eventos = await LU.api.meusEventos();
  const contagem = (s) => eventos.filter((e) => e.status === s).length;

  el.innerHTML = `
  <section class="container page">
    <div class="page-head">
      <div><span class="eyebrow">Organizador</span><h1>Meus eventos</h1></div>
      <a href="#/painel/novo" class="btn btn-primary">+ Novo evento</a>
    </div>
    <div class="stats">
      <div class="stat"><small>Total</small><strong>${eventos.length}</strong></div>
      <div class="stat"><small>Ao vivo</small><strong class="c-live">${contagem('AO_VIVO')}</strong></div>
      <div class="stat"><small>Publicados</small><strong>${contagem('PUBLICADO')}</strong></div>
      <div class="stat"><small>Rascunhos</small><strong>${contagem('RASCUNHO')}</strong></div>
    </div>
    ${eventos.length ? `
    <div class="table-wrap">
      <table class="table">
        <thead><tr><th>Evento</th><th>Data</th><th>Local</th><th>Status</th><th></th></tr></thead>
        <tbody>
          ${eventos.map((e) => `
          <tr data-href="#/painel/evento/${e.id}">
            <td><div class="t-event"><span class="thumb" style="${LU.capa(e)}"></span>
              <div><strong>${LU.esc(e.titulo)}</strong><small>${LU.esc(e.categoria)}</small></div></div></td>
            <td>${LU.fmtDataHora(e.dataInicio)}</td>
            <td>${LU.esc(e.local)}</td>
            <td>${LU.badge(LU.STATUS_EVENTO, e.status)}</td>
            <td class="t-right"><a class="btn btn-ghost btn-sm" href="#/painel/evento/${e.id}">Gerenciar</a></td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>` : LU.vazio('Nenhum evento criado', 'Crie seu primeiro evento para começar a vender ingressos.', '<a href="#/painel/novo" class="btn btn-primary">Criar evento</a>')}
  </section>`;

  el.querySelectorAll('tr[data-href]').forEach((tr) => tr.addEventListener('click', (e) => {
    if (!e.target.closest('a')) location.hash = tr.dataset.href;
  }));
};

// Formulário de evento (usado na criação e na edição)
function formEvento(evento = {}) {
  const edicao = !!evento.id;
  return `
  <form class="form-grid" id="form-evento" novalidate>
    <label class="field span-2"><span>Título *</span>
      <input name="titulo" required maxlength="255" value="${LU.esc(evento.titulo)}" placeholder="Ex.: Festival de Verão 2027"></label>
    <label class="field"><span>Categoria *</span>
      <input name="categoria" required maxlength="100" list="categorias" value="${LU.esc(evento.categoria)}" placeholder="Música, Tecnologia...">
      <datalist id="categorias">${['Música', 'Tecnologia', 'Esporte', 'Comédia', 'Gastronomia', 'Educação', 'Negócios', 'Arte'].map((c) => `<option value="${c}">`).join('')}</datalist></label>
    <label class="field"><span>Local *</span>
      <input name="local" required maxlength="255" value="${LU.esc(evento.local)}" placeholder="Endereço ou nome do local"></label>
    <label class="field"><span>Início *</span>
      <input name="dataInicio" type="datetime-local" required value="${LU.paraInputLocal(evento.dataInicio)}"></label>
    <label class="field"><span>Término *</span>
      <input name="dataFim" type="datetime-local" required value="${LU.paraInputLocal(evento.dataFim)}"></label>
    <fieldset class="event-cover-field span-2" data-capa-atual="${LU.esc(evento.bannerUrl)}">
      <legend>Capa do evento</legend>
      <label class="field"><span>Enviar do dispositivo</span>
        <input name="capa" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="capa-ajuda">
        <small id="capa-ajuda" class="muted">JPG, PNG ou WebP, até 5 MB.</small>
      </label>
      <label class="field"><span>Ou usar um link de imagem</span>
        <input name="bannerUrl" type="url" maxlength="500" value="${LU.esc(/^https?:/i.test(evento.bannerUrl || '') ? evento.bannerUrl : '')}" placeholder="https://..."></label>
      <img class="event-cover-preview" alt="Prévia da capa do evento" referrerpolicy="no-referrer" hidden>
      <p class="muted small" data-capa-erro role="status"></p>
      <button type="button" class="btn btn-ghost btn-sm" data-remover-capa hidden>Remover capa</button>
    </fieldset>
    <label class="field span-2"><span>Descrição</span>
      <textarea name="descricao" rows="4" placeholder="Conte sobre o evento...">${LU.esc(evento.descricao)}</textarea></label>
    ${edicao ? `
    <label class="field"><span>Status</span>
      <select name="status">${Object.entries(LU.STATUS_EVENTO).map(([k, v]) => `<option value="${k}" ${evento.status === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></label>` : ''}
    <div class="form-erro span-2"></div>
    <div class="form-actions span-2">
      ${edicao ? '<button type="button" class="btn btn-danger-ghost" id="btn-excluir">Excluir evento</button>' : '<a href="#/painel" class="btn btn-ghost">Cancelar</a>'}
      <button class="btn btn-primary" type="submit">${edicao ? 'Salvar alterações' : 'Criar evento'}</button>
    </div>
  </form>`;
}

function configurarCapa(form) {
  const campo = form.querySelector('[data-capa-atual]');
  const arquivo = form.elements.capa;
  const link = form.elements.bannerUrl;
  const previa = campo.querySelector('img');
  const erro = campo.querySelector('[data-capa-erro]');
  const remover = campo.querySelector('[data-remover-capa]');
  let urlLocal;

  function atualizarPrevia() {
    if (urlLocal) URL.revokeObjectURL(urlLocal);
    urlLocal = arquivo.files[0] ? URL.createObjectURL(arquivo.files[0]) : null;
    const url = urlLocal || LU.urlCapa(link.value.trim() ||
      (link.dataset.alterado ? '' : campo.dataset.capaAtual));
    erro.textContent = '';
    previa.hidden = !url;
    if (url) previa.src = url;
    else previa.removeAttribute('src');
    remover.hidden = !url && !link.value;
  }

  arquivo.addEventListener('change', atualizarPrevia);
  link.addEventListener('input', () => {
    link.dataset.alterado = '1';
    arquivo.value = '';
    atualizarPrevia();
  });
  remover.addEventListener('click', () => {
    arquivo.value = '';
    link.value = '';
    link.dataset.alterado = '1';
    atualizarPrevia();
  });
  previa.addEventListener('error', () => {
    previa.hidden = true;
    erro.textContent = 'Não foi possível abrir a imagem da capa.';
  });
  const liberarPrevia = () => {
    if (urlLocal) URL.revokeObjectURL(urlLocal);
    urlLocal = null;
    window.removeEventListener('hashchange', liberarPrevia);
  };
  window.addEventListener('hashchange', liberarPrevia, { once: true });
  atualizarPrevia();
  return liberarPrevia;
}

async function lerFormEvento(form) {
  const d = LU.formDados(form);
  const dados = {
    titulo: d.titulo.trim(),
    categoria: d.categoria.trim(),
    local: d.local.trim(),
    dataInicio: LU.deInputLocal(d.dataInicio),
    dataFim: LU.deInputLocal(d.dataFim),
    descricao: d.descricao.trim() || null,
  };
  if (d.status) dados.status = d.status;
  if (!dados.titulo || !dados.categoria || !dados.local) throw new Error('Preencha título, categoria e local.');
  if (!dados.dataInicio || !dados.dataFim) throw new Error('Informe início e término.');
  if (new Date(dados.dataFim) <= new Date(dados.dataInicio)) throw new Error('O término deve ser depois do início.');
  if (d.capa.name) {
    if (!d.capa.size) throw new Error('O arquivo da capa está vazio.');
    if (d.capa.size > 5 * 1024 * 1024) throw new Error('Escolha uma imagem de até 5 MB.');
    if (window.LINEUP_CONFIG.DEMO) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(d.capa.type)) {
        throw new Error('Escolha um arquivo JPG, PNG ou WebP.');
      }
      dados.bannerUrl = await new Promise((resolve, reject) => {
        const leitor = new FileReader();
        leitor.onload = () => resolve(leitor.result);
        leitor.onerror = () => reject(new Error('Não foi possível abrir o arquivo da capa.'));
        leitor.readAsDataURL(d.capa);
      });
      return dados;
    }
    const multipart = new FormData();
    multipart.append('dados', JSON.stringify(dados));
    multipart.append('capa', d.capa);
    return multipart;
  }
  if (form.elements.bannerUrl.dataset.alterado) {
    const link = d.bannerUrl.trim();
    if (link && !LU.urlCapa(link)) throw new Error('Informe um link HTTP ou HTTPS válido para a capa.');
    dados.bannerUrl = link || null;
  }
  return dados;
}

LU.pages.eventoForm = (el) => {
  el.innerHTML = `
  <section class="container page narrow">
    <a href="#/painel" class="back">← Meus eventos</a>
    <div class="page-head"><div><span class="eyebrow">Novo</span><h1>Criar evento</h1></div></div>
    <div class="block">${formEvento()}</div>
    <p class="muted small">O evento é criado como <strong>rascunho</strong>. Depois de adicionar lotes e programação, publique para aparecer no site.</p>
  </section>`;

  const form = el.querySelector('form');
  const liberarPrevia = configurarCapa(form);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const caixa = form.querySelector('.form-erro');
    caixa.innerHTML = '';
    try {
      const evento = await LU.carregando(form.querySelector('[type=submit]'), async () =>
        LU.api.criarEvento(await lerFormEvento(form)));
      liberarPrevia();
      LU.toast('Evento criado!');
      location.hash = `#/painel/evento/${evento.id}/lotes`;
    } catch (erro) {
      caixa.innerHTML = LU.erroBox(erro);
    }
  });
};

// ---------- Gerenciar evento ----------
const ABAS = [['geral', 'Detalhes'], ['lotes', 'Lotes'], ['programacao', 'Programação'], ['relatorio', 'Relatório']];

LU.pages.gerenciar = async (el, id, aba = 'geral') => {
  if (!ABAS.some(([k]) => k === aba)) aba = 'geral';
  const evento = await LU.api.meuEvento(id);
  const publico = ['PUBLICADO', 'AO_VIVO'].includes(evento.status);

  el.innerHTML = `
  <section class="container page">
    <a href="#/painel" class="back">← Meus eventos</a>
    <div class="manage-head">
      <span class="thumb lg" style="${LU.capa(evento)}"></span>
      <div class="grow">
        <div class="pills">${LU.badge(LU.STATUS_EVENTO, evento.status)}<span class="tag">${LU.esc(evento.categoria)}</span></div>
        <h1>${LU.esc(evento.titulo)}</h1>
        <p class="muted">${LU.fmtDataHora(evento.dataInicio)} · ${LU.esc(evento.local)}</p>
      </div>
      <div class="manage-actions">
        ${publico ? `<a class="btn btn-ghost btn-sm" href="#/evento/${evento.id}">Ver página pública</a>` : ''}
        ${evento.status === 'RASCUNHO' ? '<button class="btn btn-primary btn-sm" data-status="PUBLICADO">Publicar</button>' : ''}
        ${evento.status === 'PUBLICADO' ? '<button class="btn btn-live btn-sm" data-status="AO_VIVO">Iniciar (ao vivo)</button>' : ''}
        ${evento.status === 'AO_VIVO' ? '<button class="btn btn-ghost btn-sm" data-status="FINALIZADO">Finalizar</button>' : ''}
      </div>
    </div>
    <nav class="tabs">${ABAS.map(([k, t]) => `<a href="#/painel/evento/${id}/${k}" class="${k === aba ? 'active' : ''}">${t}</a>`).join('')}</nav>
    <div id="aba">${LU.loading()}</div>
  </section>`;

  el.querySelectorAll('[data-status]').forEach((b) => b.addEventListener('click', async () => {
    try {
      await LU.carregando(b, () => LU.api.atualizarEvento(id, { status: b.dataset.status }));
      LU.toast(`Status alterado para ${LU.STATUS_EVENTO[b.dataset.status].label}.`);
      LU.pages.gerenciar(el, id, aba);
    } catch (erro) {
      LU.toast(erro.message, 'err');
    }
  }));

  const area = el.querySelector('#aba');
  try {
    await ABAS_RENDER[aba](area, evento, () => LU.pages.gerenciar(el, id, aba));
  } catch (erro) {
    area.innerHTML = LU.erroBox(erro);
  }
};

const avisoRascunho = (o) => `<div class="alert alert-info">A API só lista ${o} de eventos publicados.
  Você pode cadastrar agora; eles aparecem aqui depois que o evento for publicado.</div>`;

const ABAS_RENDER = {
  async geral(area, evento, recarregar) {
    area.innerHTML = `<div class="block">${formEvento(evento)}</div>`;
    const form = area.querySelector('form');
    const liberarPrevia = configurarCapa(form);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const caixa = form.querySelector('.form-erro');
      caixa.innerHTML = '';
      try {
        await LU.carregando(form.querySelector('[type=submit]'), async () =>
          LU.api.atualizarEvento(evento.id, await lerFormEvento(form)));
        liberarPrevia();
        LU.toast('Alterações salvas.');
        recarregar();
      } catch (erro) {
        caixa.innerHTML = LU.erroBox(erro);
      }
    });
    area.querySelector('#btn-excluir').addEventListener('click', async () => {
      const ok = await LU.confirmar('Excluir evento?', 'Essa ação não pode ser desfeita. Eventos com ingressos vendidos não podem ser excluídos.', 'Excluir', true);
      if (!ok) return;
      try {
        await LU.api.removerEvento(evento.id);
        LU.toast('Evento excluído.');
        location.hash = '#/painel';
      } catch (erro) {
        LU.toast(erro.message, 'err');
      }
    });
  },

  async lotes(area, evento, recarregar) {
    const publico = ['PUBLICADO', 'AO_VIVO'].includes(evento.status);
    const lotes = publico ? await LU.api.lotes(evento.id) : [];
    area.innerHTML = `
    <div class="two-col">
      <div class="block">
        <h2>Lotes cadastrados</h2>
        ${publico ? '' : avisoRascunho('os lotes')}
        ${lotes.length ? lotes.map((l) => {
          const pct = Math.round((l.quantidadeVendida / l.quantidadeTotal) * 100);
          const s = LU.situacaoLote(l);
          return `<div class="lote-row">
            <div class="grow"><strong>${LU.esc(l.nome)}</strong>
              <small class="muted">${LU.fmtData(l.inicioVendas)} → ${LU.fmtData(l.fimVendas)}</small>
              <div class="bar"><i style="width:${pct}%"></i></div>
              <small>${l.quantidadeVendida} / ${l.quantidadeTotal} vendidos · <span class="badge badge-${s.cls}">${LU.esc(s.label)}</span></small></div>
            <div class="price">${LU.fmtMoeda(l.preco)}</div>
          </div>`;
        }).join('') : (publico ? '<p class="muted">Nenhum lote ainda.</p>' : '')}
      </div>
      <div class="block">
        <h2>Novo lote</h2>
        <form class="form-grid" novalidate>
          <label class="field span-2"><span>Nome *</span><input name="nome" required maxlength="150" placeholder="Ex.: 1º Lote · Pista"></label>
          <label class="field"><span>Preço (R$) *</span><input name="preco" type="number" min="0" step="0.01" required placeholder="0,00"></label>
          <label class="field"><span>Quantidade *</span><input name="quantidadeTotal" type="number" min="1" step="1" required placeholder="100"></label>
          <label class="field"><span>Início das vendas *</span><input name="inicioVendas" type="datetime-local" required value="${LU.paraInputLocal(new Date())}"></label>
          <label class="field"><span>Fim das vendas *</span><input name="fimVendas" type="datetime-local" required value="${LU.paraInputLocal(evento.dataInicio)}"></label>
          <div class="form-erro span-2"></div>
          <button class="btn btn-primary span-2" type="submit">Adicionar lote</button>
        </form>
      </div>
    </div>`;

    const form = area.querySelector('form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = LU.formDados(form);
      const caixa = form.querySelector('.form-erro');
      caixa.innerHTML = '';
      const dados = {
        nome: d.nome.trim(),
        preco: Number(d.preco),
        quantidadeTotal: Number(d.quantidadeTotal),
        inicioVendas: LU.deInputLocal(d.inicioVendas),
        fimVendas: LU.deInputLocal(d.fimVendas),
      };
      if (!dados.nome || d.preco === '' || !Number.isInteger(dados.quantidadeTotal) || dados.quantidadeTotal < 1) {
        caixa.innerHTML = LU.erroBox('Preencha nome, preço e uma quantidade inteira maior que zero.');
        return;
      }
      try {
        await LU.carregando(form.querySelector('[type=submit]'), () => LU.api.criarLote(evento.id, dados));
        LU.toast('Lote criado!');
        recarregar();
      } catch (erro) {
        caixa.innerHTML = LU.erroBox(erro);
      }
    });
  },

  async programacao(area, evento, recarregar) {
    const publico = ['PUBLICADO', 'AO_VIVO'].includes(evento.status);
    const itens = publico ? await LU.api.programacao(evento.id) : [];
    const inicio = LU.paraInputLocal(evento.dataInicio);
    area.innerHTML = `
    <div class="two-col">
      <div class="block">
        <h2>Programação</h2>
        ${publico ? LU.renderProgramacao(itens) : avisoRascunho('a programação')}
      </div>
      <div class="block">
        <h2>Nova atração</h2>
        <form class="form-grid" novalidate>
          <label class="field span-2"><span>Título *</span><input name="titulo" required maxlength="255" placeholder="Ex.: Show principal"></label>
          <label class="field span-2"><span>Palestrante / atração</span><input name="palestranteOuAtracao" maxlength="255" placeholder="Nome do artista ou palestrante"></label>
          <label class="field"><span>Palco / sala *</span><input name="palcoOuSala" required maxlength="150" placeholder="Palco principal"></label>
          <label class="field"><span>Capacidade</span><input name="capacidade" type="number" min="1" step="1" placeholder="Opcional"></label>
          <label class="field"><span>Início *</span><input name="horarioInicio" type="datetime-local" required value="${inicio}"></label>
          <label class="field"><span>Fim *</span><input name="horarioFim" type="datetime-local" required></label>
          <div class="form-erro span-2"></div>
          <button class="btn btn-primary span-2" type="submit">Adicionar à programação</button>
        </form>
      </div>
    </div>`;

    const form = area.querySelector('form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = LU.formDados(form);
      const caixa = form.querySelector('.form-erro');
      caixa.innerHTML = '';
      const dados = {
        titulo: d.titulo.trim(),
        palestranteOuAtracao: d.palestranteOuAtracao.trim() || null,
        palcoOuSala: d.palcoOuSala.trim(),
        horarioInicio: LU.deInputLocal(d.horarioInicio),
        horarioFim: LU.deInputLocal(d.horarioFim),
        capacidade: d.capacidade ? Number(d.capacidade) : null,
      };
      if (!dados.titulo || !dados.palcoOuSala || !dados.horarioInicio || !dados.horarioFim) {
        caixa.innerHTML = LU.erroBox('Preencha título, palco/sala, início e fim.');
        return;
      }
      if (new Date(dados.horarioFim) <= new Date(dados.horarioInicio)) {
        caixa.innerHTML = LU.erroBox('O fim deve ser depois do início.');
        return;
      }
      try {
        await LU.carregando(form.querySelector('[type=submit]'), () => LU.api.criarItem(evento.id, dados));
        LU.toast('Atração adicionada!');
        recarregar();
      } catch (erro) {
        caixa.innerHTML = LU.erroBox(erro);
      }
    });
  },

  async relatorio(area, evento) {
    const publico = ['PUBLICADO', 'AO_VIVO'].includes(evento.status);
    const [rel, lotes] = await Promise.all([
      LU.api.relatorio(evento.id),
      publico ? LU.api.lotes(evento.id).catch(() => []) : [],
    ]);
    const capacidade = lotes.reduce((t, l) => t + l.quantidadeTotal, 0);
    const taxaEntrada = rel.totalIngressosVendidos ? Math.round((rel.totalCheckinsRealizados / rel.totalIngressosVendidos) * 100) : 0;
    const RES = {
      SUCESSO: ['Entrada liberada', 'ok'],
      JA_UTILIZADO: ['Já utilizado', 'warn'],
      TOKEN_INVALIDO: ['Inválido', 'err'],
    };

    area.innerHTML = `
    <div class="stats">
      <div class="stat"><small>Ingressos vendidos</small><strong>${rel.totalIngressosVendidos}</strong>
        ${capacidade ? `<span class="muted small">de ${capacidade} (${Math.round((rel.totalIngressosVendidos / capacidade) * 100)}%)</span>` : ''}</div>
      <div class="stat"><small>Faturamento</small><strong class="c-accent">${LU.fmtMoeda(rel.faturamentoTotal)}</strong></div>
      <div class="stat"><small>Check-ins</small><strong>${rel.totalCheckinsRealizados}</strong></div>
      <div class="stat"><small>Taxa de entrada</small><strong>${taxaEntrada}%</strong>
        <div class="bar"><i style="width:${taxaEntrada}%"></i></div></div>
    </div>
    <div class="two-col">
      <div class="block">
        <div class="section-head tight"><h2>Últimos check-ins</h2><button class="btn btn-ghost btn-sm" id="atualizar">Atualizar</button></div>
        ${rel.ultimosCheckins.length ? `
        <div class="table-wrap"><table class="table compact">
          <thead><tr><th>Participante</th><th>Ponto</th><th>Resultado</th><th>Horário</th></tr></thead>
          <tbody>${rel.ultimosCheckins.map((c) => `
            <tr><td>${LU.esc(c.inscricao?.usuario?.nome || '—')}</td>
            <td>${LU.esc(c.nomePontoAcesso)}</td>
            <td><span class="badge badge-${(RES[c.resultado] || ['', 'muted'])[1]}">${(RES[c.resultado] || [c.resultado])[0]}</span></td>
            <td>${LU.fmtHora(c.lidoEm)}</td></tr>`).join('')}
          </tbody></table></div>` : '<p class="muted">Nenhum check-in registrado ainda.</p>'}
      </div>
      <div class="block">
        <h2>Vendas por lote</h2>
        ${lotes.length ? lotes.map((l) => {
          const pct = Math.round((l.quantidadeVendida / l.quantidadeTotal) * 100);
          return `<div class="sales-row"><div class="sales-top"><span>${LU.esc(l.nome)}</span><strong>${l.quantidadeVendida}/${l.quantidadeTotal}</strong></div>
            <div class="bar"><i style="width:${pct}%"></i></div>
            <small class="muted">${LU.fmtMoeda(Number(l.preco) * l.quantidadeVendida)}</small></div>`;
        }).join('') : `<p class="muted">${publico ? 'Nenhum lote cadastrado.' : 'Publique o evento para ver as vendas por lote.'}</p>`}
      </div>
    </div>`;
    area.querySelector('#atualizar').addEventListener('click', () => ABAS_RENDER.relatorio(area, evento));
  },
};
