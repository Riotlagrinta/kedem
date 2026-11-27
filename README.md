# Kédem — Application Biblique, Liturgique & de Prière

> **Kédem** (*קֶדֶם* en hébreu) signifie **l’Orient, le commencement, la lumière du matin**.

Kédem est une application spirituelle catholique conçue pour le quotidien : **Évangile et liturgie du jour hors-ligne**, **Bible complète à 73 livres**, **rappels de prière et versets intelligents** selon le rythme choisi par l’utilisateur, et à terme des **playlists audio chrétiennes curatées**.

---

## 1. Philosophie Produit

- **Mode « Guest-First »** : zéro mur de connexion à l’ouverture. La Bible, la liturgie du jour et les rappels fonctionnent immédiatement sans compte.
- **100 % Hors-Ligne sur le cœur spirituel** : Bible complète et moteur liturgique embarqués sur l’appareil (idéal en zone à réseau instable ou à l’église).
- **Double ambiance adaptative (Système Auto)** :
  - **Soleil d’Orient** (jour) : beige solaire doux anti-fatigue + accent lapis-lazuli.
  - **Nuit Étoilée** (nuit) : ciel bleu profond, fines étoiles et halos doux sans jamais perturber la lisibilité des Écritures.
- **Compte optionnel** : uniquement pour sauvegarder favoris/notes dans le cloud et participer aux commentaires sous l’Évangile du jour.

---

## 2. Architecture & Plateformes

| Couche | Technologie | Rôle |
|---|---|---|
| **Android Natif** | Kotlin + Jetpack Compose + SQLite + `AlarmManager` | App native légère (< 25 Mo), rappels exacts hors-ligne, widgets (à venir) |
| **iOS & Web (PWA)** | Next.js + IndexedDB + CSS Liquid Glass + Web Push | Expérience fluide sur iOS 15/18+ sans compte Apple Developer ni MacBook au lancement |
| **Backend & Auth** | Supabase (PostgreSQL + Auth + RLS) | Comptes Google/Email, synchro favoris/notes, commentaires modérés, playlists V2 |
| **Push iOS & Cron** | API Routes Next.js (`web-push` VAPID) | Envoi des notifications programmées aux iPhones ayant installé la PWA |
| **Analytics** | PostHog ou Firebase Analytics | Suivi anonyme des utilisateurs actifs (DAU/MAU) |

---

## 3. Contenu Biblique & Langues

- **Canon complet (73 livres)** incluant les livres deutérocanoniques (*Tobie, Judith, Sagesse, Siracide, Baruch, 1 & 2 Maccabées* et compléments d’Esther/Daniel).
- **Traductions domaine public (V1)** :
  - Français : *Bible Crampon (1923)* / *Fillion*
  - Anglais : *Douay-Rheims* / *WEB-CE*
- **Éwé (*Biblia*)** : schéma multilingue prêt dès le départ ; intégration prévue en **V1.1** après obtention d’une source numérique libre ou d’un partenariat diocésain/biblique.

---

## 4. Documentation du Projet

- [PLAN_PROJET.md](./PLAN_PROJET.md) — Feuille de route par phases (MVP V1, V1.1 Éwé, V2 Playlists audio).
- [ARCHITECTURE.md](./ARCHITECTURE.md) — Schémas SQLite/Supabase, algorithme liturgique, notifications et compatibilité OS.
- [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) — Couleurs *Soleil d’Orient* / *Nuit Étoilée*, Liquid Glass et typographie.
- [CHECKLIST_CONTENU_ET_DROITS.md](./CHECKLIST_CONTENU_ET_DROITS.md) — Sources bibliques libres, corpus thématique et droits audio.
- [design/index.html](./design/index.html) — Studio de maquettes interactives (5 écrans, polices, ambiances).

---

## 5. Note Technique Windows / Gradle

Lors de l’initialisation du module Android natif dans `e:\PROJETS\Kédem`, vérifier la prise en charge UTF-8 du caractère accentué `é` par le SDK Android / NDK / CMake sous Windows (ou isoler le build Gradle dans un chemin ASCII si un outil natif bloque sur l’accent).
