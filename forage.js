import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// =====================================
// CONFIGURATION SUPABASE
// =====================================

const SUPABASE_URL = "https://zgeyubvutkcwcskoshcd.supabase.co";
const SUPABASE_KEY = "sb_publishable_wyRn7S0kg6xC1mNSToYfmA_YRos-9bS";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// =====================================
// ELEMENTS HTML
// =====================================

const formulaire = document.getElementById("formulaireForage");

const regionSelect = document.getElementById("region_id");
const prefectureSelect = document.getElementById("prefecture_id");
const communeSelect = document.getElementById("commune_id");

const nomEnqueteur = document.getElementById("nom_enqueteur");
const numeroFiche =  document.getElementById("numero_fiche");
const dateRecensement = document.getElementById("date_recensement");

const btnGPS = document.getElementById("btnGPS");
const btnBrouillon = document.getElementById("btnBrouillon");
const btnSoumettre = document.getElementById("btnSoumettre");
const btnPrecedent = document.getElementById("btnPrecedent");
const btnSuivant = document.getElementById("btnSuivant");
const btnQuitter = document.getElementById("btnQuitter");

const messageFormulaire = document.getElementById("messageFormulaire");

const sections = Array.from(
formulaire.querySelectorAll(".form-section")
);

// =====================================
// VARIABLES
// =====================================

let utilisateurConnecte = null;
let profilEnqueteur = null;

let enregistrementEnCours = false;
let ficheIdEnCours = null;
let formulaireModifie = false;
let ficheSoumise = false;

let etapeActuelle = 0;

// =====================================
// MESSAGES
// =====================================

function afficherMessage(message, type = "info") {
messageFormulaire.textContent = message;

messageFormulaire.style.color =
    type === "erreur" ? "#DC3545" :
    type === "succes" ? "#198754" :
    "#087E78";

}

// =====================================
// DATE LOCALE
// =====================================

function obtenirDateLocale() {
const maintenant = new Date();
const annee = maintenant.getFullYear();
const mois = String(maintenant.getMonth() + 1).padStart(2, "0");
const jour = String(maintenant.getDate()).padStart(2, "0");

return `${annee}-${mois}-${jour}`;

}

// =====================================
// INITIALISATION
// =====================================

async function initialiserFormulaire() {
try {
const { data: sessionData, error: sessionError } =
await supabase.auth.getSession();

    if (sessionError) throw sessionError;
    utilisateurConnecte = sessionData.session?.user;
    if (!utilisateurConnecte) {
        window.location.href = "index.html";
        return;
    }
    const { data: profil, error: profilError } = await supabase
        .from("profiles")
        .select("nom_complet, statut")
        .eq("id", utilisateurConnecte.id)
        .single();
    if (profilError) throw profilError;
    if (!profil || profil.statut !== "actif") {
        afficherMessage(
            "Votre profil n'est pas actif. Contactez l'administrateur.",
            "erreur"
        );
        formulaire.querySelectorAll("button").forEach(button => {
            button.disabled = true;
        });
        return;
    }
    profilEnqueteur = profil;
    nomEnqueteur.value = profil.nom_complet || "";
    dateRecensement.value = obtenirDateLocale();
  await chargerRegions();
  // =====================================
// CHARGER UNE FICHE EXISTANTE
// =====================================

async function chargerFicheExistante(id) {

    try {

        afficherMessage("Chargement de la fiche...");

        const { data: fiche, error } = await supabase
            .from("forages")
            .select("*")
            .eq("id", id)
            .eq("enqueteur_id", utilisateurConnecte.id)
            .single();

        if (error) throw error;

        if (!["brouillon", "rejetee"].includes(fiche.statut_fiche)) {
            throw new Error("Cette fiche ne peut plus etre modifiee.");
        }

        ficheIdEnCours = fiche.id;

        // Charger les prefectures
        if (fiche.region_id) {
            regionSelect.value = fiche.region_id;
            await chargerPrefectures(fiche.region_id);
        }

        // Charger les communes
        if (fiche.prefecture_id) {
            prefectureSelect.value = fiche.prefecture_id;
            await chargerCommunes(fiche.prefecture_id);
        }

        // Remplir les champs du formulaire
        Object.keys(fiche).forEach(nom => {

            const champ = formulaire.querySelector(
                `[name="${nom}"]`
            );

            if (!champ) return;

            if (champ.type === "checkbox") {
                champ.checked = fiche[nom] === true;
            } else if (fiche[nom] !== null) {
                champ.value = fiche[nom];
            }

        });

        // Restaurer le numero de fiche
        numeroFiche.value = fiche.numero_fiche || "";

        // Reinitialiser les champs conditionnels
        initialiserChampsConditionnels();

        formulaireModifie = false;

        afficherMessage(
            "Brouillon charge. Vous pouvez maintenant le modifier.",
            "succes"
        );

    } catch (error) {

        console.error("Erreur de chargement de la fiche :", error);

        afficherMessage(
            "Impossible de charger cette fiche : " + error.message,
            "erreur"
        );

    }

}

// Verifier si une fiche doit etre modifiee
const parametres = new URLSearchParams(window.location.search);
const idModification = parametres.get("modifier");

if (idModification) {
    await chargerFicheExistante(idModification);
}

afficherEtape(0);
} catch (error) {
    console.error("Erreur d'initialisation :", error);
    afficherMessage(
        "Impossible de charger votre profil : " + error.message,
        "erreur"
    );
}

}

// =====================================
// CHARGER LES REGIONS
// =====================================

async function chargerRegions() {
const { data, error } = await supabase
.from("regions")
.select("id, nom_region")
.order("nom_region");

if (error) throw error;
regionSelect.innerHTML =
    '<option value="">Choisir une region</option>';
data.forEach(region => {
    const option = document.createElement("option");
    option.value = region.id;
    option.textContent = region.nom_region;
    regionSelect.appendChild(option);
});

}

// =====================================
// CHARGER LES PREFECTURES
// =====================================

async function chargerPrefectures(regionId) {
prefectureSelect.innerHTML =
    '<option value="">Choisir une prefecture</option>';

communeSelect.innerHTML =
    '<option value="">Choisir une commune</option>';
prefectureSelect.disabled = true;
communeSelect.disabled = true;
if (!regionId) return;
const { data, error } = await supabase
    .from("prefectures")
    .select("id, nom_prefecture")
    .eq("region_id", regionId)
    .order("nom_prefecture");
if (error) {
    afficherMessage(error.message, "erreur");
    return;
}
data.forEach(prefecture => {
    const option = document.createElement("option");
    option.value = prefecture.id;
    option.textContent = prefecture.nom_prefecture;
    prefectureSelect.appendChild(option);
});
prefectureSelect.disabled = false;

}

// =====================================
// CHARGER LES COMMUNES
// =====================================

async function chargerCommunes(prefectureId) {
communeSelect.innerHTML =
    '<option value="">Choisir une commune</option>';

communeSelect.disabled = true;
if (!prefectureId) return;
const { data, error } = await supabase
    .from("communes")
    .select("id, nom_commune")
    .eq("prefecture_id", prefectureId)
    .order("nom_commune");
if (error) {
    afficherMessage(error.message, "erreur");
    return;
}
data.forEach(commune => {
    const option = document.createElement("option");
    option.value = commune.id;
    option.textContent = commune.nom_commune;
    communeSelect.appendChild(option);
});
communeSelect.disabled = false;

}

// =====================================
// EVENEMENTS ADMINISTRATIFS
// =====================================

regionSelect.addEventListener("change", async () => {
await chargerPrefectures(regionSelect.value);
});

prefectureSelect.addEventListener("change", async () => {
await chargerCommunes(prefectureSelect.value);
});

// =====================================
// NAVIGATION ENTRE LES 9 ETAPES
// =====================================

// =====================================
// NAVIGATION ENTRE LES 9 ETAPES
// =====================================

function afficherEtape(index) {

    if (index < 0 || index >= sections.length) return;

    etapeActuelle = index;

    sections.forEach((section, i) => {
        section.classList.toggle("active", i === index);
    });

    // Bouton PRECEDENT
    if (btnPrecedent) {
    btnPrecedent.style.display =
        index === 0 ? "none" : "inline-flex";

    btnPrecedent.disabled = index === 0;
}

    // Bouton SUIVANT
    if (btnSuivant) {
        btnSuivant.style.display =
            index === sections.length - 1 ? "none" : "inline-flex";
    }

    // Bouton SOUMETTRE
    if (btnSoumettre) {
        btnSoumettre.style.display =
            index === sections.length - 1 ? "inline-flex" : "none";
    }

    const titre = sections[index].querySelector("h2");

    const nomEtape = titre
        ? titre.textContent.trim()
        : "Etape " + (index + 1);

    const pourcentage = Math.round(
        ((index + 1) / sections.length) * 100
    );

    document.getElementById("progressionTexte").textContent =
        "Etape " + (index + 1) + " sur " + sections.length;

    document.getElementById("progressionNom").textContent =
        nomEtape;

    document.getElementById("progressionPourcentage").textContent =
        pourcentage + "%";

    document.getElementById("progressionBarre").style.width =
        pourcentage + "%";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

// VERIFICATION DE L'ETAPE

function verifierEtapeActuelle() {

    const champs = sections[etapeActuelle].querySelectorAll(
        "input, select, textarea"
    );

    for (const champ of champs) {

        if (!champ.checkValidity()) {
            champ.reportValidity();
            champ.focus();
            return false;
        }
    }

    return true;
}

// BOUTON SUIVANT

if (btnSuivant) {
    btnSuivant.addEventListener("click", () => {

        if (!verifierEtapeActuelle()) return;

        afficherEtape(etapeActuelle + 1);

    });
}

// BOUTON PRECEDENT

if (btnPrecedent) {

    btnPrecedent.addEventListener("click", () => {

        if (etapeActuelle > 0) {

            afficherEtape(etapeActuelle - 1);
           }

    });

}

// =====================================
// CAPTURE GPS
// =====================================

btnGPS.addEventListener("click", () => {
if (!navigator.geolocation) {
afficherMessage(
"La geolocalisation n’est pas disponible sur cet appareil.",
"erreur"
);
return;
}

btnGPS.disabled = true;
btnGPS.textContent = "Recherche de votre position...";
navigator.geolocation.getCurrentPosition(
    position => {
        document.getElementById("latitude").value =
            position.coords.latitude;
        document.getElementById("longitude").value =
            position.coords.longitude;
        btnGPS.disabled = false;
        btnGPS.textContent = "Position GPS capturee";
        formulaireModifie = true;
        afficherMessage(
            "Coordonnees GPS enregistrees.",
            "succes"
        );
    },
    error => {
        btnGPS.disabled = false;
        btnGPS.textContent = "Capturer ma position GPS";
        afficherMessage(
            "Impossible de recuperer le GPS. Verifiez les autorisations de localisation.",
            "erreur"
        );
    },
    {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0
    }
);

});

// =====================================
// SUIVI DES MODIFICATIONS
// =====================================

formulaire.addEventListener("input", () => {
formulaireModifie = true;
});

formulaire.addEventListener("change", () => {
formulaireModifie = true;
});

// =====================================
// CONVERTIR LES VALEURS
// =====================================

function convertirValeur(valeur, type) {
if (valeur === "") return null;

if (type === "number") {
    return Number(valeur);
}
if (type === "boolean") {
    return valeur === "true";
}
return valeur;

}

// =====================================
// PREPARER LES DONNEES
// =====================================

function preparerDonnees() {
const donnees = {};

const champs = formulaire.querySelectorAll(
    "input[name], select[name], textarea[name]"
);
const champsBooleens = [
    "utilise",
    "deferriseur_present",
    "comite_gestion",
    "paiement_eau",
    "contribution_reguliere",
    "vente_eau",
    "utilisateurs_satisfaits"
];
const champsNumeriques = [
    "region_id",
    "prefecture_id",
    "commune_id"
];
champs.forEach(champ => {
    const nom = champ.name;
    const valeur = champ.value;
    if (
        nom === "numero_fiche" ||
        nom === "nom_enqueteur" ||
        nom === "enqueteur_id"
    ) {
        return;
    }
    if (champ.type === "checkbox") {
        donnees[nom] = champ.checked;
    } else if (
        champ.type === "number" ||
        champsNumeriques.includes(nom)
    ) {
        donnees[nom] = convertirValeur(valeur, "number");
    } else if (champsBooleens.includes(nom)) {
        donnees[nom] = convertirValeur(valeur, "boolean");
    } else {
        donnees[nom] =
            valeur.trim() === "" ? null : valeur.trim();
    }
});
donnees.statut_fiche = "brouillon";
return donnees;

}

// =====================================
// ENREGISTRER UNE FICHE
// =====================================

async function enregistrerFiche(soumettre = false) {
if (enregistrementEnCours || ficheSoumise) return;

if (!utilisateurConnecte) {
    afficherMessage(
        "Votre session a expire. Reconnectez-vous.",
        "erreur"
    );
    return;
}
if (soumettre) {
    for (let i = 0; i < sections.length; i++) {
        afficherEtape(i);
        if (!verifierEtapeActuelle()) {
            return;
        }
    }
    afficherEtape(sections.length - 1);
}
enregistrementEnCours = true;
if (btnBrouillon) btnBrouillon.disabled = true;
if (btnSoumettre) btnSoumettre.disabled = true;
afficherMessage("Enregistrement en cours...");
try {
    const donnees = preparerDonnees();
    let data;
    if (ficheIdEnCours) {
        const { data: ficheModifiee, error } = await supabase
            .from("forages")
            .update(donnees)
            .eq("id", ficheIdEnCours)
            .select("id, numero_fiche")
            .single();
        if (error) throw error;
        data = ficheModifiee;
    } else {
        const { data: nouvelleFiche, error } = await supabase
             .from("forages")
            .insert(donnees)
            .select("id, numero_fiche")
            .single();
        if (error) throw error;
        data = nouvelleFiche;
        ficheIdEnCours = data.id;
    }
    numeroFiche.value = data.numero_fiche || "";
    formulaireModifie = false;
    if (soumettre) {
        const { error: soumissionError } = await supabase.rpc(
            "soumettre_fiche_forage",
            {
                p_forage_id: ficheIdEnCours
            }
        );
        if (soumissionError) {
            throw new Error(
                "La fiche est enregistree comme brouillon, mais sa soumission a echoue : " +
                soumissionError.message
            );
        }
       ficheSoumise = true;

afficherMessage(
    "Fiche enregistree et soumise pour validation.",
    "succes"
);

if (btnBrouillon) btnBrouillon.disabled = true;
if (btnSoumettre) btnSoumettre.disabled = true;

// Preparation d'un nouveau recensement
setTimeout(() => {

    // Vider les champs du formulaire
    formulaire.reset();

    // Restaurer le nom de l'enqueteur depuis son profil Supabase
    nomEnqueteur.value = profilEnqueteur?.nom_complet || "";

    // Restaurer l'identifiant de l'enqueteur si le champ existe
    const champId = formulaire.querySelector(
        '[name="enqueteur_id"]'
    );

    if (champId) {
        champId.value = utilisateurConnecte.id;
    }

    // Mettre la date du jour
    dateRecensement.value = obtenirDateLocale();

    // Effacer le numero de la fiche precedente
    numeroFiche.value = "";

    // Preparer un nouveau recensement
    ficheIdEnCours = null;
    formulaireModifie = false;
    ficheSoumise = false;

    // Revenir a la premiere rubrique
    afficherEtape(0);

    // Reactiver les boutons
    if (btnBrouillon) btnBrouillon.disabled = false;
    if (btnSoumettre) btnSoumettre.disabled = false;

    afficherMessage(
        "Pret pour un nouveau recensement.",
        "succes"
    );

}, 2500);
    } else {
        afficherMessage(
            "Fiche enregistree comme brouillon.",
            "succes"
        );
    }
} catch (error) {
    console.error("Erreur d'enregistrement :", error);
    afficherMessage(error.message, "erreur");
} finally {
    enregistrementEnCours = false;
    if (!ficheSoumise) {
        if (btnBrouillon) btnBrouillon.disabled = false;
        if (btnSoumettre) btnSoumettre.disabled = false;
    }
}

}

// =====================================
// BOUTONS D’ENREGISTREMENT
// =====================================

btnBrouillon.addEventListener("click", () => {
enregistrerFiche(false);
});

formulaire.addEventListener("submit", event => {
event.preventDefault();
enregistrerFiche(true);
});

// =====================================
// BOUTON QUITTER
// =====================================

if (btnQuitter) {
btnQuitter.addEventListener("click", () => {
if (
formulaireModifie &&
!confirm("Vous avez des modifications non enregistrees. Voulez-vous vraiment quitter ?")
) {
return;
}

    window.location.href = "fiches.html";
});

}

// =====================================
// GESTION DES CHAMPS CONDITIONNELS
// =====================================

function configurerCondition(champDeclencheur, valeurAttendue, champsCibles) {
const declencheur = document.getElementById(champDeclencheur);

if (!declencheur) return;
function actualiser() {
    const afficher = declencheur.value === valeurAttendue;
    champsCibles.forEach(id => {
        const champ = document.getElementById(id);
        if (!champ) return;
        const groupe = champ.closest(".form-group");
        if (!groupe) return;
        groupe.hidden = !afficher;
        if (!afficher) {
            champ.value = "";
        }
    });
}
declencheur.addEventListener("change", actualiser);
actualiser();

}

function initialiserChampsConditionnels() {

configurerCondition(
    "utilise",
    "false",
    ["motif_non_utilisation"]
);
configurerCondition(
    "deferriseur_present",
    "true",
    ["deferriseur_etat"]
);
configurerCondition(
    "cloture",
    "Oui",
    ["etat_cloture"]
);
configurerCondition(
    "comite_gestion",
    "true",
    ["nombre_membres_comite"]
);
configurerCondition(
    "contribution_reguliere",
    "true",
    ["periode_contribution", "montant_contribution"]
);
configurerCondition(
    "vente_eau",
    "true",
    ["unite_vente", "prix_vente"]
);
configurerCondition(
    "utilisateurs_satisfaits",
    "false",
    ["motif_insatisfaction"]
);

}

initialiserChampsConditionnels();


// =====================================
// DEMARRAGE
// =====================================

initialiserFormulaire();