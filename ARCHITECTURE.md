# Architecture Technique — Kédem

## 1. Vue d’ensemble (Monorepo envisagé)

```text
kedem/
├── apps/
│   ├── android/          # Kotlin + Jetpack Compose + SQLite + AlarmManager
│   └── pwa/              # Next.js (App Router) + IndexedDB + Web Push API
├── data/
│   ├── sources/          # Textes domaine public (USFM / XML / OSIS)
│   ├── lectionary/       # Table liturgique annuelle (A/B/C, semaines paires/impaires)
│   ├── themes/           # Corpus curaté de versets par thème
│   └── scripts/          # Générateurs SQLite (Android) & JSON (PWA)
├── supabase/
│   ├── migrations/       # Schéma PostgreSQL + Politiques RLS
│   └── seed.sql
└── design/               # Prototype interactif & Design System
```

---

## 2. Base de Données Locale (100 % Hors-Ligne)

Embarquée dans l’APK Android (`SQLite`) et mise en cache au premier lancement sur la PWA (`IndexedDB`).

### Tables principales
- `translations(id, code, name, language, book_count, is_public_domain)` — ex: `fr_crampon`, `en_douay`, `ee_biblia` (à venir).
- `books(id, translation_id, book_order, slug, name, testament, is_deuterocanonical)` — 73 livres complets.
- `verses(id, translation_id, book_id, chapter, verse, text)` + index `FTS5` sur Android pour la recherche instantanée.
- `psalm_mapping(vulgate_num, hebrew_num, notes)` — résout l’écart liturgique catholique (ex: Ps 22 Vulgate ↔ Ps 23 Hébreu).
- `themes(id, slug, label_fr, label_en)` & `verse_themes(verse_ref, theme_id)` — 12 thèmes spirituels.
- `lectionary_readings(cycle_key, reading_type, ref_display, start_ref, end_ref)` — 1ère lecture, Psaume, 2e lecture, Évangile.

---

## 3. Moteur Liturgique Hors-Ligne

1. À partir de la date du téléphone, l’algorithme calcule le **dimanche de Pâques** (algorithme de Meeus/Butcher), puis déduit :
   - le Mercredi des Cendres (`Pâques - 46 jours`), l’Ascension (`+39 j`), la Pentecôte (`+49 j`), le 1er dimanche de l’Avent ;
   - l’année dominicale (`A`, `B`, `C`) et l’année fériale (`I` ou `II`) ;
   - la couleur liturgique (*Vert, Blanc, Violet, Rouge*).
2. Il interroge `lectionary_readings` puis extrait les versets depuis la base locale dans la langue active.
3. Quand une connexion internet existe, une **synchronisation optionnelle** peut enrichir avec les fêtes locales/diocésaines (ex: solennités propres au Togo).

---

## 4. Base de Données Cloud — Supabase (PostgreSQL + RLS)

### Tables
- `profiles` : `id` (lié à `auth.users`), `display_name`, `preferred_lang`, `liturgy_view_mode` (`gospel_only` | `full_missal`), `role` (`user` | `admin`).
- `user_sync_items` : favoris, surlignages (couleur), notes personnelles — `RLS : auth.uid() = user_id`.
- `daily_comments` : `id`, `liturgy_date`, `user_id`, `content`, `status` (`visible` | `hidden`), `created_at` — lecture publique si `visible`, écriture réservée aux utilisateurs authentifiés, suppression/masquage par auteur ou `admin`.
- `comment_reports` : `id`, `comment_id`, `reporter_id`, `reason`, `created_at` — insertion par utilisateur connecté, lecture par `admin` uniquement.
- `push_subscriptions` : `user_id` ou `install_id`, `platform` (`web_ios` | `android`), `endpoint_json`, `verse_frequency` (0–6), `window_start`, `window_end`, `selected_themes[]`, `prayer_schedules_json`, `timezone`.
- *(V2)* `audio_playlists` & `audio_tracks` : `id`, `title`, `category`, `cover_url`, `audio_url`, `duration_sec`, `is_published`, `sort_order` — lecture publique si `is_published = true`, écriture réservée au rôle `admin`.

---

## 5. Système de Notifications & Compatibilité Appareils

### Android Natif (Cible `minSdk 26` / Android 8.0+)
- **Versets & Prières 100 % hors-ligne** via `AlarmManager` + `BroadcastReceiver` (`BOOT_COMPLETED` pour restaurer après redémarrage).
- **Android 13+ (API 33+)** : demande contextuelle de `POST_NOTIFICATIONS` lors de l’activation du premier rappel.
- **Android 12/14+** : vérification de `canScheduleExactAlarms()`, avec repli propre sur alarme fenêtrée si l’utilisateur refuse l’alarme exacte.
- **Surcouches constructeurs (Tecno, Infinix, Xiaomi)** : écran d’assistance pour exclure Kédem de l’optimisation agressive de batterie.

### iOS PWA (Safari)
- **Liquid Glass CSS** (`-webkit-backdrop-filter` / `backdrop-filter`) compatible dès **iOS 15+**, incluant **iOS 18** et versions ultérieures, sur tous les modèles d’iPhone (pas uniquement récents), en limitant le flou à 2 barres fixes maximum pour préserver les performances GPU.
- **Web Push** : disponible à partir d’**iOS 16.4+** uniquement après ajout sur l’écran d’accueil. Sur iOS < 16.4, l’interface masque les contrôles de notification push et affiche un message clair d’incompatibilité iOS.
- **Envoi côté serveur** : route Next.js sécurisée déclenchée périodiquement par cron, qui calcule les créneaux selon le `timezone` et la plage horaire de chaque abonné.

---

## 6. Architecture V2 — Playlists Audio Chrétiennes

- **Streaming léger** : fichiers encodés en `AAC / Opus` (64–96 kbps) stockés sur un bucket Storage (Supabase / Cloudflare R2).
- **Mode hors-ligne sélectif** : téléchargement manuel par playlist dans le cache local (Android `ExoPlayer/Media3` + Cache ; PWA `Cache API` / `IndexedDB`) pour ne pas alourdir l’application de base.
- **Lecture arrière-plan** : service média Android (`Media3`) avec contrôles sur écran verrouillé ; API `MediaSession` sur PWA.
