// ============================================
// SNAPE AQUA AFRICA
// BASE DE DONNEES LOCALE INDEXEDDB
// ============================================

const NOM_BASE = "SNAPE_AQUA_AFRICA";
const VERSION_BASE = 1;

let connexionBase = null;

// ============================================
// OUVRIR LA BASE DE DONNEES
// ============================================

export function ouvrirBase() {
    return new Promise((resolve, reject) => {

        if (connexionBase) {
            resolve(connexionBase);
            return;
        }

        const demande = indexedDB.open(NOM_BASE, VERSION_BASE);

        demande.onupgradeneeded = (event) => {
            const db = event.target.result;

            // Fiches enregistrees localement
            if (!db.objectStoreNames.contains("fiches")) {
                db.createObjectStore("fiches", {
                    keyPath: "local_id"
                });
            }

            // Donnees de reference geographique
            if (!db.objectStoreNames.contains("references")) {
                db.createObjectStore("references", {
                    keyPath: "cle"
                });
            }

            // Operations en attente de synchronisation
            if (!db.objectStoreNames.contains("synchronisation")) {
                db.createObjectStore("synchronisation", {
                    keyPath: "id",
                    autoIncrement: true
                });
            }

            // Parametres de l'application
            if (!db.objectStoreNames.contains("parametres")) {
                db.createObjectStore("parametres", {
                    keyPath: "cle"
                });
            }
        };

        demande.onsuccess = (event) => {
            connexionBase = event.target.result;

            connexionBase.onversionchange = () => {
                connexionBase.close();
                connexionBase = null;
            };

            resolve(connexionBase);
        };

        demande.onerror = () => {
            reject(demande.error);
        };
    });
}

// ============================================
// AJOUTER OU MODIFIER UNE DONNEE
// ============================================

export async function ajouterDonnee(nomTable, donnee) {
    const db = await ouvrirBase();

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(nomTable, "readwrite");
        const table = transaction.objectStore(nomTable);

        table.put(donnee);

        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
    });
}

// ============================================
// LIRE UNE DONNEE PAR SA CLE
// ============================================

export async function lireDonnee(nomTable, cle) {
    const db = await ouvrirBase();

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(nomTable, "readonly");
        const table = transaction.objectStore(nomTable);
        const demande = table.get(cle);

        demande.onsuccess = () => resolve(demande.result);
        demande.onerror = () => reject(demande.error);
    });
}

// ============================================
// LIRE TOUTES LES DONNEES D'UNE TABLE
// ============================================

export async function lireToutesLesDonnees(nomTable) {
    const db = await ouvrirBase();

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(nomTable, "readonly");
        const table = transaction.objectStore(nomTable);
        const demande = table.getAll();

        demande.onsuccess = () => resolve(demande.result);
        demande.onerror = () => reject(demande.error);
    });
}

// ============================================
// SUPPRIMER UNE DONNEE
// ============================================

export async function supprimerDonnee(nomTable, cle) {
    const db = await ouvrirBase();

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(nomTable, "readwrite");
        const table = transaction.objectStore(nomTable);

        table.delete(cle);

        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
    });
}
