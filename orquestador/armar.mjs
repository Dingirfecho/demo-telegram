// node orquestador/armar.mjs > flujo.ts · mete assets/motor.js en el flujo de n8n (Workflow SDK)
import { readFileSync } from 'fs';
const canal = process.argv[2] || '';
const motor = readFileSync(new URL('../assets/motor.js', import.meta.url), 'utf8');
const js = motor + `
// ---- pegamento con n8n ----
const CANAL = ${JSON.stringify(canal)};  // @usuario del canal de avisos. Vacío: no avisa.
const mem = $getWorkflowStaticData('global');
const filas = (f, campo) => ({ rows: (f || []).map(r => ({ row: { buttons: r.map(([text, x]) => ({ text, additionalFields: campo(x) })) } })) });
const salida = [];
for (const it of $input.all()) {
  for (const a of AIQBot.responder(it.json, mem)) {
    if (a.accion === 'canal') { if (!CANAL) continue; a.chat = CANAL; }
    if (a.filas) a.botones = filas(a.filas, d => ({ callback_data: d }));
    if (a.teclas) a.botones = filas(a.teclas, k => k === 'ubicacion' ? { request_location: true } : k === 'telefono' ? { request_contact: true } : {});
    salida.push({ json: a });
  }
}
return salida;
`;
const RUTAS = [['aviso', 'Cerrar el toque'], ['editar', 'Cambiar el menú'], ['quitar', 'Sacar el teclado'], ['enviar', 'Contestar'], ['teclado', 'Mostrar el teclado'], ['canal', 'Avisar en el canal']];
const cred = "credentials: { telegramApi: newCredential('Telegram Demo AI-Q') }";
const extra = "additionalFields: { parse_mode: 'HTML', appendAttribution: false, disable_web_page_preview: true }";
const env = "resource: 'message', operation: 'sendMessage', chatId: expr('{{ $json.chat }}'), text: expr('{{ $json.texto }}')";
const par = {
  aviso: "resource: 'callback', operation: 'answerQuery', queryId: expr('{{ $json.id }}'), additionalFields: {}",
  editar: "resource: 'message', operation: 'editMessageText', messageType: 'message', chatId: expr('{{ $json.chat }}'), messageId: expr('{{ $json.mensaje }}'), text: expr('{{ $json.texto }}'), replyMarkup: 'inlineKeyboard', inlineKeyboard: expr('{{ $json.botones }}'), additionalFields: { parse_mode: 'HTML', disable_web_page_preview: true }",
  quitar: `${env}, replyMarkup: 'replyKeyboardRemove', replyKeyboardRemove: { remove_keyboard: true }, ${extra}`,
  enviar: `${env}, replyMarkup: 'inlineKeyboard', inlineKeyboard: expr('{{ $json.botones }}'), ${extra}`,
  teclado: `${env}, replyMarkup: 'replyKeyboard', replyKeyboard: expr('{{ $json.botones }}'), replyKeyboardOptions: { resize_keyboard: true }, ${extra}`,
  canal: `${env}, replyMarkup: 'none', ${extra}`,
};
console.log(`import { workflow, node, trigger, sticky, newCredential, switchCase, expr } from '@n8n/workflow-sdk';
const llega = trigger({ type: 'n8n-nodes-base.telegramTrigger', version: 1.5, config: { name: 'Llega un mensaje o un toque', parameters: { updates: ['message', 'callback_query'], additionalFields: { download: false } }, ${cred} } });
const decidir = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Decidir la respuesta', parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: ${JSON.stringify(js)} } } });
const rutas = switchCase({ version: 3.2, config: { name: 'Qué hay que hacer', parameters: { mode: 'rules', rules: { values: [${RUTAS.map(([k]) => `{ outputKey: '${k}', renameOutput: true, conditions: { combinator: 'and', options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 2 }, conditions: [{ leftValue: expr('{{ $json.accion }}'), rightValue: '${k}', operator: { type: 'string', operation: 'equals' } }] } }`).join(', ')}] }, options: {} } } });
${RUTAS.map(([k, n]) => `const ${k} = node({ type: 'n8n-nodes-base.telegram', version: 1.2, config: { name: '${n}', onError: 'continueRegularOutput', parameters: { ${par[k]} }, ${cred} } });`).join('\n')}
const nota = sticky('## Demo AI-Q: bot de Telegram\\nEl nodo **Decidir la respuesta** tiene el mismo motor que la página de la demo (repo demo-telegram, assets/motor.js). Los avisos al canal llevan siempre datos de ejemplo.\\n\\nNo se guardan las ejecuciones, así que lo que manda la gente no queda en n8n.', [], { width: 460, height: 200, position: [-40, -300] });
export default workflow('demo-telegram-aiq', 'AI-Q · Demo de Telegram', { settings: { timezone: 'America/Argentina/Buenos_Aires', saveDataSuccessExecution: 'none', saveDataErrorExecution: 'none', saveManualExecutions: false } })
  .add(llega).to(decidir).to(rutas${RUTAS.map(([k], i) => `.onCase(${i}, ${k})`).join('')})
  .add(nota);`);
