import { firebaseConfig, ADMINS } from './firebase-config.js';

const root = document.getElementById('cursosApp');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

if (!firebaseConfig) {
  root.innerHTML = `<div class="wait"><div class="ico"><svg viewBox="0 0 24 24"><path d="M12 8v5M12 16h.01"/><circle cx="12" cy="12" r="9"/></svg></div>
    <h2>Área de cursos em preparação</h2><p>Em breve você poderá se cadastrar e assistir às aulas por aqui.</p></div>`;
} else {
  start();
}

async function start() {
  const V = '10.12.2';
  const { initializeApp } = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`);
  const A = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`);
  const F = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`);
  const app = initializeApp(firebaseConfig);
  const auth = A.getAuth(app);
  auth.languageCode = 'pt';
  const db = F.getFirestore(app);

  const DEFAULT_CATS = [
    { id: 'cg', nome: 'CG · Casa de Governo', anos: ['2024', '2025', '2026', '2027'], ordem: 1, porAula: true },
    { id: 'marcelo', nome: 'Cursos Avulsos · Profeta Marcelo Werle', anos: [], ordem: 2, porAula: false },
    { id: 'mary', nome: 'Cursos Avulsos · Pra. Mary M. Werle', anos: [], ordem: 3, porAula: false }
  ];
  const CG2026 = [
    ['2026-01-16', 'Crenças e Riquezas | Pra. Mary', 'kaGv5rYKIy4'],
    ['2026-02-20', 'Santificação integral (espírito, alma e corpo) · Alma | Pra. Mary Martins Werle', 'zlW9QVqIapI'],
    ['2026-03-06', 'Profeta Marcelo Werle', '_8ON-j_3si0'],
    ['2026-03-13', 'A natureza multidimensional e o poder latente da alma e do ser integral | Pra. Mary', '3bUp_d8c5RE'],
    ['2026-04-10', 'Diferenciando emoções e sentimentos | Pra. Mary', 'HxDYjrW1StI'],
    ['2026-04-17', 'Pra. Mary', 'jd1D4jcoptU'],
    ['2026-04-24', 'Estudo sobre emoções | Pra. Mary', 'h5aHDFfywWI'],
    ['2026-05-01', 'Estudo sobre emoções | Pra. Mary M. Werle', 'Pjvu-fRy8VU'],
    ['2026-05-08', 'O poder latente da alma · Parte 1 | Pra. Mary', 'Jver7B76kPg']
  ];

  const S = { user: null, profile: null, admin: false, cats: [], aulas: [], cat: null, grupo: null, idx: 0, mode: 'entrar' };

  const ERR = {
    'auth/invalid-credential': 'E-mail ou senha incorretos.',
    'auth/wrong-password': 'E-mail ou senha incorretos.',
    'auth/user-not-found': 'Não encontramos uma conta com este e-mail.',
    'auth/email-already-in-use': 'Já existe uma conta com este e-mail. Use "Entrar" ou "Esqueci minha senha".',
    'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
    'auth/invalid-email': 'E-mail inválido.',
    'auth/too-many-requests': 'Muitas tentativas. Aguarde alguns minutos e tente de novo.',
    'auth/network-request-failed': 'Sem conexão. Verifique sua internet.',
    'permission-denied': 'Sem permissão para esta ação.'
  };
  const errText = e => ERR[e?.code] || 'Algo deu errado. Tente de novo.';
  const msg = (el, t, ok) => { el.textContent = t; el.className = 'msg show ' + (ok ? 'ok' : 'err'); };
  const fmtData = d => d ? d.split('-').reverse().join('/') : '';
  // CG (liberado por aula): a aula mais recente primeiro. Demais cursos: Aula 1 primeiro.
  const ordenar = (cat, list) => (cat && cat.porAula ? [...list].reverse() : list);
  const sortAulas = list => list.sort((a, b) => (a.data || '').localeCompare(b.data || '') || (a.ordem || 0) - (b.ordem || 0) || a.titulo.localeCompare(b.titulo));

  function parseYT(url) {
    url = String(url || '').trim();
    const list = url.match(/[?&]list=([\w-]+)/);
    const vid = url.match(/(?:youtu\.be\/|v=|embed\/|live\/|shorts\/)([\w-]{11})/) || url.match(/^([\w-]{11})$/);
    if (vid) return { tipo: 'video', yt: vid[1] };
    if (list) return { tipo: 'playlist', yt: list[1] };
    return null;
  }
  const embed = a => a.tipo === 'playlist'
    ? `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(a.yt)}&rel=0`
    : `https://www.youtube-nocookie.com/embed/${encodeURIComponent(a.yt)}?rel=0`;

  const SITE = 'https://ministerioportadoresdaluz-cloud.github.io/';
  const ACS = { url: SITE + '#cursos' };

  /* e-mail de boas-vindas para o aluno (com o link do site) + aviso de novo cadastro para o ministério */
  function boasVindas(nome, email, d) {
    const primeiro = (nome || '').split(' ')[0] || 'tudo bem';
    const texto = `Olá, ${primeiro}!

Seu cadastro na área de cursos do Ministério Portadores da Luz deu certo. Que alegria ter você conosco!

👉 Acesse a área de cursos sempre que quiser:
${SITE}#cursos

Entre com este e-mail (${email}) e a senha que você criou.
Os cursos aparecem para você assim que a nossa equipe liberar o seu acesso.

Você também vai receber um e-mail separado para confirmar o seu endereço de e-mail.

Dúvidas? Responda este e-mail ou escreva para ministerioportadoresdaluz@gmail.com

Com carinho,
Equipe App Portadores da Luz
${SITE}`;
    fetch('https://formsubmit.co/ajax/ministerioportadoresdaluz@gmail.com', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        _subject: `Novo cadastro na área de cursos · ${nome}`, _template: 'table', _captcha: 'false',
        _autoresponse: texto, _replyto: email,
        Nome: nome, email, WhatsApp: d.whatsapp, Cidade: d.cidade, País: d.pais, Igreja: d.igreja || '-',
        Aviso: 'Para liberar os cursos, entre no site com o login do ministério: Cursos → Painel do ministério → Alunos e acessos.'
      })
    }).catch(() => {});
  }

  /* ---------------- autenticação ---------------- */
  A.onAuthStateChanged(auth, async user => {
    S.user = user;
    if (!user) { S.profile = null; S.admin = false; renderAuth(); return; }
    root.innerHTML = '<p class="center small">Carregando…</p>';
    S.admin = ADMINS.includes((user.email || '').toLowerCase());
    try {
      if (S.admin) {
        // renova o acesso para refletir a confirmação do e-mail (evita "sem permissão" com acesso antigo guardado)
        await user.reload();
        const tk = await auth.currentUser.getIdTokenResult();
        if (auth.currentUser.emailVerified && !tk.claims.email_verified) await auth.currentUser.getIdToken(true);
        S.user = auth.currentUser;
      }
      const snap = await F.getDoc(F.doc(db, 'usuarios', user.uid));
      if (!snap.exists()) {
        const p = JSON.parse(sessionStorage.getItem('pdl-cadastro') || 'null') || { nome: user.displayName || '' };
        await F.setDoc(F.doc(db, 'usuarios', user.uid), {
          nome: p.nome || '', email: user.email, whatsapp: p.whatsapp || '', nascimento: p.nascimento || '',
          cidade: p.cidade || '', pais: p.pais || '', igreja: p.igreja || '',
          status: 'pendente', categorias: [], aulas: [], criadoEm: F.serverTimestamp()
        });
        sessionStorage.removeItem('pdl-cadastro');
        S.profile = (await F.getDoc(F.doc(db, 'usuarios', user.uid))).data();
      } else S.profile = snap.data();
      await loadContent();
      renderMain();
    } catch (e) {
      console.error(e);
      root.innerHTML = `<div class="wait"><h2>Não foi possível carregar</h2><p>${esc(errText(e))}</p><button class="btn btn-ghost" id="out">Sair</button></div>`;
      root.querySelector('#out').onclick = () => A.signOut(auth);
    }
  });

  function renderAuth() {
    const m = S.mode;
    const title = { entrar: 'Entrar', cadastro: 'Criar cadastro', esqueci: 'Recuperar senha' }[m];
    root.innerHTML = `
      <form class="form ${m === 'cadastro' ? '' : 'narrow'}" id="af" novalidate>
        <h2 class="center" style="font-family:Rubik;font-weight:800;font-size:1.5rem">${title}</h2>
        ${m === 'entrar' ? '<p class="small center">Entre com o e-mail e a senha do seu cadastro.</p>' : ''}
        ${m === 'cadastro' ? '<p class="small center">Preencha seus dados. Depois do cadastro, a equipe do ministério libera os cursos para você.</p>' : ''}
        ${m === 'esqueci' ? '<p class="small center">Informe seu e-mail. Enviaremos um link para criar uma nova senha.</p>' : ''}
        ${m === 'cadastro' ? `
          <div class="field"><label for="f-nome">Nome completo</label><input id="f-nome" required autocomplete="name"></div>
          <div class="row2">
            <div class="field"><label for="f-wa">WhatsApp</label><input id="f-wa" type="tel" required autocomplete="tel" placeholder="(43) 99999-9999"></div>
            <div class="field"><label for="f-nasc">Data de nascimento</label><input id="f-nasc" type="date" required></div>
          </div>
          <div class="row2">
            <div class="field"><label for="f-cid">Cidade / Estado</label><input id="f-cid" required placeholder="Londrina/PR"></div>
            <div class="field"><label for="f-pais">País</label><input id="f-pais" required value="Brasil"></div>
          </div>
          <div class="field"><label for="f-igr">Igreja que frequenta</label><input id="f-igr" placeholder="Opcional"></div>` : ''}
        <div class="field"><label for="f-email">E-mail</label><input id="f-email" type="email" required autocomplete="email"></div>
        ${m !== 'esqueci' ? `<div class="field"><label for="f-senha">Senha</label><input id="f-senha" type="password" required minlength="6" autocomplete="${m === 'cadastro' ? 'new-password' : 'current-password'}"></div>` : ''}
        ${m === 'cadastro' ? `<div class="field"><label for="f-senha2">Repita a senha</label><input id="f-senha2" type="password" required minlength="6" autocomplete="new-password"></div>
          <label class="check" for="f-ok"><input type="checkbox" id="f-ok"> Autorizo o Ministério Portadores da Luz a usar meus dados apenas para a gestão dos cursos.</label>` : ''}
        <div class="msg" id="am" role="status"></div>
        <button class="btn btn-primary" type="submit">${{ entrar: 'Entrar', cadastro: 'Cadastrar', esqueci: 'Enviar link' }[m]}</button>
        <div class="center" style="display:flex;flex-direction:column;gap:.3rem">
          ${m !== 'entrar' ? '<button type="button" class="linkbtn" data-m="entrar">Já tenho cadastro: entrar</button>' : ''}
          ${m !== 'cadastro' ? '<button type="button" class="linkbtn" data-m="cadastro">Ainda não tenho cadastro</button>' : ''}
          ${m === 'entrar' ? '<button type="button" class="linkbtn" data-m="esqueci">Esqueci minha senha</button>' : ''}
        </div>
      </form>`;
    root.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { S.mode = b.dataset.m; renderAuth(); });
    const f = root.querySelector('#af'), out = root.querySelector('#am'), v = id => (root.querySelector('#' + id)?.value || '').trim();
    f.onsubmit = async ev => {
      ev.preventDefault();
      const email = v('f-email').toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(email)) return msg(out, 'Informe um e-mail válido.');
      const btn = f.querySelector('button[type=submit]'); btn.disabled = true;
      try {
        if (m === 'entrar') {
          await A.signInWithEmailAndPassword(auth, email, root.querySelector('#f-senha').value);
        } else if (m === 'esqueci') {
          await A.sendPasswordResetEmail(auth, email, ACS);
          msg(out, 'Pronto! Se houver uma conta com este e-mail, você vai receber o link em alguns minutos (confira também o spam).', true);
        } else {
          const s1 = root.querySelector('#f-senha').value, s2 = root.querySelector('#f-senha2').value;
          if (!v('f-nome') || !v('f-wa') || !v('f-nasc') || !v('f-cid') || !v('f-pais')) throw { code: 'x', t: 'Preencha todos os campos obrigatórios.' };
          if (s1.length < 6) throw { code: 'auth/weak-password' };
          if (s1 !== s2) throw { code: 'x', t: 'As senhas não são iguais.' };
          if (!root.querySelector('#f-ok').checked) throw { code: 'x', t: 'Marque a autorização de uso dos dados para continuar.' };
          sessionStorage.setItem('pdl-cadastro', JSON.stringify({ nome: v('f-nome'), whatsapp: v('f-wa'), nascimento: v('f-nasc'), cidade: v('f-cid'), pais: v('f-pais'), igreja: v('f-igr') }));
          const cred = await A.createUserWithEmailAndPassword(auth, email, s1);
          await A.updateProfile(cred.user, { displayName: v('f-nome') });
          A.sendEmailVerification(cred.user, ACS).catch(() => {});
          boasVindas(v('f-nome'), email, { whatsapp: v('f-wa'), cidade: v('f-cid'), pais: v('f-pais'), igreja: v('f-igr') });
        }
      } catch (e) { msg(out, e.t || errText(e)); }
      finally { btn.disabled = false; }
    };
  }

  /* ---------------- conteúdo ---------------- */
  async function loadContent() {
    const cs = await F.getDocs(F.collection(db, 'categorias'));
    S.cats = cs.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
    if (S.admin && S.user.emailVerified && !S.cats.length) {
      const b = F.writeBatch(db);
      DEFAULT_CATS.forEach(({ id, ...c }) => b.set(F.doc(db, 'categorias', id), c));
      await b.commit();
      S.cats = DEFAULT_CATS.map(c => ({ ...c }));
    }
    let aulas = [];
    if (S.admin && S.user.emailVerified) {
      aulas = (await F.getDocs(F.collection(db, 'aulas'))).docs.map(d => ({ id: d.id, ...d.data() }));
    } else if (S.profile.status !== 'bloqueado') {
      const seen = new Set();
      for (const c of S.profile.categorias || []) {
        const q = await F.getDocs(F.query(F.collection(db, 'aulas'), F.where('categoria', '==', c)));
        q.docs.forEach(d => { seen.add(d.id); aulas.push({ id: d.id, ...d.data() }); });
      }
      for (const k of S.profile.cursos || []) {
        try {
          const q = await F.getDocs(F.query(F.collection(db, 'aulas'), F.where('curso', '==', k)));
          q.docs.forEach(d => { if (!seen.has(d.id)) { seen.add(d.id); aulas.push({ id: d.id, ...d.data() }); } });
        } catch (e) { }
      }
      for (const id of S.profile.aulas || []) {
        if (seen.has(id)) continue;
        try { const d = await F.getDoc(F.doc(db, 'aulas', id)); if (d.exists()) aulas.push({ id: d.id, ...d.data() }); } catch (e) { }
      }
    }
    S.aulas = sortAulas(aulas);
  }

  /* catálogo: mostra todos os cursos; os ainda não liberados aparecem com cadeado */
  function catalogo(soBloqueados) {
    const lib = (c, g) => S.aulas.some(a => a.categoria === c.id && (!g || a.grupo === g));
    const blocos = S.cats.map(c => {
      const itens = (c.porAula || !(c.anos || []).length) ? [{ nome: c.nome, ok: lib(c) }] : c.anos.map(g => ({ nome: g, ok: lib(c, g) }));
      const mostrar = soBloqueados ? itens.filter(x => !x.ok) : itens;
      if (!mostrar.length) return '';
      return `<div class="catbox"><h3>${esc(c.nome)}</h3><div class="catlist">${mostrar.map(x => `<div class="catitem ${x.ok ? 'ok' : ''}"><span>${esc(x.nome)}</span><span class="small">${x.ok ? 'Liberado' : '🔒 Aguardando liberação'}</span></div>`).join('')}</div></div>`;
    }).join('');
    return blocos ? `<div class="catalogo">${soBloqueados ? '<h2>Outros cursos</h2>' : ''}${blocos}</div>` : '';
  }

  function renderMain() {
    const p = S.profile, first = (p.nome || S.user.email).split(' ')[0];
    const visibleCats = S.cats.filter(c => S.aulas.some(a => a.categoria === c.id));
    if (!visibleCats.find(c => c.id === S.cat)) { S.cat = visibleCats[0]?.id || null; S.grupo = null; S.idx = 0; }
    let html = `<div class="course-top">
        <div class="hello"><div class="avatar">${esc(first.charAt(0).toUpperCase())}</div><div><strong>Olá, ${esc(first)}!</strong><div class="small">${esc(S.user.email)}</div></div></div>
        <button class="btn btn-ghost btn-sm" id="logout">Sair</button>
      </div>`;
    if (S.admin && !S.user.emailVerified) {
      html += `<div class="msg show err" style="margin-bottom:1.6rem">Para usar o painel de administração, confirme o e-mail: abra a mensagem que enviamos para ${esc(S.user.email)} e clique no link. Depois, recarregue esta página. <button class="linkbtn" id="resend">Reenviar e-mail</button></div>`;
    }
    if (p.status === 'bloqueado' && !S.admin) {
      html += `<div class="wait"><h2>Acesso suspenso</h2><p>Fale com a equipe pelo e-mail ministerioportadoresdaluz@gmail.com.</p></div>`;
    } else if (!visibleCats.length && S.admin && S.user.emailVerified) {
      html += `<div class="msg show ok" style="margin-bottom:1rem">Você está no login de administração. Ainda não há aulas cadastradas: use o <strong>Painel do ministério</strong> logo abaixo para criar cursos, adicionar aulas e liberar alunos.</div>`;
    } else if (!visibleCats.length) {
      html += `<div class="welcome"><h2>Bem-vindo(a) à área de cursos!</h2>
        <p>Seu cadastro está feito. Os cursos abaixo são liberados pela equipe do Ministério Portadores da Luz; assim que um curso for liberado para você, as aulas aparecem aqui.</p>
        <p class="small">Dúvidas ou pedido de acesso: ministerioportadoresdaluz@gmail.com</p></div>` + catalogo();
    } else {
      const cat = S.cats.find(c => c.id === S.cat);
      let list = ordenar(cat, S.aulas.filter(a => a.categoria === S.cat));
      const grupos = (cat.anos || []).filter(g => list.some(a => a.grupo === g));
      if (grupos.length) {
        if (!grupos.includes(S.grupo)) { S.grupo = grupos[grupos.length - 1]; S.idx = 0; }
        list = list.filter(a => a.grupo === S.grupo);
      }
      S.list = list;
      if (S.idx >= list.length) S.idx = 0;
      const cur = list[S.idx];
      html += `<div class="cats">${visibleCats.map(c => `<button class="chip ${c.id === S.cat ? 'on' : ''}" data-cat="${esc(c.id)}">${esc(c.nome)}</button>`).join('')}</div>
        ${grupos.length ? `<div class="years">${grupos.map(g => `<button class="chip ${g === S.grupo ? 'on' : ''}" data-g="${esc(g)}">${esc(g)}</button>`).join('')}</div>` : ''}
        <div class="player">
          <div>
            <div class="video">${cur ? `<iframe src="${embed(cur)}" title="${esc(cur.titulo)}" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe>` : ''}</div>
            ${cur ? `<div class="now"><span class="small">Aula ${S.idx + 1} de ${list.length}${cur.data ? ' · ' + fmtData(cur.data) : ''}</span><h3>${esc(cur.titulo)}</h3>
              <div class="navbtns"><button class="btn btn-ghost btn-sm" id="prev" ${S.idx === 0 ? 'disabled' : ''}>← Anterior</button><button class="btn btn-ghost btn-sm" id="next" ${S.idx >= list.length - 1 ? 'disabled' : ''}>Próxima →</button></div></div>` : ''}
          </div>
          <div class="list">${list.map((a, i) => `<button class="item ${i === S.idx ? 'on' : ''}" data-i="${i}"><span class="n">${i + 1}</span><span class="t">${esc(a.titulo)}${a.data ? `<small>${fmtData(a.data)}</small>` : ''}</span></button>`).join('') || '<div class="empty">Nenhuma aula aqui ainda.</div>'}</div>
        </div>` + (S.admin ? '' : catalogo(true));
    }
    if (S.admin && S.user.emailVerified) html += '<div class="admin" id="admin"></div>';
    root.innerHTML = html;
    root.querySelector('#logout').onclick = () => A.signOut(auth);
    root.querySelector('#resend')?.addEventListener('click', async e => { await A.sendEmailVerification(S.user, ACS).catch(() => {}); e.target.textContent = 'E-mail reenviado'; });
    root.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { S.cat = b.dataset.cat; S.grupo = null; S.idx = 0; renderMain(); });
    root.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { S.grupo = b.dataset.g; S.idx = 0; renderMain(); });
    root.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { S.idx = +b.dataset.i; renderMain(); root.querySelector('.video')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    root.querySelector('#prev')?.addEventListener('click', () => { S.idx--; renderMain(); });
    root.querySelector('#next')?.addEventListener('click', () => { S.idx++; renderMain(); });
    if (S.admin && S.user.emailVerified) renderAdmin();
  }

  /* ---------------- painel de administração ---------------- */
  const AD = { tab: 'alunos', users: null, filtro: '', editUser: null, catAulas: null, editAula: null };

  async function renderAdmin() {
    const box = root.querySelector('#admin');
    box.innerHTML = `<h2>Painel do ministério</h2>
      <div class="cats"><button class="chip ${AD.tab === 'alunos' ? 'on' : ''}" data-t="alunos">Alunos e acessos</button><button class="chip ${AD.tab === 'cursos' ? 'on' : ''}" data-t="cursos">Cursos e aulas</button></div>
      <div id="adbody"><p class="small">Carregando…</p></div>`;
    box.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { AD.tab = b.dataset.t; renderAdmin(); });
    if (AD.tab === 'alunos') await adAlunos(box.querySelector('#adbody'));
    else adCursos(box.querySelector('#adbody'));
  }

  async function adAlunos(el) {
    if (!AD.users) {
      const us = await F.getDocs(F.collection(db, 'usuarios'));
      AD.users = us.docs.map(d => ({ uid: d.id, ...d.data() }))
        .sort((a, b) => (b.criadoEm?.seconds || 0) - (a.criadoEm?.seconds || 0));
    }
    const f = AD.filtro.toLowerCase();
    const rows = AD.users.filter(u => !f || [u.nome, u.email, u.cidade, u.whatsapp].join(' ').toLowerCase().includes(f));
    const pend = AD.users.filter(u => u.status === 'pendente').length;
    const desc = u => {
      if (u.status === 'bloqueado') return 'Bloqueado';
      const cs = (u.categorias || []).map(id => S.cats.find(c => c.id === id)?.nome || id);
      const n = (u.aulas || []).length;
      (u.cursos || []).forEach(k => { const [c, g] = k.split('|'); if (!(u.categorias || []).includes(c)) cs.push(g); });
      return [...cs, n ? `${n} aula${n > 1 ? 's' : ''} avulsa${n > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ') || 'Nenhum acesso ainda';
    };
    el.innerHTML = `
      <p class="small" style="margin-bottom:1rem">${AD.users.length} cadastro(s)${pend ? ` · <strong style="color:var(--gold)">${pend} aguardando liberação</strong>` : ''}</p>
      <div class="field" style="max-width:420px;margin-bottom:1rem"><input id="busca" placeholder="Buscar por nome, e-mail, cidade…" value="${esc(AD.filtro)}"></div>
      <div class="tablewrap"><table class="table"><thead><tr><th>Aluno</th><th>Contato</th><th>Acessos</th><th></th></tr></thead><tbody>
      ${rows.map(u => `<tr>
        <td><strong>${esc(u.nome || '(sem nome)')}</strong><small>${esc(u.cidade)}${u.pais && u.pais !== 'Brasil' ? ' · ' + esc(u.pais) : ''}</small>${u.igreja ? `<small>${esc(u.igreja)}</small>` : ''}</td>
        <td>${esc(u.email)}<small>${esc(u.whatsapp)}</small>${u.nascimento ? `<small>Nasc.: ${fmtData(u.nascimento)}</small>` : ''}</td>
        <td><span class="pill ${esc(u.status)}">${esc(u.status === 'pendente' ? 'aguardando' : u.status === 'aprovado' ? 'liberado' : u.status)}</span><small style="margin-top:.4rem">${esc(desc(u))}</small></td>
        <td><div class="tdact"><button class="btn btn-primary btn-sm" data-acc="${u.uid}">Acessos</button></div></td>
      </tr>${AD.editUser === u.uid ? `<tr><td colspan="4" id="acc-${u.uid}"></td></tr>` : ''}`).join('') || '<tr><td colspan="4" class="empty">Nenhum cadastro encontrado.</td></tr>'}
      </tbody></table></div>`;
    const busca = el.querySelector('#busca');
    busca.oninput = () => { AD.filtro = busca.value; const pos = busca.selectionStart; adAlunos(el).then(() => { const b = el.querySelector('#busca'); b.focus(); b.setSelectionRange(pos, pos); }); };
    el.querySelectorAll('[data-acc]').forEach(b => b.onclick = () => { AD.editUser = AD.editUser === b.dataset.acc ? null : b.dataset.acc; adAlunos(el); });
    if (AD.editUser) accessEditor(el, AD.users.find(u => u.uid === AD.editUser));
  }

  function accessEditor(el, u) {
    const cell = el.querySelector('#acc-' + u.uid);
    if (!cell) return;
    const cats = new Set(u.categorias || []), aulas = new Set(u.aulas || []), cursos = new Set(u.cursos || []);
    cell.innerHTML = `<div style="display:grid;gap:1.2rem;padding:.6rem 0">
      ${S.cats.map(c => {
        const items = ordenar(c, sortAulas(S.aulas.filter(a => a.categoria === c.id)));
        const grupos = (c.anos || []).length ? c.anos.filter(g => items.some(a => a.grupo === g)) : [''];
        return `<div style="border:1px solid var(--line);border-radius:14px;padding:1rem">
          <strong>${esc(c.nome)}</strong>
          <label style="display:flex;gap:.5rem;margin:.6rem 0" class="small"><input type="checkbox" data-cat="${esc(c.id)}" ${cats.has(c.id) ? 'checked' : ''}> Liberar tudo de ${esc(c.nome)} (todas as aulas, inclusive as futuras)</label>
          ${grupos.filter(Boolean).length ? `<p class="small" style="margin:.6rem 0 .3rem">Ou libere ${c.porAula ? 'um ano' : 'um curso'} inteiro:</p>
            <div style="display:grid;gap:.3rem;margin-left:.4rem">${grupos.filter(Boolean).map(g => `<label class="small" style="display:flex;gap:.5rem"><input type="checkbox" data-curso="${esc(c.id + '|' + g)}" ${cursos.has(c.id + '|' + g) ? 'checked' : ''}> ${esc(g)} · ${items.filter(a => a.grupo === g).length} aula(s)</label>`).join('')}</div>` : ''}
          ${c.porAula ? `<p class="small" style="margin:.4rem 0">Ou marque só as aulas que esta pessoa pode assistir:</p>
            ${grupos.map(g => {
              const gi = items.filter(a => !g || a.grupo === g);
              return gi.length ? `<details ${g === (c.anos || []).slice(-1)[0] || !g ? 'open' : ''} style="margin:.4rem 0"><summary class="small" style="cursor:pointer;color:var(--lav)">${esc(g || 'Aulas')} · ${gi.length} aula(s)</summary>
                <div style="display:grid;gap:.3rem;margin:.5rem 0 0 .4rem">${gi.map(a => `<label class="small" style="display:flex;gap:.5rem"><input type="checkbox" data-aula="${esc(a.id)}" ${aulas.has(a.id) ? 'checked' : ''}> ${a.data ? fmtData(a.data) + ' · ' : ''}${esc(a.titulo)}</label>`).join('')}</div></details>` : '';
            }).join('') || '<p class="small">Nenhuma aula cadastrada.</p>'}` : ''}
        </div>`;
      }).join('')}
      <div class="msg" id="accm"></div>
      <div class="tdact">
        <button class="btn btn-primary btn-sm" id="accsave">Salvar acessos</button>
        <button class="btn btn-ghost btn-sm" id="accblock">${u.status === 'bloqueado' ? 'Desbloquear' : 'Bloquear'}</button>
        <button class="btn btn-ghost btn-sm" id="accdel">Excluir cadastro</button>
      </div></div>`;
    const out = cell.querySelector('#accm');
    cell.querySelector('#accsave').onclick = async () => {
      const categorias = [...cell.querySelectorAll('[data-cat]:checked')].map(i => i.dataset.cat);
      const aulasSel = [...cell.querySelectorAll('[data-aula]:checked')].map(i => i.dataset.aula);
      const cursosSel = [...cell.querySelectorAll('[data-curso]:checked')].map(i => i.dataset.curso);
      const status = u.status === 'bloqueado' ? 'bloqueado' : (categorias.length || aulasSel.length || cursosSel.length ? 'aprovado' : 'pendente');
      try {
        await F.updateDoc(F.doc(db, 'usuarios', u.uid), { categorias, aulas: aulasSel, cursos: cursosSel, status });
        Object.assign(u, { categorias, aulas: aulasSel, cursos: cursosSel, status });
        AD.editUser = null; adAlunos(el.closest('#adbody'));
      } catch (e) { msg(out, errText(e)); }
    };
    cell.querySelector('#accblock').onclick = async () => {
      const status = u.status === 'bloqueado' ? ((u.categorias || []).length || (u.aulas || []).length || (u.cursos || []).length ? 'aprovado' : 'pendente') : 'bloqueado';
      try { await F.updateDoc(F.doc(db, 'usuarios', u.uid), { status }); u.status = status; adAlunos(el.closest('#adbody')); } catch (e) { msg(out, errText(e)); }
    };
    cell.querySelector('#accdel').onclick = async () => {
      if (!confirm(`Excluir o cadastro de ${u.nome || u.email}? A pessoa perde todos os acessos.`)) return;
      try { await F.deleteDoc(F.doc(db, 'usuarios', u.uid)); AD.users = AD.users.filter(x => x.uid !== u.uid); AD.editUser = null; adAlunos(el.closest('#adbody')); } catch (e) { msg(out, errText(e)); }
    };
  }

  function adCursos(el) {
    if (!AD.catAulas || !S.cats.find(c => c.id === AD.catAulas)) AD.catAulas = S.cats[0]?.id || null;
    const cat = S.cats.find(c => c.id === AD.catAulas);
    const items = ordenar(S.cats.find(c => c.id === AD.catAulas), sortAulas(S.aulas.filter(a => a.categoria === AD.catAulas)));
    const ed = AD.editAula ? S.aulas.find(a => a.id === AD.editAula) : null;
    const anos = cat?.anos || [];
    el.innerHTML = `
      <h3>Cursos (abas da área de cursos)</h3>
      <div class="tablewrap"><table class="table"><thead><tr><th>Curso</th><th>Separado por ano</th><th>Liberação</th><th></th></tr></thead><tbody>
        ${S.cats.map(c => `<tr><td><strong>${esc(c.nome)}</strong><small>${S.aulas.filter(a => a.categoria === c.id).length} aula(s)</small></td>
          <td>${(c.anos || []).length ? esc(c.anos.join(', ')) : '—'}</td><td>${c.porAula ? 'Por aula ou curso inteiro' : 'Curso inteiro'}</td>
          <td><div class="tdact"><button class="btn btn-ghost btn-sm" data-ec="${esc(c.id)}">Editar</button></div></td></tr>`).join('')}
      </tbody></table></div>
      <form class="form inline" id="catf" style="margin-top:1rem">
        <strong id="catft">Novo curso</strong>
        <div class="row2">
          <div class="field"><label for="cn">Nome do curso</label><input id="cn" required placeholder="Ex.: Cursos Avulsos · Profeta Marcelo Werle"></div>
          <div class="field"><label for="ca">Anos ou cursos dentro desta aba (opcional, separados por vírgula)</label><input id="ca" placeholder="Ex.: 2024, 2025, 2026  ou  Vencedores, Árvore da Vida"></div>
        </div>
        <label class="small" style="display:flex;gap:.5rem"><input type="checkbox" id="cp"> Permitir liberar aula por aula (como na Casa de Governo)</label>
        <input type="hidden" id="cid">
        <div class="msg" id="catm"></div>
        <div class="tdact"><button class="btn btn-primary btn-sm" type="submit">Salvar curso</button><button class="btn btn-ghost btn-sm" type="button" id="catdel" style="display:none">Excluir curso</button><button class="btn btn-ghost btn-sm" type="button" id="catnew" style="display:none">Cancelar</button></div>
      </form>

      <h3>Aulas</h3>
      <div class="cats">${S.cats.map(c => `<button class="chip ${c.id === AD.catAulas ? 'on' : ''}" data-ca="${esc(c.id)}">${esc(c.nome)}</button>`).join('')}</div>
      ${cat ? `
      <form class="form inline" id="aulaf">
        <strong>${ed ? 'Editar aula' : 'Nova aula em ' + esc(cat.nome)}</strong>
        <div class="field"><label for="at">Título da aula</label><input id="at" required value="${esc(ed?.titulo || '')}" placeholder="Ex.: O poder latente da alma · Parte 2 | Pra. Mary"></div>
        <div class="field"><label for="al">Link do YouTube (vídeo ou playlist, pode ser não listado)</label><input id="al" required value="${ed ? esc(ed.tipo === 'playlist' ? 'https://www.youtube.com/playlist?list=' + ed.yt : 'https://youtu.be/' + ed.yt) : ''}" placeholder="https://youtu.be/…"></div>
        <div class="row2">
          <div class="field"><label for="ad">Data da aula</label><input id="ad" type="date" value="${esc(ed?.data || '')}"></div>
          ${anos.length ? `<div class="field"><label for="ag">Ano / curso</label><select id="ag">${anos.map(g => `<option ${(ed ? ed.grupo === g : g === anos[anos.length - 1]) ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></div>` : '<div></div>'}
        </div>
        <div class="msg" id="aulam"></div>
        <div class="tdact"><button class="btn btn-primary btn-sm" type="submit">${ed ? 'Salvar alterações' : 'Adicionar aula'}</button>${ed ? '<button class="btn btn-ghost btn-sm" type="button" id="aulacancel">Cancelar</button>' : ''}</div>
      </form>
      <div class="tablewrap" style="margin-top:1rem"><table class="table"><thead><tr><th>Aula</th>${anos.length ? '<th>Ano</th>' : ''}<th>Data</th><th></th></tr></thead><tbody>
        ${items.map(a => `<tr><td><strong>${esc(a.titulo)}</strong><small>${a.tipo === 'playlist' ? 'Playlist' : 'Vídeo'} · ${esc(a.yt)}</small></td>${anos.length ? `<td>${esc(a.grupo || '—')}</td>` : ''}<td>${fmtData(a.data) || '—'}</td>
          <td><div class="tdact"><button class="btn btn-ghost btn-sm" data-ea="${esc(a.id)}">Editar</button><button class="btn btn-ghost btn-sm" data-da="${esc(a.id)}">Excluir</button></div></td></tr>`).join('') || `<tr><td colspan="4" class="empty">Nenhuma aula cadastrada.${cat.id === 'cg' ? ' <button class="linkbtn" id="seed">Importar as 9 aulas do CG 2026 do site antigo</button>' : ''}</td></tr>`}
      </tbody></table></div>` : ''}`;

    /* cursos */
    const cf = el.querySelector('#catf'), cm = el.querySelector('#catm');
    el.querySelectorAll('[data-ec]').forEach(b => b.onclick = () => {
      const c = S.cats.find(x => x.id === b.dataset.ec);
      cf.querySelector('#catft').textContent = 'Editar curso';
      cf.querySelector('#cn').value = c.nome; cf.querySelector('#ca').value = (c.anos || []).join(', ');
      cf.querySelector('#cp').checked = !!c.porAula; cf.querySelector('#cid').value = c.id;
      cf.querySelector('#catdel').style.display = cf.querySelector('#catnew').style.display = '';
      cf.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    cf.querySelector('#catnew').onclick = () => adCursos(el);
    cf.querySelector('#catdel').onclick = async () => {
      const id = cf.querySelector('#cid').value;
      if (S.aulas.some(a => a.categoria === id)) return msg(cm, 'Exclua ou mova as aulas deste curso antes de excluí-lo.');
      if (!confirm('Excluir este curso?')) return;
      try { await F.deleteDoc(F.doc(db, 'categorias', id)); S.cats = S.cats.filter(c => c.id !== id); adCursos(el); } catch (e) { msg(cm, errText(e)); }
    };
    cf.onsubmit = async ev => {
      ev.preventDefault();
      const nome = cf.querySelector('#cn').value.trim(); if (!nome) return msg(cm, 'Informe o nome do curso.');
      const data = { nome, anos: cf.querySelector('#ca').value.split(',').map(s => s.trim()).filter(Boolean), porAula: cf.querySelector('#cp').checked };
      const id = cf.querySelector('#cid').value;
      try {
        if (id) { await F.updateDoc(F.doc(db, 'categorias', id), data); Object.assign(S.cats.find(c => c.id === id), data); }
        else { data.ordem = Math.max(0, ...S.cats.map(c => c.ordem || 0)) + 1; const r = await F.addDoc(F.collection(db, 'categorias'), data); S.cats.push({ id: r.id, ...data }); }
        adCursos(el);
      } catch (e) { msg(cm, errText(e)); }
    };

    /* aulas */
    el.querySelectorAll('[data-ca]').forEach(b => b.onclick = () => { AD.catAulas = b.dataset.ca; AD.editAula = null; adCursos(el); });
    el.querySelectorAll('[data-ea]').forEach(b => b.onclick = () => { AD.editAula = b.dataset.ea; adCursos(el); el.querySelector('#aulaf').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    el.querySelectorAll('[data-da]').forEach(b => b.onclick = async () => {
      const a = S.aulas.find(x => x.id === b.dataset.da);
      if (!confirm(`Excluir a aula "${a.titulo}"?`)) return;
      try { await F.deleteDoc(F.doc(db, 'aulas', a.id)); S.aulas = S.aulas.filter(x => x.id !== a.id); adCursos(el); } catch (e) { alert(errText(e)); }
    });
    el.querySelector('#aulacancel')?.addEventListener('click', () => { AD.editAula = null; adCursos(el); });
    el.querySelector('#seed')?.addEventListener('click', async () => {
      const b = F.writeBatch(db), novas = [];
      CG2026.forEach(([data, titulo, yt]) => { const r = F.doc(F.collection(db, 'aulas')); const a = { categoria: 'cg', grupo: '2026', curso: 'cg|2026', titulo, data, tipo: 'video', yt }; b.set(r, a); novas.push({ id: r.id, ...a }); });
      try { await b.commit(); S.aulas = sortAulas([...S.aulas, ...novas]); adCursos(el); } catch (e) { alert(errText(e)); }
    });
    const af = el.querySelector('#aulaf');
    if (af) af.onsubmit = async ev => {
      ev.preventDefault();
      const out = af.querySelector('#aulam');
      const titulo = af.querySelector('#at').value.trim(), yt = parseYT(af.querySelector('#al').value);
      if (!titulo) return msg(out, 'Informe o título da aula.');
      if (!yt) return msg(out, 'Link do YouTube não reconhecido. Copie o link do vídeo (youtu.be/…) ou da playlist (…list=…).');
      const grupo = af.querySelector('#ag')?.value || '';
      const data = { categoria: AD.catAulas, titulo, data: af.querySelector('#ad').value, grupo, curso: AD.catAulas + '|' + grupo, ...yt };
      try {
        if (ed) { await F.updateDoc(F.doc(db, 'aulas', ed.id), data); Object.assign(ed, data); }
        else { const r = await F.addDoc(F.collection(db, 'aulas'), data); S.aulas.push({ id: r.id, ...data }); }
        sortAulas(S.aulas); AD.editAula = null; adCursos(el);
        msg(el.querySelector('#aulam'), ed ? 'Aula atualizada.' : 'Aula adicionada.', true);
      } catch (e) { msg(out, errText(e)); }
    };
  }
}
