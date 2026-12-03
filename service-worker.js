// ============================================
// SNAPE AQUA AFRICA
// SERVICE WORKER - MODE HORS CONNEXION
// ============================================

const VERSION_CACHE = "snape-aqua-v1";

const FICHIERS_A_METTRE_EN_CACHE = [
    "./",
    "./index.html",

    // Pages enquêteur
    "./enqueteur.html",
    "./fiches.html",
    "./forage.html",
    "./OFM.html",
    "./ouvrage-aep.html",
    "./ouvrage-loc.html",
    "./mon-profil.html",

    // CSS communs
    "./enqueteur-design.css",
    "./enqueteur.css",
    "./fiches.css",
    "./forage.css",
    "./OFM.css",
    "./Ouvrage-aep.css",
    "./ouvrage-loc.css",
    "./mon-profil.css",
    "./dialogues.css",

    // JavaScript communs
    "./menu-enqueteur.js",
    "./enqueteur.js",
    "./fiches.js",
    "./forage.js",
    "./OFM.js",
    "./ouvrage-aep.js",
    "./ouvrage-loc.js",
    "./mon-profil.js",
    "./dialogues.js",

    // Architecture hors connexion
    "./database.js",
    "./offline.js",
    "./synchronisation.js"
];

// ============================================
// INSTALLATION
// ============================================

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(VERSION_CACHE).then(async cache => {

            const resultats = await Promise.allSettled(
                FICHIERS_A_METTRE_EN_CACHE.map(async fichier => {
                    const reponse = await fetch(fichier);

                    if (!reponse.ok) {
                        throw new Error("Fichier introuvable : " + fichier);
                    }

                    await cache.put(fichier, reponse);
                })
            );

            resultats.forEach((resultat, index) => {
                if (resultat.status === "rejected") {
                    console.warn(
                        "Cache non disponible :",
                        FICHIERS_A_METTRE_EN_CACHE[index]
                    );
                }
            });

            return self.skipWaiting();
        })
    );
});

// ============================================
// ACTIVATION
// ============================================

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys().then(async nomsCaches => {

            await Promise.all(
                nomsCaches
                    .filter(nom => nom.startsWith("snape-aqua-") &&
                        nom !== VERSION_CACHE)
                    .map(nom => caches.delete(nom))
            );

            await self.clients.claim();
        })
    );
});

// ============================================
// GESTION DES REQUETES
// ============================================

self.addEventListener("fetch", event => {

    const requete = event.request;

    // Ne pas intercepter les requetes autres que GET
    if (requete.method !== "GET") return;

    const url = new URL(requete.url);

    // Ne pas mettre en cache les services externes
    if (url.origin !== self.location.origin) return;

    // Navigation entre les pages
    if (requete.mode === "navigate") {

        event.respondWith(
            fetch(requete)
                .then(reponse => {

                    if (reponse.ok) {
                        const copie = reponse.clone();

                        caches.open(VERSION_CACHE).then(cache => {
                            cache.put(requete, copie);
                        });
                    }

                    return reponse;
                })
                .catch(async () => {

                    const page = await caches.match(requete);

                    if (page) return page;

                    return caches.match("./enqueteur.html");
                })
        );

        return;
    }

    // CSS, JavaScript et autres ressources locales
    event.respondWith(
        caches.match(requete).then(async reponseCache => {

            if (reponseCache) return reponseCache;

            try {
                const reponse = await fetch(requete);

                if (reponse.ok) {
                    const copie = reponse.clone();

                    const cache = await caches.open(VERSION_CACHE);
                    await cache.put(requete, copie);
                }

                return reponse;

            } catch (erreur) {
                return new Response(
                    "Ressource indisponible hors connexion.",
                    {
                        status: 503,
                        headers: {
                            "Content-Type": "text/plain; charset=utf-8"
                        }
                    }
                );
            }
        })
    );
});