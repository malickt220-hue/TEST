import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

import {
    confirmerAction,
    afficherErreur
} from "./dialogues.js";

// =====================================
// CONFIGURATION SUPABASE
// =====================================

const SUPABASE_URL = "https://zgeyubvutkcwcskoshcd.supabase.co";
const SUPABASE_KEY = "sb_publishable_wyRn7S0kg6xC1mNSToYfmA_YRos-9bS";

export const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

const CLE_PROFIL = "snape_profil_actif";

// =====================================
// CHARGEMENT DU CSS DES DIALOGUES
// =====================================

function chargerStyleDialogues() {
    if (document.querySelector('link[href*="dialogues.css"]')) {
        return;
    }

    const lien = document.createElement("link");
    lien.rel = "stylesheet";
    lien.href = "./dialogues.css";

    document.head.appendChild(lien);
}

chargerStyleDialogues();

// =====================================
// MENU LATERAL
// =====================================

const menuHTML = `
<aside class="sidebar" id="sidebar">

    <div class="sidebar-brand">
        <div class="brand-icon">
            <i data-lucide="droplets"></i>
        </div>

        <div>
            <h2>SNAPE AQUA</h2>
            <span>AFRICA</span>
        </div>
    </div>

    <div class="sidebar-label">MENU PRINCIPAL</div>

    <nav class="sidebar-nav">

        <a href="enqueteur.html"
           class="nav-link"
           data-page="enqueteur.html">
            <i data-lucide="layout-dashboard"></i>
            <span>Tableau de bord</span>
        </a>

        <a href="fiches.html"
           class="nav-link"
           data-page="fiches.html">
            <i data-lucide="construction"></i>
            <span>Ouvrage forage</span>
        </a>

        <a href="OFM.html"
           class="nav-link"
           data-page="ofm.html">
            <i data-lucide="shovel"></i>
            <span>Ouvrage forage manuel</span>
        </a>

        <a href="ouvrage-aep.html"
           class="nav-link"
           data-page="ouvrage-aep.html">
            <i data-lucide="waves"></i>
            <span>Ouvrage AEP</span>
        </a>

        <a href="ouvrage-loc.html"
           class="nav-link"
           data-page="ouvrage-loc.html">
            <i data-lucide="map-pin"></i>
            <span>Ouvrage localité</span>
        </a>

        <a href="#"
           class="nav-link nav-link-disabled"
           aria-disabled="true"
           tabindex="-1">
            <i data-lucide="faucet"></i>
            <span>Ouvrage AEP fontaine</span>
        </a>

        <a href="#"
           class="nav-link nav-link-disabled"
           aria-disabled="true"
           tabindex="-1">
            <i data-lucide="cylinder"></i>
            <span>Ouvrage AEP réservoir</span>
        </a>

        <a href="mon-profil.html"
           class="nav-link"
           data-page="mon-profil.html">
            <i data-lucide="user-round"></i>
            <span>Mon profil</span>
        </a>

    </nav>

    <div class="sidebar-footer">

        <div class="profile-card">
            <div class="profile-avatar" id="profilAvatar">E</div>

            <div class="profile-info">
                <strong id="nomEnqueteur">Chargement...</strong>
                <span>Enquêteur</span>
            </div>
        </div>

        <button id="btnDeconnexion"
                class="btn-deconnexion"
                type="button">
            <i data-lucide="log-out"></i>
            <span>Déconnexion</span>
        </button>

    </div>

</aside>
`;

// =====================================
// TITRES DES PAGES
// =====================================

const titresPages = {
    "enqueteur.html": "Tableau de bord",
    "fiches.html": "Ouvrage forage",
    "ofm.html": "Ouvrage forage manuel",
    "ouvrage-aep.html": "Ouvrage AEP",
    "ouvrage-loc.html": "Ouvrage localité",
    "mon-profil.html": "Mon profil"
};

// =====================================
// BARRE SUPERIEURE COMMUNE
// =====================================

function obtenirTitrePage(ancienTitre = "") {
    const page = window.location.pathname
        .split("/")
        .pop()
        .toLowerCase();

    return titresPages[page]
        || ancienTitre
        || document.title.split("|")[0].trim()
        || "Espace enquêteur";
}

function initialiserTopbar() {
    let conteneur = document.getElementById(
        "topbarEnqueteurContainer"
    );

    let ancienTitre = "";

    // Récupération de l'ancienne barre si elle existe
    if (!conteneur) {
        const ancienneTopbar = document.querySelector(
            ".main-content > .topbar"
        );

        if (ancienneTopbar) {
            const titre = ancienneTopbar.querySelector("h1");

            if (titre) {
                ancienTitre = titre.textContent.trim();
            }

            conteneur = document.createElement("div");
            conteneur.id = "topbarEnqueteurContainer";

            ancienneTopbar.replaceWith(conteneur);
        }
    }

    if (!conteneur) {
        console.error(
            "Conteneur de la barre supérieure introuvable."
        );
        return;
    }

    const titrePage = obtenirTitrePage(ancienTitre);

    conteneur.innerHTML = `
        <header class="topbar">

            <button
                id="btnMenu"
                class="btn-menu"
                type="button"
                aria-label="Ouvrir le menu"
                aria-expanded="false"
            >
                <i data-lucide="menu"></i>
            </button>

            <div class="topbar-title">
                <h1>${titrePage}</h1>
            </div>

            <div class="topbar-actions">

                <button
                    class="btn-topbar"
                    id="btnSynchronisation"
                    type="button"
                    title="Synchronisation"
                    aria-label="Synchronisation"
                >
                    <i data-lucide="refresh-cw"></i>
                </button>

                <button
                    class="btn-topbar"
                    id="btnImpression"
                    type="button"
                    title="Centre d'impression"
                    aria-label="Centre d'impression"
                >
                    <i data-lucide="printer"></i>
                </button>

                <button
                    class="btn-topbar"
                    id="btnNotifications"
                    type="button"
                    title="Notifications"
                    aria-label="Notifications"
                >
                    <i data-lucide="bell"></i>
                </button>

            </div>

        </header>
    `;

    if (window.lucide) {
        window.lucide.createIcons();
    }
}

// =====================================
// INITIALISATION DU MENU
// =====================================

function initialiserMenu() {
    const conteneur = document.getElementById(
        "menuEnqueteurContainer"
    );

    if (!conteneur) {
        console.error(
            "Conteneur du menu enquêteur introuvable."
        );
        return;
    }

    conteneur.innerHTML = menuHTML;

    initialiserTopbar();
    initialiserNavigation();
    initialiserMenuMobile();
    initialiserProfil();
    initialiserDeconnexion();

    if (window.lucide) {
        window.lucide.createIcons();
    }

    document.dispatchEvent(
        new Event("menuEnqueteurCharge")
    );
}

// =====================================
// NAVIGATION ACTIVE
// =====================================

function initialiserNavigation() {
    const pageActuelle = window.location.pathname
        .split("/")
        .pop()
        .toLowerCase();

    document.querySelectorAll(".nav-link").forEach(lien => {
        const pageLien = (
            lien.getAttribute("data-page") || ""
        ).toLowerCase();

        if (pageLien === pageActuelle) {
            lien.classList.add("active");
        } else {
            lien.classList.remove("active");
        }

        if (lien.classList.contains("nav-link-disabled")) {
            lien.addEventListener("click", evenement => {
                evenement.preventDefault();
            });
        }
    });
}

// =====================================
// MENU MOBILE
// =====================================

function initialiserMenuMobile() {
    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("sidebarOverlay");
    const bouton = document.getElementById("btnMenu");

    if (!sidebar || !overlay || !bouton) {
        console.error("Éléments du menu mobile introuvables.");
        return;
    }

    function ouvrirMenu() {
        sidebar.classList.add("open");
        overlay.classList.add("active");
        document.body.classList.add("menu-open");

        bouton.setAttribute("aria-expanded", "true");
        bouton.setAttribute("aria-label", "Fermer le menu");

        bouton.innerHTML = '<i data-lucide="x"></i>';

        if (window.lucide) {
            window.lucide.createIcons();
        }
    }

    function fermerMenu() {
        sidebar.classList.remove("open");
        overlay.classList.remove("active");
        document.body.classList.remove("menu-open");

        bouton.setAttribute("aria-expanded", "false");
        bouton.setAttribute("aria-label", "Ouvrir le menu");

        bouton.innerHTML = '<i data-lucide="menu"></i>';

        if (window.lucide) {
            window.lucide.createIcons();
        }
    }

    bouton.addEventListener("click", () => {
        const menuOuvert = sidebar.classList.contains("open");

        if (menuOuvert) {
            fermerMenu();
        } else {
            ouvrirMenu();
        }
    });

    overlay.addEventListener("click", fermerMenu);

    document.addEventListener("keydown", evenement => {
        if (evenement.key === "Escape") {
            fermerMenu();
        }
    });

    document.querySelectorAll(".sidebar-nav a").forEach(lien => {
        lien.addEventListener("click", () => {
            if (window.innerWidth <= 768) {
                fermerMenu();
            }
        });
    });

    window.addEventListener("resize", () => {
        if (window.innerWidth > 768) {
            fermerMenu();
        }
    });
}
// =====================================
// PROFIL DANS LE MENU
// =====================================

function initialiserProfil() {
    const nomElement = document.getElementById("nomEnqueteur");
    const avatarElement = document.getElementById("profilAvatar");

    if (!nomElement || !avatarElement) {
        return;
    }

    let profil = null;

    try {
        const donnees =
            sessionStorage.getItem(CLE_PROFIL)
            || localStorage.getItem(CLE_PROFIL);

        if (donnees) {
            profil = JSON.parse(donnees);
        }
    } catch (erreur) {
        console.error("Erreur de lecture du profil :", erreur);
    }

    if (!profil) {
        nomElement.textContent = "Enquêteur";
        avatarElement.textContent = "E";
        return;
    }

    const nom = profil.nom_complet || "Enquêteur";

    nomElement.textContent = nom;
    avatarElement.textContent = nom.charAt(0).toUpperCase();
}

// =====================================
// DECONNEXION
// =====================================

function initialiserDeconnexion() {
    const bouton = document.getElementById("btnDeconnexion");

    if (!bouton) {
        return;
    }

    bouton.addEventListener("click", async () => {
        const confirmation = await confirmerAction({
            titre: "Déconnexion",
            message: "Voulez-vous vraiment vous déconnecter ?",
            texteConfirmer: "Se déconnecter",
            texteAnnuler: "Annuler"
        });

        if (!confirmation) {
            return;
        }

        try {
            const { error } = await supabase.auth.signOut();

            if (error) {
                throw error;
            }

            sessionStorage.removeItem(CLE_PROFIL);
            localStorage.removeItem(CLE_PROFIL);

            window.location.href = "connexion.html";

        } catch (erreur) {
            console.error("Erreur de déconnexion :", erreur);

            afficherErreur(
                "La déconnexion a échoué. Veuillez réessayer."
            );
        }
    });
}

// =====================================
// ACTIVATION DU MODE HORS CONNEXION
// =====================================

function enregistrerServiceWorker() {

    if (!("serviceWorker" in navigator)) {
        console.warn("Service Worker non disponible.");
        return;
    }

    if (
        location.protocol !== "https:" &&
        location.hostname !== "localhost"
    ) {
        console.warn(
            "Le mode hors connexion nécessite HTTPS ou localhost."
        );
        return;
    }

    navigator.serviceWorker.register("./service-worker.js", {
        scope: "./"
    })
    .then(registration => {
        console.log(
            "Service Worker activé :",
            registration.scope
        );
    })
    .catch(erreur => {
        console.error(
            "Erreur d'activation du Service Worker :",
            erreur
        );
    });
}

enregistrerServiceWorker();



// =====================================
// DEMARRAGE
// =====================================

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initialiserMenu
    );
} else {
    initialiserMenu();
}