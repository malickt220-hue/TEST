import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// =====================================
// CONFIGURATION SUPABASE
// =====================================

const SUPABASE_URL = "https://zgeyubvutkcwcskoshcd.supabase.co";
const SUPABASE_KEY = "sb_publishable_wyRn7S0kg6xC1mNSToYfmA_YRos-9bS";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
    }
});

// =====================================
// ELEMENTS HTML
// =====================================

const formulaire = document.getElementById("formReinitialisation");
const nouveauMotDePasse = document.getElementById("nouveauMotDePasse");
const confirmationMotDePasse = document.getElementById("confirmationMotDePasse");
const bouton = document.getElementById("btnEnregistrer");
const message = document.getElementById("message");

// =====================================
// AFFICHAGE DES MESSAGES
// =====================================

function afficherMessage(texte, type = "") {
    message.textContent = texte;
    message.className = type;
}

function desactiverFormulaire() {
    formulaire.querySelectorAll("input, button").forEach(el => {
        el.disabled = true;
    });
}

// =====================================
// VERIFICATION DU LIEN
// =====================================

let lienValide = false;

// Supabase déclenche PASSWORD_RECOVERY une fois le jeton de l'URL traité
supabase.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY" && session) {
        lienValide = true;
        afficherMessage("");
    }
});

async function verifierLienRecuperation() {
    try {
        // Erreur renvoyée dans l'URL (lien expiré, déjà utilisé...)
        const params = new URLSearchParams(
            window.location.hash.replace("#", "?")
        );
        if (params.get("error_description")) {
            throw new Error(
                "Ce lien de récupération est invalide ou a expiré. Veuillez demander un nouveau lien."
            );
        }

        // Laisse à Supabase le temps de traiter le jeton
        await new Promise(resolve => setTimeout(resolve, 800));

        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;

        if (!data.session && !lienValide) {
            throw new Error(
                "Ce lien de récupération est invalide ou a expiré. Veuillez demander un nouveau lien."
            );
        }

        lienValide = true;
    } catch (erreur) {
        console.error("Erreur de vérification du lien :", erreur);
        afficherMessage(erreur.message, "error");
        desactiverFormulaire();
    }
}

// =====================================
// ENREGISTRER LE NOUVEAU MOT DE PASSE
// =====================================

formulaire.addEventListener("submit", async function (e) {
    e.preventDefault();
    afficherMessage("");

    if (!lienValide) {
        afficherMessage("Le lien de récupération n'est pas valide.", "error");
        return;
    }

    const nouveau = nouveauMotDePasse.value;
    const confirmation = confirmationMotDePasse.value;

    if (nouveau.length < 8) {
        afficherMessage(
            "Le mot de passe doit contenir au moins 8 caractères.",
            "error"
        );
        return;
    }

    if (nouveau !== confirmation) {
        afficherMessage("Les deux mots de passe ne correspondent pas.", "error");
        return;
    }

    bouton.disabled = true;
    bouton.textContent = "Enregistrement...";

    try {
        const { error } = await supabase.auth.updateUser({ password: nouveau });
        if (error) throw error;

        afficherMessage(
            "Votre mot de passe a été modifié avec succès. Vous pouvez maintenant vous connecter.",
            "success"
        );

        formulaire.reset();
        await supabase.auth.signOut();
        bouton.textContent = "Mot de passe modifié";

        setTimeout(() => {
            window.location.href = "connexion.html";
        }, 3000);
    } catch (erreur) {
        console.error("Erreur de réinitialisation :", erreur);
        afficherMessage(
            erreur.message || "Impossible de modifier le mot de passe.",
            "error"
        );
        bouton.disabled = false;
        bouton.textContent = "Enregistrer mon nouveau mot de passe";
    }
});

// =====================================
// INITIALISATION
// =====================================

verifierLienRecuperation();
