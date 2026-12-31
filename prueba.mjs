// node prueba.mjs · recorre todos los botones en los seis idiomas y revisa los límites de Telegram
import './assets/motor.js'; import assert from 'assert';
const B = globalThis.AIQBot;
for (const k in B.T) assert.equal(B.T[k].filter(Boolean).length, 6, k);
const seis = (v, r) => { if (!Array.isArray(v)) return; if (typeof v[0] === 'string') assert.equal(v.filter(Boolean).length, r.endsWith('.h') ? 3 : 6, r); else v.forEach((x, i) => seis(x, r + i)); };
B.IND.forEach((I, i) => { for (const k in I) seis(I[k], i + '.' + k); });
for (const x of B.PRESENTA) assert(x.length <= 512, 'descripción larga: ' + x.length);
let vistos = 0; const ahora = Date.parse('2026-12-28T02:30:00Z');
const chat = { id: 1, type: 'private' };
for (const l of B.LANGS) {
  const cola = [l + '|g'], ya = new Set(cola);
  while (cola.length) {
    const data = cola.pop(), mem = {}; vistos++;
    const r = B.responder({ callback_query: { id: 'q', data, message: { message_id: 5, chat } } }, mem, ahora);
    if (!data.endsWith('|n')) assert(r.length > 1, 'sin salida: ' + data);
    for (const a of r) {
      if (a.texto) { assert(!/undefined|NaN|null/.test(a.texto), data + ' ' + a.texto); assert(a.texto.length < 4096); }
      for (const [tx, d] of (a.filas || []).flat()) {
        assert(tx && Buffer.byteLength(d) <= 64, d);
        if (!ya.has(d) && d.startsWith(l)) { ya.add(d); cola.push(d); }
      }
    }
    if ('ceh'.includes(data.split('|')[1])) assert(r.some(a => a.accion === 'canal'), 'falta aviso al canal');
  }
  const msg = (x, mem = { lang: { 1: l }, ind: { 1: 0 } }) => B.responder({ message: { message_id: 9, chat, ...x } }, mem, ahora);
  const ej = B.T.menu[B.LANGS.indexOf(l)].match(/<i>(.*?)<\/i>/)[1], ej2 = B.T.nada[B.LANGS.indexOf(l)].match(/<i>(.*?)<\/i>/)[1];
  assert(msg({ text: ej })[0].texto.includes('<b>Palermo · 2'), ej);
  assert(/Belgrano · 3/.test(msg({ text: ej2 })[0].texto) && msg({ text: ej2 })[0].texto.includes(B.T.c[B.LANGS.indexOf(l)]), ej2);
  B.IND.forEach((I, k) => {
    const n = B.LANGS.indexOf(l), m1 = {}, r = msg({ text: `/start ${l}${k}` }, m1);
    assert.equal(r.length, 2); assert.equal(m1.ind[1], k); assert.equal(m1.lang[1], l);
    if (!k) return;
    const ej = r[1].texto.match(/<i>(.*?)<\/i>/)[1], ej2 = msg({ sticker: {} }, m1)[0].texto.match(/<i>(.*?)<\/i>/)[1];
    for (const [e, a, b] of [[ej, 1, 1], [ej2, 2, 0]]) assert(msg({ text: e }, m1)[0].texto.includes(`${I.a[a][n]} · ${I.b[b][n]}`), e);
    assert(msg({ text: ej }, { lang: { 1: l } })[0].texto.includes(I.a[1][n]), 'sin industria: ' + ej);
    assert(msg({ text: '/menu' }, m1)[0].texto.includes(I.nom[n]));
  });
  for (const x of [{ voice: { duration: 4 } }, { photo: [{}] }]) assert.equal(msg(x)[0].accion, 'ia');
  assert.equal(msg({ text: '¿Aceptan perros y cuánto sale?' })[0].accion, 'ia');
  for (const ind of [0, 1, 2, 3, 4]) assert(/\d/.test(msg({ location: { latitude: -34.6, longitude: -58.38 } }, { lang: { 1: l }, ind: { 1: ind } })[0].texto));
  for (const x of [{ location: { latitude: 40, longitude: 2 } }, { contact: {} }, { text: '/menu' }, { sticker: {} }]) assert(msg(x)[0].texto);
  assert.equal(msg({ text: B.T.kCerrar[B.LANGS.indexOf(l)] })[0].accion, 'quitar');
  assert(msg({ text: 'x' }, {})[0].filas.flat().length === 6);
}
for (const d of ['', 'xx|m', 'es|r|a|9|9|9|9', 'es|c|a|2|0|1|0|x|9', 'es|zz', 'es|x|9', 'es|z|1|9|9|9', 'es|e|1|0|0|0|x|0', 'es|x|__proto__', 'es|h|7', '<b>']) B.responder({ callback_query: { id: 'q', data: d, message: { message_id: 1, chat } } }, {}, ahora);
assert.equal(B.responder({ message: { chat: { id: 2, type: 'group' }, text: 'hola' } }, {}).length, 0);
const mem = {}; let n = 0; for (let i = 0; i < 300; i++) n += B.responder({ callback_query: { id: 'q', data: 'es|h', message: { message_id: 1, chat: { id: i, type: 'private' } } } }, mem, ahora).filter(a => a.accion === 'canal').length;
assert.equal(n, 200);
// IA: lo que elige cae en la pantalla correcta, y lo inválido no rompe nada
{
  const pide = { chat: 1, tipo: 'voz', texto: '', lang: 'es', ind: 2 }, base = { oido: 'una mesa <b>', idioma: 'es', respuesta: 'Dale', accion: 'mostrar', industria: 2, dicho: ['a', 'b', 'c', 'd', 'dia', 'hora'], a: 1, b: 1, c: 2, d: -1, dia: '20261229', hora: '20:30' };
  const con = (o, p = pide, m = { lang: {}, ind: {} }) => [B.conIA(p, { ...base, ...o }, m, ahora), m];
  let [r, m] = con({}); assert.equal(r.length, 3); assert.equal(r[2].accion, 'canal'); assert(r[0].texto.includes('&lt;b&gt;') && r[2].texto.includes('20:30')); assert.equal(m.ind[1], 2);
  [r] = con({ hora: '' }); assert.equal(r.length, 2); assert(r[1].filas[0][0][0] === '12:30');
  [r] = con({ dia: '20201229' }); assert(r[1].texto.includes('4 personas') && r[1].filas[0].length === 3);
  [r] = con({ dicho: ['a'] }); assert(r.length === 2 && r[1].texto === B.IND[2].qb[0], 'no confirma lo que nadie dijo');
  [r] = con({ a: -1 }); assert(r[1].texto === B.IND[2].qa[0]);
  [r, m] = con({ industria: 0, a: 0, b: 1, c: 0, d: 1, dia: '', idioma: 'en' }); assert(r[1].texto.includes('Palermo · 2 rooms')); assert.equal(m.lang[1] + m.ind[1], 'en0');
  [r] = con({ industria: 0, a: 1, b: 2, c: 0, d: 1, dia: '20261229', hora: '18:00' }); assert.equal(r[2].accion, 'canal');
  [r] = con({ industria: 1, dia: '20270102', hora: '09:00' }); assert(r.length === 2, 'sábado en la clínica');
  // Lo ya dicho se recuerda: "hoy a las 21", después cuántos y dónde con botones, y confirma sin volver a preguntar el día
  const tarde = Date.parse('2026-12-31T20:27:00Z'), nada = { a: -1, b: -1, c: -1, dicho: [], dia: '', hora: '' };
  m = { lang: { 1: 'es' }, ind: { 1: 2 } };
  r = B.conIA(pide, { ...base, ...nada, dicho: ['dia', 'hora'], dia: '20261231', hora: '21:00' }, m, tarde); assert.equal(r[1].texto, B.IND[2].qa[0]);
  const toca = d => B.responder({ callback_query: { id: 'x', data: d, message: { message_id: 5, chat: { id: 1, type: 'private' } } } }, m, tarde);
  toca('es|y|2|1'); r = toca('es|z|2|1|1|0'); const ya = r[1].filas[1][0]; assert.equal(ya[1], 'es|e|2|1|1|0|20261231|2100'); assert(ya[0].includes('Hoy') && ya[0].includes('21:00'));
  assert.equal(B.responder({ message: { chat: { id: 1, type: 'private' }, text: 'la parrilla, y decime si hay estacionamiento' } }, m, tarde)[0].ped.hora, '21:00');
  r = toca(ya[1]); assert(r[1].texto.includes('21:00') && r[2].accion === 'canal'); assert.equal(m.ped[1], undefined);
  // Fuera de horario o ya pasó: no confirma, guarda el día y ofrece solo las horas que quedan
  for (const [k, hora] of [[2, '17:00'], [1, '11:30'], [0, '22:00']]) {
    m = { lang: {}, ind: {} }; r = B.conIA({ ...pide, ind: k }, { ...base, industria: k, dia: k === 2 ? '20261231' : '20270104', hora: k === 1 ? '20:30' : hora, d: 1 }, m, tarde);
    assert(r.length === 2 && r[0].texto.includes(':') && r[1].filas[0].length === (k === 2 ? 2 : 3), k + ''); assert(!m.ped[1].hora && m.ped[1].dia);
  }
  assert(B.pantalla('es|d|2|1|1|0', tarde).filas[0][0][0].startsWith('Hoy')); assert(!B.pantalla('es|d|3|1|1|0', tarde).filas[0][0][0].startsWith('Hoy'));
  assert.equal(B.pantalla('es|e|2|1|1|0|20261231|1700', tarde), null);
  [r] = con({ accion: 'responder' }); assert.equal(r.length, 1); [r] = con({ accion: 'persona' }); assert.equal(r.at(-1).accion, 'canal');
  for (const o of [{ industria: 99, a: 'x', b: null, c: 1.5, dia: '20269999', hora: 9 }, { industria: 0, d: 7 }, { idioma: 'xx', accion: 'zz' }]) for (const x of con(o)[0]) assert(x.texto && !/undefined|NaN/.test(x.texto));
  for (const e of [null, { error: 'tope' }, { error: 'falla' }, {}]) assert.equal(B.conIA(pide, e, { lang: {}, ind: {} }, ahora).length, 1);
  for (const l of B.LANGS) for (const k of [undefined, 0, 1, 2, 3, 4]) assert(!/undefined|NaN|\[object/.test(B.guiaIA(l, k, ahora)), l + k);
}
console.log('ok ·', vistos, 'pantallas');
