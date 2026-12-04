# HUMANITY 2046

Musée interactif décentralisé réalisé pour la **Nuit de l'Info 2026**. Il répond au sujet national (les avancées de l'humanité de 2006 à 2046) et au défi AXOPEN **« Débranchez le serveur ! »**.

- [Dépôt du code source](https://github.com/ZakariaAbdaoui/humanity-2046)
- [Version hébergée du musée](https://humanity-2046-ten.vercel.app/)
- [Parcours de démonstration pour le jury](docs/guide-jury-axopen.md)

> Les œuvres spéculatives (après 2026) sont signalées comme telles et ne sont pas présentées comme des faits historiques.

## Le projet

Le visiteur parcourt un catalogue et une frise chronologique, puis peut :

- publier une œuvre (titre, description, photo) dans le catalogue partagé ;
- créer ou rejoindre une salle pour discuter en pair à pair ;
- jouer à un memory à plusieurs (deux cartes par tour, scores individuels, tours alternés) ;
- se déconnecter, retrouver sa copie locale, puis se resynchroniser avec les autres visiteurs ;
- masquer une œuvre sur son propre appareil.

## Nos choix pour le P2P

### Principe

Aucun serveur ne relaie le contenu de l'application. Les messages, les œuvres publiées, les photos et les coups de jeu passent directement d'un navigateur à l'autre par des **canaux de données WebRTC**, ouverts avec **PeerJS**. Chaque navigateur garde sa copie dans **IndexedDB**.

### Dans une salle : Yjs sur PeerJS

Un message de chat, une contribution ou un coup de jeu modifie un document **Yjs** (un CRDT) local. Notre adaptateur envoie les modifications aux pairs connectés. À chaque connexion, les deux navigateurs échangent leurs vecteurs d'état et ne s'envoient que les modifications qui manquent à l'autre. Un visiteur peut donc rejoindre une partie en cours ou revenir après une coupure sans perdre l'historique.

Nous avons écrit notre propre adaptateur plutôt que d'utiliser `y-webrtc`, pour réutiliser la connexion PeerJS déjà ouverte et garder la main sur le format des messages (enveloppes JSON et trames binaires pour les mises à jour Yjs).

- [Adaptateur Yjs](src/core/sync/YjsPeerAdapter.ts)
- [Gestion des connexions PeerJS](src/core/p2p/PeerManager.ts)

Pour éviter que deux pairs s'appellent en même temps, seul celui dont l'identifiant est le plus petit (ordre lexicographique) ouvre la connexion.

### Dans le catalogue public : échange des œuvres manquantes

Un navigateur annonce les identifiants des œuvres qu'il possède. Un autre ne demande que celles qui lui manquent, reçoit les fiches et les photos (compressées avant l'envoi) par WebRTC, puis confirme leur enregistrement dans IndexedDB. Les photos ne sont donc pas renvoyées à chaque visite, et un nouvel arrivant peut obtenir une œuvre auprès de n'importe quel pair connecté qui en a une copie. La fiche d'une œuvre affiche combien de pairs connectés en ont confirmé une copie.

- [Synchronisation du catalogue](src/core/persistence/PublicCatalogue.ts)
- [Balise de salle PeerJS](src/core/p2p/RoomBeacon.ts)

### Les services réseau que nous gardons

WebRTC ne peut pas fonctionner sans aide pour que deux navigateurs se trouvent. Nous gardons donc le minimum :

| Composant | Rôle |
|---|---|
| Hébergement Vercel | Distribue le site compilé et ses ressources statiques. |
| Découverte (`/api/sessions/...`) | Associe un identifiant de salle stable aux identifiants PeerJS des pairs présents. Ne stocke que la présence, en mémoire, avec expiration après 25 s sans signe de vie. Refuse toute requête contenant un champ de contenu (`message`, `chat`, `yjs`, `game`, `image`…). |
| Signalisation PeerJS | Échange les informations nécessaires pour établir la connexion WebRTC (serveur cloud PeerJS par défaut). |
| STUN / TURN | STUN aide à trouver un chemin direct. Quand le réseau l'empêche, TURN relaie les paquets WebRTC, qui restent chiffrés. `/api/turn` fournit des identifiants temporaires. |
| Connexion visiteur (facultative) | `POST /api/visitor-login` crée ou vérifie une clé privée pour retrouver la même identité sur plusieurs appareils. Aucune base de comptes, aucun contenu reçu. |

Ces fonctions ne reçoivent jamais les messages, les photos ni les coups de jeu. La disponibilité d'une œuvre dépend des pairs qui en gardent une copie : si tous sont hors ligne, la diffusion reprend quand l'un d'eux revient.

## Limites connues

- **Authentification faible** : WebRTC chiffre le transport, mais les pairs ne sont pas authentifiés. Les pseudonymes sont locaux et un pair malveillant peut envoyer des données invalides (elles sont filtrées par le protocole, pas prouvées cryptographiquement).
- **Pas de modération centrale** : le masquage d'une œuvre est personnel. Un visiteur peut publier une information erronée.
- **Triche possible** : les règles du jeu sont appliquées par chaque client.
- **Secret d'invitation** : il est partagé entre visiteurs et n'est pas vérifié par un serveur après l'entrée dans la salle.
- **Découverte en mémoire** : sur Vercel, la présence n'est pas partagée entre toutes les instances serverless. La balise de salle PeerJS compense pour retrouver les pairs.
- **Stockage local** : effacer les données du navigateur supprime la copie locale. L'export JSON (page Archives) permet de la sauvegarder.
- **Clé visiteur** : une clé perdue ne peut être ni récupérée ni révoquée.

## Coût

Nous évitons un serveur de discussion, un serveur de jeu et une base de données centrale pour les œuvres. Il reste l'hébergement statique, quelques fonctions serverless, la signalisation et le trafic TURN, qui peuvent coûter de l'argent selon l'usage. Nous n'avons pas mesuré précisément les économies réalisées.

## Tests

```bash
npm test
```

Tests unitaires : découpage des messages, dédoublonnage, identifiants, mélange déterministe des cartes et règles du memory.

Vérifié à la main sur le site hébergé : deux navigateurs Chrome indépendants sur un même ordinateur ont échangé une œuvre, confirmé sa réception, échangé des messages dans les deux sens et alterné les tours de jeu. Trois profils Chrome isolés ont aussi permis de vérifier l'arrivée en cours de partie et la reprise hors ligne depuis IndexedDB.

**Reste à confirmer** : un test entre un téléphone en données mobiles et un ordinateur en Wi-Fi.

## Lancer le projet en local

Installation :

```bash
npm install
```

Terminal A, service de découverte :

```bash
npm run dev:discovery
```

Terminal B, application :

```bash
npm run dev
```

Puis ouvrir `http://127.0.0.1:5173`.

Pour tester depuis d'autres appareils du réseau local, copier `.env.example` en `.env.local` et remplacer l'adresse IP par celle de votre machine. `npm run dev:signaling` lance un serveur PeerJS local si vous ne voulez pas utiliser le service cloud.

Build de production :

```bash
npm run build
```

### Configurer TURN (appareils sur des réseaux différents)

Deux onglets sur un même ordinateur se connectent avec STUN seul. Deux appareils différents n'y arrivent souvent pas (NAT symétrique sur les données mobiles, Wi-Fi d'événement avec isolation des clients) : il faut alors un relais TURN, autorisé par le défi.

Le panneau de debug indique le cas : `ice.turn: false` avec la ligne `ICE failed … no TURN relay configured` signifie qu'il faut configurer TURN.

**En production (Vercel)**, définir un seul fournisseur dans les variables d'environnement du projet. `/api/turn` génère des identifiants temporaires, donc aucun secret n'est inclus dans le site :

| Fournisseur | Variables |
|---|---|
| Cloudflare Realtime TURN | `CF_TURN_KEY_ID`, `CF_TURN_API_TOKEN` |
| Metered.ca | `METERED_DOMAIN`, `METERED_API_KEY` |
| Identifiants fixes | `TURN_URLS` (séparées par des virgules), `TURN_USERNAME`, `TURN_CREDENTIAL` |

**En local**, mettre des identifiants fixes dans `.env.local` (`VITE_TURN_URLS`, `VITE_TURN_USERNAME`, `VITE_TURN_CREDENTIAL`) ou faire pointer `VITE_TURN_ENDPOINT` vers un `/api/turn` déployé.

**Vérifier le relais sans second réseau** : ajouter `?relay=1` à l'adresse dans les deux onglets (ou définir `h2046.forceRelay=1` dans le localStorage). Tout le trafic passe alors par TURN et le panneau de debug affiche `ice.relayOnly: true`.

## Technologies

React 19, TypeScript, Vite, Tailwind CSS 4, React Router, PeerJS, Yjs, y-indexeddb, Zod, Vitest. Express sert uniquement au service de découverte local.

## Documentation

- [Architecture](docs/architecture.md)
- [Protocole des messages](docs/protocol.md)
- [Scénarios de reprise](docs/recovery.md)
- [Conformité au défi](docs/challenge-compliance.md)

## Licences

Code sous licence MIT (voir [LICENSE](LICENSE)). PeerJS, Yjs, y-indexeddb, React et Vite sont sous licence MIT. Sujet du défi : AXOPEN / Nuit de l'Info 2026.
