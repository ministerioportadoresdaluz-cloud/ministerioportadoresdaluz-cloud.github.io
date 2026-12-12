(() => {
  const pages = ['inicio', 'quem-somos', 'eventos', 'cursos', 'redes', 'contato'];
  const tabs = document.querySelector('.tabs');
  const menuBtn = document.querySelector('.menu-btn');

  function show() {
    let id = (location.hash || '#inicio').slice(1);
    if (!pages.includes(id)) id = 'inicio';
    document.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p.id === 'p-' + id));
    tabs.querySelectorAll('a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + id));
    tabs.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
    window.scrollTo(0, 0);
    document.title = (id === 'inicio' ? '' : tabs.querySelector(`a[href="#${id}"]`).textContent + ' · ') + 'Ministério Portadores da Luz';
  }
  window.addEventListener('hashchange', show);
  menuBtn.addEventListener('click', () => {
    const open = tabs.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(open));
  });
  show();
  document.getElementById('yr').textContent = new Date().getFullYear();

  /* eventos */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ST = { abertas: 'Inscrições abertas', breve: 'Em breve', encerrado: 'Encerrado' };
  const ico = {
    data: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    hora: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    local: '<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>',
    pessoa: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>'
  };
  const list = document.getElementById('eventList');
  list.innerHTML = (window.EVENTOS || []).map(e => `
    <article class="event">
      ${e.imagem ? `<img src="${esc(e.imagem)}" alt="${esc(e.titulo)}" loading="lazy" width="1080" height="1350">` : ''}
      <div>
        ${e.status ? `<span class="badge">${esc(ST[e.status] || e.status)}</span>` : ''}
        <h3>${esc(e.titulo)}</h3>
        ${e.subtitulo ? `<p class="small">${esc(e.subtitulo)}</p>` : ''}
        <ul class="meta">
          ${e.data ? `<li>${ico.data}<span>${esc(e.data)}</span></li>` : ''}
          ${e.horario ? `<li>${ico.hora}<span>${esc(e.horario)}</span></li>` : ''}
          ${e.local ? `<li>${ico.local}<span>${esc(e.local)}</span></li>` : ''}
          ${e.convidados ? `<li>${ico.pessoa}<span>${esc(e.convidados)}</span></li>` : ''}
        </ul>
        <div class="actions">
          ${e.site ? `<a class="btn btn-primary" href="${esc(e.site)}" target="_blank" rel="noopener">Ver site do evento</a>` : ''}
          ${e.inscricao && e.status !== 'encerrado' ? `<a class="btn btn-ghost" href="${esc(e.inscricao)}" target="_blank" rel="noopener">Inscreva-se</a>` : ''}
        </div>
      </div>
    </article>`).join('') || '<p class="center small">Em breve novos eventos.</p>';

  /* contato: envia para o e-mail do ministério (FormSubmit) */
  const form = document.getElementById('contactForm');
  const out = document.getElementById('c-out');
  const say = (t, ok) => { out.textContent = t; out.className = 'msg show ' + (ok ? 'ok' : 'err'); };
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    if (!d.nome.trim() || !d.mensagem.trim() || !/^\S+@\S+\.\S+$/.test(d.email)) { say('Preencha nome, um e-mail válido e a mensagem.', false); return; }
    if (d._honey) return;
    const btn = form.querySelector('button');
    btn.disabled = true; btn.textContent = 'Enviando…';
    try {
      const r = await fetch('https://formsubmit.co/ajax/ministerioportadoresdaluz@gmail.com', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          _subject: `Site · ${d.assunto} · ${d.nome}`, _template: 'table', _captcha: 'false', _replyto: d.email,
          Nome: d.nome, Email: d.email, Assunto: d.assunto, Mensagem: d.mensagem
        })
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || String(j.success) === 'false') throw new Error(j.message || 'erro');
      form.reset();
      say('Mensagem enviada! Responderemos no seu e-mail assim que possível.', true);
    } catch (e) {
      say('Não foi possível enviar agora. Tente de novo ou escreva para ministerioportadoresdaluz@gmail.com.', false);
    } finally { btn.disabled = false; btn.textContent = 'Enviar mensagem'; }
  });
})();
