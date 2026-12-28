// node prueba.mjs · recorre todos los botones en los seis idiomas y revisa los límites de Telegram
import { createRequire } from 'module'; import assert from 'assert';
const B = createRequire(import.meta.url)('./assets/motor.js');
for (const k in B.T) assert.equal(B.T[k].filter(Boolean).length, 6, k);
let vistos = 0; const ahora = Date.parse('2026-12-28T02:30:00Z');
const chat = { id: 1, type: 'private' };
for (const l of B.LANGS) {
  const cola = [l + '|m'], ya = new Set(cola);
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
    if (data.split('|')[1] === 'c') assert(r.some(a => a.accion === 'canal'), 'falta aviso al canal');
  }
  const msg = (x, mem = { lang: { 1: l } }) => B.responder({ message: { message_id: 9, chat, ...x } }, mem, ahora);
  const ej = B.T.menu[B.LANGS.indexOf(l)].match(/<i>(.*?)<\/i>/)[1], ej2 = B.T.nada[B.LANGS.indexOf(l)].match(/<i>(.*?)<\/i>/)[1];
  assert(msg({ text: ej })[0].texto.includes('<b>Palermo · 2'), ej);
  assert(/Belgrano · 3/.test(msg({ text: ej2 })[0].texto) && msg({ text: ej2 })[0].texto.includes(B.T.c[B.LANGS.indexOf(l)]), ej2);
  for (const x of [{ voice: { duration: 4 } }, { photo: [{}] }, { location: {} }, { contact: {} }, { text: '/menu' }, { text: 'zzz' }, { sticker: {} }]) assert(msg(x)[0].texto);
  assert.equal(msg({ text: B.T.kCerrar[B.LANGS.indexOf(l)] })[0].accion, 'quitar');
  assert(msg({ text: 'x' }, {})[0].filas.flat().length === 6);
}
for (const d of ['', 'xx|m', 'es|r|a|9|9|9|9', 'es|c|a|2|0|1|0|x|9', 'es|zz', '<b>']) B.responder({ callback_query: { id: 'q', data: d, message: { message_id: 1, chat } } }, {}, ahora);
assert.equal(B.responder({ message: { chat: { id: 2, type: 'group' }, text: 'hola' } }, {}).length, 0);
const mem = {}; let n = 0; for (let i = 0; i < 300; i++) n += B.responder({ callback_query: { id: 'q', data: 'es|h', message: { message_id: 1, chat: { id: i, type: 'private' } } } }, mem, ahora).filter(a => a.accion === 'canal').length;
assert.equal(n, 200);
console.log('ok ·', vistos, 'pantallas');
