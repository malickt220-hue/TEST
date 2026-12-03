// ============================================
// SNAPE AQUA AFRICA
// FILE D'ATTENTE DE SYNCHRONISATION
// ============================================

import {
    ouvrirBase,
    lireToutesLesDonnees
} from "./database.js";

// ============================================
// AJOUTER UNE OPERATION EN ATTENTE
// ============================================

export async function ajouterEnAttente(operation) {
    const db = await ouvrirBase();

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(
            "synchronisation",
            "readwrite"
        );

        const table = transaction.objectStore("synchronisation");

        const demande = table.add({
            ...operation,
            statut: "en_attente",
            tentatives: 0,
            date_creation: new Date().toISOString()
        });

        demande.onsuccess = () => resolve(demande.result);

        demande.onerror = () => reject(demande.error);
    });
}

// ============================================
// LIRE LES OPERATIONS EN ATTENTE
// ============================================

export async function lireOperationsEnAttente() {
    const operations = await lireToutesLesDonnees(
        "synchronisation"
    );

    return operations.filter(
        operation => operation.statut === "en_attente"
    );
}

// ============================================
// MARQUER UNE OPERATION COMME TERMINEE
// ============================================

export async function terminerOperation(id) {
    const db = await ouvrirBase();

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(
            "synchronisation",
            "readwrite"
        );

        const table = transaction.objectStore("synchronisation");
        const demande = table.delete(id);

        demande.onsuccess = () => resolve(true);
        demande.onerror = () => reject(demande.error);
    });
}

// ============================================
// ENREGISTRER UNE TENTATIVE ECHOUEE
// ============================================

export async function enregistrerEchec(id, message) {
    const db = await ouvrirBase();

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(
            "synchronisation",
            "readwrite"
        );

        const table = transaction.objectStore("synchronisation");
        const demande = table.get(id);

        demande.onsuccess = () => {
            const operation = demande.result;

            if (!operation) {
                resolve(false);
                return;
            }

            operation.tentatives =
                (operation.tentatives || 0) + 1;

            operation.derniere_erreur = message;
            operation.date_derniere_tentative =
                new Date().toISOString();

            table.put(operation);
        };

        demande.onerror = () => reject(demande.error);

        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => reject(transaction.error);
    });
}
