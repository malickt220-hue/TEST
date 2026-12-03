import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

import {
    creerPIN,
    verifierPIN,
    possedePIN
} from "./securite-pin.js";

// CONFIGURATION SUPABASE
const SUPABASE_URL = "https://zgeyubvutkcwcskoshcd.supabase.co";
const SUPABASE_KEY = "sb_publishable_wyRn7S0kg6xC1mNSToYfmA_YRos-9bS";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
    }
});

// CONFIGURATION LOCALE
const CLE_COMPTES = "snape_comptes_locaux";
const CLE_PROFIL_ACTIF = "snape_profil_actif";
const CLE_DATE_VERIFICATION = "snape_profil_verifie_le";
const DUREE_AUTORISATION_HORS_LIGNE = 7 * 24 * 60 * 60 * 1000;

// ELEMENTS HTML
const formulaire = document.getElementById("connexionForm");
const bouton = document.getElementById("btnConnexion");
const champEmail = document.getElementById("email");
const champPassword = document.getElementById("password");
const message = document.getElementById("message");
const etatConnexion = document.getElementById("etatConnexion");
const togglePassword = document.getElementById("togglePassword");

const zoneCreationPin = document.getElementById("zoneCreationPin");
const zonePin = document.getElementById("zonePin");

const nouveauPin = document.getElementById("nouveauPin");
const confirmationPin = document.getElementById("confirmationPin");
const btnCreerPin = document.getElementById("btnCreerPin");

const emailPin = document.getElementById("emailPin");
const pinConnexion = document.getElementById("pinConnexion");
const btnVerifierPin = document.getElementById("btnVerifierPin");
const btnRetourConnexion = document.getElementById("btnRetourConnexion");

// VARIABLES
let profilEnAttente = null;
let zoneActive = "connexion";

// ERREUR DE COMPTE REFUSE
class ErreurCompte extends Error {}

// ICONES
function actualiserIcones() {
    if (window.lucide) {
        window.lucide.createIcons();
    }
}

// MESSAGES
function afficherMessage(texte, type = "") {
    if (!message) return;
    message.textContent = texte;
    message.className = type;
}

// AFFICHAGE DES ZONES
function afficherZone(zone) {
    zoneActive = zone;

    if (formulaire) formulaire.hidden = zone !== "connexion";
    if (zoneCreationPin) zoneCreationPin.hidden = zone !== "creation";
    if (zonePin) zonePin.hidden = zone !== "pin";

    if (zone === "connexion") {
        afficherMessage("");
    }
    actualiserIcones();
}

// ETAT INTERNET
function actualiserEtatConnexion() {
    if (!etatConnexion) return;

    if (navigator.onLine) {
        etatConnexion.textContent = "Connexion Internet disponible";
        etatConnexion.className = "etat-connexion success";
    } else {
        etatConnexion.textContent =
            "Mode hors connexion : accès avec votre PIN";
        etatConnexion.className = "etat-connexion error";
    }
}

window.addEventListener("online", actualiserEtatConnexion);

window.addEventListener("offline", () => {
    actualiserEtatConnexion();

    // Ne pas interrompre la création du PIN
    if (zoneActive === "creation") return;

    afficherZone("pin");
    afficherMessage(
        "Internet indisponible. Utilisez votre PIN personnel.",
        "error"
    );
});

// AFFICHER / MASQUER LE MOT DE PASSE
function actualiserBoutonPassword() {
    if (!togglePassword || !champPassword) return;

    const visible = champPassword.type === "text";
    togglePassword.innerHTML = visible
        ? '<i data-lucide="eye-off"></i>'
        : '<i data-lucide="eye"></i>';
    togglePassword.setAttribute(
        "aria-label",
        visible ? "Masquer le mot de passe" : "Afficher le mot de passe"
    );
    togglePassword.setAttribute(
        "title",
        visible ? "Masquer le mot de passe" : "Afficher le mot de passe"
    );
    togglePassword.setAttribute("aria-pressed", visible ? "true" : "false");
    actualiserIcones();
}

if (togglePassword && champPassword) {
    actualiserBoutonPassword();

    togglePassword.addEventListener("click", function () {
        const visible = champPassword.type === "text";
        champPassword.type = visible ? "password" : "text";
        actualiserBoutonPassword();
        champPassword.focus();
    });
}

// VERIFICATION DU PROFIL
function verifierProfil(profil) {
    if (!profil) {
        throw new ErreurCompte("Votre profil utilisateur est introuvable.");
    }
    if (profil.statut !== "actif") {
        throw new ErreurCompte(
            "Votre compte n'est pas autorisé. Contactez l'administrateur."
        );
    }
    if (!["admin", "enqueteur"].includes(profil.role)) {
        throw new ErreurCompte("Votre rôle utilisateur n'est pas reconnu.");
    }
}

// STOCKAGE DES COMPTES LOCAUX
function lireComptesLocaux() {
    try {
        return JSON.parse(localStorage.getItem(CLE_COMPTES) || "{}");
    } catch (erreur) {
        console.error("Erreur de lecture des comptes locaux :", erreur);
        return {};
    }
}

function enregistrerProfilLocal(profil) {
    const comptes = lireComptesLocaux();
    const email = profil.email?.trim().toLowerCase();

    if (!email) {
        throw new Error("Adresse e-mail du compte introuvable.");
    }

    const maintenant = new Date().toISOString();
    const donnees = JSON.stringify(profil);

    comptes[email] = { profil, verifieLe: maintenant };

    localStorage.setItem(CLE_COMPTES, JSON.stringify(comptes));
    localStorage.setItem(CLE_PROFIL_ACTIF, donnees);
    sessionStorage.setItem(CLE_PROFIL_ACTIF, donnees);
    localStorage.setItem(CLE_DATE_VERIFICATION, maintenant);
}

function supprimerProfilLocal(email) {
    const comptes = lireComptesLocaux();

    if (email) {
        delete comptes[email.trim().toLowerCase()];
    }

    localStorage.setItem(CLE_COMPTES, JSON.stringify(comptes));
    localStorage.removeItem(CLE_PROFIL_ACTIF);
    localStorage.removeItem(CLE_DATE_VERIFICATION);
    sessionStorage.removeItem(CLE_PROFIL_ACTIF);
}

function lireProfilLocalParEmail(email) {
    if (!email) return null;

    const comptes = lireComptesLocaux();
    const compte = comptes[email.trim().toLowerCase()];

    if (!compte || !compte.profil || !compte.verifieLe) {
        return null;
    }

    const date = new Date(compte.verifieLe).getTime();
    if (!Number.isFinite(date)) return null;

    const age = Date.now() - date;
    if (age < 0 || age > DUREE_AUTORISATION_HORS_LIGNE) {
        return null;
    }

    try {
        verifierProfil(compte.profil);
        return compte.profil;
    } catch (erreur) {
        return null;
    }
}

// REDIRECTION SELON LE ROLE
function redirigerSelonRole(profil) {
    if (profil.role === "admin") {
        window.location.replace("admin.html");
        return;
    }
    if (profil.role === "enqueteur") {
        window.location.replace("enqueteur.html");
        return;
    }
}

// CHARGER LE PROFIL SUPABASE
async function chargerProfil(user) {
    const { data: profil, error } = await supabase
        .from("profiles")
        .select("id, nom_complet, role, statut")
        .eq("id", user.id)
        .single();

    if (error) {
        // Aucune ligne trouvée : profil inexistant (et non panne réseau)
        if (error.code === "PGRST116") {
            throw new ErreurCompte("Votre profil utilisateur est introuvable.");
        }
        throw error;
    }

    verifierProfil(profil);

    const profilComplet = {
        ...profil,
        email: user.email?.trim().toLowerCase()
    };

    enregistrerProfilLocal(profilComplet);
    return profilComplet;
}

// PREPARER LA CREATION DU PIN
async function preparerCreationPIN(profil) {
    const existe = await possedePIN(profil.id);

    if (existe) {
        redirigerSelonRole(profil);
        return;
    }

    profilEnAttente = profil;
    afficherZone("creation");
    afficherMessage(
        "Première connexion sur cet appareil. Créez votre PIN personnel à 6 chiffres.",
        "success"
    );
}

// CREER LE PIN
btnCreerPin?.addEventListener("click", async function () {
    afficherMessage("");

    if (!profilEnAttente) {
        afficherMessage(
            "Votre compte n'a pas été identifié. Reconnectez-vous.",
            "error"
        );
        return;
    }

    const pin = nouveauPin.value.trim();
    const confirmation = confirmationPin.value.trim();

    if (!/^[0-9]{6}$/.test(pin)) {
        afficherMessage("Le PIN doit contenir exactement 6 chiffres.", "error");
        return;
    }
    if (pin !== confirmation) {
        afficherMessage("Les deux codes PIN ne correspondent pas.", "error");
        return;
    }

    btnCreerPin.disabled = true;

    try {
        await creerPIN(profilEnAttente.id, pin);
        afficherMessage("Votre PIN a été enregistré avec succès.", "success");
        redirigerSelonRole(profilEnAttente);
    } catch (erreur) {
        console.error("Erreur création PIN :", erreur);
        afficherMessage(
            erreur.message || "Impossible de créer votre PIN.",
            "error"
        );
    } finally {
        btnCreerPin.disabled = false;
    }
});

// CONNEXION HORS LIGNE AVEC PIN
btnVerifierPin?.addEventListener("click", async function () {
    afficherMessage("");

    const email = emailPin.value.trim().toLowerCase();
    const pin = pinConnexion.value.trim();

    if (!email) {
        afficherMessage("Veuillez saisir votre adresse e-mail.", "error");
        return;
    }
    if (!/^[0-9]{6}$/.test(pin)) {
        afficherMessage("Veuillez saisir un PIN valide à 6 chiffres.", "error");
        return;
    }

    btnVerifierPin.disabled = true;

    try {
        const profil = lireProfilLocalParEmail(email);

        if (!profil) {
            throw new Error(
                "Aucun accès hors connexion valide pour ce compte. Connectez-vous à Internet."
            );
        }

        await verifierPIN(profil.id, pin);

        afficherMessage("PIN correct. Ouverture de votre espace...", "success");
        sessionStorage.setItem(CLE_PROFIL_ACTIF, JSON.stringify(profil));
        redirigerSelonRole(profil);
    } catch (erreur) {
        console.error("Erreur accès PIN :", erreur);
        afficherMessage(
            erreur.message || "Impossible de vérifier votre PIN.",
            "error"
        );
    } finally {
        btnVerifierPin.disabled = false;
    }
});

// RETOUR A LA CONNEXION INTERNET
btnRetourConnexion?.addEventListener("click", function () {
    if (!navigator.onLine) {
        afficherMessage(
            "Une connexion Internet est nécessaire pour utiliser votre mot de passe.",
            "error"
        );
        return;
    }
    afficherZone("connexion");
});

// CONNEXION AVEC EMAIL ET MOT DE PASSE
formulaire?.addEventListener("submit", async function (e) {
    e.preventDefault();
    afficherMessage("");

    if (!navigator.onLine) {
        afficherMessage(
            "Internet est nécessaire pour une connexion avec mot de passe. Utilisez votre PIN.",
            "error"
        );
        return;
    }

    const email = champEmail.value.trim().toLowerCase();
    const password = champPassword.value;

    if (!email || !password) {
        afficherMessage(
            "Veuillez renseigner votre adresse e-mail et votre mot de passe.",
            "error"
        );
        return;
    }

    bouton.disabled = true;
    bouton.textContent = "Connexion en cours...";

    try {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password
        });

        if (error) {
            throw new Error("Adresse e-mail ou mot de passe incorrect.");
        }
        if (!data.user) {
            throw new Error("Impossible de récupérer votre compte utilisateur.");
        }

        const profil = await chargerProfil(data.user);
        await preparerCreationPIN(profil);

    } catch (erreur) {
        console.error("Erreur connexion :", erreur);

        if (erreur instanceof ErreurCompte) {
            supprimerProfilLocal(champEmail.value);
        }
        await supabase.auth.signOut();

        afficherMessage(
            erreur instanceof ErreurCompte || erreur.message?.includes("incorrect")
                ? erreur.message
                : "Connexion impossible. Vérifiez votre réseau et réessayez.",
            "error"
        );
    } finally {
        bouton.disabled = false;
        bouton.textContent = "Se connecter";
    }
});

// VERIFICATION DE LA SESSION EXISTANTE
async function verifierSessionExistante() {
    if (!navigator.onLine) {
        afficherZone("pin");
        return;
    }

    try {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;

        if (!data.session) {
            afficherZone("connexion");
            return;
        }

        const profil = await chargerProfil(data.session.user);
        await preparerCreationPIN(profil);

    } catch (erreur) {
        console.error("Erreur de vérification de session :", erreur);

        // Compte refusé : on coupe l'accès et on efface le cache local
        if (erreur instanceof ErreurCompte) {
            const { data } = await supabase.auth.getSession();
            supprimerProfilLocal(data?.session?.user?.email);
            await supabase.auth.signOut();
            afficherZone("connexion");
            afficherMessage(erreur.message, "error");
            return;
        }

        // Problème réseau : on garde la session et on propose le PIN
        afficherZone("pin");
        afficherMessage(
            "Impossible de joindre le serveur. Utilisez votre PIN personnel.",
            "error"
        );
    }
}

// INITIALISATION
async function demarrer() {
    actualiserEtatConnexion();
    actualiserIcones();
    await verifierSessionExistante();
}

demarrer();
