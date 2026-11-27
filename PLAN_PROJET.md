# Plan du Projet — Kédem

Ce plan organise le développement en parallèle d’**Android Natif** et de la **PWA iOS/Web**, en évitant le piège de la dispersion.

---

## Phase 0 — Préparation des Données & Identité (Semaine 1)

**Objectif** : disposer d’une source unique et propre avant d’écrire les deux interfaces.

- [ ] Valider la paire typographique finale dans `design/index.html` (*Newsreader + Plus Jakarta Sans* vs *Literata* vs *Source Serif 4*).
- [ ] Récupérer et nettoyer les textes bibliques domaine public à **73 livres** (*Crampon 1923* FR + *Douay-Rheims / WEB-CE* EN).
- [ ] Écrire le script générateur unique produisant :
  - `kedem_bible.sqlite` (pour Android avec index FTS5) ;
  - les paquets JSON compressés (pour le cache `IndexedDB` de la PWA).
- [ ] Construire la table de correspondance des **Psaumes (Vulgate vs Hébreu)** et la table du **Lectionnaire liturgique**.
- [ ] Constituer le corpus initial de **500+ versets classés par 12 thèmes** (*Paix, Foi, Force, Gratitude, Amour & Pardon, Sagesse, Prière, Famille, Espérance, Travail, Miséricorde, Temps liturgiques*).

---

## Phase 1 — Socle Backend & Infrastructure (Semaine 2)

- [ ] Créer le projet **Supabase** (PostgreSQL + Auth Google/Email + Upgrade depuis Invité).
- [ ] Déployer le schéma SQL et les **politiques RLS strictes** (`profiles`, `bookmarks`, `notes`, `daily_comments`, `comment_reports`, `push_subscriptions`).
- [ ] Créer la structure **Monorepo** (`apps/android`, `apps/pwa`, `supabase/`, `data/`).
- [ ] Mettre en place la route Next.js `/api/push/dispatch` (`web-push` VAPID) + déclencheur cron pour les notifications iOS PWA.
- [ ] Brancher les analytics légers (PostHog / Firebase) pour mesurer les utilisateurs actifs sans forcer l’inscription.

---

## Phase 2 — Développement Parallèle MVP V1 (Semaines 3 à 7)

Chaque fonctionnalité est développée sur Android et sur la PWA dans le même sprint afin de garder une parité stricte :

### Sprint 1 — Liturgie du jour & Ambiance Adaptative
- Moteur local du calendrier liturgique romain (Avent, Carême, Pâques, Temps Ordinaire, Années A/B/C).
- Écran *Aujourd’hui* avec bascule utilisateur **Évangile seul / Missel complet**.
- Adaptation automatique au thème système (`Soleil d’Orient` / `Nuit Étoilée` + choix manuel).

### Sprint 2 — Bible complète (73 livres) & Recherche
- Lecteur fluide (chapitres, numéros de versets tabulaires, taille de texte réglable).
- Recherche instantanée par référence (`Jean 3, 16`) ou mot-clé (SQLite FTS5 / IndexedDB).
- Surlignage multi-couleurs, favoris, notes personnelles locales.

### Sprint 3 — Notifications Versets & Rappels de Prière
- Paramétrage combiné des versets : **X fois/jour** + **plage horaire** + **multi-thèmes**.
- Rappels de prière : préréglages rapides (*Matin, Angélus 12h/18h, Soir*) + rappels personnalisés.
- Android : `AlarmManager` + vérification `POST_NOTIFICATIONS` / `canScheduleExactAlarms()` + guide anti-tueur de batterie (Tecno/Infinix/Xiaomi).
- iOS PWA : détection `iOS >= 16.4`, guide visuel « Sur l’écran d’accueil », abonnement Web Push.

### Sprint 4 — Communauté, Partage Image & Synchro Cloud
- Commentaires quotidiens sous la liturgie du jour + bouton **Signaler** + modération admin.
- Générateur de **Carte Verset en image** (partage Statut WhatsApp).
- Connexion optionnelle Google/Email avec fusion des données locales vers Supabase.

---

## Phase 3 — Tests Terrain & Lancement V1 (Semaine 8)

- [ ] Tests sur smartphones Android d’entrée de gamme (Android 8–11, 2–3 Go RAM) et récents (Android 14/15).
- [ ] Tests PWA Safari sur iOS (iOS 16.4+, iOS 18+) en conditions réseau faible (3G).
- [ ] Audit sécurité RLS Supabase & validation des formulaires.
- [ ] Ouverture du compte Google Play (25 $) et publication V1 Android + déploiement Vercel de la PWA iOS/Web.

---

## Phase 4 — Évolutions Post-Lancement (V1.1 & V2)

### V1.1 — Langue Éwé & Widgets
- Intégration de la traduction **Éwé (*Biblia*)** après validation des droits/sources locales.
- Widgets Android natifs (Glance) pour afficher l’Évangile ou le verset du jour sur l’écran d’accueil.

### V2 — Playlists Audio Chrétiennes Curatées
- Espace **Écoute & Louange** géré depuis un mini back-office admin (playlists créées manuellement par le fondateur : méditation instrumentale, louange, chorales locales, chapelet).
- Lecteur audio flottant (style Liquid Glass sur PWA / barre média Android) avec lecture en arrière-plan (`MediaSession`).
- Option **Téléchargement hors-ligne par playlist** avec fichiers encodés légers (`Opus / AAC 64–96 kbps`).

---

## Risques Pre-Mortem & Garde-Fous

| Risque identifié | Impact | Parade prévue |
|---|---|---|
| Décalage Psaumes Vulgate vs Hébreu | Mauvais psaume affiché le jour J | Table de correspondance explicite dès Phase 0 |
| Notifications tuées sur Tecno / Infinix / iOS < 16.4 | Perte de confiance utilisateur | `AlarmManager` exact + écran d’aide batterie Android ; détection capacité Push sur iOS |
| Spam / dérives dans les commentaires | Rejet Play Store / image dégradée | Commentaires limités au jour même + compte requis + bouton Signaler + RLS |
| Droits d’auteur sur chants V2 | Blocage légal / retrait hébergeur | Uniquement chants libres de droits ou accord écrit d’artistes/chorales |
