/* Motor del bot: recibe un Update de la Bot API de Telegram y devuelve las acciones a ejecutar.
   Es el mismo código en la página (simulador) y en el nodo "Decidir la respuesta" del orquestador.
   Si se cambia acá, correr orquestador/armar.mjs y actualizar el nodo. */
const AIQBot = (() => {
  const LANGS = ['es', 'en', 'pt', 'fr', 'el', 'hi'];
  const NOMBRES = ['Español', 'English', 'Português', 'Français', 'Ελληνικά', 'हिन्दी'];
  const ZONAS = ['Palermo', 'Caballito', 'Belgrano', 'Villa Crespo'];
  const TOPES = { a: [500, 800, 1200], c: [90000, 150000, 250000] };
  const HORAS = ['10:00', '14:30', '18:00'];
  // Cada texto: [es, en, pt, fr, el, hi]
  const T = {
    idioma: ['👋 Elegí tu idioma · Choose your language', '👋 Elegí tu idioma · Choose your language', '👋 Elegí tu idioma · Choose your language', '👋 Elegí tu idioma · Choose your language', '👋 Elegí tu idioma · Choose your language', '👋 Elegí tu idioma · Choose your language'],
    menu: [
      '<b>Inmobiliaria Casa Sur</b> (demo)\n\nTocá una opción o escribime directamente, por ejemplo: <i>alquilar 2 ambientes en Palermo</i>.',
      '<b>Casa Sur Real Estate</b> (demo)\n\nTap an option or just write to me, for example: <i>rent 2 rooms in Palermo</i>.',
      '<b>Imobiliária Casa Sur</b> (demo)\n\nToque em uma opção ou escreva direto, por exemplo: <i>alugar 2 cômodos em Palermo</i>.',
      '<b>Agence Casa Sur</b> (démo)\n\nTouchez une option ou écrivez-moi, par exemple : <i>louer 2 pièces à Palermo</i>.',
      '<b>Μεσιτικό Casa Sur</b> (demo)\n\nΠάτησε μια επιλογή ή γράψε μου, για παράδειγμα: <i>ενοικίαση 2 δωμάτια Palermo</i>.',
      '<b>Casa Sur रियल एस्टेट</b> (डेमो)\n\nकोई विकल्प दबाएँ या सीधे लिखें, जैसे: <i>किराया 2 कमरे Palermo</i>.'],
    bBuscar: ['🔎 Buscar propiedad', '🔎 Find a home', '🔎 Buscar imóvel', '🔎 Chercher un bien', '🔎 Αναζήτηση ακινήτου', '🔎 घर खोजें'],
    bReq: ['📄 Requisitos', '📄 Requirements', '📄 Requisitos', '📄 Conditions', '📄 Δικαιολογητικά', '📄 ज़रूरी काग़ज़'],
    bFormas: ['💬 Formas de responder', '💬 Ways to reply', '💬 Formas de responder', '💬 Façons de répondre', '💬 Τρόποι απάντησης', '💬 जवाब देने के तरीके'],
    bPersona: ['👤 Hablar con alguien', '👤 Talk to a person', '👤 Falar com alguém', '👤 Parler à quelqu’un', '👤 Μίλα με άνθρωπο', '👤 किसी से बात करें'],
    bIdioma: ['🌐 Idioma', '🌐 Language', '🌐 Idioma', '🌐 Langue', '🌐 Γλώσσα', '🌐 भाषा'],
    bMenu: ['☰ Menú', '☰ Menu', '☰ Menu', '☰ Menu', '☰ Μενού', '☰ मेन्यू'],
    bAtras: ['← Atrás', '← Back', '← Voltar', '← Retour', '← Πίσω', '← वापस'],
    bVisita: ['📅 Coordinar visita', '📅 Book a visit', '📅 Agendar visita', '📅 Prendre rendez-vous', '📅 Κλείσε επίσκεψη', '📅 विज़िट तय करें'],
    op: ['¿Qué estás buscando?', 'What are you looking for?', 'O que você procura?', 'Que cherchez-vous ?', 'Τι ψάχνεις;', 'आप क्या ढूँढ रहे हैं?'],
    a: ['Alquilar', 'Rent', 'Alugar', 'Louer', 'Ενοικίαση', 'किराया'],
    c: ['Comprar', 'Buy', 'Comprar', 'Acheter', 'Αγορά', 'ख़रीदना'],
    amb: ['¿Cuántos ambientes?', 'How many rooms?', 'Quantos cômodos?', 'Combien de pièces ?', 'Πόσα δωμάτια;', 'कितने कमरे?'],
    zona: ['¿En qué barrio?', 'Which neighborhood?', 'Em qual bairro?', 'Dans quel quartier ?', 'Σε ποια γειτονιά;', 'किस इलाके में?'],
    tope: ['¿Hasta cuánto?', 'What is your top budget?', 'Até quanto?', 'Quel budget maximum ?', 'Μέχρι πόσο;', 'अधिकतम बजट?'],
    hasta: ['hasta', 'up to', 'até', 'jusqu’à', 'έως', 'अधिकतम'],
    ambs: ['amb.', 'rooms', 'cômodos', 'pièces', 'δωμ.', 'कमरे'],
    v0: ['Con balcón al frente', 'With a front balcony', 'Com varanda de frente', 'Avec balcon sur rue', 'Με μπροστινό μπαλκόνι', 'सामने बालकनी के साथ'],
    v1: ['A estrenar', 'Brand new', 'Novo, nunca habitado', 'Neuf', 'Νεόδμητο', 'बिल्कुल नया'],
    v2: ['Contrafrente, muy luminoso', 'Rear-facing, very bright', 'De fundos, muito iluminado', 'Sur cour, très lumineux', 'Εσωτερικό, πολύ φωτεινό', 'पीछे की ओर, खूब रोशनी'],
    dia: ['¿Qué día te queda bien?', 'Which day works for you?', 'Que dia fica bom?', 'Quel jour vous convient ?', 'Ποια μέρα σε βολεύει;', 'कौन सा दिन ठीक रहेगा?'],
    hora: ['¿A qué hora?', 'What time?', 'A que horas?', 'À quelle heure ?', 'Τι ώρα;', 'किस समय?'],
    listo: ['✅ <b>Visita pedida</b>', '✅ <b>Visit requested</b>', '✅ <b>Visita solicitada</b>', '✅ <b>Visite demandée</b>', '✅ <b>Η επίσκεψη ζητήθηκε</b>', '✅ <b>विज़िट का अनुरोध हो गया</b>'],
    listo2: ['El vendedor ya lo recibió en su canal.', 'The agent already got it in their channel.', 'O corretor já recebeu no canal dele.', 'L’agent l’a déjà reçu dans son canal.', 'Ο μεσίτης το έλαβε ήδη στο κανάλι του.', 'एजेंट को उसके चैनल में सूचना मिल चुकी है।'],
    req: [
      '📄 <b>Para alquilar</b>\n• DNI\n• Últimos 3 recibos de sueldo\n• Garantía propietaria o seguro de caución\n\n<i>Requisitos de ejemplo.</i>',
      '📄 <b>To rent</b>\n• Photo ID\n• Last 3 payslips\n• A guarantor or rental insurance\n\n<i>Sample requirements.</i>',
      '📄 <b>Para alugar</b>\n• Documento de identidade\n• Últimos 3 holerites\n• Fiador ou seguro-fiança\n\n<i>Requisitos de exemplo.</i>',
      '📄 <b>Pour louer</b>\n• Pièce d’identité\n• 3 derniers bulletins de salaire\n• Garant ou assurance loyer\n\n<i>Conditions d’exemple.</i>',
      '📄 <b>Για ενοικίαση</b>\n• Ταυτότητα\n• 3 τελευταίες αποδείξεις μισθοδοσίας\n• Εγγυητής ή ασφάλεια ενοικίου\n\n<i>Ενδεικτικά δικαιολογητικά.</i>',
      '📄 <b>किराये के लिए</b>\n• पहचान पत्र\n• पिछली 3 वेतन पर्चियाँ\n• गारंटर या किराया बीमा\n\n<i>केवल उदाहरण।</i>'],
    formas: [
      '💬 <b>Respondé como te salga</b>\n\nTocá un botón, escribí, grabá un audio, mandá una foto o usá los botones de abajo del teclado. Yo reconozco cada cosa.\n\n<i>Es una demo: no guardo lo que mandás.</i>',
      '💬 <b>Reply however you like</b>\n\nTap a button, type, record a voice note, send a photo or use the buttons below the keyboard. I recognize each one.\n\n<i>This is a demo: I don’t keep what you send.</i>',
      '💬 <b>Responda do seu jeito</b>\n\nToque em um botão, escreva, grave um áudio, mande uma foto ou use os botões do teclado. Eu reconheço cada coisa.\n\n<i>É uma demo: não guardo o que você manda.</i>',
      '💬 <b>Répondez comme vous voulez</b>\n\nTouchez un bouton, écrivez, enregistrez un vocal, envoyez une photo ou utilisez les boutons du clavier. Je reconnais tout.\n\n<i>C’est une démo : je ne conserve pas vos envois.</i>',
      '💬 <b>Απάντησε όπως θέλεις</b>\n\nΠάτησε κουμπί, γράψε, στείλε φωνητικό ή φωτογραφία, ή χρησιμοποίησε τα κουμπιά του πληκτρολογίου. Τα αναγνωρίζω όλα.\n\n<i>Είναι demo: δεν κρατάω ό,τι στέλνεις.</i>',
      '💬 <b>जैसे चाहें जवाब दें</b>\n\nबटन दबाएँ, लिखें, वॉइस नोट या फ़ोटो भेजें, या कीबोर्ड के नीचे वाले बटन इस्तेमाल करें। मैं सब पहचानता हूँ।\n\n<i>यह डेमो है: आपका भेजा कुछ भी मैं नहीं रखता।</i>'],
    kUbic: ['📍 Mandar mi ubicación', '📍 Send my location', '📍 Enviar minha localização', '📍 Envoyer ma position', '📍 Στείλε την τοποθεσία μου', '📍 मेरी लोकेशन भेजें'],
    kTel: ['📱 Mandar mi teléfono', '📱 Send my phone number', '📱 Enviar meu telefone', '📱 Envoyer mon numéro', '📱 Στείλε το τηλέφωνό μου', '📱 मेरा फ़ोन नंबर भेजें'],
    kCerrar: ['✖️ Cerrar', '✖️ Close', '✖️ Fechar', '✖️ Fermer', '✖️ Κλείσιμο', '✖️ बंद करें'],
    cerrado: ['Listo, cerré el teclado.', 'Done, keyboard closed.', 'Pronto, fechei o teclado.', 'C’est fait, clavier fermé.', 'Έγινε, έκλεισα το πληκτρολόγιο.', 'हो गया, कीबोर्ड बंद।'],
    rVoz: ['🎙 Me llegó tu audio de {n} s. En un proyecto real lo paso a texto y te contesto.', '🎙 I got your {n} s voice note. In a real project I turn it into text and answer you.', '🎙 Recebi seu áudio de {n} s. Em um projeto real, eu transformo em texto e respondo.', '🎙 J’ai reçu votre vocal de {n} s. Dans un vrai projet, je le transcris et je réponds.', '🎙 Έλαβα το φωνητικό σου ({n} δ.). Σε πραγματικό έργο το κάνω κείμενο και απαντώ.', '🎙 आपका {n} सेकंड का वॉइस नोट मिला। असली प्रोजेक्ट में मैं इसे टेक्स्ट बनाकर जवाब देता हूँ।'],
    rFoto: ['🖼 Me llegó tu foto. Sirve, por ejemplo, para mandar el DNI o un recibo.', '🖼 I got your photo. Useful, for example, to send an ID or a payslip.', '🖼 Recebi sua foto. Serve, por exemplo, para enviar um documento ou holerite.', '🖼 J’ai reçu votre photo. Pratique, par exemple, pour envoyer une pièce d’identité.', '🖼 Έλαβα τη φωτογραφία σου. Χρήσιμο, π.χ., για ταυτότητα ή απόδειξη.', '🖼 आपकी फ़ोटो मिली। जैसे पहचान पत्र या वेतन पर्ची भेजने के लिए काम की।'],
    rUbic: ['📍 Recibí tu ubicación. Con esto te muestro lo que hay cerca.', '📍 I got your location. With it I can show you what’s nearby.', '📍 Recebi sua localização. Com ela mostro o que há por perto.', '📍 J’ai reçu votre position. Je peux vous montrer ce qu’il y a autour.', '📍 Έλαβα την τοποθεσία σου. Έτσι σου δείχνω τι υπάρχει κοντά.', '📍 आपकी लोकेशन मिली। इससे मैं आस-पास के घर दिखा सकता हूँ।'],
    rTel: ['📱 Recibí tu teléfono con un toque, sin que lo escribas. No lo guardo.', '📱 I got your phone number in one tap, no typing. I don’t keep it.', '📱 Recebi seu telefone com um toque, sem digitar. Não guardo.', '📱 J’ai reçu votre numéro en un geste, sans le taper. Je ne le garde pas.', '📱 Έλαβα το τηλέφωνό σου με ένα πάτημα. Δεν το κρατάω.', '📱 एक टैप में आपका नंबर मिला, बिना टाइप किए। मैं इसे नहीं रखता।'],
    persona: ['👤 Listo, avisé en el canal del equipo. En un proyecto real te contesta una persona en este mismo chat.', '👤 Done, I alerted the team channel. In a real project a person answers you in this same chat.', '👤 Pronto, avisei no canal da equipe. Em um projeto real, uma pessoa responde neste mesmo chat.', '👤 C’est fait, j’ai prévenu le canal de l’équipe. Dans un vrai projet, quelqu’un vous répond ici même.', '👤 Έγινε, ειδοποίησα το κανάλι της ομάδας. Σε πραγματικό έργο σου απαντά άνθρωπος εδώ.', '👤 हो गया, टीम के चैनल को सूचना दे दी। असली प्रोजेक्ट में कोई व्यक्ति इसी चैट में जवाब देगा।'],
    nada: ['No te entendí. Probá con <i>comprar 3 ambientes en Belgrano</i> o usá el menú.', 'I didn’t get that. Try <i>buy 3 rooms in Belgrano</i> or use the menu.', 'Não entendi. Tente <i>comprar 3 cômodos em Belgrano</i> ou use o menu.', 'Je n’ai pas compris. Essayez <i>acheter 3 pièces à Belgrano</i> ou utilisez le menu.', 'Δεν κατάλαβα. Δοκίμασε <i>αγορά 3 δωμάτια Belgrano</i> ή το μενού.', 'समझ नहीं आया। <i>ख़रीदना 3 कमरे Belgrano</i> लिखें या मेन्यू इस्तेमाल करें।'],
    cVisita: ['🟢 <b>Nuevo lead · Bot</b>', '🟢 <b>New lead · Bot</b>', '🟢 <b>Novo lead · Bot</b>', '🟢 <b>Nouveau prospect · Bot</b>', '🟢 <b>Νέο lead · Bot</b>', '🟢 <b>नई लीड · Bot</b>'],
    cPersona: ['🟠 <b>Piden hablar con una persona</b>', '🟠 <b>Someone wants to talk to a person</b>', '🟠 <b>Pedem para falar com uma pessoa</b>', '🟠 <b>On demande à parler à quelqu’un</b>', '🟠 <b>Ζητούν να μιλήσουν με άνθρωπο</b>', '🟠 <b>कोई व्यक्ति से बात करना चाहता है</b>'],
    cNombre: ['Nombre', 'Name', 'Nome', 'Nom', 'Όνομα', 'नाम'],
    cTel: ['Tel', 'Phone', 'Tel', 'Tél', 'Τηλ', 'फ़ोन'],
    cBusca: ['Busca', 'Wants', 'Procura', 'Cherche', 'Ψάχνει', 'चाहिए'],
    cVis: ['Visita', 'Visit', 'Visita', 'Visite', 'Επίσκεψη', 'विज़िट'],
    ej: ['datos de ejemplo', 'sample data', 'dados de exemplo', 'données d’exemple', 'ενδεικτικά στοιχεία', 'उदाहरण डेटा'],
  };
  const t = (k, l) => T[k][LANGS.indexOf(l)];
  const plata = n => 'USD ' + String(n).replace(/\B(?=(\d{3})+$)/g, '.');
  const LOC = { es: 'es-AR', en: 'en-GB', pt: 'pt-BR', fr: 'fr-FR', el: 'el-GR', hi: 'hi-IN' };
  const aDia = s => new Date(Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8), 12));
  const verDia = (s, l) => new Intl.DateTimeFormat(LOC[l], { weekday: 'short', day: 'numeric', month: 'numeric', timeZone: 'UTC' }).format(aDia(s));
  // Los tres próximos días hábiles, en hora de Buenos Aires (UTC-3)
  function dias(ahora) {
    const d = new Date(ahora - 3 * 3600e3), r = [];
    while (r.length < 3) { d.setUTCDate(d.getUTCDate() + 1); if (d.getUTCDay() % 6) r.push(d.toISOString().slice(0, 10).replace(/-/g, '')); }
    return r;
  }
  const busca = (l, op, am, z, p) => `${t(op, l)} · ${am === '4' ? '4+' : am} ${t('ambs', l)} · ${ZONAS[z]} · ${t('hasta', l)} ${plata(TOPES[op][p])}`;
  function ficha(op, am, z, p, i) {
    const precio = Math.round(TOPES[op][p] * [0.95, 0.88, 0.8][i] / (op === 'a' ? 10 : 1000)) * (op === 'a' ? 10 : 1000);
    return { precio, m2: 18 + 17 * am + [4, 0, 9][i] };
  }
  const MENU = l => [[[t('bBuscar', l), l + '|b']], [[t('bReq', l), l + '|q'], [t('bPersona', l), l + '|h']], [[t('bFormas', l), l + '|f']], [[t('bIdioma', l), l + '|i']]];
  const IDIOMAS = () => [0, 2, 4].map(i => [i, i + 1].map(j => [NOMBRES[j], LANGS[j] + '|m']));

  // Pantalla de menú para un callback_data. Devuelve {texto, filas, canal?} o null si no es válido.
  function pantalla(data, ahora) {
    const [l, s, op, am, z, p, x, d, h] = String(data).split('|');
    if (!LANGS.includes(l)) return null;
    const men = [t('bMenu', l), l + '|m'], atras = q => [t('bAtras', l), l + '|' + q];
    if (s === 'm') return { texto: t('menu', l), filas: MENU(l) };
    if (s === 'i') return { texto: t('idioma', l), filas: IDIOMAS() };
    if (s === 'q') return { texto: t('req', l), filas: [[[t('bBuscar', l), l + '|b|a'], men]] };
    if (s === 'h') return { texto: t('persona', l), filas: [[men]], canal: `${t('cPersona', l)}\n${t('cNombre', l)}: Laura Gómez\n${t('cTel', l)}: +54 11 5555-1234\n<i>${t('ej', l)}</i>` };
    if (s === 'b' && !op) return { texto: t('op', l), filas: [['a', 'c'].map(o => [t(o, l), `${l}|b|${o}`]), [men]] };
    if (!TOPES[op]) return null;
    if (s === 'b' && !am) return { texto: t('amb', l), filas: [[1, 2, 3, 4].map(n => [n === 4 ? '4+' : '' + n, `${l}|b|${op}|${n}`]), [atras('b')]] };
    if (!/^[1-4]$/.test(am)) return null;
    if (s === 'b' && !z) return { texto: t('zona', l), filas: [[0, 1], [2, 3]].map(f => f.map(i => [ZONAS[i], `${l}|b|${op}|${am}|${i}`])).concat([[atras('b|' + op)]]) };
    if (!/^[0-3]$/.test(z)) return null;
    if (s === 'b') return { texto: t('tope', l), filas: [TOPES[op].map((v, i) => [plata(v), `${l}|r|${op}|${am}|${z}|${i}|0`]), [atras(`b|${op}|${am}`)]] };
    if (!/^[0-2]$/.test(p) || !/^[0-2]$/.test(x)) return null;
    const base = `${op}|${am}|${z}|${p}`, i = +x, f = ficha(op, +am, +z, +p, i);
    const casa = `<b>${ZONAS[z]} · ${am === '4' ? '4+' : am} ${t('ambs', l)}</b>\n${t('v' + i, l)} · ${f.m2} m²\n<b>${plata(f.precio)}</b>`;
    if (s === 'r') return { texto: `🏠 ${casa}\n\n<i>${busca(l, op, am, z, p)}</i>`, filas: [
      [['◀️', `${l}|r|${base}|${(i + 2) % 3}`], [`${i + 1}/3`, l + '|n'], ['▶️', `${l}|r|${base}|${(i + 1) % 3}`]],
      [[t('bVisita', l), `${l}|v|${base}|${i}`]], [atras(`b|${op}|${am}|${z}`), men]] };
    if (s === 'v' && !d) return { texto: `${casa}\n\n${t('dia', l)}`, filas: [dias(ahora).map(k => [verDia(k, l), `${l}|v|${base}|${i}|${k}`]), [atras(`r|${base}|${i}`)]] };
    if (!/^20\d{6}$/.test(d)) return null;
    if (s === 'v') return { texto: `${casa}\n${verDia(d, l)}\n\n${t('hora', l)}`, filas: [HORAS.map((hh, k) => [hh, `${l}|c|${base}|${i}|${d}|${k}`]), [atras(`v|${base}|${i}`)]] };
    if (s === 'c' && HORAS[h]) return {
      texto: `${t('listo', l)}\n${casa}\n📅 ${verDia(d, l)}, ${HORAS[h]}\n\n${t('listo2', l)}`, filas: [[men]],
      canal: `${t('cVisita', l)}\n${t('cNombre', l)}: Laura Gómez\n${t('cTel', l)}: +54 11 5555-1234\n${t('cBusca', l)}: ${busca(l, op, am, z, p)}\n${t('cVis', l)}: ${verDia(d, l)}, ${HORAS[h]}\n<i>${t('ej', l)}</i>` };
    return null;
  }

  // Lo que se escribe a mano: "alquilar 2 ambientes en Palermo"
  function entender(txt, l) {
    const s = txt.toLowerCase(), hay = r => r.test(s);
    const compra = hay(/compr|\bbuy|purchas|achet|αγορ|ख़?खरीद|ख़रीद/), alquila = hay(/alquil|\brent|alug|louer|location|ενοικ|किराय/);
    const z = ZONAS.findIndex(n => s.includes(n.toLowerCase())), n = (s.match(/(?:^|\s)([1-9])(?!\d)/) || [])[1];
    if (!compra && !alquila && z < 0 && !n) return null;
    const op = compra ? 'c' : 'a';
    if (z < 0) return n ? `${l}|b|${op}|${Math.min(4, n)}` : `${l}|b|${op}`;
    return `${l}|r|${op}|${n ? Math.min(4, n) : 2}|${z}|1|0`;
  }

  // Tope de avisos al canal, para que nadie lo llene: 1 cada 20 s por chat y 200 por día.
  function dejaAvisar(mem, chat, ahora) {
    const dia = new Date(ahora).toISOString().slice(0, 10);
    if (!mem.canal || mem.canal.dia !== dia) mem.canal = { dia, n: 0, ult: {} };
    if (mem.canal.n >= 200 || ahora - (mem.canal.ult[chat] || 0) < 20000) return false;
    mem.canal.n++; mem.canal.ult[chat] = ahora; return true;
  }

  /* mem se conserva entre mensajes: guarda solo el idioma de cada chat y el tope diario. */
  function responder(u, mem, ahora = Date.now()) {
    mem.lang = mem.lang || {};
    const out = [], cb = u.callback_query, m = cb ? cb.message : u.message;
    if (!m || !m.chat || m.chat.type !== 'private') return out;
    const chat = m.chat.id;
    const avisar = p => { if (p.canal && dejaAvisar(mem, chat, ahora)) out.push({ accion: 'canal', texto: p.canal }); };
    if (cb) {
      out.push({ accion: 'aviso', id: cb.id });
      const [l, s] = String(cb.data || '').split('|');
      if (!LANGS.includes(l)) return out;
      if (Object.keys(mem.lang).length > 5000) mem.lang = {};
      mem.lang[chat] = l;
      if (s === 'f') { out.push({ accion: 'teclado', chat, texto: t('formas', l), teclas: [[[t('kUbic', l), 'ubicacion']], [[t('kTel', l), 'telefono']], [[t('kCerrar', l), '']]] }); return out; }
      const p = pantalla(cb.data, ahora);
      if (p) { out.push({ accion: 'editar', chat, mensaje: m.message_id, texto: p.texto, filas: p.filas }); avisar(p); }
      return out;
    }
    const l = mem.lang[chat], enviar = (texto, filas) => out.push({ accion: 'enviar', chat, texto, filas });
    const orden = (m.text || '').split(/[\s@]/)[0].toLowerCase();
    if (!l || orden === '/start') { enviar(t('idioma', 'es'), IDIOMAS()); return out; }
    const men = [[[t('bMenu', l), l + '|m']]];
    if (orden === '/menu' || orden === '/help') enviar(t('menu', l), MENU(l));
    else if (m.voice || m.audio) enviar(t('rVoz', l).replace('{n}', (m.voice || m.audio).duration), men);
    else if (m.photo) enviar(t('rFoto', l), men);
    else if (m.location) enviar(t('rUbic', l), men);
    else if (m.contact) enviar(t('rTel', l), men);
    else if (m.text && T.kCerrar.includes(m.text)) { out.push({ accion: 'quitar', chat, texto: t('cerrado', l) }); enviar(t('menu', l), MENU(l)); }
    else { const p = m.text && pantalla(entender(m.text, l), ahora); p ? enviar(p.texto, p.filas) : enviar(t('nada', l), men); }
    return out;
  }
  return { responder, pantalla, entender, LANGS, NOMBRES, T };
})();
if (typeof module !== 'undefined') module.exports = AIQBot;
