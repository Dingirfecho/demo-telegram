# Demo interactiva · WhatsApp → Telegram · AI-Q

Una inmobiliaria ficticia (Casa Sur) atiende por Telegram: el anuncio de Meta avisa al canal del equipo, el bot muestra propiedades, agenda visitas y reconoce botones, texto, audio, foto, ubicación y teléfono. Seis idiomas.

- `?lang=es|en|pt|fr|el|hi` fija el idioma, `?paso=0..5` abre un paso, `?auto=1` arranca el recorrido automático (cerca de 70 segundos).
- Teclas: `P` reproduce o detiene, `←` `→` cambian de paso.

## Archivos

- `assets/motor.js`: menús y respuestas del bot. Recibe un Update de la Bot API y devuelve las acciones. Es el mismo código en la página y en n8n.
- `assets/textos.js`: textos de la página. `assets/app.js`, `assets/app.css`: interfaz.
- `assets/config.js`: usuario del bot y del canal reales. Vacíos, la página muestra solo el simulador.
- `orquestador/armar.mjs`: genera el flujo de n8n con el motor adentro (`node orquestador/armar.mjs @canal > flujo.ts`).
- `prueba.mjs`: `node prueba.mjs` recorre todas las pantallas en los seis idiomas.

## Precios

Tarifas de lista de Meta para Argentina desde el 1/10/2026, consultadas el 27/12/2026: respuesta USD 0,026 después de 1.000 gratis por mes y número, marketing USD 0,0618. Reglas: https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing. Los montos salen de tres copias de la tarifa de Meta que coinciden. Si cambian, se corrigen en `assets/textos.js` y `assets/app.js`.

## Qué es de ejemplo

La empresa, las personas, las propiedades y los avisos al canal son ficticios. En la página nada de lo que se escribe sale del navegador. El bot real no guarda los mensajes: recuerda solo el idioma de cada chat y un tope de avisos.
