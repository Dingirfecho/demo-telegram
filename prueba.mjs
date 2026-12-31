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
    const ej = r[1].texto.match(/<i>(.*?)<\/i>/)[1], ej2 = msg({ text: 'zzz' }, m1)[0].texto.match(/<i>(.*?)<\/i>/)[1];
    for (const [e, a, b] of [[ej, 1, 1], [ej2, 2, 0]]) assert(msg({ text: e }, m1)[0].texto.includes(`${I.a[a][n]} · ${I.b[b][n]}`), e);
    assert(msg({ text: ej }, { lang: { 1: l } })[0].texto.includes(I.a[1][n]), 'sin industria: ' + ej);
    assert(msg({ text: '/menu' }, m1)[0].texto.includes(I.nom[n]));
  });
  for (const x of [{ voice: { duration: 4 } }, { photo: [{}] }, { location: {} }, { contact: {} }, { text: '/menu' }, { text: 'zzz' }, { sticker: {} }]) assert(msg(x)[0].texto);
  assert.equal(msg({ text: B.T.kCerrar[B.LANGS.indexOf(l)] })[0].accion, 'quitar');
  assert(msg({ text: 'x' }, {})[0].filas.flat().length === 6);
}
for (const d of ['', 'xx|m', 'es|r|a|9|9|9|9', 'es|c|a|2|0|1|0|x|9', 'es|zz', 'es|x|9', 'es|z|1|9|9|9', 'es|e|1|0|0|0|x|0', 'es|x|__proto__', 'es|h|7', '<b>']) B.responder({ callback_query: { id: 'q', data: d, message: { message_id: 1, chat } } }, {}, ahora);
assert.equal(B.responder({ message: { chat: { id: 2, type: 'group' }, text: 'hola' } }, {}).length, 0);
const mem = {}; let n = 0; for (let i = 0; i < 300; i++) n += B.responder({ callback_query: { id: 'q', data: 'es|h', message: { message_id: 1, chat: { id: i, type: 'private' } } } }, mem, ahora).filter(a => a.accion === 'canal').length;
assert.equal(n, 200);
console.log('ok ·', vistos, 'pantallas');
