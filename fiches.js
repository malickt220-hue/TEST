// =====================================
// CLIENT SUPABASE PARTAGE
// =====================================

import { supabase } from "./menu-enqueteur.js";

import {
    confirmerAction,
    afficherSucces,
    afficherErreur,
    afficherAvertissement
} from "./dialogues.js";

// =====================================
// VARIABLES
// =====================================

let toutesLesFiches = [];
let profilConnecte = null;
let utilisateurConnecte = null;

let nomsRegions = {};
let nomsPrefectures = {};
let nomsCommunes = {};

// =====================================
// ELEMENTS HTML
// =====================================

const listeForages = document.getElementById("listeForages");
const messageChargement = document.getElementById("messageChargement");
const rechercheFiche = document.getElementById("rechercheFiche");
const filtreStatut = document.getElementById("filtreStatut");

const fenetreFiche = document.getElementById("fenetreFiche");
const detailsFiche = document.getElementById("detailsFiche");
const fermerFiche = document.getElementById("fermerFiche");

// =====================================
// SECURISATION
// =====================================

function securiser(texte) {
    return String(texte ?? "").replace(/[&<>"']/g, caractere => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caractere]);
}

// =====================================
// MESSAGES
// =====================================

function afficherMessage(message) {
    if (messageChargement) {
        messageChargement.textContent = message;
    }
}

// =====================================
// STATUTS
// =====================================

function obtenirStatut(statut) {
    const statuts = {
        brouillon: "Brouillon",
        soumise: "Soumise",
        validee: "Validée",
        rejetee: "Rejetée"
    };
    return statuts[statut] || statut || "Non renseigné";
}

function obtenirClasseStatut(statut) {
    const classes = {
        brouillon: "brouillon",
        soumise: "soumise",
        validee: "validee",
        rejetee: "rejetee"
    };
    return classes[statut] || "inconnu";
}

// =====================================
// FORMATS
// =====================================

function formaterDate(date) {
    if (!date) return "-";
    // Garde uniquement AAAA-MM-JJ (évite "Invalid Date" si la valeur contient déjà une heure)
    const texte = String(date).slice(0, 10);
    const valeur = new Date(texte + "T00:00:00");
    if (Number.isNaN(valeur.getTime())) return "-";
    return valeur.toLocaleDateString("fr-FR");
}

function obtenirRole(role) {
    return String(role || "")
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

function estAdministrateur() {
    const role = obtenirRole(profilConnecte?.role);
    return role === "admin" || role === "administrateur";
}

// =====================================
// VERIFICATION UTILISATEUR
// =====================================

async function verifierUtilisateur() {
    const {
        data: { session },
        error
    } = await supabase.auth.getSession();

    if (error || !session) {
        window.location.href = "connexion.html";
        return null;
    }

    utilisateurConnecte = session.user;

    const { data: profil, error: erreurProfil } = await supabase
        .from("profiles")
        .select("nom_complet, role, statut")
        .eq("id", session.user.id)
        .single();

    if (erreurProfil || !profil) {
        console.error("Erreur profil :", erreurProfil);
        await afficherErreur("Profil utilisateur introuvable.", {
            titre: "Erreur de profil"
        });
        await supabase.auth.signOut();
        window.location.href = "connexion.html";
        return null;
    }

    if (String(profil.statut).trim().toLowerCase() !== "actif") {
        await afficherAvertissement(
            "Accès refusé. Votre compte n'est pas actif.",
            { titre: "Compte inactif" }
        );
        await supabase.auth.signOut();
        window.location.href = "connexion.html";
        return null;
    }

    const role = obtenirRole(profil.role);
    if (!["admin", "administrateur", "enqueteur"].includes(role)) {
        await afficherErreur(
            "Votre rôle ne permet pas d'accéder à cette page."
        );
        await supabase.auth.signOut();
        window.location.href = "connexion.html";
        return null;
    }

    profilConnecte = profil;
    actualiserProfilMenu();

    const retourDashboard = document.getElementById("retourDashboard");
    if (retourDashboard) {
        retourDashboard.href = estAdministrateur()
            ? "admin.html"
            : "enqueteur.html";
    }

    return profil;
}

// =====================================
// ACTUALISATION DU PROFIL DU MENU
// =====================================

function actualiserProfilMenu() {
    if (!profilConnecte) return;

    const nomElement = document.getElementById("nomEnqueteur");
    const avatarElement = document.getElementById("profilAvatar");
    const nom = profilConnecte.nom_complet || "Utilisateur";

    if (nomElement) {
        nomElement.textContent = nom;
    }
    if (avatarElement) {
        avatarElement.textContent = nom.trim().charAt(0).toUpperCase();
    }
}

document.addEventListener("menuEnqueteurCharge", actualiserProfilMenu);

// =====================================
// CHARGEMENT DES NOMS DES LOCALITES
// =====================================

async function chargerNomsLocalites() {
    const [regions, prefectures, communes] = await Promise.all([
        supabase.from("regions").select("id, nom_region"),
        supabase.from("prefectures").select("id, nom_prefecture"),
        supabase.from("communes").select("id, nom_commune")
    ]);

    if (regions.error) throw regions.error;
    if (prefectures.error) throw prefectures.error;
    if (communes.error) throw communes.error;

    nomsRegions = Object.fromEntries(
        (regions.data || []).map(r => [String(r.id), r.nom_region])
    );
    nomsPrefectures = Object.fromEntries(
        (prefectures.data || []).map(p => [String(p.id), p.nom_prefecture])
    );
    nomsCommunes = Object.fromEntries(
        (communes.data || []).map(c => [String(c.id), c.nom_commune])
    );
}

// =====================================
// CHARGEMENT DES FICHES
// =====================================

async function chargerFiches() {
    afficherMessage("Chargement des fiches...");

    if (!listeForages) {
        console.error("Élément listeForages introuvable.");
        return;
    }

    try {
        await chargerNomsLocalites();

        let requete = supabase
            .from("forages")
            .select("*")
            .order("created_at", { ascending: false });

        if (!estAdministrateur()) {
            requete = requete.eq("enqueteur_id", utilisateurConnecte.id);
        }

        const { data, error } = await requete;
        if (error) throw error;

        toutesLesFiches = (data || []).map(fiche => ({
            ...fiche,
            nom_region: nomsRegions[String(fiche.region_id)] || "-",
            nom_prefecture: nomsPrefectures[String(fiche.prefecture_id)] || "-",
            nom_commune: nomsCommunes[String(fiche.commune_id)] || "-"
        }));

        actualiserStatistiques();
        filtrerFiches();
    } catch (erreur) {
        console.error("Erreur chargement fiches :", erreur);
        afficherMessage(
            "Erreur de chargement : " + (erreur.message || "Erreur inconnue")
        );
    }
}

// =====================================
// STATISTIQUES
// =====================================

function actualiserStatistiques() {
    const compter = statut =>
        toutesLesFiches.filter(f => f.statut_fiche === statut).length;

    const valeurs = {
        totalFiches: toutesLesFiches.length,
        fichesBrouillons: compter("brouillon"),
        fichesSoumises: compter("soumise"),
        fichesValidees: compter("validee"),
        fichesRejetees: compter("rejetee")
    };

    for (const [id, valeur] of Object.entries(valeurs)) {
        const element = document.getElementById(id);
        if (element) element.textContent = valeur;
    }
}

// =====================================
// AFFICHAGE DES FICHES
// =====================================

function afficherFiches(fiches) {
    if (!listeForages) return;

    listeForages.innerHTML = "";
    const messageVide = document.getElementById("messageVide");

    if (fiches.length === 0) {
        afficherMessage("Aucune fiche trouvée.");
        if (messageVide) {
            messageVide.textContent =
                "Aucune fiche ne correspond à votre recherche.";
            messageVide.style.display = "block";
        }
        return;
    }

    if (messageVide) {
        messageVide.style.display = "none";
    }

    afficherMessage(fiches.length + " fiche(s) trouvée(s).");

    fiches.forEach(fiche => {
        const ligne = document.createElement("tr");
        const numero = fiche.numero_fiche || "-";
        const date = formaterDate(fiche.date_recensement);
        const statut = fiche.statut_fiche || "brouillon";
        const estProprietaire =
            !estAdministrateur() &&
            String(fiche.enqueteur_id) === String(utilisateurConnecte.id);

        let boutonModification = "";
        let boutonSuppression = "";

        if (estProprietaire && ["brouillon", "rejetee"].includes(statut)) {
            boutonModification = `
                <button class="btnModifier" data-id="${securiser(fiche.id)}" type="button">
                    Modifier
                </button>
            `;
        }

        if (estProprietaire && statut === "brouillon") {
            boutonSuppression = `
                <button class="btnSupprimer" data-id="${securiser(fiche.id)}" type="button">
                    Supprimer
                </button>
            `;
        }

        ligne.innerHTML = `
            <td>${securiser(numero)}</td>
            <td>${securiser(date)}</td>
            <td>${securiser(fiche.nom_enqueteur || "-")}</td>
            <td>${securiser(fiche.nom_prefecture)}</td>
            <td>${securiser(fiche.nom_commune)}</td>
            <td>${securiser(fiche.village_quartier || "-")}</td>
            <td>
                <span class="badge-statut ${obtenirClasseStatut(statut)}">
                    ${securiser(obtenirStatut(statut))}
                </span>
            </td>
            <td class="cellule-actions">
                <div class="actions-fiche">
                    <button class="btnVoir" data-id="${securiser(fiche.id)}" type="button">
                        Consulter
                    </button>
                    ${boutonModification}
                    ${boutonSuppression}
                </div>
            </td>
        `;

        listeForages.appendChild(ligne);
    });
}

// =====================================
// RECHERCHE ET FILTRE
// =====================================

function filtrerFiches() {
    const recherche = rechercheFiche?.value.toLowerCase().trim() || "";
    const statut = filtreStatut?.value || "";

    const resultats = toutesLesFiches.filter(fiche => {
        const valeursRecherche = [
            fiche.numero_fiche,
            fiche.nom_enqueteur,
            fiche.nom_region,
            fiche.nom_prefecture,
            fiche.nom_commune,
            fiche.district,
            fiche.village_quartier,
            fiche.localite
        ];

        const correspondRecherche = valeursRecherche.some(valeur =>
            String(valeur || "").toLowerCase().includes(recherche)
        );
        const correspondStatut = !statut || fiche.statut_fiche === statut;

        return correspondRecherche && correspondStatut;
    });

    afficherFiches(resultats);
}

rechercheFiche?.addEventListener("input", filtrerFiches);
filtreStatut?.addEventListener("change", filtrerFiches);

// =====================================
// DETAILS DES FICHES
// =====================================

const sectionsDetails = {
    "Identification du forage": [
        ["numero_fiche", "Numéro de fiche"],
        ["nom_enqueteur", "Enquêteur"],
        ["date_recensement", "Date de recensement"]
    ],
    "Localisation et GPS": [
        ["region_id", "Région"],
        ["prefecture_id", "Préfecture"],
        ["commune_id", "Commune"],
        ["district", "District"],
        ["village_quartier", "Village / Quartier"],
        ["localite", "Localité"],
        ["latitude", "Latitude"],
        ["longitude", "Longitude"]
    ],
    "Identification et marquage": [
        ["lieu_marquage", "Lieu du marquage"],
        ["inscription", "Inscription"],
        ["projet_realisation", "Projet de réalisation"],
        ["annee_realisation", "Année de réalisation"],
        ["projet_rehabilitation", "Projet de réhabilitation"],
        ["annee_rehabilitation", "Année de réhabilitation"]
    ],
    "État de l'ouvrage": [
        ["utilise", "Ouvrage utilisé"],
        ["motif_non_utilisation", "Motif de non-utilisation"],
        ["nombre_menages", "Nombre de ménages"],
        ["usage_principal", "Usage principal"],
        ["pompe_marque", "Marque de la pompe"],
        ["pompe_modele", "Modèle de la pompe"],
        ["pompe_annee", "Année de la pompe"],
        ["deferriseur_present", "Présence du déferriseur"],
        ["deferriseur_etat", "État du déferriseur"]
    ],
    "État de la superstructure": [
        ["margelle_anti_bourbier", "Margelle anti-bourbier"],
        ["drainage_puits_perdu", "Drainage / Puits perdu"],
        ["cloture", "Clôture"],
        ["etat_cloture", "État de la clôture"]
    ],
    "Qualité de l'eau": [
        ["couleur_eau", "Couleur de l'eau"],
        ["odeur_eau", "Odeur de l'eau"],
        ["source_pollution", "Source de pollution"]
    ],
    "Gestion et maintenance": [
        ["type_gestion", "Type de gestion"],
        ["comite_gestion", "Comité de gestion"],
        ["nombre_membres_comite", "Nombre de membres du comité"],
        ["paiement_eau", "Paiement de l'eau"],
        ["contribution_reguliere", "Contribution régulière"],
        ["periode_contribution", "Période de contribution"],
        ["montant_contribution", "Montant de contribution"],
        ["reparateur", "Réparateur"],
        ["montant_caisse", "Montant en caisse"],
        ["vente_eau", "Vente de l'eau"],
        ["unite_vente", "Unité de vente"],
        ["prix_vente", "Prix de vente"]
    ],
    "Satisfaction des utilisateurs": [
        ["utilisateurs_satisfaits", "Utilisateurs satisfaits"],
        ["motif_insatisfaction", "Motif d'insatisfaction"]
    ],
    "Signature": [
        ["signature", "Signature de l'enquêteur"]
    ],
    "Suivi de la fiche": [
        ["statut_fiche", "Statut de la fiche"],
        ["motif_rejet", "Motif du rejet"]
    ]
};

// =====================================
// AFFICHAGE DES VALEURS
// =====================================

function afficherSignature(valeur) {
    if (!valeur || typeof valeur !== "string") {
        return "Aucune signature enregistrée.";
    }

    const signatureValide =
        /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(valeur);

    if (!signatureValide) {
        return "Signature enregistrée dans un ancien format.";
    }

    return `
        <div class="signature-consultation">
            <img
                src="${securiser(valeur)}"
                alt="Signature manuscrite de l'enquêteur"
                class="image-signature">
        </div>
    `;
}

function afficherValeur(colonne, valeur, fiche = {}) {
    if (colonne === "region_id") return securiser(fiche.nom_region || "-");
    if (colonne === "prefecture_id") return securiser(fiche.nom_prefecture || "-");
    if (colonne === "commune_id") return securiser(fiche.nom_commune || "-");
    if (colonne === "signature") return afficherSignature(valeur);
    if (colonne === "statut_fiche") return securiser(obtenirStatut(valeur));
    if (colonne === "date_recensement") return securiser(formaterDate(valeur));

    if (valeur === null || valeur === undefined || valeur === "") {
        return "-";
    }
    if (typeof valeur === "boolean") {
        return valeur ? "Oui" : "Non";
    }
    return securiser(valeur);
}

// =====================================
// CONSULTATION ET MODIFICATION
// =====================================

listeForages?.addEventListener("click", async event => {
    const boutonModifier = event.target.closest(".btnModifier");

    if (boutonModifier) {
        const id = boutonModifier.dataset.id;
        const fiche = toutesLesFiches.find(f => String(f.id) === String(id));

        if (!fiche) {
            await afficherErreur("Fiche introuvable.");
            return;
        }

        if (
            estAdministrateur() ||
            String(fiche.enqueteur_id) !== String(utilisateurConnecte.id)
        ) {
            await afficherErreur(
                "Vous n'êtes pas autorisé à modifier cette fiche."
            );
            return;
        }

        if (!["brouillon", "rejetee"].includes(fiche.statut_fiche)) {
            await afficherAvertissement(
                "Cette fiche ne peut pas être modifiée dans son état actuel."
            );
            return;
        }

        window.location.href = "forage.html?modifier=" + encodeURIComponent(id);
        return;
    }

    const boutonSupprimer = event.target.closest(".btnSupprimer");

    if (boutonSupprimer) {
        await supprimerBrouillon(boutonSupprimer.dataset.id);
        return;
    }

    const boutonVoir = event.target.closest(".btnVoir");
    if (!boutonVoir) return;

    const id = boutonVoir.dataset.id;
    const fiche = toutesLesFiches.find(f => String(f.id) === String(id));

    if (!fiche) {
        await afficherErreur("Fiche introuvable.");
        return;
    }

    if (!detailsFiche || !fenetreFiche) {
        console.error("Éléments de consultation introuvables.");
        return;
    }

    let contenu = "";

    for (const [titre, champs] of Object.entries(sectionsDetails)) {
        contenu += `
            <div class="detail-section">
                <h3>${securiser(titre)}</h3>
                <div class="detail-grille">
        `;

        champs.forEach(([colonne, libelle]) => {
            contenu += `
                <div class="detail-item">
                    <strong>${securiser(libelle)}</strong>
                    <div class="detail-valeur">
                        ${afficherValeur(colonne, fiche[colonne], fiche)}
                    </div>
                </div>
            `;
        });

        contenu += `
                </div>
            </div>
        `;
    }

    detailsFiche.innerHTML = contenu;
    fenetreFiche.classList.add("active");
    fenetreFiche.removeAttribute("hidden");
    document.body.style.overflow = "hidden";
});

// =====================================
// SUPPRIMER UN BROUILLON
// =====================================

async function supprimerBrouillon(id) {
    const fiche = toutesLesFiches.find(e => String(e.id) === String(id));

    if (!fiche) {
        await afficherErreur("Fiche introuvable.");
        return;
    }

    if (
        estAdministrateur() ||
        String(fiche.enqueteur_id) !== String(utilisateurConnecte.id) ||
        fiche.statut_fiche !== "brouillon"
    ) {
        await afficherErreur(
            "Vous n'êtes pas autorisé à supprimer cette fiche."
        );
        return;
    }

    const confirmation = await confirmerAction(
        "Cette opération est définitive. Voulez-vous vraiment supprimer ce brouillon ?",
        {
            titre: "Supprimer le brouillon ?",
            boutonConfirmer: "Supprimer",
            boutonAnnuler: "Annuler"
        }
    );

    if (!confirmation) return;

    try {
        // .select() permet de savoir si une ligne a réellement été supprimée
        // (Supabase ne renvoie pas d'erreur si la politique RLS bloque la suppression)
        const { data, error } = await supabase
            .from("forages")
            .delete()
            .eq("id", id)
            .eq("enqueteur_id", utilisateurConnecte.id)
            .eq("statut_fiche", "brouillon")
            .select("id");

        if (error) throw error;

        if (!data || data.length === 0) {
            throw new Error(
                "Aucune fiche supprimée (déjà supprimée ou suppression non autorisée)."
            );
        }

        toutesLesFiches = toutesLesFiches.filter(
            f => String(f.id) !== String(id)
        );

        actualiserStatistiques();
        filtrerFiches();

        await afficherSucces("Le brouillon a été supprimé avec succès.");
    } catch (error) {
        console.error("Erreur suppression :", error);
        await afficherErreur(
            "Impossible de supprimer ce brouillon : " +
            (error.message || "Une erreur est survenue.")
        );
    }
}

// =====================================
// FERMETURE DE LA FICHE
// =====================================

function fermerFenetreFiche() {
    fenetreFiche?.classList.remove("active");
    fenetreFiche?.setAttribute("hidden", "");
    document.body.style.overflow = "";
}

fermerFiche?.addEventListener("click", fermerFenetreFiche);

fenetreFiche?.addEventListener("click", event => {
    if (event.target === fenetreFiche) {
        fermerFenetreFiche();
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        fermerFenetreFiche();
    }
});

// =====================================
// DEMARRAGE
// =====================================

async function demarrer() {
    try {
        profilConnecte = await verifierUtilisateur();
        if (!profilConnecte) return;
        await chargerFiches();
    } catch (erreur) {
        console.error("Erreur au démarrage :", erreur);
        afficherMessage(
            "Une erreur inattendue est survenue. Rechargez la page."
        );
    }
}

demarrer();
