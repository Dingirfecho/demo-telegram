# Demo interactiva · WhatsApp → Telegram · AI-Q

Cinco negocios ficticios (inmobiliaria, clínica, restaurante, tienda y gimnasio) atienden por Telegram: el bot muestra menús, toma visitas, turnos, reservas y pedidos, reconoce texto, audio, foto, ubicación y teléfono, y avisa en el canal del equipo. Seis idiomas.

**Abrir:** https://telegram.ai-q.fit/

- `?lang=es|en|pt|fr|el|hi` fija el idioma, `?paso=0..6` abre un paso, `?ind=0..4` elige la industria, `?auto=1` arranca el recorrido automático (cerca de 75 segundos).
- Teclas: `P` reproduce o detiene, `←` `→` cambian de paso.

## Archivos

- `assets/motor.js`: menús y respuestas del bot. Recibe un Update de la Bot API y devuelve las acciones. Es el mismo código en la página y en el bot real.
- `assets/textos.js`: textos de la página. `assets/app.js`, `assets/app.css`: interfaz.
- `assets/config.js`: usuario del bot y del canal reales. Vacíos, la página muestra solo el simulador.
- `bot/index.ts`: el bot real, como Edge Function de Supabase (`demo-telegram`). `bot/tabla.sql`: su única tabla.
- `bot/prueba.mjs`: `node bot/prueba.mjs` prueba la función contra un Telegram simulado.
- `prueba.mjs`: `node prueba.mjs` recorre todas las pantallas en los seis idiomas.

## Precios

Tarifas de lista de Meta para Argentina desde el 1/10/2026, consultadas el 27/12/2026: respuesta USD 0,026 después de 1.000 gratis por mes y número, marketing USD 0,0618. Reglas: https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing. Los montos salen de tres copias de la tarifa de Meta que coinciden. Si cambian, se corrigen en `assets/textos.js` y `assets/app.js`.

## Qué es de ejemplo

La empresa, las personas, las propiedades y los avisos al canal son ficticios. No se guardan mensajes, ni en la página ni en el bot: el bot recuerda solo el idioma, la industria y las opciones del pedido a medio hacer de cada chat (se ignoran a las 6 horas), y un tope de avisos.

## IA

Los audios, las fotos y el texto que los menús no resuelven solos van a Gemini (`gemini-3.5-flash-lite`, secreto `GEMINI_API_KEY`) por `POST /demo-telegram/ia` desde la página, y directo desde el bot. La IA transcribe, contesta y elige opciones; las pantallas y los precios salen siempre de `assets/motor.js` (`guiaIA`, `ESQUEMA_IA`, `conIA`). Topes por día: 40 mensajes por persona y 1.000 en total (`bot/tabla_uso.sql`).

## Poner en marcha el bot real

1. Crear el bot en @BotFather y un canal público, con el bot como administrador.
2. En los secretos de las Edge Functions de Supabase: `DEMO_TG_TOKEN` (el token) y `DEMO_TG_CANAL` (`@canal`).
3. La función publicada es una sola línea que importa `bot/index.ts` fijado a un commit. Publicarla sin verificación de JWT y abrir una vez su dirección en el navegador: registra el webhook y los comandos.
4. Completar `assets/config.js`.

`t.me/<bot>?start=es2` abre el bot en español y en la industria 2 (`IND` en `assets/motor.js`).
