import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Manifeste de version utilisé par l'application Android (Option A : mise à jour In-App).
 * Mettre à jour ANDROID_LATEST_VERSION_CODE / ANDROID_LATEST_VERSION_NAME lors d'une nouvelle release APK.
 */
export async function GET() {
  const rawCode = Number.parseInt(process.env.ANDROID_LATEST_VERSION_CODE ?? '4', 10);
  const versionCode = Number.isFinite(rawCode) && rawCode > 0 ? rawCode : 4;
  const versionName = process.env.ANDROID_LATEST_VERSION_NAME?.trim() || '0.4.0';
  const apkUrl =
    process.env.ANDROID_APK_URL?.trim() ||
    'https://kedem-virid.vercel.app/downloads/kedem-android.apk';
  const notes =
    process.env.ANDROID_RELEASE_NOTES?.trim() ||
    'Accueil interactif en 8 cartes avec prière d’ouverture, profil spirituel et lecteur biblique épuré.';

  return NextResponse.json(
    {
      versionCode,
      versionName,
      apkUrl,
      notes,
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    },
  );
}
