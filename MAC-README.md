# TRACÉ — à faire sur le Mac

Pas d'EAS, pas de compte Apple payant. Xcode en local, signature gratuite.

---

# ⚠️ PRIORITÉ ACTUELLE : la preuve capteurs

**Pourquoi.** L'app n'a jamais tourné sur un vrai téléphone. On ne sait pas si
le GPS délivre des positions ni si les capteurs de mouvement répondent en
natif. Toute la nouvelle interface 3D ne fait qu'**afficher ces données** : si
le socle ne délivre pas, la plus belle carte du monde montrera une voiture
immobile sur une route vide — et on croira que le problème vient de la 3D.

**Durée : environ 30 minutes, dont 10 de conduite.**

## 1. Installer (une seule fois)

```sh
# Xcode depuis l'App Store, puis l'ouvrir une fois pour accepter la licence
xcode-select --install
brew install node          # ou l'installeur sur nodejs.org
```

## 2. Récupérer le projet

```sh
git clone https://github.com/matteoleterrier6-alt/trace-native.git
cd trace-native
npm install
```

(Si le dossier existe déjà : `cd trace-native && git pull && npm install`)

## 3. Lancer sur l'iPhone

Sur l'iPhone, **une seule fois** : Réglages → Confidentialité et sécurité →
**Mode développeur** → activer → redémarrer.

Brancher l'iPhone en USB, le déverrouiller, accepter « Se fier à cet ordinateur ».

```sh
npx expo run:ios --device
```

Choisir l'iPhone dans la liste. Le premier build est long (10-20 min).

### Si ça bloque sur la signature

Ouvrir `ios/tracenative.xcworkspace` dans Xcode → cible **tracenative** →
onglet **Signing & Capabilities** → cocher *Automatically manage signing* →
**Team** : choisir son Apple ID (« Personal Team »). S'il n'apparaît pas :
Xcode → Settings → Accounts → ajouter son Apple ID.

Si l'identifiant de bundle est refusé pour cause d'unicité, le suffixer :
`com.trace.collect.matteo`. Puis relancer `npx expo run:ios --device`.

Sur l'iPhone, autoriser le certificat : Réglages → Général → VPN et gestion
de l'appareil → faire confiance au développeur.

> Signature gratuite : l'app **expire au bout de 7 jours**. Rebrancher et
> relancer la commande pour la re-signer. Maximum 3 apps ainsi par appareil.

## 4. Le test lui-même

Accepter les permissions **localisation** et **mouvement** au premier lancement.

Appuyer sur **Démarrer manuellement**, poser le téléphone dans le vide-poche,
et rouler dix minutes en ville (avec au moins un arrêt complet et quelques
freinages francs).

### Les cinq choses à vérifier

| # | Ce qu'on regarde | Ce que ça prouve |
|---|---|---|
| 1 | La **vitesse en haut** monte quand on roule | le GPS délivre |
| 2 | Le **panneau de limitation** apparaît | Overpass répond |
| 3 | La **force g** (en bas) bouge quand on freine | l'accéléromètre délivre |
| 4 | « calibration en cours… » devient « **axe calibré** » | capteurs + GPS se combinent |
| 5 | Un freinage franc crée une **ligne au journal** | la chaîne complète fonctionne |

Le point **4** est le plus important : il ne s'obtient qu'après quelques
accélérations et freinages francs **en ligne droite**. Il peut prendre une à
deux minutes. S'il n'arrive jamais, c'est le signe à rapporter en priorité.

## 5. Récupérer les données

Appuyer sur **Terminer** → **Je conduisais** → ouvrir le **passeport** →
**Exporter mes données (JSON)** → se les envoyer (AirDrop, Notes, mail).

## 6. Ce qu'il faut rapporter

Le fichier JSON, plus les réponses à ces trois questions :

1. Lesquels des cinq points ci-dessus ont fonctionné, lesquels non ?
2. Est-ce que l'app a planté, chauffé, ou vidé la batterie anormalement ?
3. Est-ce que l'écran est resté allumé tout le trajet ?

---

# Pour plus tard : la carte (development build)

La carte MapLibre n'existe pas dans Expo Go et impose un development build —
c'est-à-dire exactement la commande `npx expo run:ios --device` ci-dessus.
Rien de plus à installer côté Mac : quand le code de la carte sera prêt, il
suffira de refaire un `git pull` puis de relancer la même commande.

# Tester le moteur sans téléphone

```sh
node scripts/parity.mjs     # 14 tests du moteur de scoring
```

# Voir les prototypes 3D dans un navigateur

```sh
python3 -m http.server 8123
# puis http://localhost:8123/proto/map.html   (style de carte blanc)
#      http://localhost:8123/proto/drive.html (monde + voiture)
```
