# HUMANITY 2046 — Guide du jury AXOPEN

[Ouvrir le musée](https://humanity-2046-ten.vercel.app/)

Deux visiteurs peuvent participer en invités. Pour le parcours ci-dessous, ouvrez le musée dans deux navigateurs A et B. Pour vérifier le passage entre réseaux, utilisez un ordinateur en Wi-Fi et un téléphone en données mobiles.

| Étape | Manipulation | Résultat à observer |
|---|---|---|
| 1. Publier | Sur A, ouvrez **Publier**, ajoutez un titre, une description et une photo, puis gardez **Publier dans le catalogue partagé** coché. Sur B, ouvrez **Catalogue**. | La fiche apparaît sur B. Sur A, le compteur indique qu’un pair connecté a enregistré une copie. |
| 2. Modérer | Sur B, cliquez sur **Masquer sur cet appareil** sous la fiche, puis actualisez. | La fiche reste masquée sur B et visible sur A. Ouvrez **Œuvres masquées sur cet appareil** pour la réafficher. |
| 3. Collaborer | Sur A, ouvrez **Collaborer** et créez une salle. Ouvrez son lien d’invitation sur B. Envoyez un message dans chaque sens. | Les deux visiteurs lisent les messages dans la même salle. |
| 4. Jouer | Lorsque les deux visiteurs sont connectés, utilisez **Lancer la partie** sur le navigateur où le bouton est actif. Chaque joueur retourne deux cartes. | Un seul joueur peut agir à la fois. Les deux écrans affichent le même plateau et le même score. Le tour change après deux cartes, même en cas de paire. |
| 5. Retrouver une œuvre | Fermez A, laissez B connecté et ouvrez le catalogue dans un troisième navigateur. | Le nouvel arrivant peut recevoir l’œuvre depuis B. Si tous les détenteurs sont hors ligne, il doit attendre leur retour. |

**Rôle du serveur.** Vercel distribue le site et fournit des fonctions pour l’identité facultative, la découverte des pairs et les identifiants TURN. PeerJS assure la signalisation. WebRTC transporte les échanges entre navigateurs, avec relais TURN si nécessaire. Yjs synchronise l’état des salles. IndexedDB conserve les copies locales.

**Coût et limites.** L’équipe évite un serveur de discussion, un serveur de jeu et une base centrale pour les œuvres. La signalisation, les fonctions et le trafic TURN peuvent entraîner des frais. Les économies de temps, de code et d’hébergement n’ont pas été mesurées. Le masquage est personnel. Un visiteur peut proposer une information erronée, et effacer le stockage du navigateur supprime sa copie locale.

**Code source.** L’archive fournie contient le code de l’application, les fonctions, les services de découverte et de signalisation, ainsi que les tests. Le README décrit le lancement local.
