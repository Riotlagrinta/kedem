#!/usr/bin/env python3
"""
Kédem — Script de validation structurelle (doctor.py)
Vérifie la présence des livrables clés du monorepo (Shared, PWA Next.js, Android, Data, Supabase).
"""

import sys
from pathlib import Path

APPS_ROOT = Path(__file__).resolve().parent

EXPECTED_FILES = [
    # Shared module (73 livres, liturgie, pipeline)
    "shared/types.ts",
    "shared/canon.ts",
    "shared/liturgy.ts",
    "shared/themes.ts",
    "shared/data-pipeline.ts",
    "shared/package.json",
    "shared/tsconfig.json",
    "shared/index.ts",

    # PWA module (Next.js App Router)
    "pwa/package.json",
    "pwa/next.config.ts",
    "pwa/tsconfig.json",
    "pwa/public/sw.js",
    "pwa/public/icon.svg",
    "pwa/src/app/layout.tsx",
    "pwa/src/app/page.tsx",
    "pwa/src/app/app/page.tsx",
    "pwa/src/components/LandingPage.tsx",
    "pwa/src/app/manifest.ts",
    "pwa/src/app/api/push/subscribe/route.ts",
    "pwa/src/app/api/push/dispatch/route.ts",

    # Android module
    "android/build.gradle.kts",
    "android/settings.gradle.kts",
    "android/app/build.gradle.kts",
    "android/app/src/main/AndroidManifest.xml",
    "android/app/src/main/res/values/strings.xml",
    "android/app/src/main/java/com/kedem/bible/KedemApplication.kt",
    "android/app/src/main/java/com/kedem/bible/MainActivity.kt",

    # Data & Supabase
    "../data/scripts/generate-data.ts",
    "../data/themes/starter-themes.json",
    "../data/lectionary/starter-lectionary.json",
    "../supabase/migrations/001_init_schema.sql",
    "../supabase/seed.sql",
]


def check_files() -> bool:
    missing = []
    existing = []

    for rel_path in EXPECTED_FILES:
        full_path = (APPS_ROOT / rel_path).resolve()
        if full_path.exists() and full_path.is_file():
            existing.append(rel_path)
        else:
            missing.append(rel_path)

    print("=" * 60)
    print("Kedem - Validation de la structure (doctor.py)")
    print("=" * 60)
    print(f"\nRacine: {APPS_ROOT}")
    print(f"Fichiers presents ({len(existing)}/{len(EXPECTED_FILES)}):")
    for f in existing:
        print(f"   [OK] {f}")

    if missing:
        print(f"\nFichiers manquants ({len(missing)}):")
        for f in missing:
            print(f"   [MANQUANT] {f}")
        return False

    print("\nTous les livrables structurels Phase 0 & Phase 1 sont presents.")
    print("Pensez a executer : npm run build:shared && npm run build:pwa && npm run lint && npm run test")
    return True


if __name__ == "__main__":
    sys.exit(0 if check_files() else 1)
