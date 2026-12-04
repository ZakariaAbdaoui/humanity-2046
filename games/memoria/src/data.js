// ─────────────────────────────────────────────────────────────
//  MUSEUM CONTENT — edit texts here.
//  Each artwork: [date, title, short text, image file, more, fact]
//  Images live in /public/art/ (replace them with your Blender renders).
// ─────────────────────────────────────────────────────────────

export const ERAS = [
  {
    roman: 'I', years: '2006 — 2015', title: "L'ère numérique", hex: '#E8B866', col: 0xE8B866, theme: 'classic', themeName: 'Salon classique',
    intro: "Époque I, l'ère numérique. Les smartphones arrivent dans toutes les poches, et le monde entier se connecte.",
    facts: [
      ['2007 — 2008', 'Le smartphone', "L'iPhone puis Android mettent un ordinateur connecté dans chaque poche.", 'e1-phone.svg',
        "Steve Jobs présente l'iPhone en janvier 2007 : un téléphone sans clavier, piloté au doigt. Le premier téléphone Android suit fin 2008. Les applications transforment le téléphone en appareil photo, GPS, console de jeu et banque.",
        "L'App Store ouvre en juillet 2008 avec environ 500 applications seulement."],
      ['2006 — 2010', 'Les réseaux sociaux', 'Facebook, YouTube, Instagram et WhatsApp changent notre façon de communiquer.', 'e1-social.svg',
        "Facebook s'ouvre à tout le monde en 2006, l'année où Google rachète YouTube. WhatsApp naît en 2009, Instagram en 2010. Pour la première fois, n'importe qui peut publier et être lu dans le monde entier.",
        "La toute première vidéo de YouTube, filmée dans un zoo en 2005, dure moins de 20 secondes."],
      ['2008', 'Crise et Bitcoin', 'La crise financière secoue le monde ; le Bitcoin, première cryptomonnaie, voit le jour.', 'e1-crisis.svg',
        "En septembre 2008, la faillite de la banque Lehman Brothers déclenche une crise mondiale. Quelques semaines plus tard, un mystérieux Satoshi Nakamoto publie le texte fondateur du Bitcoin, une monnaie sans banque centrale.",
        "Personne ne sait encore aujourd'hui qui se cache derrière le nom de Satoshi Nakamoto."],
      ['2011', 'Les révolutions connectées', 'Partout dans le monde, des mouvements citoyens s’organisent et se font connaître grâce aux réseaux sociaux.', 'e1-world.svg',
        "En 2011, le Printemps arabe, les Indignés en Espagne et le mouvement Occupy, parti de New York, se répandent dans de nombreux pays. Facebook, Twitter et YouTube servent à se rassembler et à montrer les événements en direct : le smartphone devient un outil citoyen mondial.",
        "En 2011, le magazine américain Time a choisi « Le manifestant » comme personnalité de l'année."]
    ]
  },
  {
    roman: 'II', years: '2016 — 2025', title: "L'ère des données et de la pandémie", hex: '#C9A2FF', col: 0xC9A2FF, theme: 'gallery', themeName: 'Galerie contemporaine',
    intro: "Époque II. Nos vies passent dans les applis, une pandémie confine la planète, et l'IA générative apparaît.",
    facts: [
      ['2016 →', 'Applis et influence', 'TikTok, Netflix et les influenceurs : on regarde, on partage et on achète dans les applis.', 'e2-apps.svg',
        "En 2016, Netflix devient disponible presque partout dans le monde, et TikTok explose à l'international à partir de 2017-2018. Les algorithmes choisissent ce que nous regardons, et les influenceurs deviennent un vrai métier.",
        "En janvier 2016, Netflix s'est lancé dans 130 nouveaux pays le même jour."],
      ['2018', 'La vie privée', 'Le RGPD ouvre le grand débat sur la protection de nos données personnelles.', 'e2-privacy.svg',
        "Le Règlement général sur la protection des données (RGPD) s'applique en Europe depuis le 25 mai 2018. Il donne à chacun le droit de savoir quelles données sont collectées sur lui, et de demander leur suppression.",
        "Une entreprise qui ne respecte pas le RGPD risque une amende allant jusqu'à 4 % de son chiffre d'affaires mondial."],
      ['2020', 'COVID-19', 'Confinements, cours en ligne et télétravail transforment le quotidien.', 'e2-covid.svg',
        "Le 11 mars 2020, l'Organisation mondiale de la santé déclare la pandémie de COVID-19. Écoles fermées, cours en visio, télétravail : en quelques semaines, une grande partie de la vie passe en ligne.",
        "Les premiers vaccins à ARN messager ont été autorisés moins d'un an après le début de la pandémie."],
      ['2022', 'ChatGPT', "Le début de l'IA générative, accessible à tout le monde.", 'e2-chat.svg',
        "ChatGPT est lancé le 30 novembre 2022. Pour la première fois, le grand public peut discuter avec une IA qui écrit, explique, traduit et code. C'est le début de la vague de l'IA générative.",
        "Selon les estimations, ChatGPT aurait atteint environ 100 millions d'utilisateurs en à peine deux mois."]
    ]
  },
  {
    roman: 'III', years: '2026 — 2035', title: "L'ère de l'intelligence artificielle", hex: '#5EEBD3', col: 0x5EEBD3, forecast: true, theme: 'lab', themeName: 'Laboratoire numérique',
    intro: "Époque III. Attention : mes archives s'arrêtent en 2027. Ce que vous voyez ici est une prévision.",
    facts: [
      ['Prévision', 'Les agents IA', 'Des IA qui accomplissent seules des tâches complètes, du début à la fin.', 'e3-agents.svg',
        "Prévision : des IA « agents » qui ne se contentent plus de répondre, mais agissent. Elles organisent un voyage, remplissent des démarches ou construisent une application entière, sous le contrôle d'un humain.",
        "Dès le milieu des années 2020, les premiers agents savent déjà utiliser un navigateur web à la place de l'utilisateur."],
      ['Prévision', 'Les robots au travail', "L'automatisation gagne les usines, la logistique et les services.", 'e3-robots.svg',
        "Prévision : des robots, parfois humanoïdes, travaillent aux côtés des humains dans les entrepôts, les usines et les hôpitaux, pour les tâches répétitives ou dangereuses.",
        "Des robots humanoïdes sont déjà testés dans des usines automobiles au milieu des années 2020."],
      ['Prévision', 'Les métiers changent', "De nouveaux métiers apparaissent, d'autres disparaissent.", 'e3-jobs.svg',
        "Prévision : certains métiers se transforment ou disparaissent, d'autres apparaissent, comme ceux qui conçoivent, contrôlent et rendent l'IA plus sûre. Apprendre tout au long de la vie devient essentiel.",
        "Le Forum économique mondial prévoit à la fois des créations et des disparitions d'emplois d'ici 2030, avec un solde positif."]
    ]
  },
  {
    roman: 'IV', years: '2036 — 2046', title: 'Le futur vert et spatial', hex: '#7CF5FF', col: 0x7CF5FF, forecast: true, theme: 'future', themeName: 'Station 2046',
    intro: "Époque IV, de 2036 à 2046. Énergie propre, missions vers Mars… une prévision lumineuse, à vous de la rendre réelle.",
    facts: [
      ['Prévision', "L'énergie propre", 'Les voitures électriques et les énergies renouvelables deviennent la norme.', 'e4-energy.svg',
        "Prévision : l'électricité vient surtout du soleil, du vent et de l'eau, et les voitures neuves sont électriques. Les villes se couvrent de panneaux solaires et d'espaces verts.",
        "L'Union européenne a prévu la fin de la vente des voitures neuves à essence et diesel en 2035."],
      ['Prévision', 'La Lune et Mars', 'Des missions humaines vers la Lune, puis vers Mars.', 'e4-space.svg',
        "Prévision : une base humaine s'installe sur la Lune, première étape avant les missions habitées vers Mars.",
        "Le programme Artemis de la NASA vise à ramener des humains sur la Lune, pour la première fois depuis 1972."],
      ['Prévision', 'La médecine IA', "Une médecine personnalisée pour chaque patient, grâce à l'IA.", 'e4-medicine.svg',
        "Prévision : l'IA aide à détecter les maladies plus tôt et à concevoir des traitements adaptés à chaque patient, à partir de son ADN et de son dossier médical.",
        "AlphaFold, une IA qui prédit la forme des protéines, a valu à ses créateurs le prix Nobel de chimie 2024."]
    ]
  }
];

// ─────────────────────────────────────────────────────────────
//  CHEFS-D'ŒUVRE (tableaux du domaine public, dans /public/masterpieces/)
//  room : 0 = hall, 1..4 = salles des époques · slot : 'A' (mur gauche) ou 'B' (mur du fond, à côté de la porte)
//  holo : true = copie holographique (salle 2046)
// ─────────────────────────────────────────────────────────────
export const MASTERPIECES = [
  { room: 0, slot: 'H', file: 'mona-lisa.jpg', w: 0.77, h: 1.15, title: 'La Joconde', artist: 'Léonard de Vinci', year: 'vers 1503 — 1519',
    text: 'Le portrait le plus célèbre du monde, peint à l’huile sur un panneau de bois de peuplier.',
    more: 'Léonard de Vinci y applique le « sfumato » : des contours flous, sans trait, qui donnent au visage son sourire mystérieux. Le tableau est exposé au musée du Louvre, à Paris, derrière une vitre blindée.',
    fact: 'En 1911, la Joconde a été volée au Louvre. Elle n’a été retrouvée que deux ans plus tard, en Italie.' },
  { room: 1, slot: 'A', file: 'nuit-etoilee.jpg', w: 1.84, h: 1.46, title: 'La Nuit étoilée', artist: 'Vincent van Gogh', year: '1889',
    text: 'Un ciel nocturne tourbillonnant au-dessus d’un village de Provence.',
    more: 'Van Gogh peint ce tableau à Saint-Rémy-de-Provence, où il est soigné. Les étoiles, la lune et le vent deviennent des spirales de peinture épaisse. Il est aujourd’hui au MoMA, à New York.',
    fact: 'Van Gogh n’a vendu que très peu de tableaux de son vivant. Aujourd’hui, ses œuvres valent des dizaines de millions.' },
  { room: 1, slot: 'B', file: 'naufrage.jpg', w: 1.9, h: 1.31, title: 'Le Naufrage', artist: 'William Turner', year: '1805',
    text: 'Des marins luttent contre une mer déchaînée.',
    more: 'Turner, peintre anglais, est le maître de la lumière et des tempêtes. Ses vagues et ses ciels presque abstraits annoncent l’impressionnisme. Le tableau est conservé à la Tate Britain, à Londres.',
    fact: 'Turner a légué à la Grande-Bretagne près de 300 tableaux et des milliers de dessins.' },
  { room: 2, slot: 'A', file: 'le-cri.jpg', w: 1.1, h: 1.4, title: 'Le Cri', artist: 'Edvard Munch', year: '1893',
    text: 'Une silhouette hurle sous un ciel rouge sang.',
    more: 'Le peintre norvégien Edvard Munch a fait plusieurs versions du Cri : peintures, pastels et gravures. L’image est devenue un symbole universel de l’angoisse, reprise partout dans la culture populaire.',
    fact: 'En 2012, une version au pastel du Cri a été vendue près de 120 millions de dollars aux enchères.' },
  { room: 2, slot: 'B', file: 'grande-vague.jpg', w: 2.0, h: 1.1, title: 'La Grande Vague de Kanagawa', artist: 'Katsushika Hokusai', year: 'vers 1831',
    text: 'Une vague géante menace trois barques de pêcheurs.',
    more: 'C’est une estampe japonaise, imprimée avec des planches de bois gravées : elle a donc été tirée à de nombreux exemplaires. Elle fait partie de la série des « Trente-six vues du mont Fuji ».',
    fact: 'Regardez bien : le mont Fuji est caché, tout petit, au fond, sous la vague.' },
  { room: 3, slot: 'A', file: 'composition-vii.jpg', w: 2.1, h: 1.4, title: 'Composition VII', artist: 'Vassily Kandinsky', year: '1913',
    text: 'Une explosion de couleurs et de formes, sans aucun objet reconnaissable.',
    more: 'Kandinsky est l’un des pionniers de l’art abstrait. Pour cette toile immense, il a réalisé plus de trente études préparatoires. Elle est conservée à la galerie Tretiakov, à Moscou.',
    fact: 'Kandinsky disait « entendre » les couleurs comme de la musique : c’est ce qu’on appelle la synesthésie.' },
  { room: 3, slot: 'B', file: 'metzinger.jpg', w: 1.08, h: 1.44, title: 'Portrait de Jean Metzinger', artist: 'Robert Delaunay', year: '1906',
    text: 'Un visage construit avec de petits pavés de couleur pure.',
    more: 'Delaunay pose la couleur en touches carrées, comme des pixels avant l’heure. Quelques années plus tard, il sera l’un des premiers peintres à se lancer dans l’abstraction.',
    fact: 'Le modèle, Jean Metzinger, était lui aussi peintre et ami de Delaunay.' },
  { room: 4, slot: 'A', file: 'mona-lisa.jpg', w: 1.2, h: 1.8, holo: true, title: 'La Joconde — hologramme', artist: 'd’après Léonard de Vinci', year: 'copie de 2046',
    text: 'En 2046, les chefs-d’œuvre voyagent sous forme d’hologrammes.',
    more: 'Prévision : les originaux restent protégés dans leurs musées, mais des copies holographiques ultra-précises permettent de les admirer partout dans le monde… et même dans l’espace.',
    fact: 'Les plus grands musées numérisent déjà leurs collections en très haute définition.' },
  { room: 4, slot: 'B', file: 'nuit-etoilee.jpg', w: 2.0, h: 1.25, holo: true, title: 'La Nuit étoilée — hologramme', artist: 'd’après Vincent van Gogh', year: 'copie de 2046',
    text: 'La Nuit étoilée, recréée en lumière.',
    more: 'Prévision : grâce à l’IA, les tableaux pourraient être analysés coup de pinceau par coup de pinceau et rejoués en 3D, pour comprendre comment l’artiste les a peints.',
    fact: 'Des analyses aux rayons X permettent déjà de voir les esquisses cachées sous certaines peintures.' }
];

// ─────────────────────────────────────────────────────────────
//  STATUES (modèles 3D dans /public/models/statues/)
//  style : 'marble' (marbre), 'bronze', 'original' (couleurs du modèle), 'holo' (hologramme)
// ─────────────────────────────────────────────────────────────
export const STATUES = [
  { room: 0, slot: 'H', model: 'nefertiti', style: 'original', height: 0.62, title: 'Buste de Néfertiti', who: 'Atelier du sculpteur Thoutmôsis', when: 'vers 1345 av. J.-C.',
    text: 'Le portrait de la reine d’Égypte Néfertiti, en calcaire peint.',
    more: 'Ce buste a été découvert en 1912 à Amarna, en Égypte, dans l’atelier du sculpteur Thoutmôsis. Il est aujourd’hui exposé au Neues Museum, à Berlin. Ici : un scan 3D d’une copie.',
    fact: 'Le buste n’a qu’un seul œil incrusté : le gauche n’a jamais été posé.' },
  { room: 1, slot: 'S1', model: 'lucy', style: 'marble', height: 1.55, title: 'L’Ange « Lucy »', who: 'Numérisation : université Stanford', when: 'sculpture ancienne · scan 3D',
    text: 'Une statue d’ange aux ailes déployées, en marbre blanc.',
    more: 'Cette statue a été numérisée au laser par l’université Stanford. « Lucy » est devenue l’un des modèles 3D les plus célèbres de l’informatique graphique.',
    fact: 'Le scan original contient plus de 14 millions de points ; la version exposée ici est allégée.' },
  { room: 1, slot: 'S2', model: 'tete', style: 'marble', height: 0.5, title: 'Tête d’homme', who: 'Scan 3D : Lee Perry-Smith', when: 'marbre numérique',
    text: 'Un buste réaliste, présenté comme une sculpture classique.',
    more: 'Les sculpteurs de l’Antiquité et de la Renaissance travaillaient le marbre au ciseau pendant des mois. Aujourd’hui, un scanner 3D capture un visage en quelques secondes.',
    fact: 'Les statues grecques étaient à l’origine peintes de couleurs vives : le blanc pur est une idée moderne.' },
  { room: 2, slot: 'S1', model: 'tete', style: 'bronze', height: 0.55, title: 'Tête en bronze', who: 'Scan 3D : Lee Perry-Smith', when: 'tirage numérique',
    text: 'Le même scan, coulé en bronze virtuel.',
    more: 'Dans les années 2010, l’impression 3D et les scanners entrent dans les musées : on peut reproduire une sculpture sans jamais la toucher.',
    fact: 'Le bronze est un alliage de cuivre et d’étain, utilisé pour les statues depuis plus de 4 000 ans.' },
  { room: 3, slot: 'S1', model: 'robot', style: 'original', height: 1.5, title: 'Le Robot compagnon', who: 'Modèle : Tomás Laulhé', when: 'prévision · 2030',
    text: 'Un robot de service, exposé comme une sculpture de son époque.',
    more: 'Prévision : les robots deviennent des collègues de travail. Approchez-vous : il vous salue.',
    fact: 'Le mot « robot » vient du tchèque « robota », qui signifie « travail forcé ».' },
  { room: 4, slot: 'S1', model: 'lucy', style: 'holo', height: 1.7, title: 'L’Ange — hologramme', who: 'd’après le scan de Stanford', when: 'copie de 2046',
    text: 'Une sculpture faite de lumière.',
    more: 'Prévision : les statues fragiles ne voyagent plus. Leur double holographique fait le tour du monde à leur place.',
    fact: 'Un hologramme enregistre la lumière en relief : on peut tourner autour.' },
  { room: 4, slot: 'S2', model: 'nefertiti', style: 'holo', height: 0.7, title: 'Néfertiti — hologramme', who: 'd’après le buste d’Amarna', when: 'copie de 2046',
    text: 'La reine d’Égypte, 3 400 ans plus tard.',
    more: 'Prévision : le patrimoine de l’humanité est sauvegardé en 3D, pour qu’il ne disparaisse jamais, même si l’original est abîmé.',
    fact: 'Des sites détruits, comme certains temples de Palmyre, ont déjà été reconstitués grâce à des scans 3D.' }
];

// ─────────────────────────────────────────────────────────────
//  BLENDER MODELS (optional)
//  Export from Blender: File › Export › glTF 2.0 (.glb), put the file in /public/models/
//  then add an entry here. room: 0 = hall, 1..4 = era rooms.
//  Position is in metres inside that room (x: left/right, z: front/back, y: up).
//  Hall is 16 x 12 m (x -8..8, z -6..6). Era rooms are 12 x 9 m (x -6..6, z -4.5..4.5).
// ─────────────────────────────────────────────────────────────
export const MODELS = [
  // { file: 'portail.glb', room: 0, position: [0, 0, -2], rotationY: 0, scale: 1 },
  // { file: 'smartphone.glb', room: 1, position: [3.5, 0, 1.5], rotationY: Math.PI, scale: 0.6, spin: true },
];

// ─────────────────────────────────────────────────────────────
//  CRÉDITS — une carte 3D par entrée (écran « CRÉDITS »).
//  kicker : petit titre coloré · title : grand titre · lines : lignes de texte (4 max conseillé)
//  Remplacez les [crochets] par les vrais noms de l'équipe.
// ─────────────────────────────────────────────────────────────
export const CREDITS = [
  { kicker: "NUIT DE L'INFO 2026", title: 'MEMORIA', lines: ["Le musée de la mémoire de l'Humanité,", 'de 2006 à 2046.', 'Une expérience 3D à la première personne,', "guidée par MNÉMO, l'IA du musée."] },
  { kicker: "L'ÉQUIPE", title: "[Nom de l'équipe]", lines: ['[Prénom Nom]', '[Prénom Nom]', '[Prénom Nom]', '[Prénom Nom]'] },
  { kicker: 'CONCEPTION & HISTOIRE', title: 'Le scénario', lines: ['[Prénom Nom] — histoire et textes', '[Prénom Nom] — recherche des époques', '[Prénom Nom] — « Le saviez-vous ? »'] },
  { kicker: '3D & DÉVELOPPEMENT', title: 'Le musée', lines: ['[Prénom Nom] — scène three.js', '[Prénom Nom] — interface et commandes', '[Prénom Nom] — modèles Blender'] },
  { kicker: 'SON & VOIX', title: 'MNÉMO', lines: ['Voix : synthèse vocale du navigateur', '(Web Speech API)', 'Ambiance et bips : Web Audio API'] },
  { kicker: 'TECHNOLOGIES', title: 'Sous le capot', lines: ['three.js — rendu 3D temps réel', 'Vite — outil de construction', 'JavaScript simple, site 100 % statique'] },
  { kicker: 'ŒUVRES & STATUES', title: 'Domaine public & scans 3D', lines: ['Tableaux : Vinci, Van Gogh, Turner, Munch,', 'Hokusai, Kandinsky, Delaunay (domaine public)', 'Lucy : Stanford 3D Scanning Repository', 'Néfertiti : Fraunhofer IGD (CC BY-NC) · Tête : Lee Perry-Smith · Robot : Tomás Laulhé (CC0)'] },
  { kicker: 'TYPOGRAPHIES', title: 'Google Fonts', lines: ['Orbitron', 'Chakra Petch', 'Inter'] },
  { kicker: 'MERCI', title: "Merci d'être venus", lines: ['Les époques III et IV sont des prévisions :', 'à vous de les rendre réelles.'] }
];
