(() => {
  const L = AIQBot.LANGS, $ = (s, r = document) => r.querySelector(s), stage = $('#stage');
  const q = new URLSearchParams(location.search);
  let guard; try { guard = localStorage.getItem('aiq-tg-lang'); } catch (e) {}
  let l = [q.get('lang'), guard, (navigator.language || '').slice(0, 2)].find(x => L.includes(x)) || 'en';
  let paso = 0, auto = 0, luego = false;
  const v = a => a[L.indexOf(l)], t = k => v(TX[k]);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const LOC = { es: 'es-AR', en: 'en-US', pt: 'pt-BR', fr: 'fr-FR', el: 'el-GR', hi: 'en-IN' };
  const num = (n, d = 0) => n.toLocaleString(LOC[l], { minimumFractionDigits: d, maximumFractionDigits: d });
  const espera = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- chat simulado: usa Updates con la forma real de la Bot API ---------- */
  const CHAT = { id: 1001, type: 'private', first_name: 'Laura' };
  let mem, msgs, canal = [], teclas, nid, respuestas, registro;
  function reiniciar() { mem = {}; msgs = []; teclas = null; nid = 1; respuestas = 0; registro = []; mandar({ text: '/start' }, '/start'); }
  function aplicar(update, quien) {
    if (mem.canal) mem.canal.ult = {};            // en la página no hace falta el tope por persona
    registro.push([quien, update]);
    for (const a of AIQBot.responder(update, mem)) {
      const { accion, ...r } = a; registro.push([accion, r]);
      if (accion === 'editar') { const m = msgs.find(m => m.id === a.mensaje); if (m) Object.assign(m, { texto: a.texto, filas: a.filas, nuevo: 1 }); }
      if (accion === 'enviar' || accion === 'teclado' || accion === 'quitar') msgs.push({ id: nid++, texto: a.texto, filas: a.filas, nuevo: 1 });
      if (accion === 'teclado') teclas = a.teclas;
      if (accion === 'quitar') teclas = null;
      if (accion === 'canal') canal.push({ texto: a.texto, nuevo: 1 });
      if (!['aviso', 'canal'].includes(accion)) respuestas++;
    }
    registro = registro.slice(-40);
    pintarChat();
  }
  const mandar = (cuerpo, texto) => { const id = nid++; msgs.push({ id, yo: 1, texto: esc(texto) }); aplicar({ message: { message_id: id, chat: CHAT, ...cuerpo } }, 'message'); };
  const tocar = (id, data) => aplicar({ callback_query: { id: 'cb' + Date.now(), data, message: { message_id: id, chat: CHAT } } }, 'callback_query');
  const ENVIO = {
    voz: () => mandar({ voice: { duration: 6 } }, '▶ ▂▅▇▃▆▂▄▇▅▂ 0:06'), foto: () => mandar({ photo: [{ file_id: 'x' }] }, '🖼 IMG_2041.jpg'),
    ubicacion: () => mandar({ location: { latitude: -34.58, longitude: -58.43 } }, '📍 -34.58, -58.43'), telefono: () => mandar({ contact: { phone_number: '+54 11 5555-1234' } }, '📱 +54 11 5555-1234'),
  };
  const NOMBRE = { message: 'POST /webhook · message', callback_query: 'POST /webhook · callback_query', aviso: 'answerCallbackQuery', editar: 'editMessageText', enviar: 'sendMessage', teclado: 'sendMessage + ReplyKeyboard', quitar: 'sendMessage + ReplyKeyboardRemove', canal: 'sendMessage → @canal' };
  const burbuja = m => `<div class="m${m.yo ? ' yo' : ''}${m.nuevo ? ' nuevo' : ''}"><div class="g">${m.texto}</div>${(m.filas || []).map(f => `<div class="kb">${f.map(([x, d]) => `<button data-cb="${esc(d)}" data-id="${m.id}">${esc(x)}</button>`).join('')}</div>`).join('')}</div>`;
  function pintarCanal() {
    const c = $('#canal'); if (!c) return;
    c.innerHTML = canal.length ? canal.map(burbuja).join('') : `<p class="vac">${t('vacio')}</p>`;
    canal.forEach(m => m.nuevo = 0); c.scrollTop = 1e6;
  }
  function pintarChat() {
    const c = $('#chat'); if (!c) return;
    c.innerHTML = msgs.map(burbuja).join(''); msgs.forEach(m => m.nuevo = 0);
    $('#tecl').innerHTML = (teclas || []).flat().map(([x, k]) => `<button data-tecla="${k}">${esc(x)}</button>`).join('');
    $('#tecl').hidden = !teclas; c.scrollTop = 1e6;
    $('#log').innerHTML = registro.map(([k, d]) => `<div><b>${NOMBRE[k]}</b> ${esc([...JSON.stringify(d)].slice(0, 170).join(''))}</div>`).join(''); $('#log').scrollTop = 1e6;
    pintarCanal();
  }
  const telCanal = () => `<div class="tel canal"><div class="tcab"><span class="av">CS</span><div><b>${t('canal')}</b><small>${t('canalS')}</small></div></div><div class="msgs" id="canal" aria-live="polite"></div></div>`;
  const enlaces = () => (CONFIG.bot ? `<a class="btn pri" href="https://t.me/${CONFIG.bot}" target="_blank" rel="noopener">${t('abrir')}</a>` : '') + (CONFIG.canal ? `<a class="btn" href="https://t.me/${CONFIG.canal}" target="_blank" rel="noopener">${t('verCanal')}</a>` : '');

  /* ---------- pasos ---------- */
  const PASOS = [
    () => `<div class="g2"><div><h1>${t('h1')}</h1><p class="lead">${t('lead0')}</p><div class="acc"><button class="btn pri" data-ir="2">${t('probar')}</button>${enlaces().replace('btn pri', 'btn')}</div></div>
      <div class="cd"><div class="ch">${t('caso')}</div><div class="cb">${TX.casoF.map(([a, b]) => `<div class="fila"><span>${v(a)}</span><span>${v(b)}</span></div>`).join('')}</div></div></div>`,
    () => `<h2>${t('h2a')}</h2><p class="lead">${t('lead1')}</p><div class="g3">
      <form class="cd" id="form"><div class="ch">${t('form')}</div><div class="cb"><h3 style="font:600 18px var(--disp);margin-bottom:12px">${t('anun')}</h3>
      <label>${t('fNom')}<input type="text" name="n" maxlength="60" value="Laura Gómez" autocomplete="off"></label><label>${t('fTel')}<input type="text" name="t" maxlength="30" value="+54 11 5555-1234" autocomplete="off"></label><label>${t('fBus')}<input type="text" name="b" maxlength="120" value="${t('vBus')}" autocomplete="off"></label>
      <button class="btn pri">${t('enviar')}</button></div></form>
      <div id="nodos">${TX.nodos.map(([a, b]) => `<div class="nodo"><b>${v(a)}</b>${v(b)}</div>`).join('')}</div>${telCanal()}</div>`,
    () => `<div class="gc"><div class="tel"><div class="tcab"><span class="av">CS</span><div><b>Casa Sur</b><small>${t('botS')}</small></div></div><div class="msgs" id="chat" aria-live="polite"></div><div class="tecl" id="tecl" hidden></div><form class="ent" id="ent"><input name="x" maxlength="200" placeholder="${t('msj')}" aria-label="${t('msj')}" autocomplete="off"><button aria-label="${t('enviar')}">➤</button></form></div>
      <div><h2>${t('h2b')}</h2><p class="lead">${t('lead2')}</p><div class="chips">${TX.chips.map((c, i) => `<button data-chip="${i}">${v(c)}</button>`).join('')}</div>${telCanal()}
      <div class="log" id="log" role="log" aria-label="${t('log')}" tabindex="0"></div><p class="fu">${t('log')} · Telegram Bot API</p><div class="acc">${enlaces()}</div></div></div>`,
    () => {
      const i = L.indexOf(l), B = AIQBot.T, op = ['bBuscar', 'bReq', 'bPersona', 'bFormas', 'bIdioma'].map(k => B[k][i]);
      const kb = f => f.map(r => `<div class="kb">${r.map(x => `<span>${x}</span>`).join('')}</div>`).join('');
      const c = respuestas * 0.026;
      return `<h2>${t('h2c')}</h2><div class="tg" style="margin-top:14px"><button data-luego="0" class="${luego ? '' : 'on'}" aria-pressed="${!luego}">${t('ahora')}</button><button data-luego="1" class="${luego ? 'on' : ''}" aria-pressed="${luego}">${t('desp')}</button></div>
      <div class="gm"><div><div class="ch">Telegram</div><div class="mini"><div class="g">${luego ? t('seg') : t('menuTx')}</div>${luego ? kb([[B.bVisita[i]]]) : kb([[op[0]], [op[1], op[2]], [op[3]], [op[4]]])}<div class="nota">${t(luego ? 'nTg2' : 'nTg1')}</div></div></div>
      <div><div class="ch">WhatsApp</div><div class="mini wa"><div class="g">${luego ? `<s>${t('seg')}</s>` : t('menuTx')}</div>${luego ? kb([[t('plant') + ' · USD ' + num(.0618, 4)]]) : kb([[op[0]], [op[1]], ['☰ ' + t('opc')]])}<div class="nota">${t(luego ? 'nWa2' : 'nWa1')}</div></div></div></div>
      ${respuestas > 1 ? `<p class="nota" style="font-size:14px;margin-top:20px">${t('tuyo').replace('{n}', respuestas).replace('{c}', num(c, 2))}</p>` : ''}`;
    },
    () => `<h2>${t('h2d')}</h2><div class="gm" style="margin-top:18px"><div><label>${t('s1')}: <b id="o1"></b><input type="range" id="r1" min="0" max="50000" step="500" value="${num1[0]}"></label></div><div><label>${t('s2')}: <b id="o2"></b><input type="range" id="r2" min="0" max="20000" step="250" value="${num1[1]}"></label></div>
      <div class="cd"><div class="ch">WhatsApp</div><div class="cb"><p class="gran" id="tot"></p><p>${t('mes')}</p><p class="fu" id="cta"></p></div></div><div class="cd"><div class="ch">Telegram</div><div class="cb"><p class="gran" style="color:var(--accent)">USD 0</p><p>${t('mes')}</p><p class="fu">${t('gratis')}</p></div></div></div><p class="fu" style="max-width:90ch">${t('fuente')}</p>`,
    () => `<h2>${t('h2e')}</h2><div class="tw" style="margin-top:14px" tabindex="0"><table><thead><tr><th></th><th>Telegram</th><th>WhatsApp (API)</th></tr></thead><tbody>${TX.tabla.map(([a, b, c, g]) => `<tr><td>${v(a)}</td><td class="${g === 1 ? 'si' : ''}">${v(b)}</td><td class="${g === 2 ? 'si' : ''}">${v(c)}</td></tr>`).join('')}</tbody></table></div><p class="nota" style="font-size:14px">${t('cierre')}</p><div class="acc">${enlaces() || `<button class="btn pri" data-ir="2">${t('probar')}</button>`}</div>`,
  ];
  let num1 = [5000, 2000];
  function calc() {
    if (!$('#r1')) return;
    num1 = [+$('#r1').value, +$('#r2').value]; const [r, p] = num1;
    $('#o1').textContent = num(r); $('#o2').textContent = num(p);
    $('#tot').textContent = 'USD ' + num(Math.max(0, r - 1000) * .026 + p * .0618);
    $('#cta').textContent = t('cuenta').replace('{r}', num(r)).replace('{p}', num(p));
  }
  function pintar() {
    document.documentElement.lang = l === 'es' ? 'es-AR' : l;
    document.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
    $('#lang').innerHTML = L.map((x, i) => `<button data-l="${x}" lang="${x}" class="${x === l ? 'on' : ''}" aria-label="${AIQBot.NOMBRES[i]}" aria-pressed="${x === l}">${x.toUpperCase()}</button>`).join('');
    $('#steps').innerHTML = TX.pasos.map((p, i) => `<button data-ir="${i}" class="${i === paso ? 'on' : ''}" ${i === paso ? 'aria-current="step"' : ''}><i>0${i}</i>${v(p)}</button>`).join('');
    $('#b-prev').disabled = !paso; $('#b-next').disabled = paso === PASOS.length - 1; $('#b-play').textContent = t(auto ? 'stop' : 'play');
    stage.innerHTML = PASOS[paso](); pintarChat(); pintarCanal(); calc();
    const on = $('#steps .on'); $('#steps').scrollLeft = on.offsetLeft - 40;
  }
  function ir(n) { paso = Math.max(0, Math.min(PASOS.length - 1, n)); pintar(); }

  let corriendo = 0;
  async function enviarForm() {
    const f = $('#form'), yo = ++corriendo; if (!f) return;
    const d = Object.fromEntries(new FormData(f)), nodos = [...document.querySelectorAll('.nodo')];
    nodos.forEach(n => n.classList.remove('on'));
    for (const n of nodos) { n.classList.add('on'); await espera(650); if (yo !== corriendo || !n.isConnected) return; }
    canal.push({ nuevo: 1, texto: `🟢 <b>${t('nuevo')}</b>\n${t('anun')}\n${t('fNom')}: ${esc(d.n)}\n${t('fTel')}: ${esc(d.t)}\n${esc(d.b)}` }); pintarCanal();
  }

  /* ---------- recorrido automático ---------- */
  async function recorrido() {
    const yo = ++auto + 0; const sigo = async ms => { await espera(ms); if (auto !== yo) throw 0; };
    const cb = async (parte, ms = 1500) => { const b = [...document.querySelectorAll('#chat [data-cb]')].filter(b => b.dataset.cb.startsWith(parte)).pop(); if (b) tocar(+b.dataset.id, b.dataset.cb); await sigo(ms); };
    try {
      luego = false; canal = []; ir(0); await sigo(6000);
      ir(1); await sigo(1800); enviarForm(); await sigo(6500);
      reiniciar(); ir(2); await sigo(1500);
      await cb(l + '|m'); await cb(l + '|b'); await cb(l + '|b|a'); await cb(l + '|b|a|2'); await cb(l + '|b|a|2|0'); await cb(l + '|r|a|2|0|1', 2000); await cb(l + '|r|a|2|0|1|1', 2000); await cb(l + '|v'); await cb(l + '|v|a|2|0|1|1|'); await cb(l + '|c', 4000);
      ENVIO.voz(); await sigo(3500);
      ir(3); await sigo(6500); luego = true; pintar(); await sigo(7000);
      ir(4); await sigo(2500); for (const n of [10000, 20000, 30000]) { $('#r1').value = n; calc(); await sigo(1300); } await sigo(2500);
      ir(5); await sigo(8000); auto = 0; pintar();
    } catch (e) { if (e) throw e; }
  }
  let turno = 0;
  function alternar() { if (auto) { turno = auto; auto = 0; pintar(); } else { auto = turno; recorrido(); } }
  function parar() { if (auto) { turno = auto; auto = 0; $('#b-play').textContent = t('play'); } }

  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (b.id === 'b-play') return alternar();
    if (b.id) { parar(); return ir(paso + (b.id === 'b-next' ? 1 : -1)); }
    if (d.l || d.ir || d.cb || d.tecla !== undefined || d.chip || d.luego) parar();
    if (d.l) { l = d.l; try { localStorage.setItem('aiq-tg-lang', l); } catch (e) {} pintar(); }
    else if (d.ir) ir(+d.ir);
    else if (d.cb) tocar(+d.id, d.cb);
    else if (d.tecla !== undefined) d.tecla ? ENVIO[d.tecla]() : mandar({ text: b.textContent }, b.textContent);
    else if (d.luego) { luego = d.luego === '1'; pintar(); }
    else if (d.chip) {
      const i = +d.chip; if (i === 7) return reiniciar();
      if (!mem.lang || !mem.lang[CHAT.id]) tocar(msgs.at(-1).id, l + '|m');
      const id = L.indexOf(mem.lang[CHAT.id]), ej = AIQBot.T.menu[id].match(/<i>(.*?)<\/i>/)[1];
      [() => mandar({ text: '/menu' }, '/menu'), () => mandar({ text: ej }, ej), ENVIO.voz, ENVIO.foto, ENVIO.ubicacion, ENVIO.telefono, () => mandar({ text: '/menu' }, '/menu')][i]();
      if (i === 0) tocar(msgs.at(-1).id, L[id] + '|b');
    }
  });
  document.addEventListener('submit', e => {
    e.preventDefault(); parar();
    if (e.target.id === 'form') enviarForm();
    if (e.target.id === 'ent') { const x = e.target.x.value.trim(); if (x) { mandar({ text: x }, x); e.target.x.value = ''; } }
  });
  document.addEventListener('input', e => { if (e.target.type === 'range') { parar(); calc(); } });
  document.addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowRight') { parar(); ir(paso + 1); } else if (e.key === 'ArrowLeft') { parar(); ir(paso - 1); } else if (e.key.toLowerCase() === 'p') alternar();
  });
  reiniciar(); paso = Math.max(0, Math.min(PASOS.length - 1, +q.get('paso') || 0)); pintar();
  if (q.get('auto')) alternar();
})();
