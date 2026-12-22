import { SUPABASE_URL, SUPABASE_KEY, CENTRAL_URL, APPS, ATALHOS, CORES, ICONES } from './config.js';
import { $, $$, esc, ic, icones, aoEnviar, aviso, msgErro, abrir, fechar, cabeca, confirmar, vazio, acoes } from './ui.js';

// http://localhost:5190/central/?demo abre sem login, com pessoas de mentira só na memória.
// ?demo=usuario mostra a visão de quem não é administrador. Não existe no site publicado.
const busca = new URLSearchParams(location.search);
const DEMO = ['localhost', '127.0.0.1'].includes(location.hostname) && busca.has('demo') ? busca.get('demo') || 'administrador' : null;
const sb = DEMO ? null : window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const TODOS = Object.keys(APPS);
const E = { email: null, eu: null, pessoas: [], atalhos: [], cadastro: false, aberto: false };

const ok = ({ data, error }) => { if (error) throw error; return data; };
const api = sb ? {
  acesso: async () => ok(await sb.rpc('inv_meu_acesso')),
  pessoas: async () => ok(await sb.from('inv_admins').select('*').order('created_at')),
  criar: async p => ok(await sb.from('inv_admins').insert(p).select().single()),
  mudar: async (email, campos) => ok(await sb.from('inv_admins').update(campos).eq('email', email).select().single()),
  apagar: async email => ok(await sb.from('inv_admins').delete().eq('email', email)),
  atalhos: async () => ok(await sb.from('app_atalhos').select('*').order('created_at')),
  criarAtalho: async a => ok(await sb.from('app_atalhos').insert(a).select().single()),
  mudarAtalho: async (id, campos) => ok(await sb.from('app_atalhos').update(campos).eq('id', id).select().single()),
  apagarAtalho: async id => ok(await sb.from('app_atalhos').delete().eq('id', id)),
} : (() => {
  let lista = [
    { email: 'admin@exemplo.com', nome: 'Pessoa Administradora', role: 'owner', sistemas: TODOS, invite_code: null },
    { email: 'ana@exemplo.com', nome: 'Ana Exemplo', role: 'admin', sistemas: ['estoque', 'a0'], invite_code: null },
    { email: 'bruno@exemplo.com', nome: 'Bruno Exemplo', role: 'admin', sistemas: ['inventario'], invite_code: 'K7M2QX' },
    { email: 'carla@exemplo.com', nome: null, role: 'admin', sistemas: TODOS, invite_code: null },
  ];
  let atalhos = ATALHOS.map((a, i) => ({ ...a, id: 'a' + i }));
  const eu = DEMO === 'usuario' ? 'ana@exemplo.com' : 'admin@exemplo.com';
  return {
    acesso: async () => { const p = lista.find(x => x.email === eu); return { ...p, sistemas: p.role === 'owner' ? TODOS : p.sistemas }; },
    pessoas: async () => lista.map(p => ({ ...p })),
    criar: async p => { if (lista.some(x => x.email === p.email)) throw { code: '23505' }; lista.push({ ...p }); return { ...p }; },
    mudar: async (email, campos) => Object.assign(lista.find(x => x.email === email), campos),
    apagar: async email => { lista = lista.filter(x => x.email !== email); },
    atalhos: async () => { const p = lista.find(x => x.email === eu); return atalhos.filter(a => p.role === 'owner' || p.sistemas.includes(a.id)).map(a => ({ ...a })); },
    criarAtalho: async a => { const n = { ...a, id: 'a' + Date.now() }; atalhos.push(n); return { ...n }; },
    mudarAtalho: async (id, campos) => ({ ...Object.assign(atalhos.find(x => x.id === id), campos) }),
    apagarAtalho: async id => { atalhos = atalhos.filter(x => x.id !== id); lista.forEach(p => { p.sistemas = p.sistemas.filter(k => k !== id); }); },
  };
})();

/* ---------- Tema (o mesmo do Estoque, que fica no mesmo endereço) ---------- */
const tema = t => { document.documentElement.dataset.tema = t; $('meta[name=theme-color]').content = t === 'escuro' ? '#10211f' : '#0b2b29'; };
let salvo; try { salvo = localStorage.getItem('estoque-tema'); } catch { /* sem armazenamento */ }
tema(salvo || (matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro'));
acoes.tema = () => { const t = document.documentElement.dataset.tema === 'escuro' ? 'claro' : 'escuro'; tema(t); try { localStorage.setItem('estoque-tema', t); } catch { /* idem */ } };

document.addEventListener('click', e => {
  if (e.target === $('#janela')) return fechar(); // clique fora
  const b = e.target.closest('[data-a]'); if (b && !b.disabled) acoes[b.dataset.a]?.(b.dataset);
});

/* ---------- Tela inicial ---------- */
const nomeDe = p => p.nome || p.email.split('@')[0];
const iniciais = p => nomeDe(p).split(/[\s._-]+/).filter(Boolean).slice(0, 2).map(s => s[0].toUpperCase()).join('');
const principal = p => p.role === 'owner';
const sistemasDe = p => principal(p) ? TODOS : TODOS.filter(k => (p.sistemas || []).includes(k));
const cor = a => a.cor in CORES ? a.cor : 'cinza', icone = a => /^[a-z0-9-]+$/.test(a.icone) ? a.icone : 'globe';
// Aplicativos com link liberados para a pessoa (o administrador tem todos)
const linksDe = p => !E.cadastro ? [] : E.atalhos.filter(a => principal(p) || (p.sistemas || []).includes(a.id));
const nomesDe = p => [...sistemasDe(p).map(k => APPS[k].nome), ...linksDe(p).map(a => a.titulo)];
const selos = p => sistemasDe(p).map(k => `<span class="selo ${APPS[k].cor}">${ic(APPS[k].icone)}${APPS[k].nome}</span>`).join('') + linksDe(p).map(a => `<span class="selo ${cor(a)}">${ic(icone(a))}${esc(a.titulo)}</span>`).join('');

const pessoa = email => E.pessoas.find(p => p.email === email);
const simbolo = a => a.imagem ? `<span class="ico foto ${cor(a)}"><img src="${esc(a.imagem)}" alt=""></span>` : `<span class="ico ${cor(a)}">${ic(icone(a))}</span>`;

function desenhar() {
  const eu = E.eu, meus = sistemasDe(eu), hora = new Date().getHours(), adm = principal(eu), atalhos = E.cadastro ? E.atalhos : E.atalhos.filter(a => !a.so_admin || adm); // com o cadastro no banco, a lista já vem só com os liberados
  $('#ola').textContent = `${hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite'}, ${nomeDe(eu).split(' ')[0]}!`;
  $('#olaSub').textContent = !(meus.length + atalhos.length) ? 'Nenhum aplicativo foi liberado para você ainda. Fale com o administrador.' : meus.length + atalhos.length === 1 ? 'Este é o aplicativo liberado para você.' : 'Estes são os aplicativos liberados para você.';
  const apps = meus.map((k, i) => `<a class="app cartao" style="--i:${i}" href="${APPS[k].url}"><span class="ico ${APPS[k].cor}">${ic(APPS[k].icone)}</span><div><b>${APPS[k].nome}</b><span>${APPS[k].texto}</span></div>${ic('chevron-right')}</a>`).join('')
    + atalhos.map((a, i) => `<div class="app-caixa" style="--i:${i + meus.length}"><a class="app cartao" href="${esc(a.url)}" target="_blank" rel="noopener">${simbolo(a)}<div><b>${esc(a.titulo)}</b><span>${esc(a.subtitulo || '')}</span></div>${ic('external-link')}</a>${adm && E.cadastro ? `<button class="so-ico lapis" data-a="atalho" data-id="${esc(a.id)}" aria-label="Editar ${esc(a.titulo)}">${ic('pencil')}</button>` : ''}</div>`).join('')
    + (adm ? `<button class="app novo-app" style="--i:${meus.length + atalhos.length}" data-a="atalho"><span class="ico">${ic('plus')}</span><div><b>Adicionar aplicativo</b><span>Link para outro site da empresa</span></div></button>` : '');
  const espera = E.pessoas.filter(p => p.invite_code).length;
  const pessoas = !principal(eu) ? '' : `<section>
    <button class="app cartao dobra" data-a="usuarios" aria-expanded="${E.aberto}"><span class="ico cinza">${ic('users')}</span><div><b>Usuários</b><span>${E.pessoas.length} ${E.pessoas.length === 1 ? 'pessoa' : 'pessoas'} com acesso${espera ? ` · ${espera} aguardando primeiro acesso` : ''}</span></div>${ic('chevron-down')}</button>
    ${!E.aberto ? '' : `<div class="c-sec abre"><p>Quem pode entrar e em quais aplicativos</p><button class="btn forte" data-a="pessoa">${ic('user-plus')}<span>Adicionar usuário</span></button></div>
    <div class="pessoas">${E.pessoas.map((p, i) => {
      const souEu = p.email === eu.email;
      return `<div class="pessoa cartao" style="--i:${i}">
        <div class="quem"><span class="avatar">${esc(iniciais(p))}</span><div><b>${esc(nomeDe(p))}</b><small>${esc(p.email)}</small></div>${souEu ? '<span class="selo cinza">você</span>' : ''}</div>
        <div class="etiquetas">${principal(p) ? `<span class="selo ambar">${ic('crown')}Administrador</span>` : ''}${selos(p)}</div>
        ${p.invite_code ? `<div class="codigo"><div>Aguardando primeiro acesso<b>${esc(p.invite_code)}</b></div><button class="btn" data-a="convite" data-email="${esc(p.email)}">${ic('send')}Convite</button></div>` : ''}
        ${souEu ? '' : `<div class="acoes"><button class="btn" data-a="pessoa" data-email="${esc(p.email)}">${ic('pencil')}Editar</button>${p.invite_code ? '' : `<button class="btn" data-a="convite" data-email="${esc(p.email)}">${ic('send')}Avisar</button>`}<button class="btn perigo-leve" style="margin:0" data-a="remover" data-email="${esc(p.email)}">${ic('user-x')}Remover</button></div>`}
      </div>`;
    }).join('')}</div>`}</section>`;
  $('#conteudo').innerHTML = `<section class="apps">${apps}</section>${pessoas}`;
  icones();
}

/* ---------- Aplicativos com link (só o administrador cadastra) ---------- */
// A imagem vira um quadrado pequeno guardado junto do cadastro: nada é buscado em outros sites.
// Logo sobre fundo liso (branco, transparente ou de uma cor só): a margem é cortada e o desenho ocupa o quadrado,
// sobre a mesma cor de fundo. Foto: preenche o quadrado inteiro, cortando o que sobra por igual.
async function encolher(arquivo) {
  const img = await createImageBitmap(arquivo), L = 192;
  const nova = (w, h) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); return [c, c.getContext('2d', { willReadFrequently: true })]; };
  // procura a margem em uma cópia reduzida
  const k0 = Math.min(1, 256 / Math.max(img.width, img.height)), w0 = Math.max(1, Math.round(img.width * k0)), h0 = Math.max(1, Math.round(img.height * k0));
  const [, c0] = nova(w0, h0); c0.drawImage(img, 0, 0, w0, h0);
  const d = c0.getImageData(0, 0, w0, h0).data, f = [d[0], d[1], d[2], d[3]];
  const fundo = (x, y) => { const p = (y * w0 + x) * 4; return f[3] < 24 ? d[p + 3] < 24 : d[p + 3] > 200 && Math.abs(d[p] - f[0]) + Math.abs(d[p + 1] - f[1]) + Math.abs(d[p + 2] - f[2]) < 40; };
  let x0 = w0, y0 = h0, x1 = -1, y1 = -1;
  const liso = [[w0 - 1, 0], [0, h0 - 1], [w0 - 1, h0 - 1]].every(([x, y]) => fundo(x, y));
  if (liso) for (let y = 0; y < h0; y++) for (let x = 0; x < w0; x++) if (!fundo(x, y)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const [tela, c] = nova(L, L);
  if (liso && x1 >= x0) {
    const sx = x0 / k0, sy = y0 / k0, sw = (x1 - x0 + 1) / k0, sh = (y1 - y0 + 1) / k0, borda = L * 0.07, k = Math.min((L - 2 * borda) / sw, (L - 2 * borda) / sh);
    if (f[3] >= 24) { c.fillStyle = `rgb(${f[0]}, ${f[1]}, ${f[2]})`; c.fillRect(0, 0, L, L); }
    c.drawImage(img, sx, sy, sw, sh, (L - sw * k) / 2, (L - sh * k) / 2, sw * k, sh * k);
  } else {
    const k = Math.max(L / img.width, L / img.height), w = img.width * k, h = img.height * k;
    c.drawImage(img, (L - w) / 2, (L - h) / 2, w, h);
  }
  for (const q of [0.9, 0.7, 0.45]) { const webp = tela.toDataURL('image/webp', q); if (webp.startsWith('data:image/webp') && webp.length <= 80000) return webp; }
  const png = tela.toDataURL('image/png'); // navegador sem WebP
  if (png.length > 80000) throw new Error('imagem grande demais');
  return png;
}
acoes.atalho = ({ id }) => {
  if (!E.cadastro) return aviso('info', 'Falta atualizar o banco', 'Rode o arquivo banco/aplicativos.sql no SQL Editor do projeto inventario-serhum e abra esta tela de novo.');
  const a = id ? E.atalhos.find(x => x.id === id) : { cor: 'verde', icone: 'globe' };
  let imagem = a.imagem || null;
  const d = abrir(`<form>${cabeca(id ? 'pencil' : 'plus', id ? 'Editar aplicativo' : 'Novo aplicativo', 'Um cartão com link na tela inicial')}<div class="j-corpo campos">
    <label class="larga">Título<input name="titulo" required maxlength="40" value="${esc(a.titulo)}" placeholder="Ex.: Portal de Documentos" autocomplete="off"></label>
    <label class="larga">Subtítulo<input name="subtitulo" maxlength="80" value="${esc(a.subtitulo)}" placeholder="Ex.: Abre em outra aba · tem login próprio" autocomplete="off"></label>
    <label class="larga">Link<input name="url" required maxlength="500" inputmode="url" autocapitalize="none" spellcheck="false" value="${esc(a.url)}" placeholder="https://"></label>
    <fieldset class="larga"><legend>Cor do card</legend><div class="opcoes">${Object.entries(CORES).map(([k, n]) => `<label class="op" title="${n}"><input type="radio" name="cor" value="${k}" ${a.cor === k ? 'checked' : ''} aria-label="${n}"><span class="bola ${k}"></span></label>`).join('')}</div></fieldset>
    <fieldset class="larga"><legend>Ícone</legend><div class="opcoes" id="icones">${ICONES.map(k => `<label class="op"><input type="radio" name="icone" value="${k}" ${a.icone === k ? 'checked' : ''} aria-label="${k}"><span class="ico ${a.cor}">${ic(k)}</span></label>`).join('')}</div></fieldset>
    <fieldset class="larga"><legend>Ou use uma imagem (logo do site)</legend><div class="foto-linha"><span class="ico foto" id="previaFoto"></span><label class="btn">${ic('image')}Escolher imagem<input type="file" id="arquivo" accept="image/png,image/jpeg,image/webp" hidden></label><button type="button" class="btn" id="semFoto">${ic('x')}Tirar</button></div></fieldset>
    ${id ? `<p class="larga fraco">Para escolher quem vê este aplicativo, abra Usuários e edite cada pessoa.</p>` : `<fieldset class="larga"><legend>Quem vê</legend><div class="marcar"><label><input type="checkbox" name="todos"><span><b>Liberar para todos os usuários de agora</b><small>Desmarcado, só os administradores veem até você liberar em Usuários.</small></span><span class="ico cinza">${ic('users')}</span></label></div></fieldset>`}
  </div><footer class="j-pe">${id ? `<button type="button" class="btn perigo-leve" id="apagar">${ic('trash-2')}Excluir</button>` : ''}<button type="button" class="btn" data-a="fechar">Cancelar</button><button type="submit" class="btn forte">${ic('check')}Salvar</button></footer></form>`);
  const f = $('form', d), foto = () => { $('#previaFoto', d).innerHTML = imagem ? `<img src="${esc(imagem)}" alt="">` : ''; $('#previaFoto', d).hidden = $('#semFoto', d).hidden = !imagem; $('#icones', d).classList.toggle('apagado', !!imagem); };
  foto();
  $$('[name=cor]', f).forEach(r => r.onchange = () => $$('#icones .ico', d).forEach(i => { i.className = 'ico ' + r.value; }));
  $('#semFoto', d).onclick = () => { imagem = null; $('#arquivo', d).value = ''; foto(); };
  $('#arquivo', d).onchange = async e => {
    const arq = e.target.files[0]; if (!arq) return;
    try { imagem = await encolher(arq); foto(); } catch { aviso('erro', 'Não deu para usar essa imagem', 'Escolha um arquivo PNG, JPG ou WebP.'); }
  };
  if (id) $('#apagar', d).onclick = async () => {
    if (!await confirmar({ titulo: 'Excluir aplicativo?', texto: `O cartão "${a.titulo}" some da tela inicial de todo mundo. O site em si não é afetado.`, ok: 'Excluir' })) return;
    try { await api.apagarAtalho(id); E.atalhos = E.atalhos.filter(x => x.id !== id); desenhar(); aviso('ok', 'Aplicativo excluído', a.titulo); }
    catch (e) { aviso('erro', 'Não foi possível excluir', msgErro(e)); }
  };
  aoEnviar(f, async c => {
    let url = c.url; if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) url = 'https://' + url;
    let valido = false; try { valido = ['http:', 'https:'].includes(new URL(url).protocol) && !/[\s"<>]/.test(url); } catch { /* fica falso */ }
    if (!valido) return aviso('erro', 'Link inválido', 'Use um endereço completo, como https://site.serhum.com.br');
    const campos = { titulo: c.titulo, subtitulo: c.subtitulo, url, cor: c.cor || 'verde', icone: c.icone || 'globe', imagem };
    if (id) Object.assign(a, await api.mudarAtalho(id, campos));
    else {
      const novo = await api.criarAtalho(campos); E.atalhos.push(novo);
      if (f.elements.todos.checked) for (const p of E.pessoas.filter(x => !principal(x))) Object.assign(p, await api.mudar(p.email, { sistemas: [...(p.sistemas || []), novo.id] }));
    }
    fechar(); desenhar(); aviso('ok', id ? 'Aplicativo atualizado' : 'Aplicativo adicionado', c.titulo);
  });
};

/* ---------- Usuários (só o administrador) ---------- */
acoes.usuarios = () => { E.aberto = !E.aberto; desenhar(); };
const novoCodigo = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return [...crypto.getRandomValues(new Uint8Array(6))].map(b => A[b % A.length]).join(''); };

acoes.pessoa = ({ email }) => {
  const p = email ? pessoa(email) : { role: 'admin', sistemas: [] };
  const d = abrir(`<form>${cabeca(email ? 'pencil' : 'user-plus', email ? 'Editar usuário' : 'Novo usuário', email || 'A pessoa cria a própria senha no primeiro acesso')}<div class="j-corpo campos">
    <label class="larga">Nome<input name="nome" maxlength="80" value="${esc(p.nome)}" placeholder="Nome completo" autocomplete="off"></label>
    ${email ? '' : '<label class="larga">E-mail<input name="email" type="email" required maxlength="120" placeholder="pessoa@serhum.com.br" autocomplete="off" autocapitalize="none"></label>'}
    <fieldset class="larga"><legend>Aplicativos liberados</legend><div class="marcar">${TODOS.map(k => `<label><input type="checkbox" name="s-${k}" ${sistemasDe(p).includes(k) ? 'checked' : ''}><span><b>${APPS[k].nome}</b><small>${APPS[k].texto}</small></span><span class="ico ${APPS[k].cor}">${ic(APPS[k].icone)}</span></label>`).join('')}${(E.cadastro ? E.atalhos : []).map(a => `<label><input type="checkbox" name="s-${esc(a.id)}" ${linksDe(p).includes(a) ? 'checked' : ''}><span><b>${esc(a.titulo)}</b><small>${esc(a.subtitulo || a.url)}</small></span>${simbolo(a)}</label>`).join('')}</div></fieldset>
    <fieldset class="larga"><legend>Administrador</legend><div class="marcar"><label><input type="checkbox" name="adm" ${principal(p) ? 'checked' : ''}><span><b>Pode liberar e remover usuários</b><small>Abre todos os aplicativos, mesmo os desmarcados acima.</small></span><span class="ico ambar">${ic('crown')}</span></label></div></fieldset>
  </div><footer class="j-pe"><button type="button" class="btn" data-a="fechar">Cancelar</button><button type="submit" class="btn forte">${ic('check')}Salvar</button></footer></form>`);
  const f = $('form', d), adm = f.elements.adm, caixas = $$('[name^="s-"]', f);
  const travar = () => caixas.forEach(c => { if (adm.checked) c.checked = true; c.disabled = adm.checked; });
  adm.onchange = travar; travar();
  aoEnviar(f, async c => {
    const sistemas = caixas.filter(x => x.checked).map(x => x.name.slice(2));
    if (!sistemas.length) return aviso('erro', 'Escolha um aplicativo', 'Marque pelo menos um aplicativo para esta pessoa.');
    const campos = { nome: c.nome, role: adm.checked ? 'owner' : 'admin', sistemas };
    if (email) Object.assign(p, await api.mudar(email, campos));
    else {
      const nova = await api.criar({ ...campos, email: c.email.toLowerCase(), invite_code: novoCodigo(), added_by: E.email });
      E.pessoas.push(nova);
    }
    fechar(); desenhar();
    aviso('ok', email ? 'Usuário atualizado' : 'Usuário adicionado', email ? '' : 'Agora envie o convite com o código.');
    if (!email) setTimeout(() => acoes.convite({ email: c.email.toLowerCase() }), 350);
  });
};

acoes.remover = async ({ email }) => {
  const p = pessoa(email);
  if (!await confirmar({ titulo: 'Remover acesso?', texto: `${nomeDe(p)} (${email}) não vai mais conseguir abrir nenhum aplicativo. Os registros que essa pessoa fez continuam no histórico.`, ok: 'Remover', icone: 'user-x' })) return;
  try { await api.apagar(email); E.pessoas = E.pessoas.filter(x => x.email !== email); desenhar(); aviso('ok', 'Acesso removido', email); }
  catch (e) { aviso('erro', 'Não foi possível remover', msgErro(e)); }
};

acoes.convite = ({ email }) => {
  const p = pessoa(email), nomes = nomesDe(p), lista = nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}` : nomes[0];
  const texto = p.invite_code
    ? `Olá${p.nome ? ', ' + p.nome.split(' ')[0] : ''}!\n\nVocê recebeu acesso aos aplicativos da Serhum: ${lista}.\n\n1. Abra ${CENTRAL_URL}\n2. Toque em "Primeiro acesso"\n3. Informe o e-mail ${p.email} e o código ${p.invite_code}\n4. Crie a sua senha\n\nO código é pessoal e vale uma única vez.`
    : `Olá${p.nome ? ', ' + p.nome.split(' ')[0] : ''}!\n\nSeu acesso aos aplicativos da Serhum agora é: ${lista}.\n\nEntre em ${CENTRAL_URL} com o seu e-mail (${p.email}) e a senha que você já usa.`;
  const assunto = 'Seu acesso aos aplicativos da Serhum';
  abrir(`${cabeca('send', p.invite_code ? 'Enviar convite' : 'Avisar a pessoa', p.email)}<div class="j-corpo" style="display:grid;gap:12px">
    <pre class="convite">${esc(texto)}</pre>
    ${p.invite_code ? `<button class="liga" style="margin:0;justify-self:start" data-a="outroCodigo" data-email="${esc(p.email)}">Gerar outro código</button>` : ''}
  </div><footer class="j-pe"><button class="btn" data-a="copiar">${ic('copy')}Copiar</button>${navigator.share ? `<button class="btn" data-a="compartilhar">${ic('share-2')}Compartilhar</button>` : ''}<a class="btn forte" href="mailto:${encodeURIComponent(p.email).replace('%40', '@')}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(texto)}">${ic('mail')}E-mail</a></footer>`);
  acoes.copiar = async () => { try { await navigator.clipboard.writeText(texto); aviso('ok', 'Mensagem copiada'); } catch { aviso('info', 'Selecione o texto e copie', 'O navegador não deixou copiar sozinho.'); } };
  acoes.compartilhar = () => navigator.share({ title: assunto, text: texto }).catch(() => {});
};
acoes.outroCodigo = async ({ email }) => {
  try { Object.assign(pessoa(email), await api.mudar(email, { invite_code: novoCodigo() })); desenhar(); acoes.convite({ email }); aviso('ok', 'Novo código gerado', 'O código anterior deixou de valer.'); }
  catch (e) { aviso('erro', 'Não foi possível gerar', msgErro(e)); }
};

/* ---------- Entrada ---------- */
const mostrar = id => ['carregando', 'login', 'bloqueio', 'casa'].forEach(x => { $('#' + x).hidden = x !== id; });
function bloquear(icone, titulo, texto, botoes = '') {
  $('#bloqueio').innerHTML = `<div class="caixa"><span class="ico ambar">${ic(icone)}</span><h1>${esc(titulo)}</h1><p>${esc(texto)}</p><div class="acoes cheias">${botoes}<button class="btn" data-a="sair">Sair</button></div></div>`;
  mostrar('bloqueio'); icones();
}
const tentar = `<button class="btn forte" data-a="entrar">Tentar de novo</button>`;
acoes.entrar = async () => {
  mostrar('carregando');
  try {
    E.eu = await api.acesso();
    if (!E.eu) return bloquear('shield-x', 'Acesso não liberado', `A conta ${E.email} ainda não foi liberada. Peça ao administrador para adicionar você.`);
    E.pessoas = principal(E.eu) ? await api.pessoas() : [];
    try { E.atalhos = await api.atalhos(); E.cadastro = true; }
    catch (e) { if (!['PGRST205', '42P01'].includes(e?.code)) throw e; E.atalhos = ATALHOS; E.cadastro = false; } // banco ainda sem a tabela: vale a lista fixa
  } catch (e) {
    if (['PGRST202', '42883'].includes(e?.code)) return bloquear('database', 'Falta atualizar o banco', 'Rode o arquivo banco/unificar-acessos.sql no SQL Editor do projeto inventario-serhum e tente de novo.', tentar);
    return bloquear('wifi-off', 'Não foi possível carregar', msgErro(e).replace(' Nada foi salvo.', ''), tentar);
  }
  mostrar('casa'); desenhar();
};
acoes.sair = async () => { if (!sb) return location.assign('./'); await sb.auth.signOut({ scope: 'local' }); };
acoes.verSenha = () => { const i = $('#login [name=senha]'); i.type = i.type === 'password' ? 'text' : 'password'; };

let modo = 'entrar';
acoes.modo = ({ m }) => {
  modo = m; const primeiro = m === 'primeiro', f = $('#login form');
  $$('.modos button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
  $('#campoCodigo').hidden = !primeiro; f.elements.codigo.required = primeiro;
  $('#rotuloSenha').textContent = primeiro ? 'Crie uma senha (6 caracteres ou mais)' : 'Senha';
  f.elements.senha.autocomplete = primeiro ? 'new-password' : 'current-password';
  $('[type=submit]', f).textContent = primeiro ? 'Criar minha senha' : 'Entrar';
  $('#esqueci').hidden = primeiro;
  $('#dica').textContent = primeiro ? 'Use o e-mail liberado e o código de convite que você recebeu.' : 'Um login para todos os aplicativos da Serhum.';
};
const aqui = () => location.origin + location.pathname;
const erroLogin = e => /Invalid login/i.test(e.message) ? 'E-mail ou senha incorretos.'
  : /Email not confirmed/i.test(e.message) ? 'Confirme o seu e-mail pelo link que você recebeu e tente de novo.'
  : /already registered/i.test(e.message) ? 'Este e-mail já tem senha. Use "Entrar" ou "Esqueci a senha".'
  : /saving new user|não foi liberado|convite inválido/i.test(e.message) ? 'E-mail não liberado ou código de convite errado. Confira o código recebido.'
  : /rate limit|security purposes/i.test(e.message) ? 'Muitas tentativas. Espere um minuto e tente de novo.'
  : msgErro(e).replace(' Nada foi salvo.', '');
$('#login form').onsubmit = async ev => {
  ev.preventDefault();
  const f = ev.target, btn = $('[type=submit]', f), email = f.elements.email.value.trim().toLowerCase(), password = f.elements.senha.value;
  if (!sb || btn.disabled) return;
  btn.disabled = true;
  try {
    if (modo === 'entrar') ok(await sb.auth.signInWithPassword({ email, password }));
    else {
      const d = ok(await sb.auth.signUp({ email, password, options: { data: { convite: f.elements.codigo.value.trim().toUpperCase() }, emailRedirectTo: aqui() } }));
      if (!d.session) { aviso('ok', 'Senha criada!', 'Se chegar um e-mail de confirmação, abra o link. Depois é só entrar.'); acoes.modo({ m: 'entrar' }); }
    }
  } catch (e) { aviso('erro', 'Não foi possível continuar', erroLogin(e)); }
  finally { btn.disabled = false; }
};
acoes.esqueci = async () => {
  const email = $('#login [name=email]').value.trim().toLowerCase();
  if (!email) return aviso('info', 'Informe o seu e-mail', 'Digite o e-mail no campo acima e toque de novo.');
  if (!sb) return;
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: aqui() });
  error ? aviso('erro', 'Não foi possível enviar', erroLogin(error)) : aviso('ok', 'E-mail enviado', 'Abra o link que chegou na sua caixa de entrada para criar outra senha.');
};
function novaSenha() {
  const d = abrir(`<form>${cabeca('key-round', 'Nova senha', 'Vale para todos os aplicativos')}<div class="j-corpo campos"><label class="larga">Nova senha<input type="password" name="senha" required minlength="6" autocomplete="new-password"></label></div><footer class="j-pe"><button type="submit" class="btn forte">${ic('check')}Salvar senha</button></footer></form>`, 'pequena');
  aoEnviar($('form', d), async () => {
    ok(await sb.auth.updateUser({ password: $('[name=senha]', d).value }));
    fechar(); aviso('ok', 'Senha alterada');
  });
}

icones();
if (!sb) { $('#demo').hidden = false; E.email = 'demo@localhost'; DEMO === 'login' ? mostrar('login') : acoes.entrar(); }
else sb.auth.onAuthStateChange((ev, sessao) => {
  if (ev === 'PASSWORD_RECOVERY') setTimeout(novaSenha, 500);
  const email = sessao?.user?.email;
  if (!email) { E.email = E.eu = null; fechar(); return mostrar('login'); }
  if (email === E.email) return;
  E.email = email; setTimeout(acoes.entrar, 0); // fora do callback, senão o supabase-js trava
});
// Voltou para a aba: o administrador pode ter mudado os acessos
document.addEventListener('visibilitychange', () => { if (!document.hidden && E.eu && !$('#janela').open) api.acesso().then(async a => { if (!a) return; E.eu = a; if (E.cadastro) E.atalhos = await api.atalhos(); desenhar(); }).catch(() => {}); });

/* ---------- Instalar ---------- */
let convite;
const btnInst = $('#instalar'), iphone = /iphone|ipad|ipod/i.test(navigator.userAgent), instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); convite = e; btnInst.hidden = false; });
addEventListener('appinstalled', () => { btnInst.hidden = true; });
if (iphone && !instalado) btnInst.hidden = false;
acoes.instalar = async () => {
  if (!convite) return aviso('info', 'Para instalar no iPhone', 'No Safari, toque em Compartilhar e depois em "Adicionar à Tela de Início".');
  convite.prompt(); await convite.userChoice; convite = null; btnInst.hidden = true;
};
if ('serviceWorker' in navigator && sb) navigator.serviceWorker.register('sw.js').catch(e => console.warn('Service worker:', e.message));
