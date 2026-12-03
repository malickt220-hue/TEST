import { supabase } from "./menu-enqueteur.js";

import {
    confirmerAction,
    afficherSucces,
    afficherErreur
} from "./dialogues.js";

// =========================================
// ELEMENTS HTML - PROFIL
// =========================================

const profilNom = document.getElementById("profilNomComplet");
const profilAvatar = document.getElementById("profilAvatarPrincipal");
const profilIdentifiant = document.getElementById("profilIdentifiant");
const profilEmail = document.getElementById("profilEmail");
const profilTelephone = document.getElementById("profilTelephone");
const profilStatut = document.getElementById("profilStatut");

// =========================================
// ELEMENTS HTML - MOT DE PASSE
// =========================================

const btnModifierMotDePasse = document.getElementById("btnModifierMotDePasse");
const fenetreMotDePasse = document.getElementById("fenetreMotDePasse");
const fermerMotDePasse = document.getElementById("fermerMotDePasse");
const formMotDePasse = document.getElementById("formMotDePasse");

const ancienMotDePasse = document.getElementById("ancienMotDePasse");
const nouveauMotDePasse = document.getElementById("nouveauMotDePasse");
const confirmationMotDePasse = document.getElementById("confirmationMotDePasse");

const messageMotDePasse = document.getElementById("messageMotDePasse");
const annulerMotDePasse = document.getElementById("annulerMotDePasse");
const enregistrerMotDePasse = document.getElementById("enregistrerMotDePasse");

// =========================================
// VERROUILLAGE DU DEFILEMENT
// =========================================

let positionScroll = 0;

function bloquerDefilement() {
    // Evite d'écraser la position si déjà bloqué
    if (document.body.style.position === "fixed") return;

    positionScroll = window.scrollY;

    document.body.style.position = "fixed";
    document.body.style.top = `-${positionScroll}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";
    document.body.style.overflow = "hidden";
}

function retablirDefilement() {
    document.body.style.position = "";
    document.body.style.top = "";
    document.body.style.left = "";
    document.body.style.right = "";
    document.body.style.width = "";
    document.body.style.overflow = "";

    window.scrollTo(0, positionScroll);
}

// =========================================
// AFFICHAGE DES INFORMATIONS
// =========================================

function afficherProfil(profil, utilisateur) {
    const nom = profil.nom_complet || "Enquêteur";
    const initiale = nom.trim().charAt(0).toUpperCase();

    if (profilNom) profilNom.textContent = nom;
    if (profilAvatar) profilAvatar.textContent = initiale;
    if (profilIdentifiant) profilIdentifiant.textContent = profil.id || "--";
    if (profilEmail) profilEmail.textContent = utilisateur.email || "--";
    if (profilTelephone) profilTelephone.textContent = profil.telephone || "--";
    if (profilStatut) profilStatut.textContent = profil.statut || "--";

    // Mise à jour du profil dans le menu commun
    const nomMenu = document.getElementById("nomEnqueteur");
    const avatarMenu = document.getElementById("profilAvatar");

    if (nomMenu) nomMenu.textContent = nom;
    if (avatarMenu) avatarMenu.textContent = initiale;
}

// =========================================
// RECUPERATION DU PROFIL
// =========================================

async function chargerProfil() {
    try {
        if (profilNom) {
            profilNom.textContent = "Chargement…";
        }

        const { data: sessionData, error: sessionError } =
            await supabase.auth.getSession();

        if (sessionError) throw sessionError;

        const utilisateur = sessionData.session?.user;

        if (!utilisateur) {
            window.location.href = "connexion.html";
            return;
        }

        const { data: profil, error: profilError } = await supabase
            .from("profiles")
            .select("id, nom_complet, telephone, role, statut")
            .eq("id", utilisateur.id)
            .single();

        if (profilError) throw profilError;

        if (!profil) {
            throw new Error("Profil utilisateur introuvable.");
        }

        afficherProfil(profil, utilisateur);
    } catch (erreur) {
        console.error("Erreur de chargement du profil :", erreur);

        if (profilNom) {
            profilNom.textContent = "Erreur de chargement";
        }

        await afficherErreur(
            navigator.onLine
                ? "Impossible de récupérer les informations du profil : " + erreur.message
                : "Vous êtes hors connexion. Le profil ne peut pas être chargé pour le moment."
        );
    }
}

// =========================================
// GESTION DES MESSAGES
// =========================================

function effacerMessageMotDePasse() {
    if (messageMotDePasse) {
        messageMotDePasse.textContent = "";
        messageMotDePasse.className = "message-mot-de-passe";
    }
}

function afficherMessageMotDePasse(message, type) {
    if (!messageMotDePasse) return;

    messageMotDePasse.textContent = message;
    messageMotDePasse.className = "message-mot-de-passe " + type;
}

// =========================================
// REINITIALISATION DES CHAMPS
// =========================================

function reinitialiserAffichageMotsDePasse() {
    document.querySelectorAll(".btn-afficher-mot-de-passe").forEach(bouton => {
        const champ = document.getElementById(bouton.dataset.target);

        if (!champ) return;

        champ.type = "password";
        bouton.innerHTML = '<i data-lucide="eye"></i>';
        bouton.setAttribute("aria-label", "Afficher le mot de passe");
        bouton.setAttribute("aria-pressed", "false");
    });

    if (window.lucide) {
        window.lucide.createIcons();
    }
}

// =========================================
// OUVERTURE DE LA FENETRE
// =========================================

function ouvrirFenetreMotDePasse() {
    if (!fenetreMotDePasse) return;

    formMotDePasse?.reset();
    reinitialiserAffichageMotsDePasse();
    effacerMessageMotDePasse();

    fenetreMotDePasse.hidden = false;
    bloquerDefilement();

    // Ne pas ouvrir automatiquement le clavier sur iPhone.
}

// =========================================
// VERIFICATION DES CHAMPS REMPLIS
// =========================================

function formulaireContientDesDonnees() {
    return Boolean(
        ancienMotDePasse?.value ||
        nouveauMotDePasse?.value ||
        confirmationMotDePasse?.value
    );
}

// =========================================
// FERMETURE DE LA FENETRE
// =========================================

let fermetureEnCours = false;

async function fermerFenetreMotDePasse(force = false) {
    if (!fenetreMotDePasse || fenetreMotDePasse.hidden) return;
    if (fermetureEnCours) return;

    if (!force && formulaireContientDesDonnees()) {
        fermetureEnCours = true;

        const confirmation = await confirmerAction(
            "Les informations saisies seront perdues. Voulez-vous vraiment fermer cette fenêtre ?",
            {
                titre: "Abandonner les modifications ?",
                boutonConfirmer: "Quitter",
                boutonAnnuler: "Continuer"
            }
        );

        fermetureEnCours = false;

        if (!confirmation) return;
    }

    fenetreMotDePasse.hidden = true;
    formMotDePasse?.reset();
    reinitialiserAffichageMotsDePasse();
    effacerMessageMotDePasse();
    retablirDefilement();
}

// =========================================
// MODIFICATION DU MOT DE PASSE
// =========================================

async function modifierMotDePasse(e) {
    e.preventDefault();

    const ancien = ancienMotDePasse?.value || "";
    const nouveau = nouveauMotDePasse?.value || "";
    const confirmation = confirmationMotDePasse?.value || "";

    if (!ancien || !nouveau || !confirmation) {
        afficherMessageMotDePasse("Veuillez remplir tous les champs.", "erreur");
        return;
    }

    if (nouveau.length < 8) {
        afficherMessageMotDePasse(
            "Le nouveau mot de passe doit contenir au moins 8 caractères.",
            "erreur"
        );
        return;
    }

    if (ancien === nouveau) {
        afficherMessageMotDePasse(
            "Le nouveau mot de passe doit être différent de l'ancien.",
            "erreur"
        );
        return;
    }

    if (nouveau !== confirmation) {
        afficherMessageMotDePasse(
            "Les deux nouveaux mots de passe ne correspondent pas.",
            "erreur"
        );
        return;
    }

    if (!navigator.onLine) {
        afficherMessageMotDePasse(
            "Une connexion Internet est nécessaire pour modifier le mot de passe.",
            "erreur"
        );
        return;
    }

    if (enregistrerMotDePasse) {
        enregistrerMotDePasse.disabled = true;
        enregistrerMotDePasse.textContent = "Vérification...";
    }

    let modificationReussie = false;

    try {
        const { data: userData, error: userError } =
            await supabase.auth.getUser();

        if (userError) throw userError;

        const utilisateur = userData.user;

        if (!utilisateur || !utilisateur.email) {
            throw new Error("Utilisateur non authentifié.");
        }

        // VERIFICATION DE L'ANCIEN MOT DE PASSE
        const { data: verification, error: verificationError } =
            await supabase.auth.signInWithPassword({
                email: utilisateur.email,
                password: ancien
            });

        if (verificationError) {
            afficherMessageMotDePasse(
                "Votre ancien mot de passe est incorrect.",
                "erreur"
            );
            return;
        }

        if (!verification.user || verification.user.id !== utilisateur.id) {
            throw new Error("La vérification du compte a échoué.");
        }

        // MODIFICATION DU MOT DE PASSE
        if (enregistrerMotDePasse) {
            enregistrerMotDePasse.textContent = "Modification...";
        }

        const { error: modificationError } =
            await supabase.auth.updateUser({
                password: nouveau
            });

        if (modificationError) throw modificationError;

        modificationReussie = true;

        formMotDePasse?.reset();
        reinitialiserAffichageMotsDePasse();
        effacerMessageMotDePasse();
    } catch (erreur) {
        console.error("Erreur de modification du mot de passe :", erreur);

        afficherMessageMotDePasse(
            erreur.message || "Impossible de modifier le mot de passe.",
            "erreur"
        );
    } finally {
        if (enregistrerMotDePasse) {
            enregistrerMotDePasse.disabled = false;
            enregistrerMotDePasse.textContent = "Enregistrer";
        }
    }

    if (modificationReussie) {
        await fermerFenetreMotDePasse(true);
        await afficherSucces("Votre mot de passe a été modifié avec succès.");
    }
}

// =========================================
// AFFICHER / MASQUER LES MOTS DE PASSE
// =========================================

document.querySelectorAll(".btn-afficher-mot-de-passe").forEach(bouton => {
    const champ = document.getElementById(bouton.dataset.target);

    if (!champ) return;

    bouton.addEventListener("click", () => {
        const afficher = champ.type === "password";

        champ.type = afficher ? "text" : "password";

        bouton.innerHTML = `
            <i data-lucide="${afficher ? "eye-off" : "eye"}"></i>
        `;

        bouton.setAttribute(
            "aria-label",
            afficher ? "Masquer le mot de passe" : "Afficher le mot de passe"
        );
        bouton.setAttribute("aria-pressed", String(afficher));

        if (window.lucide) {
            window.lucide.createIcons();
        }
    });
});

// =========================================
// EVENEMENTS
// =========================================

btnModifierMotDePasse?.addEventListener("click", ouvrirFenetreMotDePasse);

fermerMotDePasse?.addEventListener("click", () => {
    fermerFenetreMotDePasse();
});

annulerMotDePasse?.addEventListener("click", () => {
    fermerFenetreMotDePasse();
});

formMotDePasse?.addEventListener("submit", modifierMotDePasse);

// Fermeture en cliquant sur le fond
fenetreMotDePasse?.addEventListener("click", e => {
    if (e.target === fenetreMotDePasse) {
        fermerFenetreMotDePasse();
    }
});

// Fermeture avec Echap
document.addEventListener("keydown", e => {
    if (
        e.key === "Escape" &&
        fenetreMotDePasse &&
        !fenetreMotDePasse.hidden
    ) {
        fermerFenetreMotDePasse();
    }
});

// =========================================
// DEMARRAGE
// =========================================

chargerProfil();
