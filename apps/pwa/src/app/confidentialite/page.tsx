import Link from 'next/link';

export default function PrivacyPage() {
  return (
    <main className="kedem-container">
      <div className="kedem-card">
        <h1 className="kedem-serif" style={{ marginTop: 0 }}>
          Politique de confidentialité — Kédem
        </h1>
        <p style={{ lineHeight: 1.65 }}>
          Kédem adopte une approche <strong>Guest-First</strong> : aucune inscription n’est requise pour lire la Bible, consulter la liturgie du jour ou programmer vos rappels.
        </p>
        <p style={{ lineHeight: 1.65 }}>
          <strong>Données locales :</strong> vos favoris, surlignages, notes et préférences restent stockés sur votre appareil (IndexedDB / SQLite).
        </p>
        <p style={{ lineHeight: 1.65 }}>
          <strong>Données cloud (optionnelles) :</strong> si vous créez un compte pour synchroniser vos notes ou publier un commentaire du jour, seule votre adresse e-mail et vos éléments synchronisés sont stockés sur Supabase avec chiffrement et isolation par ligne (RLS). Vous pouvez demander ou effectuer la suppression de votre compte et de vos données à tout moment.
        </p>
        <div className="kedem-pill-row">
          <Link href="/app" className="kedem-btn primary" style={{ textDecoration: 'none' }}>
            Ouvrir Kédem
          </Link>
          <Link href="/" className="kedem-btn" style={{ textDecoration: 'none' }}>
            Accueil
          </Link>
        </div>
      </div>
    </main>
  );
}
