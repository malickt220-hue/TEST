import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
// =====================================
// CONFIGURATION SUPABASE
// =====================================
const SUPABASE_URL = "https://zgeyubvutkcwcskoshcd.supabase.co";
const SUPABASE_KEY = "sb_publishable_wyRn7S0kg6xC1mNSToYfmA_YRos-9bS";
const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);
// =====================================
// ELEMENTS HTML
// =====================================
const formulaire = document.getElementById("formRecuperation");
const champEmail = document.getElementById("email");
const bouton = document.getElementById("btnEnvoyer");
const message = document.getElementById("message");
// =====================================
// AFFICHAGE DES MESSAGES
// =====================================
function afficherMessage(texte, type = "") {
    message.textContent = texte;
    message.className = type;
}
// =====================================
// ENVOI DU LIEN DE RECUPERATION
// =====================================
formulaire.addEventListener("submit", async function(e) {
    e.preventDefault();
    afficherMessage("");
    if (!navigator.onLine) {
        afficherMessage(
            "Une connexion Internet est nécessaire pour cette opération.",
            "error"
        );
        return;
    }
    const email = champEmail.value.trim().toLowerCase();
    if (!email) {
        afficherMessage(
            "Veuillez saisir votre adresse e-mail.",
            "error"
        );
        return;
    }
    bouton.disabled = true;
    bouton.textContent = "Envoi en cours...";
    try {
        const { error } = await supabase.auth.resetPasswordForEmail(
            email,
            {
                redirectTo: "https://malickt220-hue.github.io/SNAPE-AQUA-AFRICA/reinitialiser-mot-de-passe.html"
            }
        );
        if (error) {
            throw error;
        }
        afficherMessage(
            "Si cette adresse correspond à un compte, un lien de récupération vient d'être envoyé. Vérifiez votre boîte e-mail et vos courriers indésirables.",
            "success"
        );
        formulaire.reset();
    } catch (error) {
        console.error(
            "Erreur récupération mot de passe :",
            error
        );
        afficherMessage(
            "Impossible d'envoyer le lien. Vérifiez votre connexion Internet et réessayez.",
            "error"
        );
    } finally {
        bouton.disabled = false;
        bouton.textContent = "Envoyer le lien de récupération";
    }
});
