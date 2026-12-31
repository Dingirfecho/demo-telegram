/* Motor del bot: recibe un Update de la Bot API de Telegram y devuelve las acciones a ejecutar.
   Es el mismo código en la página (simulador) y en el bot real (bot/index.ts lo importa por commit).
   Si se cambia acá, hay que actualizar el commit en bot/index.ts y volver a publicar la función. */
const AIQBot = (() => {
  const LANGS = ['es', 'en', 'pt', 'fr', 'el', 'hi'];
  const NOMBRES = ['Español', 'English', 'Português', 'Français', 'Ελληνικά', 'हिन्दी'];
  const ZONAS = ['Palermo', 'Caballito', 'Belgrano', 'Villa Crespo'];
  const TOPES = { a: [500, 800, 1200], c: [90000, 150000, 250000] };
  const HORAS = ['10:00', '14:30', '18:00'];
  // Industrias. La 0 (inmobiliaria) usa las pantallas propias de más abajo; las demás comparten un mismo recorrido:
  // pregunta a, pregunta b, tres opciones con precio, día, hora y confirmación. Cada texto: [es, en, pt, fr, el, hi]
  const x6 = s => Array(6).fill(s);
  const IND = [
    { e: '🏠', av: 'CS', nom: ['Inmobiliaria Casa Sur', 'Casa Sur Real Estate', 'Imobiliária Casa Sur', 'Agence Casa Sur', 'Μεσιτικό Casa Sur', 'Casa Sur रियल एस्टेट'],
      rub: ['Inmobiliaria', 'Real estate', 'Imobiliária', 'Immobilier', 'Μεσιτικό γραφείο', 'रियल एस्टेट'],
      que: ['Muestra propiedades y agenda visitas.', 'Shows homes and books visits.', 'Mostra imóveis e agenda visitas.', 'Montre des biens et fixe des visites.', 'Δείχνει ακίνητα και κλείνει επισκέψεις.', 'घर दिखाता है और विज़िट तय करता है।'] },
    { e: '🩺', av: 'CN', nom: ['Clínica Norte', 'Norte Clinic', 'Clínica Norte', 'Clinique Norte', 'Κλινική Norte', 'Norte क्लिनिक'],
      rub: ['Salud', 'Health', 'Saúde', 'Santé', 'Υγεία', 'स्वास्थ्य'],
      que: ['Da turnos según la especialidad y la cobertura.', 'Books appointments by specialty and coverage.', 'Marca consultas por especialidade e convênio.', 'Donne des rendez-vous selon la spécialité et la couverture.', 'Κλείνει ραντεβού ανά ειδικότητα και ασφάλιση.', 'विशेषज्ञता और बीमा के हिसाब से अपॉइंटमेंट देता है।'],
      acc: ['📅 Pedir turno', '📅 Book an appointment', '📅 Marcar consulta', '📅 Prendre rendez-vous', '📅 Κλείσε ραντεβού', '📅 अपॉइंटमेंट लें'],
      qa: ['¿Qué especialidad necesitás?', 'Which specialty do you need?', 'De qual especialidade você precisa?', 'Quelle spécialité vous faut-il ?', 'Ποια ειδικότητα χρειάζεσαι;', 'कौन सी विशेषज्ञता चाहिए?'],
      a: [['Odontología', 'Dentistry', 'Odontologia', 'Dentaire', 'Οδοντιατρική', 'दंत चिकित्सा'], ['Pediatría', 'Pediatrics', 'Pediatria', 'Pédiatrie', 'Παιδιατρική', 'बाल रोग'], ['Dermatología', 'Dermatology', 'Dermatologia', 'Dermatologie', 'Δερματολογία', 'त्वचा रोग'], ['Cardiología', 'Cardiology', 'Cardiologia', 'Cardiologie', 'Καρδιολογία', 'हृदय रोग']],
      qb: ['¿Cómo te atendés?', 'How are you covered?', 'Como é o atendimento?', 'Quelle est votre couverture ?', 'Τι ασφάλιση έχεις;', 'आपका कवरेज क्या है?'],
      b: [['Obra social', 'Public plan', 'Plano público', 'Régime public', 'Δημόσια', 'सरकारी बीमा'], ['Prepaga', 'Private plan', 'Convênio', 'Mutuelle', 'Ιδιωτική', 'निजी बीमा'], ['Particular', 'Self-pay', 'Particular', 'Sans couverture', 'Χωρίς ασφάλιση', 'स्वयं भुगतान']],
      c: [x6('Dra. Ana Ruiz'), x6('Dr. Pablo Sosa'), x6('Dra. Inés Vega')], p: (a, b, i) => b === 2 ? [40, 35, 45][i] : 0,
      h: ['09:00', '11:30', '16:00'], fin: ['📅 Elegir día', '📅 Pick a day', '📅 Escolher dia', '📅 Choisir le jour', '📅 Διάλεξε μέρα', '📅 दिन चुनें'],
      ok: ['Turno pedido', 'Appointment requested', 'Consulta solicitada', 'Rendez-vous demandé', 'Το ραντεβού ζητήθηκε', 'अपॉइंटमेंट का अनुरोध हो गया'],
      inf: ['📄 Qué llevar', '📄 What to bring', '📄 O que levar', '📄 Quoi apporter', '📄 Τι να φέρεις', '📄 क्या लाएँ'],
      info: ['📄 <b>Para el turno</b>\n• DNI\n• Credencial de tu cobertura\n• Estudios anteriores, si tenés', '📄 <b>For your appointment</b>\n• Photo ID\n• Your coverage card\n• Earlier test results, if any', '📄 <b>Para a consulta</b>\n• Documento de identidade\n• Carteirinha do convênio\n• Exames anteriores, se tiver', '📄 <b>Pour le rendez-vous</b>\n• Pièce d’identité\n• Carte de couverture\n• Examens précédents, si vous en avez', '📄 <b>Για το ραντεβού</b>\n• Ταυτότητα\n• Κάρτα ασφάλισης\n• Παλιότερες εξετάσεις, αν έχεις', '📄 <b>अपॉइंटमेंट के लिए</b>\n• पहचान पत्र\n• बीमा कार्ड\n• पुरानी जाँच रिपोर्ट, अगर हों'] },
    { e: '🍽', av: 'LB', nom: ['Restaurante La Brasa', 'La Brasa Restaurant', 'Restaurante La Brasa', 'Restaurant La Brasa', 'Εστιατόριο La Brasa', 'La Brasa रेस्तराँ'],
      rub: ['Gastronomía', 'Restaurants', 'Gastronomia', 'Restauration', 'Εστίαση', 'रेस्तराँ'],
      que: ['Toma reservas y muestra los menús.', 'Takes bookings and shows the menus.', 'Faz reservas e mostra os menus.', 'Prend les réservations et montre les menus.', 'Παίρνει κρατήσεις και δείχνει τα μενού.', 'बुकिंग लेता है और मेन्यू दिखाता है।'],
      acc: ['🍽 Reservar mesa', '🍽 Book a table', '🍽 Reservar mesa', '🍽 Réserver une table', '🍽 Κράτηση τραπεζιού', '🍽 टेबल बुक करें'],
      qa: ['¿Cuántos van a ser?', 'How many people?', 'Quantas pessoas?', 'Combien serez-vous ?', 'Πόσα άτομα;', 'कितने लोग होंगे?'],
      a: [2, 4, 6, 8].map(n => [`${n} personas`, `${n} people`, `${n} pessoas`, `${n} personnes`, `${n} άτομα`, `${n} लोग`]),
      qb: ['¿Dónde prefieren sentarse?', 'Where would you like to sit?', 'Onde preferem sentar?', 'Où préférez-vous vous asseoir ?', 'Πού προτιμάτε να καθίσετε;', 'कहाँ बैठना पसंद करेंगे?'],
      b: [['Salón', 'Indoors', 'Salão', 'Salle', 'Μέσα', 'अंदर'], ['Patio', 'Patio', 'Pátio', 'Patio', 'Αυλή', 'आँगन'], ['Barra', 'Bar', 'Balcão', 'Comptoir', 'Μπαρ', 'बार']],
      c: [['Menú parrilla', 'Grill menu', 'Menu churrasco', 'Menu grillades', 'Μενού σχάρας', 'ग्रिल मेन्यू'], ['Menú vegetariano', 'Vegetarian menu', 'Menu vegetariano', 'Menu végétarien', 'Χορτοφαγικό μενού', 'शाकाहारी मेन्यू'], ['A la carta', 'À la carte', 'À la carte', 'À la carte', 'À la carte', 'अपनी पसंद से']], p: (a, b, i) => [28, 22, 0][i],
      h: ['12:30', '20:30', '22:00'], fin: ['📅 Elegir día', '📅 Pick a day', '📅 Escolher dia', '📅 Choisir le jour', '📅 Διάλεξε μέρα', '📅 दिन चुनें'],
      ok: ['Reserva pedida', 'Booking requested', 'Reserva solicitada', 'Réservation demandée', 'Η κράτηση ζητήθηκε', 'बुकिंग का अनुरोध हो गया'],
      inf: ['📄 Horarios', '📄 Opening hours', '📄 Horários', '📄 Horaires', '📄 Ωράριο', '📄 समय'],
      info: ['📄 <b>Horarios</b>\n• Almuerzo: 12 a 15.30\n• Cena: 20 a 0\n• Hay opciones sin gluten', '📄 <b>Opening hours</b>\n• Lunch: 12:00 to 15:30\n• Dinner: 20:00 to midnight\n• Gluten-free options available', '📄 <b>Horários</b>\n• Almoço: 12h às 15h30\n• Jantar: 20h à meia-noite\n• Há opções sem glúten', '📄 <b>Horaires</b>\n• Déjeuner : 12 h à 15 h 30\n• Dîner : 20 h à minuit\n• Options sans gluten', '📄 <b>Ωράριο</b>\n• Μεσημέρι: 12:00 έως 15:30\n• Βράδυ: 20:00 έως 00:00\n• Υπάρχουν επιλογές χωρίς γλουτένη', '📄 <b>समय</b>\n• दोपहर: 12:00 से 15:30\n• रात: 20:00 से 00:00\n• ग्लूटेन-मुक्त विकल्प उपलब्ध'] },
    { e: '👕', av: 'TL', nom: ['Tienda Lino', 'Lino Store', 'Loja Lino', 'Boutique Lino', 'Κατάστημα Lino', 'Lino स्टोर'],
      rub: ['Comercio', 'Retail', 'Comércio', 'Commerce', 'Εμπόριο', 'दुकान'],
      que: ['Muestra el catálogo y toma pedidos con entrega.', 'Shows the catalog and takes delivery orders.', 'Mostra o catálogo e recebe pedidos com entrega.', 'Montre le catalogue et prend des commandes livrées.', 'Δείχνει τον κατάλογο και παίρνει παραγγελίες.', 'कैटलॉग दिखाता है और डिलीवरी के ऑर्डर लेता है।'],
      acc: ['🛍 Ver catálogo', '🛍 See the catalog', '🛍 Ver catálogo', '🛍 Voir le catalogue', '🛍 Δες τον κατάλογο', '🛍 कैटलॉग देखें'],
      qa: ['¿Qué estás buscando?', 'What are you looking for?', 'O que você procura?', 'Que cherchez-vous ?', 'Τι ψάχνεις;', 'आप क्या ढूँढ रहे हैं?'],
      a: [['Remeras', 'T-shirts', 'Camisetas', 'T-shirts', 'Μπλουζάκια', 'टी-शर्ट'], ['Camisas', 'Shirts', 'Camisas', 'Chemises', 'Πουκάμισα', 'शर्ट'], ['Pantalones', 'Trousers', 'Calças', 'Pantalons', 'Παντελόνια', 'पैंट'], ['Abrigos', 'Coats', 'Casacos', 'Manteaux', 'Παλτά', 'कोट']],
      qb: ['¿Qué talle?', 'Which size?', 'Qual tamanho?', 'Quelle taille ?', 'Τι μέγεθος;', 'कौन सा साइज़?'], b: [x6('S'), x6('M'), x6('L')],
      c: [['Algodón, color crudo', 'Cotton, natural', 'Algodão, cor crua', 'Coton, écru', 'Βαμβάκι, εκρού', 'सूती, प्राकृतिक रंग'], ['Lino, azul', 'Linen, blue', 'Linho, azul', 'Lin, bleu', 'Λινό, μπλε', 'लिनन, नीला'], ['Algodón, negro', 'Cotton, black', 'Algodão, preto', 'Coton, noir', 'Βαμβάκι, μαύρο', 'सूती, काला']], p: (a, b, i) => [18, 35, 42, 90][a] + [0, 8, 2][i],
      h: ['10-13', '14-18', '18-21'], fin: ['🛒 Pedir con entrega', '🛒 Order with delivery', '🛒 Pedir com entrega', '🛒 Commander avec livraison', '🛒 Παραγγελία με παράδοση', '🛒 डिलीवरी के साथ ऑर्डर'],
      ok: ['Pedido recibido', 'Order received', 'Pedido recebido', 'Commande reçue', 'Η παραγγελία ελήφθη', 'ऑर्डर मिल गया'],
      inf: ['📄 Envíos y cambios', '📄 Shipping and returns', '📄 Envios e trocas', '📄 Livraison et échanges', '📄 Αποστολές και αλλαγές', '📄 डिलीवरी और बदलाव'],
      info: ['📄 <b>Envíos y cambios</b>\n• Entrega en 24 a 48 horas\n• Retiro gratis en el local\n• Cambios dentro de los 30 días', '📄 <b>Shipping and returns</b>\n• Delivery in 24 to 48 hours\n• Free store pickup\n• Exchanges within 30 days', '📄 <b>Envios e trocas</b>\n• Entrega em 24 a 48 horas\n• Retirada grátis na loja\n• Trocas em até 30 dias', '📄 <b>Livraison et échanges</b>\n• Livraison en 24 à 48 heures\n• Retrait gratuit en boutique\n• Échanges sous 30 jours', '📄 <b>Αποστολές και αλλαγές</b>\n• Παράδοση σε 24 έως 48 ώρες\n• Δωρεάν παραλαβή από το κατάστημα\n• Αλλαγές εντός 30 ημερών', '📄 <b>डिलीवरी और बदलाव</b>\n• 24 से 48 घंटे में डिलीवरी\n• दुकान से मुफ़्त पिकअप\n• 30 दिन के भीतर बदलाव'] },
    { e: '🥊', av: 'CF', nom: ['Club Fuerza', 'Fuerza Club', 'Clube Fuerza', 'Club Fuerza', 'Fuerza Club', 'Fuerza क्लब'],
      rub: ['Gimnasio', 'Gym', 'Academia', 'Salle de sport', 'Γυμναστήριο', 'जिम'],
      que: ['Reserva clases de prueba y muestra los planes.', 'Books trial classes and shows the plans.', 'Marca aulas experimentais e mostra os planos.', 'Réserve des cours d’essai et montre les formules.', 'Κλείνει δοκιμαστικά μαθήματα και δείχνει τα πακέτα.', 'ट्रायल क्लास बुक करता है और प्लान दिखाता है।'],
      acc: ['🥊 Ver clases', '🥊 See classes', '🥊 Ver aulas', '🥊 Voir les cours', '🥊 Δες τα μαθήματα', '🥊 क्लास देखें'],
      qa: ['¿Qué te gustaría entrenar?', 'What would you like to train?', 'O que você quer treinar?', 'Que voulez-vous pratiquer ?', 'Τι θέλεις να κάνεις;', 'आप क्या सीखना चाहेंगे?'],
      a: [['Funcional', 'Functional', 'Funcional', 'Fonctionnel', 'Λειτουργική', 'फंक्शनल'], ['Yoga', 'Yoga', 'Yoga', 'Yoga', 'Γιόγκα', 'योग'], ['Boxeo', 'Boxing', 'Boxe', 'Boxe', 'Πυγμαχία', 'बॉक्सिंग'], ['Natación', 'Swimming', 'Natação', 'Natation', 'Κολύμβηση', 'तैराकी']],
      qb: ['¿Qué nivel tenés?', 'What is your level?', 'Qual é o seu nível?', 'Quel est votre niveau ?', 'Τι επίπεδο έχεις;', 'आपका स्तर क्या है?'],
      b: [['Inicial', 'Beginner', 'Iniciante', 'Débutant', 'Αρχικό', 'शुरुआती'], ['Medio', 'Intermediate', 'Médio', 'Moyen', 'Μεσαίο', 'मध्यम'], ['Avanzado', 'Advanced', 'Avançado', 'Avancé', 'Προχωρημένο', 'उन्नत']],
      c: [['Clase de prueba', 'Trial class', 'Aula experimental', 'Cours d’essai', 'Δοκιμαστικό μάθημα', 'ट्रायल क्लास'], ['2 veces por semana', 'Twice a week', '2 vezes por semana', '2 fois par semaine', '2 φορές την εβδομάδα', 'हफ़्ते में 2 बार'], ['Pase libre', 'Unlimited pass', 'Passe livre', 'Accès illimité', 'Απεριόριστο', 'असीमित पास']], p: (a, b, i) => [0, 30, 45][i] + (i && a === 3 ? 10 : 0),
      h: ['08:00', '13:00', '19:00'], fin: ['📅 Elegir día', '📅 Pick a day', '📅 Escolher dia', '📅 Choisir le jour', '📅 Διάλεξε μέρα', '📅 दिन चुनें'],
      ok: ['Clase pedida', 'Class requested', 'Aula solicitada', 'Cours demandé', 'Το μάθημα ζητήθηκε', 'क्लास का अनुरोध हो गया'],
      inf: ['📄 Qué llevar', '📄 What to bring', '📄 O que levar', '📄 Quoi apporter', '📄 Τι να φέρεις', '📄 क्या लाएँ'],
      info: ['📄 <b>Para tu primera clase</b>\n• Ropa cómoda\n• Botella de agua\n• Toalla', '📄 <b>For your first class</b>\n• Comfortable clothes\n• Water bottle\n• Towel', '📄 <b>Para a primeira aula</b>\n• Roupa confortável\n• Garrafa de água\n• Toalha', '📄 <b>Pour votre premier cours</b>\n• Tenue confortable\n• Bouteille d’eau\n• Serviette', '📄 <b>Για το πρώτο σου μάθημα</b>\n• Άνετα ρούχα\n• Μπουκάλι νερό\n• Πετσέτα', '📄 <b>पहली क्लास के लिए</b>\n• आरामदायक कपड़े\n• पानी की बोतल\n• तौलिया'] },
  ];
  // Descripción del bot en Telegram: es lo que se lee antes de tocar Iniciar
  const PRESENTA = [
    'Bot de demostración de AI-Q. Elegís una industria y lo usás como si fueras el cliente: menús, reservas, pedidos, audios y fotos. El aviso que recibiría el negocio aparece en el canal de la demo, con datos inventados.\n\nNegocios ficticios. No guardo tus mensajes.',
    'Demo bot by AI-Q. Pick an industry and use it as if you were the customer: menus, bookings, orders, voice notes and photos. The alert the business would get shows up in the demo channel, with made-up data.\n\nFictional businesses. I don’t keep your messages.',
    'Bot de demonstração da AI-Q. Escolha um setor e use como se fosse o cliente: menus, reservas, pedidos, áudios e fotos. O aviso que o negócio receberia aparece no canal da demo, com dados inventados.\n\nNegócios fictícios. Não guardo suas mensagens.',
    'Bot de démonstration d’AI-Q. Choisissez un secteur et utilisez-le comme un client : menus, réservations, commandes, vocaux et photos. L’alerte que recevrait l’entreprise s’affiche dans le canal de la démo, avec des données inventées.\n\nEntreprises fictives. Je ne garde pas vos messages.',
    'Demo bot της AI-Q. Διάλεξε κλάδο και χρησιμοποίησέ το σαν πελάτης: μενού, κρατήσεις, παραγγελίες, φωνητικά και φωτογραφίες. Η ειδοποίηση που θα έπαιρνε η επιχείρηση φαίνεται στο κανάλι του demo, με φανταστικά στοιχεία.\n\nΦανταστικές επιχειρήσεις. Δεν κρατάω τα μηνύματά σου.',
    'AI-Q का डेमो बॉट। कोई उद्योग चुनें और ग्राहक की तरह इस्तेमाल करें: मेन्यू, बुकिंग, ऑर्डर, वॉइस नोट और फ़ोटो। व्यवसाय को मिलने वाली सूचना डेमो चैनल में दिखती है, काल्पनिक डेटा के साथ।\n\nव्यवसाय काल्पनिक हैं। मैं आपके संदेश नहीं रखता।'];
  // Cada texto: [es, en, pt, fr, el, hi]
  const T = {
    elige: ['¿Qué negocio querés probar? Hacé de cuenta que sos el cliente.', 'Which business do you want to try? Pretend you are the customer.', 'Qual negócio você quer testar? Faça de conta que é o cliente.', 'Quelle entreprise voulez-vous essayer ? Faites comme si vous étiez le client.', 'Ποια επιχείρηση θέλεις να δοκιμάσεις; Κάνε πως είσαι ο πελάτης.', 'कौन सा व्यवसाय आज़माना चाहेंगे? मान लें कि आप ग्राहक हैं।'],
    guia: ['Tocá una opción o escribime directamente, por ejemplo:', 'Tap an option or just write to me, for example:', 'Toque em uma opção ou escreva direto, por exemplo:', 'Touchez une option ou écrivez-moi, par exemple :', 'Πάτησε μια επιλογή ή γράψε μου, για παράδειγμα:', 'कोई विकल्प दबाएँ या सीधे लिखें, जैसे:'],
    bInd: ['🏢 Otra industria', '🏢 Another industry', '🏢 Outro setor', '🏢 Autre secteur', '🏢 Άλλος κλάδος', '🏢 दूसरा उद्योग'],
    gratis: ['Sin cargo', 'No charge', 'Sem custo', 'Sans frais', 'Χωρίς χρέωση', 'कोई शुल्क नहीं'],
    cFecha: ['Fecha', 'Date', 'Data', 'Date', 'Ημερομηνία', 'तारीख़'],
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
    listo2: ['El equipo ya lo recibió en su canal.', 'The team already got it in their channel.', 'A equipe já recebeu no canal dela.', 'L’équipe l’a déjà reçu dans son canal.', 'Η ομάδα το έλαβε ήδη στο κανάλι της.', 'टीम को उसके चैनल में सूचना मिल चुकी है।'],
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
    rUbic: ['📍 Recibí tu ubicación. Con esto te muestro lo que hay cerca.', '📍 I got your location. With it I can show you what’s nearby.', '📍 Recebi sua localização. Com ela mostro o que há por perto.', '📍 J’ai reçu votre position. Je peux vous montrer ce qu’il y a autour.', '📍 Έλαβα την τοποθεσία σου. Έτσι σου δείχνω τι υπάρχει κοντά.', '📍 आपकी लोकेशन मिली। इससे मैं दिखा सकता हूँ कि आस-पास क्या है।'],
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
  const MENU = l => [[[t('bBuscar', l), l + '|b']], [[t('bReq', l), l + '|q'], [t('bPersona', l), l + '|h']], [[t('bFormas', l), l + '|f']], [[t('bInd', l), l + '|g'], [t('bIdioma', l), l + '|i']]];
  const IDIOMAS = () => [0, 2, 4].map(i => [i, i + 1].map(j => [NOMBRES[j], LANGS[j] + '|g']));
  const inicio = (l, k) => k === undefined ? l + '|g' : k ? `${l}|x|${k}` : l + '|m';   // el menú que corresponde a la industria elegida
  const avisoCanal = (titulo, l, k, filas) => [titulo, `${IND[k].e} ${IND[k].nom[LANGS.indexOf(l)]}`, `${t('cNombre', l)}: Laura Gómez`, `${t('cTel', l)}: +54 11 5555-1234`, ...filas, `<i>${t('ej', l)} · telegram.ai-q.fit</i>`].join('\n');

  // Industrias 1 en adelante
  function comun(data, ahora) {
    const [l, s, k, a, b, i, d, h] = data.split('|'), n = LANGS.indexOf(l), I = IND[k], P = `${l}|`;
    if (!/^[1-9]$/.test(k) || !I) return null;
    const men = [t('bMenu', l), inicio(l, +k)], atras = q => [t('bAtras', l), P + q];
    if (s === 'x') return { texto: `${I.e} <b>${I.nom[n]}</b> (demo)\n${I.que[n]}\n\n${t('guia', l)} <i>${I.a[1][n]}, ${I.b[1][n]}</i>.`,
      filas: [[[I.acc[n], `${P}y|${k}`]], [[I.inf[n], `${P}p|${k}`], [t('bPersona', l), `${P}h|${k}`]], [[t('bFormas', l), l + '|f']], [[t('bInd', l), l + '|g'], [t('bIdioma', l), l + '|i']]] };
    if (s === 'p') return { texto: I.info[n] + `\n\n<i>${t('ej', l)}</i>`, filas: [[[I.acc[n], `${P}y|${k}`]], [men]] };
    if (s === 'y' && !a) return { texto: I.qa[n], filas: [[0, 1], [2, 3]].map(f => f.map(j => [I.a[j][n], `${P}y|${k}|${j}`])).concat([[men]]) };
    if (!/^[0-3]$/.test(a)) return null;
    if (s === 'y') return { texto: I.qb[n], filas: [I.b.map((v, j) => [v[n], `${P}z|${k}|${a}|${j}|0`]), [atras('y|' + k)]] };
    if (!/^[0-2]$/.test(b) || !/^[0-2]$/.test(i)) return null;
    const base = `${k}|${a}|${b}`, pr = I.p(+a, +b, +i), pide = `${I.a[a][n]} · ${I.b[b][n]}`;
    const ficha = `<b>${I.c[i][n]}</b>\n${pide}` + (pr ? `\n<b>${plata(pr)}</b>` : +k === 2 ? '' : `\n<b>${t('gratis', l)}</b>`);
    if (s === 'z') return { texto: `${I.e} ${ficha}`, filas: [
      [['◀️', `${P}z|${base}|${(+i + 2) % 3}`], [`${+i + 1}/3`, l + '|n'], ['▶️', `${P}z|${base}|${(+i + 1) % 3}`]], [[I.fin[n], `${P}d|${base}|${i}`]], [atras(`y|${k}|${a}`), men]] };
    if (s === 'd' && !d) return { texto: `${ficha}\n\n${t('dia', l)}`, filas: [dias(ahora).map(x => [verDia(x, l), `${P}d|${base}|${i}|${x}`]), [atras(`z|${base}|${i}`)]] };
    if (!/^20\d{6}$/.test(d)) return null;
    if (s === 'd') return { texto: `${ficha}\n${verDia(d, l)}\n\n${t('hora', l)}`, filas: [I.h.map((x, j) => [x, `${P}e|${base}|${i}|${d}|${j}`]), [atras(`d|${base}|${i}`)]] };
    if (s === 'e' && /^[0-2]$/.test(h)) { const cuando = `${verDia(d, l)}, ${I.h[h]}`; return {
      texto: `✅ <b>${I.ok[n]}</b>\n${ficha}\n📅 ${cuando}\n\n${t('listo2', l)}`, filas: [[men]],
      canal: avisoCanal(`🟢 <b>${I.ok[n]} · Bot</b>`, l, k, [`${t('cBusca', l)}: ${pide} · ${I.c[i][n]}`, `${t('cFecha', l)}: ${cuando}`]) }; }
    return null;
  }

  // Pantalla de menú para un callback_data. Devuelve {texto, filas, canal?} o null si no es válido.
  function pantalla(data, ahora) {
    const [l, s, op, am, z, p, x, d, h] = String(data).split('|');
    if (!LANGS.includes(l)) return null;
    const men = [t('bMenu', l), l + '|m'], atras = q => [t('bAtras', l), l + '|' + q];
    if ('xyzdep'.includes(s) && s) return comun(String(data), ahora);
    if (s === 'g') return { texto: `👋 ${PRESENTA[LANGS.indexOf(l)]}\n\n<b>${t('elige', l)}</b>`, filas: IND.map((I, k) => [[`${I.e} ${I.rub[LANGS.indexOf(l)]}`, inicio(l, k)]]).concat([[[t('bIdioma', l), l + '|i']]]) };
    if (s === 'm') return { texto: t('menu', l), filas: MENU(l) };
    if (s === 'i') return { texto: t('idioma', l), filas: IDIOMAS() };
    if (s === 'q') return { texto: t('req', l), filas: [[[t('bBuscar', l), l + '|b|a'], men]] };
    if (s === 'h') { const k = /^[0-4]$/.test(op) ? +op : 0; return { texto: t('persona', l), filas: [[[t('bMenu', l), inicio(l, k)]]], canal: avisoCanal(t('cPersona', l), l, k, []) }; }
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
      canal: avisoCanal(t('cVisita', l), l, 0, [`${t('cBusca', l)}: ${busca(l, op, am, z, p)}`, `${t('cVis', l)}: ${verDia(d, l)}, ${HORAS[h]}`]) };
    return null;
  }

  // Lo que se escribe a mano: "alquilar 2 ambientes en Palermo", "Camisas, M"
  const limpio = x => ' ' + x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[.,;:!?¿¡·]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  function entenderComun(txt, l, k) {
    const s = limpio(txt), n = LANGS.indexOf(l), en = op => op.findIndex(v => s.includes(limpio(v[n])));
    for (const j of k ? [k] : [1, 2, 3, 4]) {
      const a = en(IND[j].a); if (a < 0) continue;
      const b = en(IND[j].b); return b < 0 ? `${l}|y|${j}|${a}` : `${l}|z|${j}|${a}|${b}|0`;
    }
    return null;
  }
  function entender(txt, l, k) {
    if (k) return entenderComun(txt, l, k);
    if (k === undefined) { const c = entenderComun(txt, l); if (c) return c; }
    const s = txt.toLowerCase(), hay = r => r.test(s);
    const compra = hay(/compr|\bbuy|purchas|achet|αγορ|ख़?खरीद|ख़रीद/), alquila = hay(/alquil|\brent|alug|louer|location|ενοικ|किराय/);
    const z = ZONAS.findIndex(n => s.includes(n.toLowerCase())), n = (s.match(/(?:^|\s)([1-9])(?!\d)/) || [])[1];
    if (!compra && !alquila && z < 0 && !n) return null;
    const op = compra ? 'c' : 'a';
    if (z < 0) return n ? `${l}|b|${op}|${Math.min(4, n)}` : `${l}|b|${op}`;
    return `${l}|r|${op}|${n ? Math.min(4, n) : 2}|${z}|1|0`;
  }

  const noEntendi = (l, k) => t('nada', l).replace(/<i>.*?<\/i>/, `<i>${IND[k].a[2][LANGS.indexOf(l)]}, ${IND[k].b[0][LANGS.indexOf(l)]}</i>`);

  // Tope de avisos al canal, para que nadie lo llene: 1 cada 20 s por chat y 200 por día.
  function dejaAvisar(mem, chat, ahora) {
    const dia = new Date(ahora).toISOString().slice(0, 10);
    if (!mem.canal || mem.canal.dia !== dia) mem.canal = { dia, n: 0, ult: {} };
    if (mem.canal.n >= 200 || ahora - (mem.canal.ult[chat] || 0) < 20000) return false;
    mem.canal.n++; mem.canal.ult[chat] = ahora; return true;
  }

  /* mem se conserva entre mensajes: guarda solo el idioma y la industria de cada chat, y el tope diario. */
  function responder(u, mem, ahora = Date.now()) {
    mem.lang = mem.lang || {}; mem.ind = mem.ind || {};
    const out = [], cb = u.callback_query, m = cb ? cb.message : u.message;
    if (!m || !m.chat || m.chat.type !== 'private') return out;
    const chat = m.chat.id;
    const avisar = p => { if (p.canal && dejaAvisar(mem, chat, ahora)) out.push({ accion: 'canal', texto: p.canal }); };
    if (cb) {
      out.push({ accion: 'aviso', id: cb.id });
      const [l, s] = String(cb.data || '').split('|');
      if (!LANGS.includes(l)) return out;
      if (Object.keys(mem.lang).length > 5000) { mem.lang = {}; mem.ind = {}; }
      mem.lang[chat] = l;
      const k = String(cb.data).split('|')[2];
      if (s === 'g') delete mem.ind[chat];
      else if ('mbrvcq'.includes(s)) mem.ind[chat] = 0;
      else if ('xyzdeph'.includes(s) && /^[0-4]$/.test(k)) mem.ind[chat] = +k;
      if (s === 'f') { out.push({ accion: 'teclado', chat, texto: t('formas', l), teclas: [[[t('kUbic', l), 'ubicacion']], [[t('kTel', l), 'telefono']], [[t('kCerrar', l), '']]] }); return out; }
      const p = pantalla(cb.data, ahora);
      if (p) { out.push({ accion: 'editar', chat, mensaje: m.message_id, texto: p.texto, filas: p.filas }); avisar(p); }
      return out;
    }
    // t.me/<bot>?start=es2 abre el bot ya en ese idioma y esa industria
    const pre = /^\/start ([a-z]{2})(\d)$/.exec(m.text || '');
    if (pre && LANGS.includes(pre[1]) && IND[pre[2]]) {
      mem.lang[chat] = pre[1]; mem.ind[chat] = +pre[2];
      const p = pantalla(inicio(pre[1], +pre[2]), ahora);
      out.push({ accion: 'enviar', chat, texto: `👋 ${PRESENTA[LANGS.indexOf(pre[1])]}` }, { accion: 'enviar', chat, texto: p.texto, filas: p.filas });
      return out;
    }
    const l = mem.lang[chat], ind = mem.ind[chat], enviar = (texto, filas) => out.push({ accion: 'enviar', chat, texto, filas });
    const orden = (m.text || '').split(/[\s@]/)[0].toLowerCase();
    if (!l || orden === '/start') { enviar(t('idioma', 'es'), IDIOMAS()); return out; }
    const men = [[[t('bMenu', l), inicio(l, ind)]]], verMenu = () => { const p = pantalla(inicio(l, ind), ahora); enviar(p.texto, p.filas); };
    if (orden === '/menu' || orden === '/help') verMenu();
    else if (m.voice || m.audio) enviar(t('rVoz', l).replace('{n}', (m.voice || m.audio).duration), men);
    else if (m.photo) enviar(t('rFoto', l), men);
    else if (m.location) enviar(t('rUbic', l), men);
    else if (m.contact) enviar(t('rTel', l), men);
    else if (m.text && T.kCerrar.includes(m.text)) { out.push({ accion: 'quitar', chat, texto: t('cerrado', l) }); verMenu(); }
    else { const p = m.text && pantalla(entender(m.text, l, ind), ahora); p ? enviar(p.texto, p.filas) : enviar(ind ? noEntendi(l, ind) : t('nada', l), men); }
    return out;
  }
  return { responder, pantalla, entender, inicio, LANGS, NOMBRES, T, IND, PRESENTA };
})();
globalThis.AIQBot = AIQBot;
