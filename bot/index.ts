// Bot real de la demo. Los menús salen del mismo motor que usa la página, fijado a un commit.
import "https://raw.githubusercontent.com/Dingirfecho/demo-telegram/3147579542b8c89c6e594f55e911da490a125788/assets/motor.js";

const env = (k) => Deno.env.get(k) ?? "";
const TOKEN = env("DEMO_TG_TOKEN"), CANAL = env("DEMO_TG_CANAL");
const API = `${env("DEMO_TG_API") || "https://api.telegram.org"}/bot${TOKEN}/`;
const Bot = globalThis.AIQBot;

const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const clave = async () => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("webhook:" + TOKEN)));

async function tg(metodo, cuerpo) {
  const r = await fetch(API + metodo, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(cuerpo) });
  const j = await r.json().catch(() => ({}));
  if (!j.ok && !/not modified/.test(j.description ?? "")) console.error(metodo, r.status, j.description);
  return j;
}

const base = env("SUPABASE_URL") + "/rest/v1/demo_telegram";
const llave = { apikey: env("SUPABASE_SERVICE_ROLE_KEY"), authorization: "Bearer " + env("SUPABASE_SERVICE_ROLE_KEY"), "content-type": "application/json" };
async function leer(chat) {
  const r = await fetch(`${base}?id=in.("chat:${chat}","pedido:${chat}",canal)&select=id,dato`, { headers: llave });
  if (!r.ok) throw new Error("leer " + r.status);
  const f = Object.fromEntries((await r.json()).map((x) => [x.id, x.dato]));
  const g = /^([a-z]{2})(\d?)$/.exec(f["chat:" + chat] ?? ""); // "es" o "es2": idioma e industria
  const p = f["pedido:" + chat]; // lo que ya eligió del pedido a medio hacer
  return { ped: p?.t ? { [chat]: p } : {}, lang: g ? { [chat]: g[1] } : {}, ind: g?.[2] ? { [chat]: +g[2] } : {}, canal: f.canal };
}
async function guardar(filas) {
  const r = await fetch(base, { method: "POST", headers: { ...llave, prefer: "resolution=merge-duplicates" }, body: JSON.stringify(filas.map((f) => ({ ...f, visto_en: new Date().toISOString() }))) });
  if (!r.ok) console.error("guardar", r.status);
}

// ---------- IA (Gemini): recibe texto, audio o foto y devuelve lo que pide ESQUEMA_IA. No se guarda nada. ----------
const MODELO = "gemini-3.5-flash-lite", TOPE_PERSONA = 40, TOPE_TOTAL = 1000; // mensajes con IA por día
async function turno(quien) {
  const dia = new Date().toISOString().slice(0, 10);
  const h = hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${dia}:${TOKEN}:${quien}`))).slice(0, 32);
  const r = await fetch(env("SUPABASE_URL") + "/rest/v1/rpc/demo_telegram_turno", { method: "POST", headers: llave, body: JSON.stringify({ p_quien: h, p_tope: TOPE_PERSONA, p_total: TOPE_TOTAL }) });
  if (!r.ok) throw new Error("turno " + r.status);
  return await r.json() === true;
}
async function ia(quien, { lang, ind, tipo, texto, mime, datos, antes, ped }) {
  try {
    if (!env("GEMINI_API_KEY")) return { error: "falla" };
    if (!await turno(quien)) return { error: "tope" };
    const parts = [];
    if (antes?.length) parts.push({ text: "Charla hasta ahora:\n" + antes.map((m) => `${m.yo ? "Cliente" : "Bot"}: ${m.texto}`).join("\n") });
    parts.push({ text: Bot.avisoIA(lang, tipo, texto, ped) });
    if (datos) parts.push({ inlineData: { mimeType: mime, data: datos } });
    const pedir = () => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODELO}:generateContent`, {
      method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": env("GEMINI_API_KEY") }, signal: AbortSignal.timeout(20000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: Bot.guiaIA(lang, ind, Date.now()) }] }, contents: [{ role: "user", parts }],
        generationConfig: { maxOutputTokens: 3000, thinkingConfig: { thinkingLevel: "low" }, responseMimeType: "application/json", responseJsonSchema: Bot.ESQUEMA_IA },
      }),
    });
    let r = await pedir();
    for (const ms of [600, 1500, 3000]) { // Google a veces contesta 503 por exceso de demanda: se reintenta
      if (r.status < 500) break;
      await r.body?.cancel(); await new Promise((ok) => setTimeout(ok, ms)); r = await pedir();
    }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { console.error("gemini", r.status, j.error?.message?.slice(0, 300)); return { error: r.status === 429 ? "tope" : "falla" }; }
    const c = j.candidates?.[0], x = (c?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? "").join("");
    if (c?.finishReason !== "STOP") { console.error("gemini fin", c?.finishReason ?? j.promptFeedback?.blockReason); return { error: "falla" }; }
    return JSON.parse(x);
  } catch (e) { console.error("ia", String(e).slice(0, 200)); return { error: "falla" }; }
}

// La página de la demo: POST /demo-telegram/ia
const ORIGEN = "https://telegram.ai-q.fit";
const CORS = { "access-control-allow-origin": ORIGEN, "access-control-allow-headers": "content-type", "access-control-allow-methods": "POST, OPTIONS", vary: "origin" };
const TIPOS = { voz: /^audio\/(webm|ogg|m4a|mpeg|wav|aac)$/, foto: /^image\/jpeg$/ };
async function web(req) {
  const fin = (d, status = 200) => Response.json(d, { status, headers: CORS });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST" || req.headers.get("origin") !== ORIGEN) return fin({ error: "falla" }, 403);
  const x = await req.text();
  if (x.length > 4e6) return fin({ error: "falla" }, 413);
  let d; try { d = JSON.parse(x); } catch { return fin({ error: "falla" }, 400); }
  const ind = Number.isInteger(d?.ind) && d.ind >= 0 && d.ind <= 4 ? d.ind : undefined, texto = typeof d?.texto === "string" ? d.texto.slice(0, 600) : "";
  const media = TIPOS[d?.tipo];
  if (!Bot.LANGS.includes(d?.lang) || (media ? !media.test(d.mime) || typeof d.datos !== "string" || !d.datos : d?.tipo !== "texto" || !texto.trim())) return fin({ error: "falla" }, 400);
  const antes = (Array.isArray(d.antes) ? d.antes : []).slice(-6).map((m) => ({ yo: !!m?.yo, texto: String(m?.texto ?? "").slice(0, 400) }));
  const e = d.ped, ped = Number.isInteger(e?.k) && e.k >= 0 && e.k <= 4 ? { k: e.k } : undefined;
  if (ped) {
    for (const x of ["a", "b", "c", "d"]) if (Number.isInteger(e[x]) && e[x] >= 0 && e[x] <= 3) ped[x] = e[x];
    if (/^20\d{6}$/.test(e.dia)) ped.dia = e.dia;
    if (/^\d\d[:-]\d\d(:\d\d)?$/.test(e.hora)) ped.hora = e.hora;
  }
  const quien = "web:" + (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
  return fin(await ia(quien, { lang: d.lang, ind, tipo: d.tipo, texto, antes, ped, ...(media && { mime: d.mime, datos: d.datos }) }));
}

// En Telegram: baja el audio o la foto, le pregunta a la IA y contesta
async function conArchivo(m) {
  const f = m.voice ?? m.audio ?? m.photo?.filter((p) => (p.file_size ?? 0) < 2e6).at(-1);
  if (!f) return {};
  if ((f.duration ?? 0) > 120 || (f.file_size ?? 0) > 3e6) throw new Error("archivo grande");
  const g = await tg("getFile", { file_id: f.file_id });
  const r = await fetch(`${env("DEMO_TG_API") || "https://api.telegram.org"}/file/bot${TOKEN}/${g.result.file_path}`);
  if (!r.ok) throw new Error("archivo " + r.status);
  const b = new Uint8Array(await r.arrayBuffer()); let s = "";
  for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
  return { mime: m.photo ? "image/jpeg" : (f.mime_type ?? "audio/ogg").replace("mp4", "m4a").replace("x-m4a", "m4a"), datos: btoa(s) };
}
async function pensar(a, u, mem) {
  await tg("sendChatAction", { chat_id: a.chat, action: "typing" });
  let r; try { r = await ia("tg:" + a.chat, { ...a, ...await conArchivo(u.message) }); } catch (e) { console.error(String(e).replaceAll(TOKEN, "***")); r = { error: "falla" }; }
  for (const x of Bot.conIA(a, r, mem)) await hacer(x);
}

const html = { parse_mode: "HTML", link_preview_options: { is_disabled: true } };
const botones = (filas) => ({ inline_keyboard: (filas ?? []).map((f) => f.map(([text, callback_data]) => ({ text, callback_data }))) });
const teclado = (teclas) => ({
  resize_keyboard: true,
  keyboard: teclas.map((f) => f.map(([text, k]) => ({ text, ...(k === "ubicacion" && { request_location: true }), ...(k === "telefono" && { request_contact: true }) }))),
});
function hacer(a) {
  if (a.accion === "aviso") return tg("answerCallbackQuery", { callback_query_id: a.id });
  if (a.accion === "editar") return tg("editMessageText", { chat_id: a.chat, message_id: a.mensaje, text: a.texto, reply_markup: botones(a.filas), ...html });
  if (a.accion === "canal") return CANAL ? tg("sendMessage", { chat_id: CANAL, text: a.texto, ...html }) : null;
  const reply_markup = a.accion === "teclado" ? teclado(a.teclas) : a.accion === "quitar" ? { remove_keyboard: true } : botones(a.filas);
  return tg("sendMessage", { chat_id: a.chat, text: a.texto, reply_markup, ...html });
}

const COMANDOS = {
  "": ["Menu", "Choose language"], es: ["Menú", "Elegir idioma"], pt: ["Menu", "Escolher idioma"],
  fr: ["Menu", "Choisir la langue"], el: ["Μενού", "Επιλογή γλώσσας"], hi: ["मेन्यू", "भाषा चुनें"],
};

Deno.serve(async (req) => {
  if (!TOKEN) return new Response("Falta DEMO_TG_TOKEN", { status: 503 });
  if (new URL(req.url).pathname.endsWith("/ia")) return web(req);
  const secreto = await clave();
  if (req.method === "GET") { // registra el webhook; repetirlo no cambia nada
    const url = `${env("SUPABASE_URL")}/functions/v1/demo-telegram`;
    const w = await tg("setWebhook", { url, secret_token: secreto, allowed_updates: ["message", "callback_query"] });
    for (const [l, [m, i]] of Object.entries(COMANDOS)) {
      await tg("setMyCommands", { commands: [{ command: "menu", description: m }, { command: "start", description: i }], ...(l && { language_code: l }) });
    }
    // Lo que se lee al abrir el bot, antes de tocar Iniciar
    for (const [i, d] of Bot.PRESENTA.entries()) {
      const cual = Bot.LANGS[i] === "en" ? {} : { language_code: Bot.LANGS[i] };
      await tg("setMyDescription", { description: d, ...cual });
      await tg("setMyShortDescription", { short_description: d.split(". ")[0].split("। ")[0].slice(0, 90) + " · telegram.ai-q.fit", ...cual });
    }
    const yo = (await tg("getMe", {})).result, c = CANAL ? await tg("getChat", { chat_id: CANAL }) : {};
    if (c.result && !c.result.description) await tg("setChatDescription", { chat_id: CANAL, description: "Canal de la demo de AI-Q: acá caen los avisos que recibiría el equipo de un negocio cuando un cliente usa el bot. Datos inventados. · Demo alerts, made-up data. telegram.ai-q.fit" });
    const m = c.ok && yo ? (await tg("getChatMember", { chat_id: CANAL, user_id: yo.id })).result : null;
    return Response.json({ webhook: w.ok === true, bot: yo?.username ?? null, canal: c.result?.username ?? null, tipo: c.result?.type ?? null,
      publica: m?.status === "administrator" && m.can_post_messages === true, falta: !CANAL ? "DEMO_TG_CANAL" : c.ok ? null : c.description ?? "canal" });
  }
  if (req.headers.get("x-telegram-bot-api-secret-token") !== secreto) return new Response("no", { status: 403 });
  try {
    const u = await req.json(), chat = (u.callback_query?.message ?? u.message)?.chat?.id;
    if (!Number.isInteger(chat)) return new Response("ok");
    const mem = await leer(chat), ver = () => mem.lang[chat] && mem.lang[chat] + (mem.ind[chat] ?? ""), antes = ver(), ped = () => JSON.stringify(mem.ped?.[chat] ?? {}), pedAntes = ped(), n = mem.canal?.n, dia = mem.canal?.dia;
    for (const a of Bot.responder(u, mem)) await (a.accion === "ia" ? pensar(a, u, mem) : hacer(a));
    const filas = [];
    if (ver() && ver() !== antes) filas.push({ id: "chat:" + chat, dato: ver() });
    if (ped() !== pedAntes) filas.push({ id: "pedido:" + chat, dato: mem.ped?.[chat] ?? {} });
    if (mem.canal && (mem.canal.n !== n || mem.canal.dia !== dia)) filas.push({ id: "canal", dato: mem.canal });
    if (filas.length) await guardar(filas);
  } catch (e) { console.error(String(e)); }
  return new Response("ok"); // siempre 200: si no, Telegram repite el aviso
});
