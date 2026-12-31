// Bot real de la demo. Los menús salen del mismo motor que usa la página, fijado a un commit.
import "https://raw.githubusercontent.com/Dingirfecho/demo-telegram/f9f25b544d4b21f1536a9b0c00e933316245c3ff/assets/motor.js";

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
  const r = await fetch(`${base}?id=in.("chat:${chat}",canal)&select=id,dato`, { headers: llave });
  if (!r.ok) throw new Error("leer " + r.status);
  const f = Object.fromEntries((await r.json()).map((x) => [x.id, x.dato]));
  const g = /^([a-z]{2})(\d?)$/.exec(f["chat:" + chat] ?? ""); // "es" o "es2": idioma e industria
  return { lang: g ? { [chat]: g[1] } : {}, ind: g?.[2] ? { [chat]: +g[2] } : {}, canal: f.canal };
}
async function guardar(filas) {
  const r = await fetch(base, { method: "POST", headers: { ...llave, prefer: "resolution=merge-duplicates" }, body: JSON.stringify(filas.map((f) => ({ ...f, visto_en: new Date().toISOString() }))) });
  if (!r.ok) console.error("guardar", r.status);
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
    const mem = await leer(chat), ver = () => mem.lang[chat] && mem.lang[chat] + (mem.ind[chat] ?? ""), antes = ver(), n = mem.canal?.n, dia = mem.canal?.dia;
    for (const a of Bot.responder(u, mem)) await hacer(a);
    const filas = [];
    if (ver() && ver() !== antes) filas.push({ id: "chat:" + chat, dato: ver() });
    if (mem.canal && (mem.canal.n !== n || mem.canal.dia !== dia)) filas.push({ id: "canal", dato: mem.canal });
    if (filas.length) await guardar(filas);
  } catch (e) { console.error(String(e)); }
  return new Response("ok"); // siempre 200: si no, Telegram repite el aviso
});
