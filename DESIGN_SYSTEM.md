# Design System — Kédem

## 1. Adaptation Automatique Jour / Nuit (`prefers-color-scheme`)

L’application suit par défaut le réglage système du téléphone (**Automatique**), tout en laissant à l’utilisateur la possibilité de forcer l’une des deux ambiances :

### Ambiance 1 — « Soleil d’Orient » (Mode Clair)
Pensée pour réduire la fatigue oculaire (zéro blanc clinique agressif) :
- **Fond principal** : `#F9F2DA` (beige solaire très pâle) avec halo doré diffus en haut de page.
- **Cartes de lecture** : `#FFFDF5` (ivoire chaud, opaque pour un contraste net).
- **Contrôles doux** : `#EFE5C4` (sable chaud).
- **Encre principale** : `#221B10` (brun-basalte profond).
- **Encre secondaire** : `#635640`.
- **Accent principal** : `#1D3F8F` (bleu lapis-lazuli).
- **Accent liturgique** : `#8F5C10` (or encens).

### Ambiance 2 — « Nuit Étoilée » (Mode Sombre)
Une nuit contemplative au lieu d’un fond noir/gris plat :
- **Fond principal** : `#091024` (bleu nuit céleste) + fines étoiles SVG statiques et halos doux dorés/bleutés dans les zones d’arrière-plan.
- **Cartes de lecture** : `rgba(16, 26, 54, 0.88)` — aucune étoile ne passe derrière les lettres pour garantir une lecture reposante.
- **Encre principale** : `#F3EFE2` (ivoire étoilé, non éblouissant).
- **Encre secondaire** : `#A8B7D8`.
- **Accent principal** : `#E8BE5A` (or étoile).

---

## 2. Règles « Liquid Glass » & Multi-Appareils

1. **Zones autorisées** : le verre translucide (`backdrop-filter: blur(22px) saturate(180%)` + bordure spéculaire supérieure) s’applique **exclusivement aux couches flottantes** : barre d’onglets en pilule, barre d’outils Bible, barre d’action sur verset, aperçu de notification et futur mini-lecteur audio V2.
2. **Zones interdites** : jamais de verre flouté derrière les textes longs de la Bible ou de la liturgie.
3. **Compatibilité matérielle** :
   - **iOS PWA (iOS 15, 16, 17, 18, 26+)** : rendu CSS Liquid Glass complet (`-webkit-backdrop-filter`), limité à 2 surfaces simultanées à l’écran, avec marges `env(safe-area-inset-*)`.
   - **Android 12+** : flou matériel léger (`RenderEffect`) sur les surfaces flottantes (désactivable en mode économie d’énergie).
   - **Android 8 à 11** : repli automatique vers une surface opaque Material 3 propre (zéro lag sur 2 Go de RAM).
4. **Accessibilité** : respect strict de `prefers-reduced-transparency` et `prefers-reduced-motion`.

---

## 3. Typographie

Toutes les polices sélectionnées supportent intégralement les accents français (`é, è, ê, à, ç, œ, « »`) et les chiffres tabulaires :

| Paire | Écritures & Titres (Serif) | Interface & Contrôles (Sans) | Usage |
|---|---|---|---|
| **2. Monastique & Lisible** *(choisie)* | `Literata` | `DM Sans` | Conçue pour la lecture prolongée sur petits écrans, chiffres tabulaires & accents FR |
| **1. Missel Moderne** | `Newsreader` | `Plus Jakarta Sans` | Équilibre éditorial chaleureux et moderne |
| **3. Classique Sacrée** | `Source Serif 4` | `Outfit` | Structure solennelle + rondeurs adaptées aux pilules Liquid Glass |

Prototype interactif testable dans [design/index.html](./design/index.html).
