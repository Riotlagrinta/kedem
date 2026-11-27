import Link from 'next/link';

export default function TermsPage() {
  return (
    <main className="kedem-container">
      <div className="kedem-card">
        <h1 className="kedem-serif" style={{ marginTop: 0 }}>
          Conditions d’utilisation & Droits — Kédem
        </h1>
        <p style={{ lineHeight: 1.65 }}>
          <strong>Textes bibliques (73 livres) :</strong>
          <br />• Français : <em>Sainte Bible néo-Crampon Libre</em> (© 2022 Fraternité de Tibériade), distribuée sous licence Creative Commons Attribution – Partage dans les mêmes conditions 4.0 (CC BY-SA 4.0).
          <br />• Anglais : <em>World English Bible Catholic Edition</em> (Domaine public).
        </p>
        <p style={{ lineHeight: 1.65 }}>
          <strong>Espace communautaire :</strong> les commentaires sous l’Évangile du jour doivent rester respectueux. Tout membre peut signaler un contenu inapproprié via le bouton « Signaler » ; la modération se réserve le droit de masquer ou supprimer tout message abusif.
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
