const FONT_LABELS = {
  missel: {
    serif: "Newsreader — « Au commencement était le Verbe. »",
    sans: "Plus Jakarta Sans — 3 versets/jour • 06:00 → 21:00",
  },
  monastique: {
    serif: "Literata — « Au commencement était le Verbe. »",
    sans: "DM Sans — 3 versets/jour • 06:00 → 21:00",
  },
  classique: {
    serif: "Source Serif 4 — « Au commencement était le Verbe. »",
    sans: "Outfit — 3 versets/jour • 06:00 → 21:00",
  },
};

const root = document.documentElement;

// Changement d'écran synchronisé (sidebar + tabbar + boutons internes)
function goToScreen(screenId) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  const target = document.getElementById(`screen-${screenId}`);
  if (target) target.classList.add("active");

  document.querySelectorAll("[data-go-screen]").forEach((btn) => {
    const isTabOrNav = btn.classList.contains("tab-item") || btn.classList.contains("page-nav-btn");
    if (isTabOrNav) {
      btn.classList.toggle("active", btn.dataset.goScreen === screenId);
    }
  });
}

document.querySelectorAll("[data-go-screen]").forEach((btn) => {
  btn.addEventListener("click", () => goToScreen(btn.dataset.goScreen));
});

// Plateforme : iOS Liquid Glass vs Android Material
document.querySelectorAll("[data-set-platform]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const platform = btn.dataset.setPlatform;
    root.dataset.platform = platform;
    document.querySelectorAll("[data-set-platform]").forEach((b) =>
      b.classList.toggle("active", b === btn)
    );
    const guide = document.getElementById("pwa-ios-guide");
    if (guide) guide.hidden = platform === "android";
  });
});

// Ambiance lumineuse : Soleil d'Orient (jaune doux) vs Nuit Étoilée
function setAmbiance(mode) {
  root.dataset.ambiance = mode;
  document.querySelectorAll("[data-set-ambiance]").forEach((b) =>
    b.classList.toggle("active", b.dataset.setAmbiance === mode)
  );
}

document.querySelectorAll("[data-set-ambiance]").forEach((btn) => {
  btn.addEventListener("click", () => setAmbiance(btn.dataset.setAmbiance));
});

const initialAmbiance = new URLSearchParams(window.location.search).get("ambiance");
if (initialAmbiance === "auto" || initialAmbiance === "soleil" || initialAmbiance === "etoiles") {
  setAmbiance(initialAmbiance);
}

// Paire typographique
document.querySelectorAll("[data-set-font]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const pair = btn.dataset.setFont;
    root.dataset.fontPair = pair;
    document.querySelectorAll("[data-set-font]").forEach((b) =>
      b.classList.toggle("active", b === btn)
    );
    document.getElementById("specimen-serif-name").textContent = FONT_LABELS[pair].serif;
    document.getElementById("specimen-sans-name").textContent = FONT_LABELS[pair].sans;
  });
});

// Mode Liturgique (Évangile seul vs Missel complet)
document.querySelectorAll("[data-liturgy-mode]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const mode = btn.dataset.liturgyMode;
    document.querySelectorAll("[data-liturgy-mode]").forEach((b) =>
      b.classList.toggle("active", b === btn)
    );
    document.getElementById("extra-readings").hidden = mode === "gospel";
  });
});

// Stepper fréquence versets (1 à 6/jour)
let freq = 3;
const freqValue = document.getElementById("freq-value");
document.getElementById("freq-minus").addEventListener("click", () => {
  freq = Math.max(1, freq - 1);
  freqValue.textContent = `${freq}/j`;
});
document.getElementById("freq-plus").addEventListener("click", () => {
  freq = Math.min(6, freq + 1);
  freqValue.textContent = `${freq}/j`;
});

// Sélection des thèmes & interrupteurs de prière
document.querySelectorAll(".theme-pill").forEach((pill) => {
  pill.addEventListener("click", () => pill.classList.toggle("selected"));
});

document.querySelectorAll(".toggle-switch").forEach((sw) => {
  sw.addEventListener("click", () => sw.classList.toggle("on"));
});

// Style de carte de partage WhatsApp
document.querySelectorAll("[data-card-pick]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.getElementById("share-canvas").dataset.cardStyle = btn.dataset.cardPick;
    document.querySelectorAll("[data-card-pick]").forEach((b) =>
      b.classList.toggle("active", b === btn)
    );
  });
});
