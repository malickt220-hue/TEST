import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ==========================================
// 1. CONFIGURATION SUPABASE
// ==========================================

const SUPABASE_URL = "https://zgeyubvutkcwcskoshcd.supabase.co";
const SUPABASE_KEY = "sb_publishable_wyRn7S0kg6xC1mNSToYfmA_YRos-9bS";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// ==========================================
// 2. ELEMENTS HTML
// ==========================================

const listeForages = document.getElementById("listeForages");
const cartesForages = document.getElementById("cartesForages");
const messageForages = document.getElementById("messageForages");

const fenetreConsultation = document.getElementById("fenetreConsultation");
const detailsForage = document.getElementById("detailsForage");
const fermerConsultation = document.getElementById("fermerConsultation");

const rechercheForage = document.getElementById("rechercheForage");
const filtreStatut = document.getElementById("filtreStatut");

const btnMenu = document.getElementById("btnMenu");
const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");

const btnDeconnexion = document.getElementById("btnDeconnexion");

const profilNom = document.getElementById("profilNom");
const profilAvatar = document.getElementById("profilAvatar");

let toutesLesFiches = [];

// ==========================================
// 3. SECURISER L'AFFICHAGE
// ==========================================

function echapper(texte) {
    return String(texte ?? "").replace(/[&<>"']/g, caractere => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caractere]);
}

// ==========================================
// 4. FORMATAGE DES VALEURS
// ==========================================

function formaterValeur(valeur) {
    if (valeur === null || valeur === undefined || valeur === "") {
        return "Non renseigné";
    }

    if (typeof valeur === "boolean") {
        return valeur ? "Oui" : "Non";
    }

    return String(valeur);
}

// ==========================================
// 5. MENU LATERAL
// ==========================================

function ouvrirMenu() {
    sidebar?.classList.add("open");
    sidebarOverlay?.classList.add("active");
    document.body.classList.add("menu-open");

    btnMenu?.setAttribute("aria-expanded", "true");
}

function fermerMenu() {
    sidebar?.classList.remove("open");
    sidebarOverlay?.classList.remove("active");
    document.body.classList.remove("menu-open");

    btnMenu?.setAttribute("aria-expanded", "false");
}

if (btnMenu && sidebar && sidebarOverlay) {

    btnMenu.addEventListener("click", function() {
        if (sidebar.classList.contains("open")) {
            fermerMenu();
        } else {
            ouvrirMenu();
        }
    });

    sidebarOverlay.addEventListener("click", fermerMenu);

    sidebar.querySelectorAll(".nav-link").forEach(lien => {
        lien.addEventListener("click", fermerMenu);
    });

    document.addEventListener("keydown", function(e) {
        if (e.key === "Escape") {
            fermerMenu();
        }
    });
}

// ==========================================
// 6. VERIFICATION ADMINISTRATEUR
// ==========================================

async function verifierAdministrateur() {

    const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

    if (sessionError) {
        throw new Error("Erreur de session : " + sessionError.message);
    }

    if (!sessionData.session) {
        window.location.href = "connexion.html";
        return false;
    }

    const utilisateur = sessionData.session.user;

    const { data: profil, error } = await supabase
        .from("profiles")
        .select("nom_complet, role, statut")
        .eq("id", utilisateur.id)
        .single();

    if (error) {
        throw new Error("Impossible de vérifier le profil : " + error.message);
    }

    if (
        !profil ||
        profil.role !== "admin" ||
        profil.statut !== "actif"
    ) {
        await supabase.auth.signOut();
        window.location.href = "connexion.html";
        return false;
    }

    const nom = profil.nom_complet || "Administrateur";

    if (profilNom) {
        profilNom.textContent = nom;
    }

    if (profilAvatar) {
        profilAvatar.textContent = nom.trim().charAt(0).toUpperCase();
    }

    return true;
}

// ==========================================
// 7. DECONNEXION
// ==========================================

if (btnDeconnexion) {

    btnDeconnexion.addEventListener("click", async function() {

        const confirmation = confirm(
            "Voulez-vous vraiment vous déconnecter ?"
        );

        if (!confirmation) return;

        btnDeconnexion.disabled = true;

        const { error } = await supabase.auth.signOut();

        if (error) {
            alert("Erreur de déconnexion : " + error.message);
            btnDeconnexion.disabled = false;
            return;
        }

        window.location.href = "connexion.html";
    });
}

// ==========================================
// 8. CHARGEMENT DES FORAGES
// ==========================================

async function chargerForages() {

    if (messageForages) {
        messageForages.textContent = "Chargement des recensements...";
    }

    try {

        // RECUPERER TOUTES LES FICHES SAUF LES BROUILLONS
        const { data: forages, error: erreurForages } = await supabase
            .from("forages")
            .select("*")
            .or("statut_fiche.is.null,statut_fiche.neq.brouillon")
            .order("created_at", { ascending: false });

        if (erreurForages) {
            throw new Error("Forages : " + erreurForages.message);
        }

        // RECUPERER LES REGIONS
        const { data: listeRegions, error: erreurRegions } =
            await supabase
                .from("regions")
                .select("id, nom_region");

        if (erreurRegions) {
            throw new Error("Régions : " + erreurRegions.message);
        }

        // RECUPERER LES PREFECTURES
        const { data: listePrefectures, error: erreurPrefectures } =
            await supabase
                .from("prefectures")
                .select("id, nom_prefecture");

        if (erreurPrefectures) {
            throw new Error("Préfectures : " + erreurPrefectures.message);
        }

        // RECUPERER LES COMMUNES
        const { data: listeCommunes, error: erreurCommunes } =
            await supabase
                .from("communes")
                .select("id, nom_commune");

        if (erreurCommunes) {
            throw new Error("Communes : " + erreurCommunes.message);
        }

        // CORRESPONDANCE DES REGIONS
        const regionsParId = new Map(
            (listeRegions || []).map(r => [
                String(r.id),
                r.nom_region
            ])
        );

        // CORRESPONDANCE DES PREFECTURES
        const prefecturesParId = new Map(
            (listePrefectures || []).map(p => [
                String(p.id),
                p.nom_prefecture
            ])
        );

        // CORRESPONDANCE DES COMMUNES
        const communesParId = new Map(
            (listeCommunes || []).map(c => [
                String(c.id),
                c.nom_commune
            ])
        );

        // CONSTRUIRE LES FICHES
        toutesLesFiches = (forages || []).map(f => ({
            ...f,
            nom_region:
                regionsParId.get(String(f.region_id)) || "Non renseignée",
            nom_prefecture:
                prefecturesParId.get(String(f.prefecture_id)) || "Non renseignée",
            nom_commune:
                communesParId.get(String(f.commune_id)) || "Non renseignée"
        }));

        actualiserStatistiques();
        appliquerFiltres();

        if (messageForages) {
            messageForages.textContent =
                toutesLesFiches.length + " fiche(s) trouvée(s).";
        }

    } catch (error) {
        console.error("Erreur chargement des forages :", error);

        if (messageForages) {
            messageForages.textContent = error.message;
        }

        throw error;
    }
}

// ==========================================
// 9. STATISTIQUES
// ==========================================

function actualiserStatistiques() {

    const totalForages = document.getElementById("totalForages");
    const totalSoumis = document.getElementById("totalSoumis");
    const totalValides = document.getElementById("totalValides");
    const totalRejetes = document.getElementById("totalRejetes");

    if (totalForages) {
        totalForages.textContent = toutesLesFiches.length;
    }

    if (totalSoumis) {
        totalSoumis.textContent = toutesLesFiches.filter(
            f => f.statut_fiche === "soumise"
        ).length;
    }

    if (totalValides) {
        totalValides.textContent = toutesLesFiches.filter(
            f => f.statut_fiche === "validee"
        ).length;
    }

    if (totalRejetes) {
        totalRejetes.textContent = toutesLesFiches.filter(
            f => f.statut_fiche === "rejetee"
        ).length;
    }
}

// ==========================================
// 10. AFFICHAGE DES FORAGES
// ==========================================

function afficherForages(fiches) {

    const libellesStatuts = {
        brouillon: "Brouillon",
        soumise: "En attente",
        validee: "Validée",
        rejetee: "Rejetée"
    };

    if (listeForages) {

        if (fiches.length === 0) {

            listeForages.innerHTML = `
                <tr>
                    <td colspan="8">Aucun forage trouvé.</td>
                </tr>
            `;

        } else {

            listeForages.innerHTML = fiches.map(f => {

                const statut = String(f.statut_fiche || "").toLowerCase();

                return `
                    <tr>
                        <td>${echapper(f.numero_fiche)}</td>
                        <td>${echapper(f.date_recensement)}</td>
                        <td>${echapper(f.nom_enqueteur)}</td>
                        <td>${echapper(f.nom_prefecture)}</td>
                        <td>${echapper(f.nom_commune)}</td>
                        <td>${echapper(f.village_quartier)}</td>
                        <td>
                            <span class="badge-statut statut-${echapper(statut)}">
                                ${echapper(libellesStatuts[statut] || statut || "Inconnu")}
                            </span>
                        </td>
                        <td class="actions-forage">
                            <button
                                type="button"
                                class="btn-consulter"
                                data-id="${echapper(f.id)}">
                                Consulter
                            </button>
                            ${statut === "soumise" ? `
                                <button
                                    type="button"
                                    class="btn-valider"
                                    data-id="${echapper(f.id)}">
                                    Valider
                                </button>
                                <button
                                    type="button"
                                    class="btn-rejeter"
                                    data-id="${echapper(f.id)}">
                                    Rejeter
                                </button>
                            ` : ""}
                        </td>
                    </tr>
                `;
            }).join("");
        }
    }

    // CARTES POUR MOBILE
    if (cartesForages) {

        if (fiches.length === 0) {

            cartesForages.innerHTML = `
                <div class="carte-vide">
                    Aucun forage trouvé.
                </div>
            `;

        } else {

            cartesForages.innerHTML = fiches.map(f => {

                const statut = String(f.statut_fiche || "").toLowerCase();

                return `
                    <article class="carte-forage">
                        <div class="carte-forage-entete">
                            <strong>
                                ${echapper(f.numero_fiche)}
                            </strong>
                            <span class="badge-statut statut-${echapper(statut)}">
                                ${echapper(libellesStatuts[statut] || statut || "Inconnu")}
                            </span>
                        </div>
                        <div class="carte-forage-details">
                            <p>
                                <strong>Date :</strong>
                                ${echapper(f.date_recensement)}
                            </p>
                            <p>
                                <strong>Enquêteur :</strong>
                                ${echapper(f.nom_enqueteur)}
                            </p>
                            <p>
                                <strong>Préfecture :</strong>
                                ${echapper(f.nom_prefecture)}
                            </p>
                            <p>
                                <strong>Commune :</strong>
                                ${echapper(f.nom_commune)}
                            </p>
                            <p>
                                <strong>Village / Quartier :</strong>
                                ${echapper(f.village_quartier)}
                            </p>
                        </div>
                        <div class="carte-forage-actions">
                            <button
                                type="button"
                                class="btn-consulter"
                                data-id="${echapper(f.id)}">
                                Consulter
                            </button>
                            ${statut === "soumise" ? `
                                <button
                                    type="button"
                                    class="btn-valider"
                                    data-id="${echapper(f.id)}">
                                    Valider
                                </button>
                                <button
                                    type="button"
                                    class="btn-rejeter"
                                    data-id="${echapper(f.id)}">
                                    Rejeter
                                </button>
                            ` : ""}
                        </div>
                    </article>
                `;
            }).join("");
        }
    }
}

// ==========================================
// 11. RECHERCHE ET FILTRES
// ==========================================

function appliquerFiltres() {

    const recherche = rechercheForage
        ? rechercheForage.value.toLowerCase().trim()
        : "";

    const statut = filtreStatut
        ? filtreStatut.value
        : "";

    const resultats = toutesLesFiches.filter(f => {

        const informations = [
            f.numero_fiche,
            f.nom_enqueteur,
            f.nom_region,
            f.nom_prefecture,
            f.nom_commune,
            f.village_quartier,
            f.statut_fiche
        ];

        const correspondRecherche = informations.some(valeur =>
            String(valeur ?? "").toLowerCase().includes(recherche)
        );

        const correspondStatut =
            !statut || f.statut_fiche === statut;

        return correspondRecherche && correspondStatut;
    });

    afficherForages(resultats);
}

if (rechercheForage) {
    rechercheForage.addEventListener("input", appliquerFiltres);
}

if (filtreStatut) {
    filtreStatut.addEventListener("change", appliquerFiltres);
}

// ==========================================
// 12. RUBRIQUES DE CONSULTATION
// COLONNES REELLES DE SUPABASE
// ==========================================

const rubriquesForage = [

    {
        titre: "1. Identification du forage",
        champs: {
            numero_fiche: "Numéro de fiche",
            nom_enqueteur: "Enquêteur",
            date_recensement: "Date de recensement",
            lieu_marquage: "Lieu du marquage",
            inscription: "Inscription"
        }
    },

    {
        titre: "2. Localisation et GPS",
        champs: {
            nom_region: "Région",
            nom_prefecture: "Préfecture",
            nom_commune: "Commune",
            district: "District",
            village_quartier: "Village / Quartier",
            localite: "Localité",
            latitude: "Latitude",
            longitude: "Longitude"
        }
    },

    {
        titre: "3. Réalisation et réhabilitation",
        champs: {
            projet_realisation: "Projet de réalisation",
            annee_realisation: "Année de réalisation",
            projet_rehabilitation: "Projet de réhabilitation",
            annee_rehabilitation: "Année de réhabilitation",
            utilise: "Ouvrage utilisé",
            motif_non_utilisation: "Motif de non-utilisation"
        }
    },

    {
        titre: "4. Caractéristiques techniques",
        champs: {
            nombre_menages: "Nombre de ménages",
            usage_principal: "Usage principal",
            pompe_marque: "Marque de la pompe",
            pompe_modele: "Modèle de la pompe",
            pompe_annee: "Année de la pompe"
        }
    },

    {
        titre: "5. État des équipements",
        champs: {
            deferriseur_present: "Présence du déferriseur",
            deferriseur_etat: "État du déferriseur",
            margelle_anti_bourbier: "État de la margelle",
            drainage_puits_perdu: "État du drainage / puits perdu",
            cloture: "Clôture",
            etat_cloture: "État de la clôture"
        }
    },

    {
        titre: "6. Qualité de l'eau",
        champs: {
            couleur_eau: "Couleur de l'eau",
            odeur_eau: "Odeur de l'eau",
            source_pollution: "Source de pollution"
        }
    },

    {
        titre: "7. Gestion et fonctionnement",
        champs: {
            type_gestion: "Type de gestion",
            comite_gestion: "Comité de gestion",
            nombre_membres_comite: "Nombre de membres du comité",
            paiement_eau: "Paiement de l'eau",
            contribution_reguliere: "Contribution régulière",
            periode_contribution: "Période de contribution",
            montant_contribution: "Montant de contribution",
            reparateur: "Réparateur",
            montant_caisse: "Montant en caisse",
            vente_eau: "Vente de l'eau",
            unite_vente: "Unité de vente",
            prix_vente: "Prix de vente"
        }
    },

    {
        titre: "8. Satisfaction et observations",
        champs: {
            utilisateurs_satisfaits: "Utilisateurs satisfaits",
            motif_insatisfaction: "Motif d'insatisfaction"
        }
    }
];

// ==========================================
// 13. AFFICHER LES DETAILS D'UN FORAGE
// ==========================================

function afficherDetailsForage(fiche) {

    if (!detailsForage || !fenetreConsultation) {
        console.error("Fenêtre de consultation introuvable.");
        return;
    }

    detailsForage.innerHTML = rubriquesForage.map(rubrique => {

        const champsHTML = Object.entries(rubrique.champs)
            .map(([cle, titre]) => {

                let valeur = fiche[cle];

                // FORMATER LES COORDONNEES
                if (cle === "latitude" || cle === "longitude") {
                    valeur = valeur !== null && valeur !== undefined
                        ? Number(valeur).toFixed(6)
                        : null;
                }

                return `
                    <div class="detail-item">
                        <strong>${echapper(titre)}</strong>
                        <span>
                            ${echapper(formaterValeur(valeur))}
                        </span>
                    </div>
                `;
            }).join("");

        return `
            <section class="detail-section">
                <h3>${echapper(rubrique.titre)}</h3>
                <div class="detail-grille">
                    ${champsHTML}
                </div>
            </section>
        `;
    }).join("");

    // STATUT ET MOTIF DE REJET
    const libellesStatuts = {
        brouillon: "Brouillon",
        soumise: "En attente",
        validee: "Validée",
        rejetee: "Rejetée"
    };

    const statut = String(fiche.statut_fiche || "").toLowerCase();

    detailsForage.innerHTML += `
        <section class="detail-section">
            <h3>Suivi administratif</h3>
            <div class="detail-grille">
                <div class="detail-item">
                    <strong>Statut de la fiche</strong>
                    <span>
                        ${echapper(libellesStatuts[statut] || statut || "Inconnu")}
                    </span>
                </div>
                <div class="detail-item">
                    <strong>Date de création</strong>
                    <span>
                        ${echapper(formaterValeur(fiche.created_at))}
                    </span>
                </div>
                <div class="detail-item">
                    <strong>Date de soumission</strong>
                    <span>
                        ${echapper(formaterValeur(fiche.date_soumission))}
                    </span>
                </div>
                ${statut === "rejetee" ? `
                    <div class="detail-item">
                        <strong>Motif du rejet</strong>
                        <span>
                            ${echapper(formaterValeur(fiche.motif_rejet))}
                        </span>
                    </div>
                ` : ""}
            </div>
        </section>
    `;

    fenetreConsultation.hidden = false;
}

// ==========================================
// 14. ACTIONS DES FICHES
// ==========================================

const conteneursForages = [
    listeForages,
    cartesForages
].filter(Boolean);

conteneursForages.forEach(conteneur => {

    conteneur.addEventListener("click", async function(e) {

        // CONSULTER
        const boutonConsulter = e.target.closest(".btn-consulter");

        if (boutonConsulter) {

            const fiche = toutesLesFiches.find(
                f => String(f.id) === boutonConsulter.dataset.id
            );

            if (!fiche) {
                alert("Fiche introuvable.");
                return;
            }

            afficherDetailsForage(fiche);
            return;
        }

        // VALIDER
        const boutonValider = e.target.closest(".btn-valider");

        if (boutonValider) {

            const confirmation = confirm(
                "Voulez-vous vraiment valider cette fiche ?"
            );

            if (!confirmation) return;

            boutonValider.disabled = true;

            const { data: sessionData } =
                await supabase.auth.getSession();

            const { error } = await supabase
                .from("forages")
                .update({
                    statut_fiche: "validee",
                    motif_rejet: null,
                    date_validation: new Date().toISOString(),
                    valide_par: sessionData.session.user.id
                })
                .eq("id", boutonValider.dataset.id);

            if (error) {
                console.error(error);
                alert("Erreur de validation : " + error.message);
                boutonValider.disabled = false;
                return;
            }

            alert("Fiche validée avec succès.");
            await chargerForages();
            return;
        }

        // REJETER
        const boutonRejeter = e.target.closest(".btn-rejeter");

        if (boutonRejeter) {

            const motif = prompt(
                "Indiquez obligatoirement le motif du rejet :"
            );

            if (motif === null) return;

            if (!motif.trim()) {
                alert("Le motif du rejet est obligatoire.");
                return;
            }

            boutonRejeter.disabled = true;

            const { error } = await supabase
                .from("forages")
                .update({
                    statut_fiche: "rejetee",
                    motif_rejet: motif.trim(),
                    date_rejet: new Date().toISOString()
                })
                .eq("id", boutonRejeter.dataset.id);

            if (error) {
                console.error(error);
                alert("Erreur de rejet : " + error.message);
                boutonRejeter.disabled = false;
                return;
            }

            alert("Fiche rejetée avec succès.");
            await chargerForages();
        }
    });
});

// ==========================================
// 15. FERMER LA FENETRE DE CONSULTATION
// ==========================================

if (fermerConsultation && fenetreConsultation) {

    fermerConsultation.addEventListener("click", function() {
        fenetreConsultation.hidden = true;
    });

    fenetreConsultation.addEventListener("click", function(e) {
        if (e.target === fenetreConsultation) {
            fenetreConsultation.hidden = true;
        }
    });

    document.addEventListener("keydown", function(e) {
        if (e.key === "Escape" && !fenetreConsultation.hidden) {
            fenetreConsultation.hidden = true;
        }
    });
}

// ==========================================
// 16. DEMARRAGE DE L'APPLICATION
// ==========================================

async function demarrer() {

    try {

        if (messageForages) {
            messageForages.textContent = "Vérification de l'administration...";
        }

        const autorise = await verifierAdministrateur();

        if (!autorise) return;

        await chargerForages();

    } catch (error) {
        console.error("Erreur de démarrage :", error);

        if (messageForages) {
            messageForages.textContent =
                "Erreur : " + error.message;
        }
    }
}

demarrer();
