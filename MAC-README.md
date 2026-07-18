# TRACÉ natif — lancer sur Mac (Xcode local, signature gratuite)

Stratégie : pas d'EAS ni d'Apple Developer payant. Xcode local,
simulateur d'abord, iPhone physique via personal team (Apple ID gratuit).

## Prérequis (une fois)

1. **Xcode** depuis l'App Store (gros téléchargement), puis l'ouvrir une
   fois pour accepter la licence et laisser installer les composants iOS.
2. **Outils ligne de commande** : `xcode-select --install`
3. **Node 20+** : `brew install node` (ou installeur nodejs.org)
4. Cloner le projet :
   ```sh
   git clone https://github.com/matteoleterrier6-alt/trace-native.git
   cd trace-native && npm install
   ```

## Simulateur (aucune signature requise)

```sh
npx expo run:ios
```

Premier lancement long : génération du projet natif (`ios/`) + CocoaPods
(installés automatiquement) + compilation. Les suivants sont rapides.
Limite : le simulateur n'a **ni accéléromètre ni GPS réel** — bon pour
vérifier l'UI et la persistance, pas pour le scoring.

## iPhone physique (signature gratuite « personal team »)

1. Sur l'iPhone : Réglages → Confidentialité et sécurité →
   **Mode développeur** → activer (redémarrage).
2. iPhone branché en USB (le déverrouiller, « Se fier à cet ordinateur »).
3. ```sh
   npx expo run:ios --device
   ```
4. À la première erreur de signature : ouvrir `ios/tracenative.xcworkspace`
   dans Xcode → cible **tracenative** → onglet **Signing & Capabilities** →
   cocher *Automatically manage signing* → **Team** : ton Apple ID
   (« Personal Team » — ajoute ton Apple ID dans Xcode → Settings →
   Accounts si absent). Si l'identifiant de bundle est refusé (unicité),
   le suffixer, ex. `com.trace.collect.matteo`.
5. Relancer `npx expo run:ios --device`. Sur l'iPhone, autoriser le
   certificat : Réglages → Général → VPN et gestion de l'appareil →
   faire confiance au développeur.
6. Accepter les permissions localisation + mouvement au premier lancement.

## Limites de la signature gratuite (à connaître)

- L'app **expire au bout de 7 jours** → rebrancher et relancer
  `npx expo run:ios --device` pour re-signer.
- Maximum 3 apps signées ainsi par appareil.
- Pas de notifications push (on n'en a pas au squelette).
- Le build tourne ensuite **sans le Mac** : une fois installée, l'app est
  autonome sur l'iPhone pendant ses 7 jours.

## Vérifier que tout marche (protocole du premier trajet)

1. « Lancer une veille », accepter les permissions, poser le téléphone.
2. Rouler : le trajet doit démarrer seul (> 18 km/h soutenu ~8 s).
3. Pendant le trajet : vitesse au HUD (= GPS OK), « calibré » après
   quelques accélérations franches en ligne droite (= capteurs OK).
4. Terminer, choisir « Je conduisais », ouvrir le passeport,
   **Exporter mes données (JSON)** → à comparer champ à champ avec un
   export du build web.

Tests du moteur (sans Mac ni téléphone) : `node scripts/parity.mjs`.
