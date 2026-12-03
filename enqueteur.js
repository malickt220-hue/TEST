import { supabase } from "./menu-enqueteur.js";

// =====================================
// ELEMENTS HTML
// =====================================

const $ = id => document.getElementById(id);

const message = $("message");

const CLE_PROFIL = "snape_profil_actif";

const STATS_VIDES = {
    total: "—",
    brouillons: "—",
    soumises: "—",
    validees: "—",
    rejetees: "—"
};

let profilActif = null;

// =====================================
// UTILITAIRES
// =====================================

function afficherMessage(texte, erreur = false) {
    if (!message) return;

    message.textContent = texte;
    message.style.color = erreur ? "#D64545" : "#087E78";
}

function definirTexte(id, valeur) {
    const element = $(id);

    if (element) {
        element.textContent = valeur;
    }
}

const echapper = valeur => String(valeur ?? "—")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const libelleStatut = statut => ({
    brouillon: "Brouillon",
    soumise: "Soumise",
    validee: "Validée",
    rejetee: "Rejetée"
}[statut] || statut || "—");

const formaterDate = date =>
    date ? String(date).slice(0, 10).split("-").reverse().join("/") : "—";

// =====================================
// SYNCHRONISATION DU PROFIL
// =====================================

function afficherProfil(profil) {
    if (!profil) return;

    const nom = profil.nom_complet || "Enquêteur";
    const nomElement = $("nomEnqueteur");
    const avatarElement = $("profilAvatar");

    if (nomElement) {
        nomElement.textContent = nom;
    }

    if (avatarElement) {
        avatarElement.textContent = nom.trim().charAt(0).toUpperCase();
    }
}

// Si le menu est injecté après le chargement du profil
document.addEventListener("menuEnqueteurCharge", () => {
    if (profilActif) {
        afficherProfil(profilActif);
    }
});

// =====================================
// GESTION DU PROFIL LOCAL
// =====================================

function recupererProfilLocal() {
    try {
        const donnees =
            sessionStorage.getItem(CLE_PROFIL) ||
            localStorage.getItem(CLE_PROFIL);

        return donnees ? JSON.parse(donnees) : null;
    } catch (erreur) {
        console.error("Erreur profil local :", erreur);
        return null;
    }
}

function sauvegarderProfilLocal(profil) {
    try {
        const json = JSON.stringify(profil);

        sessionStorage.setItem(CLE_PROFIL, json);
        localStorage.setItem(CLE_PROFIL, json);
    } catch (erreur) {
        console.error("Erreur sauvegarde profil :", erreur);
    }
}

function effacerProfilLocal() {
    sessionStorage.removeItem(CLE_PROFIL);
    localStorage.removeItem(CLE_PROFIL);
}

function verifierProfil(profil) {
    if (!profil) {
        throw new Error("Profil introuvable.");
    }

    if (profil.role !== "enqueteur") {
        throw new Error("Cet espace est réservé aux enquêteurs.");
    }

    if (profil.statut !== "actif") {
        throw new Error("Votre compte n'est pas actif.");
    }
}

// =====================================
// STATISTIQUES
// =====================================

function afficherStatistiques(stats) {
    definirTexte("totalForages", stats.total);
    definirTexte("foragesAttente", stats.soumises);
    definirTexte("foragesValides", stats.validees);
    definirTexte("fichesBrouillons", stats.brouillons);
    definirTexte("foragesRejetes", stats.rejetees);

    // Comptage des ouvrages
    // Les autres types seront branchés ultérieurement.
    definirTexte("ouvrageForageCount", stats.validees ?? 0);
    definirTexte("ouvrageManuelCount", 0);
    definirTexte("ouvrageAepCount", 0);
    definirTexte("ouvrageLocaliteCount", 0);
}

function sauvegarderStatistiquesLocal(userId, stats) {
    try {
        localStorage.setItem("snape_stats_" + userId, JSON.stringify(stats));
    } catch (erreur) {
        console.error("Erreur sauvegarde statistiques locales :", erreur);
    }
}

function recupererStatistiquesLocales(userId) {
    try {
        const donnees = localStorage.getItem("snape_stats_" + userId);

        return donnees ? JSON.parse(donnees) : null;
    } catch (erreur) {
        console.error("Erreur récupération statistiques locales :", erreur);
        return null;
    }
}

async function chargerStatistiques(userId) {
    afficherMessage("Actualisation des statistiques…");

    const { data, error } = await supabase
        .from("forages")
        .select("statut_fiche")
        .eq("enqueteur_id", userId);

    if (error) {
        throw error;
    }

    const fiches = data || [];
    const compter = statut =>
        fiches.filter(f => f.statut_fiche === statut).length;

    const stats = {
        total: fiches.length,
        brouillons: compter("brouillon"),
        soumises: compter("soumise"),
        validees: compter("validee"),
        rejetees: compter("rejetee")
    };

    afficherStatistiques(stats);
    sauvegarderStatistiquesLocal(userId, stats);

    // Activité récente
    try {
        await chargerActiviteRecente(userId);
        afficherMessage("Statistiques actualisées.");
    } catch (erreur) {
        console.error("Erreur activité récente :", erreur);
        afficherActiviteErreur();
        afficherMessage(
            "Statistiques actualisées, mais activité récente indisponible.",
            true
        );
    }
}

// =====================================
// ACTIVITE RECENTE
// =====================================

function afficherActiviteMessage(texte) {
    const tableau = $("activiteRecente");
    const cartes = $("activiteRecenteMobile");

    if (tableau) {
        tableau.innerHTML = `
            <tr>
                <td colspan="6">${echapper(texte)}</td>
            </tr>
        `;
    }

    if (cartes) {
        cartes.innerHTML = `
            <div class="activite-mobile-message">
                ${echapper(texte)}
            </div>
        `;
    }
}

function afficherActiviteErreur() {
    afficherActiviteMessage("Impossible de charger les fiches.");
}

async function chargerActiviteRecente(userId) {
    const tableau = $("activiteRecente");
    const cartes = $("activiteRecenteMobile");

    if (!tableau || !cartes) return;

    afficherActiviteMessage("Chargement des fiches...");

    const { data: fiches, error } = await supabase
        .from("forages")
        .select(`
            numero_fiche,
            region_id,
            prefecture_id,
            village_quartier,
            date_recensement,
            statut_fiche
        `)
        .eq("enqueteur_id", userId)
        .order("created_at", { ascending: false })
        .limit(5);

    if (error) {
        throw error;
    }

    if (!fiches || fiches.length === 0) {
        afficherActiviteMessage("Aucune fiche enregistrée.");
        return;
    }

    const idsUniques = champ => [
        ...new Set(fiches.map(f => f[champ]).filter(Boolean))
    ];

    const idsRegions = idsUniques("region_id");
    const idsPrefectures = idsUniques("prefecture_id");

    // Régions et préfectures récupérées en parallèle
    const [reponseRegions, reponsePrefectures] = await Promise.all([
        idsRegions.length > 0
            ? supabase.from("regions").select("id, nom_region").in("id", idsRegions)
            : { data: [], error: null },
        idsPrefectures.length > 0
            ? supabase.from("prefectures").select("id, nom_prefecture").in("id", idsPrefectures)
            : { data: [], error: null }
    ]);

    if (reponseRegions.error) throw reponseRegions.error;
    if (reponsePrefectures.error) throw reponsePrefectures.error;

    const regions = new Map(
        (reponseRegions.data || []).map(r => [r.id, r.nom_region])
    );
    const prefectures = new Map(
        (reponsePrefectures.data || []).map(p => [p.id, p.nom_prefecture])
    );

    const lignes = fiches.map(fiche => ({
        numero: echapper(fiche.numero_fiche),
        region: echapper(regions.get(fiche.region_id)),
        prefecture: echapper(prefectures.get(fiche.prefecture_id)),
        village: echapper(fiche.village_quartier),
        date: echapper(formaterDate(fiche.date_recensement)),
        statutClasse: echapper(fiche.statut_fiche || ""),
        statutTexte: echapper(libelleStatut(fiche.statut_fiche))
    }));

    // AFFICHAGE TABLEAU DESKTOP
    tableau.innerHTML = lignes.map(l => `
        <tr>
            <td>${l.numero}</td>
            <td>${l.region}</td>
            <td>${l.prefecture}</td>
            <td>${l.village}</td>
            <td>${l.date}</td>
            <td>${l.statutTexte}</td>
        </tr>
    `).join("");

    // AFFICHAGE CARTES MOBILE
    cartes.innerHTML = lignes.map(l => `
        <article class="activite-card">
            <div class="activite-card-header">
                <strong>${l.numero}</strong>
                <span class="activite-statut statut-${l.statutClasse}">
                    ${l.statutTexte}
                </span>
            </div>
            <div class="activite-card-body">
                <div class="activite-info">
                    <span>Région</span>
                    <strong>${l.region}</strong>
                </div>
                <div class="activite-info">
                    <span>Préfecture</span>
                    <strong>${l.prefecture}</strong>
                </div>
                <div class="activite-info">
                    <span>Village / Quartier</span>
                    <strong>${l.village}</strong>
                </div>
                <div class="activite-info">
                    <span>Date de recensement</span>
                    <strong>${l.date}</strong>
                </div>
            </div>
        </article>
    `).join("");
}

// =====================================
// RECUPERATION DU PROFIL SERVEUR
// =====================================

async function recupererProfilServeur(session) {
    const { data, error } = await supabase
        .from("profiles")
        .select("nom_complet, role, statut")
        .eq("id", session.user.id)
        .single();

    if (error || !data) {
        throw new Error("Impossible de récupérer votre profil.");
    }

    return {
        id: session.user.id,
        email: session.user.email,
        nom_complet: data.nom_complet,
        role: data.role,
        statut: data.statut
    };
}

// =====================================
// MODE HORS LIGNE
// =====================================

function afficherStatistiquesHorsLigne(userId) {
    const statsLocales = recupererStatistiquesLocales(userId);

    if (statsLocales) {
        afficherStatistiques(statsLocales);
        return true;
    }

    afficherStatistiques(STATS_VIDES);
    return false;
}

// =====================================
// DEMARRAGE DU TABLEAU DE BORD
// =====================================

async function demarrer() {
    afficherMessage("Chargement de votre espace…");

    try {
        let profil = recupererProfilLocal();
        let horsLigne = !navigator.onLine;

        if (!horsLigne) {
            const { data, error } = await supabase.auth.getSession();

            if (error) {
                throw error;
            }

            if (!data.session) {
                effacerProfilLocal();
                window.location.href = "connexion.html";
                return;
            }

            try {
                profil = await recupererProfilServeur(data.session);
                sauvegarderProfilLocal(profil);
            } catch (erreur) {
                // Réseau instable : on retombe sur le profil local
                // seulement s'il appartient bien à la session en cours
                if (!profil || profil.id !== data.session.user.id) {
                    throw erreur;
                }
                console.warn("Profil serveur indisponible, profil local utilisé.", erreur);
                horsLigne = true;
            }
        } else if (!profil) {
            window.location.href = "connexion.html";
            return;
        }

        verifierProfil(profil);
        profilActif = profil;

        // Actualisation du menu commun
        afficherProfil(profil);

        if (horsLigne) {
            const trouvees = afficherStatistiquesHorsLigne(profil.id);
            afficherMessage(
                trouvees
                    ? "Mode hors connexion : dernières statistiques enregistrées."
                    : "Mode hors connexion : aucune statistique enregistrée sur cet appareil."
            );
            return;
        }

        try {
            await chargerStatistiques(profil.id);
        } catch (erreur) {
            console.error("Erreur statistiques :", erreur);
            const trouvees = afficherStatistiquesHorsLigne(profil.id);
            afficherMessage(
                trouvees
                    ? "Statistiques locales affichées. Actualisation Supabase impossible."
                    : "Impossible de récupérer les statistiques.",
                !trouvees
            );
        }
    } catch (erreur) {
        console.error("Erreur tableau de bord :", erreur);
        afficherMessage(erreur.message, true);
    }
}

// =====================================
// RETOUR D'INTERNET
// =====================================

window.addEventListener("online", async () => {
    if (!profilActif) return;

    afficherMessage("Internet rétabli. Vérification du compte...");

    try {
        const { data, error } = await supabase.auth.getSession();

        if (error) {
            throw error;
        }

        if (!data.session || data.session.user.id !== profilActif.id) {
            afficherMessage("Reconnectez-vous pour vérifier votre compte.", true);
            return;
        }

        const profil = await recupererProfilServeur(data.session);

        verifierProfil(profil);
        profilActif = profil;
        sauvegarderProfilLocal(profil);
        afficherProfil(profil);

        await chargerStatistiques(profil.id);
    } catch (erreur) {
        console.error("Erreur retour Internet :", erreur);
        afficherMessage(
            "Vérification impossible. Reconnectez-vous ou contactez l'administrateur.",
            true
        );
    }
});

// =====================================
// LANCEMENT
// =====================================

demarrer();
