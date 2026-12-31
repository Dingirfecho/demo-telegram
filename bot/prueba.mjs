// node bot/prueba.mjs · corre bot/index.ts contra un Telegram y una base simulados
import { readFileSync, writeFileSync, mkdtempSync } from 'fs'; import { tmpdir } from 'os'; import { join } from 'path'; import assert from 'assert';
import '../assets/motor.js';
const f = join(mkdtempSync(join(tmpdir(), 'bot-')), 'index.mjs');
writeFileSync(f, readFileSync(new URL('./index.ts', import.meta.url), 'utf8').replace(/^import .*$/m, ''));
const ENV = { DEMO_TG_TOKEN: '1:abc', DEMO_TG_CANAL: '@canal', SUPABASE_URL: 'https://base', SUPABASE_SERVICE_ROLE_KEY: 'k', GEMINI_API_KEY: 'g' }, base = {}, tg = [];
let srv; globalThis.Deno = { env: { get: k => ENV[k] }, serve: h => srv = h };
let gem, gemPidio, turno = true;
globalThis.fetch = async (url, o = {}) => {
  if (url.includes('generativelanguage')) { gemPidio = JSON.parse(o.body); return Response.json(gem ? { candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(gem) }] } }] } : { error: { message: 'x' } }, { status: gem ? 200 : 500 }); }
  if (url.endsWith('/rpc/demo_telegram_turno')) return Response.json(turno);
  if (url === 'https://api.telegram.org/file/bot1:abc/v/1.oga') return new Response(new Uint8Array([1, 2, 3]));
  if (url.endsWith('/getFile')) return Response.json({ ok: true, result: { file_path: 'v/1.oga' } });
  if (url.startsWith('https://api.telegram.org/bot1:abc/')) { tg.push([url.split('/').pop(), JSON.parse(o.body)]); return Response.json({ ok: true }); }
  if (o.method === 'POST') { for (const r of JSON.parse(o.body)) base[r.id] = r.dato; return new Response(null, { status: 201 }); }
  return Response.json(Object.entries(base).map(([id, dato]) => ({ id, dato })));
};
await import(f);
assert.deepEqual(await (await srv(new Request('https://x'))).json(), { webhook: true, bot: null, canal: null, tipo: null, publica: false, falta: null });
const secreto = tg[0][1].secret_token; assert.match(secreto, /^[0-9a-f]{64}$/); tg.length = 0;
const mandar = async (u, s = secreto) => { tg.length = 0; const r = await srv(new Request('https://x', { method: 'POST', body: JSON.stringify(u), headers: { 'x-telegram-bot-api-secret-token': s } })); return r.status; };
const chat = { id: 77, type: 'private' }, toque = data => mandar({ callback_query: { id: 'q', data, message: { message_id: 3, chat } } });
assert.equal(await mandar({ message: { chat, text: 'x' } }, 'otro'), 403); assert.equal(tg.length, 0);
await mandar({ message: { message_id: 1, chat, text: '/start' } });
assert.equal(tg[0][1].reply_markup.inline_keyboard.flat().length, 6);
await toque('fr|g'); assert.equal(base['chat:77'], 'fr'); await toque('fr|m'); assert.deepEqual(tg.map(x => x[0]), ['answerCallbackQuery', 'editMessageText']); assert.equal(base['chat:77'], 'fr0');
await mandar({ message: { message_id: 4, chat, text: 'louer 2 pièces à Palermo' } }); assert(tg[0][1].text.includes('Palermo · 2 pièces'));
await toque('fr|x|3'); assert.equal(base['chat:77'], 'fr3');
await mandar({ message: { message_id: 5, chat, text: 'Chemises, M' } }); assert(tg[0][1].text.includes('Chemises · M'));
await toque('fr|m'); await toque('fr|f'); assert(tg[1][1].reply_markup.keyboard[0][0].request_location && tg[1][1].reply_markup.keyboard[1][0].request_contact);
await toque('fr|c|a|2|0|1|0|20261229|1'); assert.equal(tg[2][1].chat_id, '@canal'); assert.equal(base.canal.n, 1);
await toque('fr|c|a|2|0|1|0|20261229|1'); assert.equal(tg.length, 2, 'tope por persona');
assert.equal(await mandar({ raro: 1 }), 200); assert.equal(await mandar({ message: { chat: { id: -5, type: 'group' }, text: 'a' } }), 200); assert.equal(tg.length, 0);
// IA desde Telegram y desde la página
const voz = { message: { message_id: 9, chat: { id: 88, type: 'private' }, voice: { file_id: 'f', duration: 3, mime_type: 'audio/ogg' } } };
base['chat:88'] = 'es2'; gem = { oido: 'mesa para cuatro', idioma: 'es', respuesta: 'Va', accion: 'mostrar', industria: 2, dicho: ['a', 'b'], a: 1, b: 0, c: -1, d: -1, dia: '', hora: '' };
await mandar(voz); assert.deepEqual(tg.map(x => x[0]), ['sendChatAction', 'sendMessage', 'sendMessage']); assert(tg[1][1].text.includes('mesa para cuatro') && tg[2][1].text.includes('4 personas'));
assert.deepEqual(gemPidio.contents[0].parts.at(-1), { inlineData: { mimeType: 'audio/ogg', data: 'AQID' } });
turno = false; await mandar(voz); assert.equal(tg.at(-1)[1].text, globalThis.AIQBot.T.iaTope[0]); turno = true;
const web = async (d, origin = 'https://telegram.ai-q.fit') => { const r = await srv(new Request('https://x/functions/v1/demo-telegram/ia', { method: 'POST', body: JSON.stringify(d), headers: { origin } })); return [r.status, await r.json()]; };
assert.deepEqual(await web({ lang: 'es', ind: 2, tipo: 'texto', texto: '¿Hay lugar?' }), [200, gem]);
assert.equal((await web({ lang: 'es', tipo: 'texto', texto: 'x' }, 'https://otro'))[0], 403);
for (const d of [null, {}, { lang: 'es', tipo: 'texto' }, { lang: 'es', tipo: 'voz', mime: 'text/html', datos: 'x' }, { lang: 'zz', tipo: 'texto', texto: 'x' }]) assert.equal((await web(d))[0], 400);
gem = null; assert.deepEqual((await web({ lang: 'es', tipo: 'texto', texto: 'x' }))[1], { error: 'falla' });
console.log('ok · bot');
