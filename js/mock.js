// Modo DEMO: simula a API LineUP em memória, com as mesmas regras do backend.
// Contas de teste (senha 12345678):
//   participante@lineup.com · organizador@lineup.com · equipe@lineup.com
LU.abrirCanalCheckinDemo = (usuarioId, ponto) => new BroadcastChannel(
  JSON.stringify(['lineup-checkin-demo', usuarioId, ponto.trim().toLowerCase()]),
);

LU.mock = (() => {
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));
  const hex64 = () => Array.from({ length: 64 }, () => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('');
  const dias = (n, h = 0) => {
    const d = new Date();
    d.setHours(h, 0, 0, 0);
    d.setDate(d.getDate() + n);
    return d.toISOString();
  };
  const erro = (status, msg) => { throw new LU.ApiError(status, msg); };

  const org = { id: 'u-org', nome: 'Ana Organizadora', email: 'organizador@lineup.com', perfil: 'ORGANIZADOR' };
  const db = {
    usuarios: [
      { id: 'u-part', nome: 'Felipe Participante', email: 'participante@lineup.com', perfil: 'PARTICIPANTE' },
      org,
      { id: 'u-eq', nome: 'Carlos Equipe', email: 'equipe@lineup.com', perfil: 'EQUIPE' },
    ],
    eventos: [], lotes: [], inscricoes: [], itens: [], checkins: [],
  };

  const novoEvento = (titulo, categoria, local, ini, fim, status, descricao) => {
    const e = {
      id: uid(), organizadorId: org.id, titulo, slug: titulo.toLowerCase().replace(/\W+/g, '-'),
      descricao, categoria, bannerUrl: null, local, dataInicio: ini, dataFim: fim, status, criadoEm: dias(-10),
    };
    db.eventos.push(e);
    return e;
  };
  const novoLote = (e, nome, preco, total, vendida, iniDia = -5, fimDia = 20) => db.lotes.push({
    id: uid(), eventoId: e.id, nome, preco: preco.toFixed(2), quantidadeTotal: total,
    quantidadeVendida: vendida, inicioVendas: dias(iniDia), fimVendas: dias(fimDia),
  });
  const novoItem = (e, titulo, atracao, palco, dia, h, dur, cap = null) => db.itens.push({
    id: uid(), eventoId: e.id, titulo, palestranteOuAtracao: atracao, palcoOuSala: palco,
    horarioInicio: dias(dia, h), horarioFim: dias(dia, h + dur), capacidade: cap,
  });

  const e1 = novoEvento('Festival Horizonte 2026', 'Música', 'Parque Ibirapuera · São Paulo', dias(12, 14), dias(13, 23), 'PUBLICADO',
    'Dois dias de música ao ar livre com três palcos, food trucks e experiências imersivas. Line-up com artistas nacionais e internacionais.');
  const e2 = novoEvento('Tech Summit Valinhos', 'Tecnologia', 'Centro de Convenções · Valinhos', dias(0, 8), dias(0, 19), 'AO_VIVO',
    'Palestras e workshops sobre IA, desenvolvimento web, IoT e carreira em tecnologia.');
  const e3 = novoEvento('Noite de Stand-up', 'Comédia', 'Teatro Municipal · Campinas', dias(25, 20), dias(25, 23), 'PUBLICADO',
    'Uma noite com os melhores comediantes da nova geração.');
  const e4 = novoEvento('Corrida Noturna 10K', 'Esporte', 'Lagoa do Taquaral · Campinas', dias(40, 19), dias(40, 22), 'PUBLICADO',
    'Percurso de 5K e 10K iluminado, com kit atleta e medalha.');
  novoEvento('Feira Gastronômica de Inverno', 'Gastronomia', 'Praça Central · Vinhedo', dias(60, 11), dias(62, 22), 'RASCUNHO',
    'Rascunho do próximo evento.');

  novoLote(e1, '1º Lote · Pista', 180, 500, 500);
  novoLote(e1, '2º Lote · Pista', 220, 800, 412);
  novoLote(e1, 'VIP Open Bar', 480, 150, 97);
  novoLote(e2, 'Ingresso Geral', 60, 300, 254);
  novoLote(e2, 'Estudante', 30, 100, 100);
  novoLote(e3, 'Plateia', 70, 200, 88);
  novoLote(e3, 'Mesa VIP', 140, 40, 12);
  novoLote(e4, 'Kit 5K', 90, 400, 133, 2, 30);
  novoLote(e4, 'Kit 10K', 110, 400, 201);

  novoItem(e1, 'Abertura dos portões', null, 'Entrada Principal', 12, 14, 1);
  novoItem(e1, 'Show de abertura', 'Banda Maré Alta', 'Palco Sol', 12, 15, 1);
  novoItem(e1, 'DJ set ao pôr do sol', 'Luna Beats', 'Palco Lua', 12, 17, 2);
  novoItem(e1, 'Headliner', 'Os Horizontes', 'Palco Sol', 12, 21, 2);
  novoItem(e1, 'Acústico de domingo', 'Clara Voz', 'Palco Lua', 13, 15, 1);
  novoItem(e1, 'Encerramento', 'Orquestra Urbana', 'Palco Sol', 13, 20, 2);
  novoItem(e2, 'Keynote: IA no dia a dia', 'Dra. Marina Souza', 'Auditório A', 0, 9, 1, 400);
  novoItem(e2, 'Workshop ESP32 + MQTT', 'Prof. Felipe', 'Sala Maker', 0, 10, 2, 40);
  novoItem(e2, 'Front-end moderno sem framework', 'Gustavo Alves', 'Auditório B', 0, 14, 1, 150);
  novoItem(e2, 'Painel: carreira em tech', 'Convidados', 'Auditório A', 0, 16, 1, 400);
  novoItem(e3, 'Abertura', 'Lucas Riso', 'Palco Principal', 25, 20, 1);
  novoItem(e3, 'Atração principal', 'Bia Piada', 'Palco Principal', 25, 21, 1);

  // Ingressos do participante de teste
  const lote2 = db.lotes.find((l) => l.eventoId === e2.id);
  const ins = { id: uid(), eventoId: e2.id, loteIngressoId: lote2.id, usuarioId: 'u-part', tokenNfc: hex64(), status: 'VALIDO', checkinEm: null, criadoEm: dias(-3) };
  db.inscricoes.push(ins);
  for (let i = 0; i < 6; i += 1) {
    db.checkins.push({ id: uid(), eventoId: e2.id, inscricaoId: null, nomePontoAcesso: i % 2 ? 'Portão B' : 'Portão A', plataformaDispositivo: 'Android', resultado: i === 4 ? 'JA_UTILIZADO' : 'SUCESSO', lidoEm: new Date(Date.now() - i * 600000).toISOString(), inscricao: { usuario: { id: uid(), nome: ['Júlia Martins', 'Pedro Lima', 'Rafa Costa', 'Bruna Alves', 'Pedro Lima', 'Igor Souza'][i], email: 'participante@exemplo.com' } } });
  }

  const publicos = () => db.eventos.filter((e) => ['PUBLICADO', 'AO_VIVO'].includes(e.status));
  const publico = (id) => publicos().find((e) => e.id === id) || erro(404, 'Evento não encontrado.');
  const doOrg = (id, user) => db.eventos.find((e) => e.id === id && e.organizadorId === user.id) || erro(404, 'Evento não encontrado.');
  const exigir = (user, ...perfis) => {
    if (!user) erro(401, 'Autenticação necessária.');
    if (!perfis.includes(user.perfil)) erro(403, 'Você não tem permissão para esta operação.');
  };
  const token = (u) => `demo.${btoa(JSON.stringify({ id: u.id, perfil: u.perfil, exp: Math.floor(Date.now() / 1000) + 86400 }))}.x`;
  const ordenar = (lista, campo) => [...lista].sort((a, b) => new Date(a[campo]) - new Date(b[campo]));

  const rotas = [
    ['POST', /^\/auth\/login$/, (_, b) => {
      const u = db.usuarios.find((x) => x.email === String(b.email || '').trim().toLowerCase());
      if (!u || b.senha !== (u.senha || '12345678')) erro(401, 'E-mail ou senha inválidos.');
      const { senha, ...usuario } = u;
      return { token: token(u), usuario };
    }],
    ['POST', /^\/auth\/cadastro$/, (_, b) => {
      if (!b.nome || !b.email || !b.senha) erro(400, 'Nome, e-mail e senha são obrigatórios.');
      if (b.senha.length < 8) erro(400, 'A senha deve ter entre 8 e 72 bytes.');
      if (db.usuarios.some((x) => x.email === b.email.toLowerCase())) erro(409, 'E-mail já cadastrado.');
      const u = { id: uid(), nome: b.nome.trim(), email: b.email.trim().toLowerCase(), perfil: 'PARTICIPANTE', senha: b.senha };
      db.usuarios.push(u);
      const { senha, ...usuario } = u;
      return { token: token(u), usuario };
    }],
    ['GET', /^\/eventos$/, () => ordenar(publicos(), 'dataInicio')],
    ['GET', /^\/eventos\/gerenciar$/, (_, __, u) => {
      exigir(u, 'ORGANIZADOR');
      return db.eventos.filter((e) => e.organizadorId === u.id).sort((a, b) => new Date(b.criadoEm) - new Date(a.criadoEm));
    }],
    ['GET', /^\/eventos\/gerenciar\/([^/]+)$/, ([id], _, u) => { exigir(u, 'ORGANIZADOR'); return doOrg(id, u); }],
    ['GET', /^\/eventos\/([^/]+)$/, ([id]) => publico(id)],
    ['POST', /^\/eventos$/, (_, b, u) => {
      exigir(u, 'ORGANIZADOR');
      if (!b.titulo || !b.categoria || !b.local) erro(400, 'Título, categoria e local são obrigatórios.');
      if (!b.dataInicio || !b.dataFim || new Date(b.dataFim) <= new Date(b.dataInicio)) erro(400, 'As datas do evento são inválidas.');
      const e = { id: uid(), organizadorId: u.id, slug: b.titulo.toLowerCase().replace(/\W+/g, '-'), descricao: null, bannerUrl: null, status: 'RASCUNHO', criadoEm: new Date().toISOString(), ...b };
      db.eventos.push(e);
      return e;
    }],
    ['PUT', /^\/eventos\/([^/]+)$/, ([id], b, u) => {
      exigir(u, 'ORGANIZADOR');
      const e = doOrg(id, u);
      const ini = b.dataInicio || e.dataInicio;
      const fim = b.dataFim || e.dataFim;
      if (new Date(fim) <= new Date(ini)) erro(400, 'As datas do evento são inválidas.');
      Object.assign(e, b);
      return e;
    }],
    ['DELETE', /^\/eventos\/([^/]+)$/, ([id], _, u) => {
      exigir(u, 'ORGANIZADOR');
      const e = doOrg(id, u);
      if (db.inscricoes.some((i) => i.eventoId === e.id) || db.checkins.some((c) => c.eventoId === e.id)) {
        erro(409, 'Eventos com ingressos ou check-ins não podem ser removidos.');
      }
      db.eventos = db.eventos.filter((x) => x !== e);
      return null;
    }],
    ['GET', /^\/ingressos\/eventos\/([^/]+)\/lotes$/, ([id]) => { publico(id); return ordenar(db.lotes.filter((l) => l.eventoId === id), 'inicioVendas'); }],
    ['POST', /^\/ingressos\/eventos\/([^/]+)\/lotes$/, ([id], b, u) => {
      exigir(u, 'ORGANIZADOR');
      doOrg(id, u);
      const preco = Number(b.preco);
      const qtd = Number(b.quantidadeTotal);
      if (!b.nome || !(preco >= 0) || !Number.isInteger(qtd) || qtd < 1) erro(400, 'Nome, preço e quantidade total do lote são inválidos.');
      if (new Date(b.fimVendas) <= new Date(b.inicioVendas)) erro(400, 'O fim das vendas deve ser posterior ao início.');
      const l = { id: uid(), eventoId: id, nome: b.nome, preco: preco.toFixed(2), quantidadeTotal: qtd, quantidadeVendida: 0, inicioVendas: b.inicioVendas, fimVendas: b.fimVendas };
      db.lotes.push(l);
      return l;
    }],
    ['GET', /^\/ingressos\/minhas-inscricoes$/, (_, __, u) => {
      exigir(u, 'PARTICIPANTE');
      return db.inscricoes.filter((i) => i.usuarioId === u.id).map((i) => {
        const e = db.eventos.find((x) => x.id === i.eventoId);
        const l = db.lotes.find((x) => x.id === i.loteIngressoId);
        return { ...i, evento: { id: e.id, titulo: e.titulo, dataInicio: e.dataInicio, local: e.local }, loteIngresso: { id: l.id, nome: l.nome, preco: l.preco } };
      }).sort((a, b) => new Date(b.criadoEm) - new Date(a.criadoEm));
    }],
    ['POST', /^\/ingressos\/lotes\/([^/]+)\/comprar$/, ([id], _, u) => {
      exigir(u, 'PARTICIPANTE');
      const l = db.lotes.find((x) => x.id === id);
      const e = l && publicos().find((x) => x.id === l.eventoId);
      if (!l || !e) erro(404, 'Lote disponível não encontrado.');
      const agora = new Date();
      if (agora < new Date(l.inicioVendas) || agora > new Date(l.fimVendas)) erro(400, 'Este lote não está dentro do período de vendas.');
      if (l.quantidadeVendida >= l.quantidadeTotal) erro(409, 'Ingressos esgotados.');
      l.quantidadeVendida += 1;
      const i = { id: uid(), eventoId: e.id, loteIngressoId: l.id, usuarioId: u.id, tokenNfc: hex64(), status: 'VALIDO', checkinEm: null, criadoEm: agora.toISOString() };
      db.inscricoes.push(i);
      return { ...i, evento: { id: e.id, titulo: e.titulo, dataInicio: e.dataInicio, local: e.local }, loteIngresso: { id: l.id, nome: l.nome, preco: l.preco } };
    }],
    ['GET', /^\/programacao\/eventos\/([^/]+)$/, ([id]) => { publico(id); return ordenar(db.itens.filter((i) => i.eventoId === id), 'horarioInicio'); }],
    ['POST', /^\/programacao\/eventos\/([^/]+)$/, ([id], b, u) => {
      exigir(u, 'ORGANIZADOR');
      doOrg(id, u);
      if (!b.titulo || !b.palcoOuSala) erro(400, 'Título e palco ou sala são obrigatórios.');
      if (new Date(b.horarioFim) <= new Date(b.horarioInicio)) erro(400, 'Os horários da programação são inválidos.');
      const item = { id: uid(), eventoId: id, palestranteOuAtracao: null, capacidade: null, ...b };
      db.itens.push(item);
      return item;
    }],
    ['POST', /^\/programacao\/itens\/([^/]+)\/favoritos$/, ([id], _, u) => {
      exigir(u, 'PARTICIPANTE');
      if (!db.itens.some((i) => i.id === id)) erro(404, 'Item de programação não encontrado.');
      return { usuarioId: u.id, itemProgramacaoId: id };
    }],
    ['DELETE', /^\/programacao\/itens\/([^/]+)\/favoritos$/, (_, __, u) => { exigir(u, 'PARTICIPANTE'); return null; }],
    ['POST', /^\/checkin\/validar$/, (_, b, u) => {
      exigir(u, 'ORGANIZADOR', 'EQUIPE');
      if (!b.token_nfc || !String(b.nome_ponto_acesso || '').trim()) erro(400, 'token_nfc e nome_ponto_acesso são obrigatórios.');
      const i = db.inscricoes.find((x) => x.tokenNfc === String(b.token_nfc).trim().toLowerCase());
      const reg = (resultado) => db.checkins.unshift({ id: uid(), eventoId: i?.eventoId || null, inscricaoId: i?.id || null, nomePontoAcesso: b.nome_ponto_acesso, plataformaDispositivo: b.plataforma_dispositivo, resultado, lidoEm: new Date().toISOString(), inscricao: i ? { usuario: db.usuarios.find((x) => x.id === i.usuarioId) } : null });
      const publicar = (resultado, mensagem) => {
        const canal = LU.abrirCanalCheckinDemo(u.id, b.nome_ponto_acesso);
        canal.postMessage({ liberado: resultado === 'SUCESSO', resultado, mensagem });
        canal.close();
      };
      const negar = (status, resultado, mensagem) => {
        reg(resultado);
        publicar(resultado, mensagem);
        throw Object.assign(new LU.ApiError(status, mensagem), { leituraProcessada: true });
      };
      if (!i || i.status === 'CANCELADO') negar(404, 'TOKEN_INVALIDO', 'Ingresso inválido.');
      if (i.status === 'UTILIZADO') negar(400, 'JA_UTILIZADO', 'Este ingresso já foi utilizado.');
      i.status = 'UTILIZADO';
      i.checkinEm = new Date().toISOString();
      reg('SUCESSO');
      publicar('SUCESSO', 'Check-in registrado.');
      return { resultado: 'SUCESSO', eventoId: i.eventoId };
    }],
    ['GET', /^\/relatorios\/([^/]+)$/, ([id], _, u) => {
      exigir(u, 'ORGANIZADOR');
      const e = doOrg(id, u);
      const lotes = db.lotes.filter((l) => l.eventoId === id);
      const regs = db.checkins.filter((c) => c.eventoId === id);
      return {
        evento: { id: e.id, titulo: e.titulo },
        totalIngressosVendidos: lotes.reduce((t, l) => t + l.quantidadeVendida, 0),
        totalCheckinsRealizados: regs.filter((c) => c.resultado === 'SUCESSO').length,
        faturamentoTotal: lotes.reduce((t, l) => t + Number(l.preco) * l.quantidadeVendida, 0).toFixed(2),
        ultimosCheckins: regs.slice(0, 10),
      };
    }],
  ];

  async function handle(metodo, caminho, corpo, usuario) {
    await new Promise((r) => setTimeout(r, 250));
    for (const [m, re, fn] of rotas) {
      const match = metodo === m && caminho.match(re);
      if (match) return structuredClone(fn(match.slice(1), corpo || {}, usuario) ?? null);
    }
    return erro(404, 'Rota não encontrada.');
  }

  return { handle, db };
})();
