// =========================================
// SNAPE AQUA AFRICA
// SYSTEME CENTRAL DE DIALOGUES
// =========================================

const conteneurDialogues = document.createElement("div");

conteneurDialogues.id = "conteneurDialogues";
conteneurDialogues.className = "conteneur-dialogues";

document.body.appendChild(conteneurDialogues);

// =========================================
// CONFIGURATION DES DIALOGUES
// =========================================

const configurationDialogues = {
    confirmation: {
        titre: "Confirmation",
        icone: "circle-help",
        classe: "dialogue-confirmation",
        bouton: "Confirmer"
    },
    succes: {
        titre: "Opération réussie",
        icone: "circle-check",
        classe: "dialogue-succes",
        bouton: "Continuer"
    },
    erreur: {
        titre: "Une erreur est survenue",
        icone: "circle-x",
        classe: "dialogue-erreur",
        bouton: "Compris"
    },
    avertissement: {
        titre: "Attention",
        icone: "triangle-alert",
        classe: "dialogue-avertissement",
        bouton: "Continuer"
    }
};

// =========================================
// FONCTION PRINCIPALE
// =========================================

export function afficherDialogue({
    type = "confirmation",
    titre,
    message = "",
    boutonConfirmer,
    boutonAnnuler = "Annuler",
    afficherAnnuler = false
} = {}) {

    const config = configurationDialogues[type];

    if (!config) {
        console.error("Type de dialogue inconnu :", type);
        return Promise.resolve(false);
    }

    return new Promise((resolve) => {

        conteneurDialogues.innerHTML = `
            <div class="fond-dialogue">
                <div
                    class="fenetre-dialogue ${config.classe}"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="titreDialogue"
                >
                    <div class="dialogue-icone">
                        <i data-lucide="${config.icone}"></i>
                    </div>

                    <div class="dialogue-contenu">
                        <h2 id="titreDialogue">
                            ${echapperHTML(titre || config.titre)}
                        </h2>
                        <p>${echapperHTML(message)}</p>
                    </div>

                    <div class="dialogue-actions">
                        ${
                            afficherAnnuler
                                ? `
                                    <button
                                        type="button"
                                        class="dialogue-btn-annuler"
                                        data-action="annuler"
                                    >
                                        ${echapperHTML(boutonAnnuler)}
                                    </button>
                                `
                                : ""
                        }
                        <button
                            type="button"
                            class="dialogue-btn-confirmer"
                            data-action="confirmer"
                        >
                            ${echapperHTML(
                                boutonConfirmer || config.bouton
                            )}
                        </button>
                    </div>
                </div>
            </div>
        `;

        conteneurDialogues.classList.add("actif");

        if (window.lucide) {
            window.lucide.createIcons();
        }

        const boutonValider = conteneurDialogues.querySelector(
            '[data-action="confirmer"]'
        );

        const boutonRefuser = conteneurDialogues.querySelector(
            '[data-action="annuler"]'
        );

        function fermer(resultat) {
            conteneurDialogues.classList.remove("actif");
            conteneurDialogues.innerHTML = "";
            resolve(resultat);
        }

        boutonValider.addEventListener("click", () => {
            fermer(true);
        });

        if (boutonRefuser) {
            boutonRefuser.addEventListener("click", () => {
                fermer(false);
            });
        }

        boutonValider.focus();
    });
}

// =========================================
// RACCOURCIS DE DIALOGUES
// =========================================

export function confirmerAction(message, options = {}) {
    return afficherDialogue({
        type: "confirmation",
        message,
        afficherAnnuler: true,
        ...options
    });
}

export function afficherSucces(message, options = {}) {
    return afficherDialogue({
        type: "succes",
        message,
        ...options
    });
}

export function afficherErreur(message, options = {}) {
    return afficherDialogue({
        type: "erreur",
        message,
        ...options
    });
}

export function afficherAvertissement(message, options = {}) {
    return afficherDialogue({
        type: "avertissement",
        message,
        ...options
    });
}

// =========================================
// PROTECTION DU TEXTE HTML
// =========================================

function echapperHTML(texte) {
    return String(texte).replace(/[&<>"']/g, (caractere) => {
        const caracteres = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return caracteres[caractere];
    });
}
