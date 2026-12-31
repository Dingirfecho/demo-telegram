// node bot/prueba.mjs · corre bot/index.ts contra un Telegram y una base simulados
import { readFileSync, writeFileSync, mkdtempSync } from 'fs'; import { tmpdir } from 'os'; import { join } from 'path'; import assert from 'assert';
import '../assets/motor.js';
const f = join(mkdtempSync(join(tmpdir(), 'bot-')), 'index.mjs');
writeFileSync(f, readFileSync(new URL('./index.ts', import.meta.url), 'utf8').replace(/^import .*$/m, ''));
const ENV = { DEMO_TG_TOKEN: '1:abc', DEMO_TG_CANAL: '@canal', SUPABASE_URL: 'https://base', SUPABASE_SERVICE_ROLE_KEY: 'k' }, base = {}, tg = [];
let srv; globalThis.Deno = { env: { get: k => ENV[k] }, serve: h => srv = h };
globalThis.fetch = async (url, o = {}) => {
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
console.log('ok · bot');
