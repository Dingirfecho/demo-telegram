(() => {
  const L = AIQBot.LANGS, $ = (s, r = document) => r.querySelector(s), stage = $('#stage');
  const q = new URLSearchParams(location.search);
  let guard; try { guard = localStorage.getItem('aiq-tg-lang'); } catch (e) {}
  let l = [q.get('lang'), guard, (navigator.language || '').slice(0, 2)].find(x => L.includes(x)) || 'en';
  let paso = 0, auto = 0, luego = false, ind = +q.get('ind') || 0;
  let corriendo = 0, grab = null, pedido = 0, urls = [];
  const CONTACTO = { wa: '541128575753', mail: 'consulting@ai-q.fit' };
  if (!AIQBot.IND[ind]) ind = 0;
  const v = a => a[L.indexOf(l)], t = k => v(TX[k]);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const LOC = { es: 'es-AR', en: 'en-US', pt: 'pt-BR', fr: 'fr-FR', el: 'el-GR', hi: 'en-IN' };
  const num = (n, d = 0) => n.toLocaleString(LOC[l], { minimumFractionDigits: d, maximumFractionDigits: d });
  const espera = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- chat simulado: usa Updates con la forma real de la Bot API ---------- */
  const CHAT = { id: 1001, type: 'private', first_name: 'Laura' };
  let mem, msgs, canal = [], teclas, nid, respuestas, registro;
  function reiniciar() { cortar(false); urls.forEach(u => URL.revokeObjectURL(u)); urls = []; mem = {}; msgs = []; sesion++; espero = 0; teclas = null; nid = 1; respuestas = 0; registro = []; mandar({ text: `/start ${l}${ind}` }, '/start'); }
  const I = () => AIQBot.IND[ind], X = () => TX.ind[ind];
  function elegir(k) { ind = k; canal = []; corriendo++; reiniciar(); pintar(); }
  const IA = 'https://ybjquedtwkalgtrhovml.supabase.co/functions/v1/demo-telegram/ia';
  let sesion = 0, espero = 0;
  const base64 = b => new Promise((ok, mal) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.onerror = mal; f.readAsDataURL(b); });
  const plano = x => { const d = new DOMParser().parseFromString(x, 'text/html'); return d.body.textContent.replace(/\s+/g, ' ').trim().slice(0, 400); };
  async function pedirIA(a, archivo) {
    const yo = sesion; espero++;
    const antes = msgs.slice(0, -1).filter(m => m.texto).slice(-6).map(m => ({ yo: !!m.yo, texto: plano(m.texto) }));
    let r; try {
      const c = { lang: a.lang, ind: a.ind, tipo: a.tipo, texto: a.texto, antes, ped: a.ped };
      if (archivo) { c.mime = archivo.type.split(';')[0].replace('mp4', 'm4a').replace('video/', 'audio/'); c.datos = await base64(archivo); }
      r = await (await fetch(IA, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(c), signal: AbortSignal.timeout(40000) })).json();
    } catch (e) { r = { error: 'falla' }; }
    if (yo !== sesion) return; espero--;
    registro.push(['ia', r]); ejecutar(AIQBot.conIA(a, r, mem));
  }
  function aplicar(update, quien, archivo) {
    if (mem.canal) mem.canal.ult = {};            // en la página no hace falta el tope por persona
    registro.push([quien, update]);
    ejecutar(AIQBot.responder(update, mem), archivo);
  }
  function ejecutar(acciones, archivo) {
    if (mem.canal) mem.canal.ult = {};
    for (const a of acciones) {
      if (a.accion === 'ia') { registro.push(['pide', { modelo: 'gemini-3.5-flash-lite', tipo: a.tipo, texto: a.texto }]); pedirIA(a, archivo); continue; }
      const { accion, ...r } = a; registro.push([accion, r]);
      if (accion === 'editar') { const m = msgs.find(m => m.id === a.mensaje); if (m) Object.assign(m, { texto: a.texto, filas: a.filas, nuevo: 1 }); }
      if (accion === 'enviar' || accion === 'teclado' || accion === 'quitar') msgs.push({ id: nid++, texto: a.texto, filas: a.filas, nuevo: 1 });
      if (accion === 'teclado') teclas = a.teclas;
      if (accion === 'quitar') teclas = null;
      if (accion === 'canal') canal.push({ texto: a.texto, nuevo: 1 });
      if (!['aviso', 'canal'].includes(accion)) respuestas++;
    }
    registro = registro.slice(-40);
    const k = mem.ind[CHAT.id];                   // si cambia de industria desde el chat, la página lo sigue
    if (k !== undefined && k !== ind) { ind = k; pintar(); } else pintarChat();
  }
  const mandar = (cuerpo, texto, html, archivo) => { const id = nid++; msgs.push({ id, yo: 1, texto: html || esc(texto) }); aplicar({ message: { message_id: id, chat: CHAT, ...cuerpo } }, 'message', archivo); };
  const tocar = (id, data) => aplicar({ callback_query: { id: 'cb' + Date.now(), data, message: { message_id: id, chat: CHAT } } }, 'callback_query');
  const ENVIO = {
    telefono: () => mandar({ contact: { phone_number: '+54 11 5555-1234' } }, '📱 +54 11 5555-1234'),
  };
  /* ---------- audio, foto y ubicación de verdad: el audio y la foto van a la IA (función demo-telegram/ia), que no los guarda; la ubicación se calcula acá ---------- */
  const local = b => { const u = URL.createObjectURL(b); urls.push(u); return u; };
  const avisar = x => { const p = $('#per'); if (p) { p.textContent = x || ''; p.hidden = !x; } };
  const mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const sinPermiso = () => avisar(t('nop'));
  function cortar(enviar) {
    const g = grab; pedido++; if (!g) return; grab = null; clearInterval(g.reloj); g.enviar = enviar;
    if (g.mr.state !== 'inactive') g.mr.stop(); g.flujo.getTracks().forEach(x => x.stop());
    if ($('#rec')) { $('#rec').hidden = true; $('#ent').hidden = false; }
  }
  async function achicar(f) {                     // la foto viaja con 1.280 px de lado como mucho, en JPEG y sin datos de la cámara
    const i = new Image(); i.src = local(f); await i.decode();
    const k = Math.min(1, 1280 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
    return new Promise((ok, mal) => c.toBlob(b => b ? ok(b) : mal(), 'image/jpeg', .85));
  }
  const REAL = {
    async voz() {
      if (grab) return; const yo = ++pedido; avisar(t('permiso'));
      let flujo; try { flujo = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { if (yo === pedido) sinPermiso('voz'); return; }
      if (yo !== pedido || !$('#rec')) return flujo.getTracks().forEach(x => x.stop());
      let mr; try { mr = new MediaRecorder(flujo, { audioBitsPerSecond: 48000 }); } catch (e) { flujo.getTracks().forEach(x => x.stop()); return sinPermiso('voz'); }
      const partes = [], t0 = Date.now(), g = grab = { mr, flujo };
      mr.ondataavailable = e => e.data.size && partes.push(e.data);
      mr.onstop = () => {
        if (!g.enviar || !partes.length) return;
        const n = Math.max(1, Math.round((g.fin - t0) / 1000));
        const b = new Blob(partes, { type: mr.mimeType || 'audio/webm' });
        mandar({ voice: { duration: n } }, '', `🎙 ${mmss(n)}<audio controls src="${local(b)}"></audio>`, b);
      };
      mr.start(); avisar(''); $('#ent').hidden = true; $('#rec').hidden = false; $('#seg').textContent = '0:00';
      g.reloj = setInterval(() => { const n = Math.floor((Date.now() - t0) / 1000); if ($('#seg')) $('#seg').textContent = mmss(n); if (n >= 60) { g.fin = Date.now(); cortar(true); } }, 250);
    },
    foto() { avisar(''); $('#arch').click(); },
    ubicacion() {
      if (!navigator.geolocation) return sinPermiso('ubicacion');
      const yo = ++pedido; avisar(t('permiso'));
      navigator.geolocation.getCurrentPosition(p => {
        if (yo !== pedido) return; avisar(''); const la = +p.coords.latitude.toFixed(3), lo = +p.coords.longitude.toFixed(3);
        mandar({ location: { latitude: la, longitude: lo } }, `📍 ${la}, ${lo}`);
      }, () => { if (yo === pedido) sinPermiso('ubicacion'); }, { timeout: 15000, maximumAge: 60000 });
    },
    telefono: () => ENVIO.telefono(),
  };
  const NOMBRE = { message: 'POST /webhook · message', callback_query: 'POST /webhook · callback_query', aviso: 'answerCallbackQuery', editar: 'editMessageText', enviar: 'sendMessage', teclado: 'sendMessage + ReplyKeyboard', quitar: 'sendMessage + ReplyKeyboardRemove', canal: 'sendMessage → @canal', pide: 'Gemini ←', ia: 'Gemini →' };
  const burbuja = m => `<div class="m${m.yo ? ' yo' : ''}${m.nuevo ? ' nuevo' : ''}"><div class="g">${m.texto}</div>${(m.filas || []).map(f => `<div class="kb">${f.map(([x, d]) => `<button data-cb="${esc(d)}" data-id="${m.id}">${esc(x)}</button>`).join('')}</div>`).join('')}</div>`;
  function pintarCanal() {
    const c = $('#canal'); if (!c) return;
    c.innerHTML = canal.length ? canal.map(burbuja).join('') : `<p class="vac">${t('vacio')}</p>`;
    canal.forEach(m => m.nuevo = 0); c.scrollTop = 1e6;
  }
  function pintarChat() {
    const c = $('#chat'); if (!c) return;
    c.innerHTML = msgs.map(burbuja).join('') + (espero > 0 ? `<div class="m"><div class="g pen">${AIQBot.T.pensando[L.indexOf(mem.lang[CHAT.id] || l)]}</div></div>` : ''); msgs.forEach(m => m.nuevo = 0);
    $('#tecl').innerHTML = (teclas || []).flat().map(([x, k]) => `<button data-tecla="${k}">${esc(x)}</button>`).join('');
    $('#tecl').hidden = !teclas; c.scrollTop = 1e6;
    $('#log').innerHTML = registro.map(([k, d]) => `<div><b>${NOMBRE[k]}</b> ${esc([...JSON.stringify(d)].slice(0, 170).join(''))}</div>`).join(''); $('#log').scrollTop = 1e6;
    pintarCanal();
  }
  const telCanal = () => `<div class="tel canal"><div class="tcab"><span class="av">${I().av}</span><div><b>${t('canal')} · ${v(I().nom)}</b><small>${t('canalS')}</small></div></div><div class="msgs" id="canal" aria-live="polite"></div></div>`;
  const tarjeta = (href, titulo, texto, boton, pri) => `<div class="cd"><div class="ch">${titulo}</div><div class="cb"><p>${texto}</p><div class="acc"><a class="btn${pri ? ' pri' : ''}" href="${esc(href)}" target="_blank" rel="noopener">${boton}</a></div></div></div>`;

  /* ---------- pasos ---------- */
  const PASOS = [
    () => `<h1>${t('h1')}</h1><p class="lead">${t('lead0')}</p><div class="acc" style="margin:0 0 26px"><button class="btn pri gde" data-ir="1">${t('probar')}</button></div>
      <div class="g3 tres">${TX.que.map(([a, b]) => `<div class="cd"><div class="ch">${v(a)}</div><div class="cb"><p>${v(b)}</p></div></div>`).join('')}</div>`,
    () => `<h2>${t('h2i')}</h2><p class="lead">${t('leadI')}</p><div class="inds">${AIQBot.IND.map((n, k) => `<button data-ind="${k}" class="${k === ind ? 'on' : ''}" aria-pressed="${k === ind}"><i>${n.e}</i><b>${v(n.rub)}</b><span>${v(n.que)}</span></button>`).join('')}</div>
      <div class="acc" style="margin:0 0 30px"><button class="btn pri gde" data-ir="2">${t('hablar')}</button></div>
      <h2>${t('h2a')}</h2><p class="lead">${t('lead1')}</p><div class="g3">
      <form class="cd" id="form"><div class="ch">${t('form')}</div><div class="cb"><h3 style="font:600 18px var(--disp);margin-bottom:12px">${v(X().anun)}</h3>
      <label>${t('fNom')}<input type="text" name="n" maxlength="60" value="Laura Gómez" autocomplete="off"></label><label>${t('fTel')}<input type="text" name="t" maxlength="30" value="+54 11 5555-1234" autocomplete="off"></label><label>${t('fBus')}<input type="text" name="b" maxlength="120" value="${v(X().bus)}" autocomplete="off"></label>
      <button class="btn">${t('enviar')}</button></div></form>
      <div id="nodos">${TX.nodos.map(([a, b]) => `<div class="nodo"><b>${v(a)}</b>${v(b)}</div>`).join('')}</div>${telCanal()}</div>`,
    () => `<div class="gc"><div class="tel"><div class="tcab"><span class="av">${I().av}</span><div><b>${v(I().nom)}</b><small>${t('botS')}</small></div></div><div class="ti" role="group" aria-label="${t('h2i')}">${AIQBot.IND.map((n, k) => `<button data-ind="${k}" class="${k === ind ? 'on' : ''}" aria-pressed="${k === ind}">${n.e} ${v(n.rub)}</button>`).join('')}</div><div class="msgs" id="chat" aria-live="polite"></div><div class="tecl" id="tecl" hidden></div><form class="ent" id="ent"><input name="x" maxlength="200" placeholder="${t('msj')}" aria-label="${t('msj')}" autocomplete="off"><button type="button" class="ic" data-real="foto" aria-label="${v(TX.chips[3])}">📎</button><button type="button" class="ic" data-real="ubicacion" aria-label="${v(TX.chips[4])}">📍</button><button type="button" class="ic" data-real="voz" aria-label="${v(TX.chips[2])}">🎙</button><button aria-label="${t('enviar')}">➤</button></form>
      <div class="ent rec" id="rec" hidden><button type="button" class="ic" data-rec="0" aria-label="${t('cancelar')}">✕</button><span><i></i> ${t('grabando')} <b id="seg">0:00</b></span><button type="button" data-rec="1" aria-label="${t('enviar')}">➤</button></div>
      <input type="file" id="arch" accept="image/*" hidden><p class="per" id="per" role="status" hidden></p></div>
      <div><h2>${t('h2b')}</h2><p class="lead">${t('lead2')}</p><div class="chips">${TX.chips.map((c, i) => `<button data-chip="${i}">${v(c)}</button>`).join('')}</div>${telCanal()}
      <div class="log" id="log" role="log" aria-label="${t('log')}" tabindex="0"></div><p class="fu">${t('log')} · Telegram Bot API</p></div></div>`,
    () => {
      const i = L.indexOf(l), B = AIQBot.T, op = [ind ? I().acc[i] : B.bBuscar[i], ind ? I().inf[i] : B.bReq[i], B.bPersona[i], B.bFormas[i], B.bIdioma[i]], seg = v(X().seg);
      const kb = f => f.map(r => `<div class="kb">${r.map(x => `<span>${x}</span>`).join('')}</div>`).join('');
      const c = respuestas * 0.026;
      return `<h2>${t('h2c')}</h2><div class="tg" style="margin-top:14px"><button data-luego="0" class="${luego ? '' : 'on'}" aria-pressed="${!luego}">${t('ahora')}</button><button data-luego="1" class="${luego ? 'on' : ''}" aria-pressed="${luego}">${t('desp')}</button></div>
      <div class="gm"><div><div class="ch">Telegram</div><div class="mini"><div class="g">${luego ? seg : t('menuTx')}</div>${luego ? kb([[ind ? I().fin[i] : B.bVisita[i]]]) : kb([[op[0]], [op[1], op[2]], [op[3]], [op[4]]])}<div class="nota">${t(luego ? 'nTg2' : 'nTg1')}</div></div></div>
      <div><div class="ch">WhatsApp</div><div class="mini wa"><div class="g">${luego ? `<s>${seg}</s>` : t('menuTx')}</div>${luego ? kb([[t('plant') + ' · USD ' + num(.0618, 4)]]) : kb([[op[0]], [op[1]], ['☰ ' + t('opc')]])}<div class="nota">${t(luego ? 'nWa2' : 'nWa1')}</div></div></div></div>
      ${respuestas > 2 ? `<p class="nota" style="font-size:14px;margin-top:20px">${t('tuyo').replace('{n}', respuestas).replace('{c}', num(c, 2))}</p>` : ''}`;
    },
    () => `<h2>${t('h2d')}</h2><div class="gm" style="margin-top:18px"><div><label>${t('s1')}: <b id="o1"></b><input type="range" id="r1" min="0" max="50000" step="500" value="${num1[0]}"></label></div><div><label>${t('s2')}: <b id="o2"></b><input type="range" id="r2" min="0" max="20000" step="250" value="${num1[1]}"></label></div>
      <div class="cd"><div class="ch">WhatsApp</div><div class="cb"><p class="gran" id="tot"></p><p>${t('mes')}</p><p class="fu" id="cta"></p></div></div><div class="cd"><div class="ch">Telegram</div><div class="cb"><p class="gran" style="color:var(--accent)">USD 0</p><p>${t('mes')}</p><p class="fu">${t('gratis')}</p></div></div></div><p class="fu" style="max-width:90ch">${t('fuente')}</p>`,
    () => `<h2>${t('h2e')}</h2><div class="tw" style="margin-top:14px" tabindex="0"><table><thead><tr><th></th><th>Telegram</th><th>WhatsApp (API)</th></tr></thead><tbody>${TX.tabla.map(([a, b, c, g]) => `<tr><td>${v(a)}</td><td class="${g === 1 ? 'si' : ''}">${v(b)}</td><td class="${g === 2 ? 'si' : ''}">${v(c)}</td></tr>`).join('')}</tbody></table></div><p class="nota" style="font-size:14px">${t('cierre')}</p><p class="fu">${t('regla')} <a href="https://business.whatsapp.com/policy" target="_blank" rel="noopener">${t('regla1')}</a> · <a href="https://www.argentina.gob.ar/normativa/nacional/norma-233066/texto" target="_blank" rel="noopener">${t('regla2')}</a></p>
      <h2 style="margin-top:30px">${t('h2s')}</h2><div class="gm" style="margin-top:14px">${tarjeta(`https://t.me/${CONFIG.bot}?start=${l}${ind}`, v(TX.pasos[2]), t('sBot'), t('abrir'))}${tarjeta('https://t.me/' + CONFIG.canal, t('canalS'), t('sCan'), t('verCanal'))}</div>
      <div class="acc" style="margin-top:26px"><button class="btn pri gde" data-ir="6">${t('quiero')}</button></div>`,
    () => `<h2>${t('h2k')}</h2><p class="lead">${t('leadK')}</p><div class="gm">${tarjeta(`https://wa.me/${CONTACTO.wa}?text=` + encodeURIComponent(t('waTx') + v(I().rub)), 'WhatsApp', t('kWa'), 'WhatsApp →', 1)}${tarjeta('mailto:' + CONTACTO.mail, 'Mail', t('kMail'), CONTACTO.mail)}${tarjeta('https://ai-q.fit/', 'AI-Q', t('kWeb'), 'ai-q.fit →')}${tarjeta('https://automascore.com/', 'AutomaScore', t('kAuto'), 'automascore.com →')}</div>`,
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
    cortar(false);
    document.documentElement.lang = l === 'es' ? 'es-AR' : l;
    document.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
    $('#lang').innerHTML = L.map((x, i) => `<button data-l="${x}" lang="${x}" class="${x === l ? 'on' : ''}" aria-label="${AIQBot.NOMBRES[i]}" aria-pressed="${x === l}">${x.toUpperCase()}</button>`).join('');
    $('#steps').innerHTML = TX.pasos.map((p, i) => `<button data-ir="${i}" class="${i === paso ? 'on' : ''}" ${i === paso ? 'aria-current="step"' : ''}><i>0${i}</i>${v(p)}</button>`).join('');
    $('#b-prev').disabled = !paso; $('#b-next').disabled = paso === PASOS.length - 1; $('#b-play').textContent = t(auto ? 'stop' : 'play');
    stage.innerHTML = PASOS[paso](); pintarChat(); pintarCanal(); calc();
    corriendo++; const ti = $('.ti .on'); if (ti) ti.parentNode.scrollLeft = ti.offsetLeft - ti.parentNode.offsetLeft - 30; const on = $('#steps .on'); $('#steps').scrollLeft = on.offsetLeft - 40;
  }
  function ir(n) { paso = Math.max(0, Math.min(PASOS.length - 1, n)); pintar(); if ($('#steps').getBoundingClientRect().top < 0) $('#steps').scrollIntoView(); }

  async function enviarForm() {
    const f = $('#form'), yo = ++corriendo; if (!f) return;
    const d = Object.fromEntries(new FormData(f)), nodos = [...document.querySelectorAll('.nodo')];
    nodos.forEach(n => n.classList.remove('on'));
    for (const n of nodos) { n.classList.add('on'); await espera(650); if (yo !== corriendo || !n.isConnected) return; }
    canal.push({ nuevo: 1, texto: `🟢 <b>${t('nuevo')}</b>\n${v(I().nom)}: ${v(X().anun)}\n${t('fNom')}: ${esc(d.n)}\n${t('fTel')}: ${esc(d.t)}\n${esc(d.b)}` }); pintarCanal();
  }

  /* ---------- recorrido automático ---------- */
  async function recorrido() {
    const yo = ++auto + 0; const sigo = async ms => { await espera(ms); if (auto !== yo) throw 0; };
    const cb = async (parte, ms = 1500) => { const b = [...document.querySelectorAll('#chat [data-cb]')].filter(b => b.dataset.cb.startsWith(parte)).pop(); if (b) tocar(+b.dataset.id, b.dataset.cb); await sigo(ms); };
    try {
      luego = false; ir(0); elegir(0); await sigo(6000);
      ir(1); await sigo(2500); $('#form').scrollIntoView({ block: 'center' }); enviarForm(); await sigo(6500);
      elegir(2); await sigo(3500); ir(2); await sigo(3000);
      const y = l + '|y|2', z = l + '|z|2|1|1|', d = l + '|d|2|1|1|1';
      await cb(y); await cb(y + '|1'); await cb(z + '0'); await cb(z + '1', 2000); await cb(d); await cb(d + '|'); await cb(l + '|e', 4000);
      ir(3); await sigo(6500); luego = true; pintar(); await sigo(7000);
      ir(4); await sigo(2500); for (const n of [10000, 20000, 30000]) { $('#r1').value = n; calc(); await sigo(1300); } await sigo(2500);
      ir(5); await sigo(8000); ir(6); await sigo(5000); auto = 0; pintar();
    } catch (e) { if (e) throw e; }
  }
  let turno = 0;
  function alternar() { if (auto) { turno = auto; auto = 0; pintar(); } else { auto = turno; recorrido(); } }
  function parar() { if (auto) { turno = auto; auto = 0; $('#b-play').textContent = t('play'); } }

  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (b.id === 'b-play') return alternar();
    if (b.id) { parar(); return ir(paso + (b.id === 'b-next' ? 1 : -1)); }
    if (d.l || d.ir || d.ind || d.real || d.rec || d.cb || d.tecla !== undefined || d.chip || d.luego) parar();
    if (d.l) { l = d.l; try { localStorage.setItem('aiq-tg-lang', l); } catch (e) {} elegir(ind); }
    else if (d.ind) elegir(+d.ind);
    else if (d.real) REAL[d.real]();
    else if (d.rec) { if (grab) grab.fin = Date.now(); cortar(d.rec === '1'); }
    else if (d.ir) ir(+d.ir);
    else if (d.cb) tocar(+d.id, d.cb);
    else if (d.tecla !== undefined) d.tecla ? REAL[d.tecla]() : mandar({ text: b.textContent }, b.textContent);
    else if (d.luego) { luego = d.luego === '1'; pintar(); }
    else if (d.chip) {
      const i = +d.chip; if (i === 7) return reiniciar();
            const id = L.indexOf(mem.lang[CHAT.id]), ej = AIQBot.pantalla(AIQBot.inicio(L[id], ind)).texto.match(/<i>(.*?)<\/i>/)[1];
      [() => mandar({ text: '/menu' }, '/menu'), () => mandar({ text: ej }, ej), REAL.voz, REAL.foto, REAL.ubicacion, REAL.telefono, () => mandar({ text: '/menu' }, '/menu')][i]();
      if (i === 0) tocar(msgs.at(-1).id, L[id] + (ind ? '|y|' + ind : '|b'));
    }
  });
  document.addEventListener('submit', e => {
    e.preventDefault(); parar();
    if (e.target.id === 'form') enviarForm();
    if (e.target.id === 'ent') { const x = e.target.x.value.trim(); if (x) { mandar({ text: x }, x); e.target.x.value = ''; } }
  });
  document.addEventListener('change', e => {
    if (e.target.id !== 'arch') return; const f = e.target.files[0]; e.target.value = '';
    if (f) achicar(f).then(b => mandar({ photo: [{ file_id: 'local', file_size: b.size }] }, '', `<img src="${local(b)}" alt="🖼 ${esc(f.name)}">`, b), () => avisar(t('noFoto')));
  });
  document.addEventListener('input', e => { if (e.target.type === 'range') { parar(); calc(); } });
  document.addEventListener('load', e => { if (e.target.closest && e.target.closest('#chat')) $('#chat').scrollTop = 1e6; }, true);
  document.addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowRight') { parar(); ir(paso + 1); } else if (e.key === 'ArrowLeft') { parar(); ir(paso - 1); } else if (e.key.toLowerCase() === 'p') alternar();
  });
  reiniciar(); paso = Math.max(0, Math.min(PASOS.length - 1, +q.get('paso') || 0)); pintar();
  if (q.get('auto')) alternar();
})();
