import {
    ajouterDonnee,
    lireDonnee
} from "./database.js";

const NOMBRE_ITERATIONS = 310000;
const LONGUEUR_SEL = 16;
const MAX_TENTATIVES = 5;
const DUREE_BLOCAGE = 5 * 60 * 1000;

function obtenirCle(userId) {
    return `securite_pin_${userId}`;
}

function genererAleatoire(longueur) {
    const tableau = new Uint8Array(longueur);
    crypto.getRandomValues(tableau);
    return tableau;
}

function convertirHex(tableau) {
    return Array.from(tableau)
        .map(octet => octet.toString(16).padStart(2, "0"))
        .join("");
}

function hexVersTableau(hex) {
    const tableau = new Uint8Array(hex.length / 2);
    for (let i = 0; i < tableau.length; i++) {
        tableau[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    }
    return tableau;
}

async function deriverPIN(pin, sel, iterations = NOMBRE_ITERATIONS) {
    const cleInitiale = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(pin),
        "PBKDF2",
        false,
        ["deriveBits"]
    );

    const empreinte = await crypto.subtle.deriveBits(
        {
            name: "PBKDF2",
            salt: sel,
            iterations,
            hash: "SHA-256"
        },
        cleInitiale,
        256
    );

    return convertirHex(new Uint8Array(empreinte));
}

function comparerSecurise(a, b) {
    if (a.length !== b.length) return false;

    let difference = 0;
    for (let i = 0; i < a.length; i++) {
        difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return difference === 0;
}

// CREATION DU PIN
export async function creerPIN(userId, pin) {
    if (!userId) {
        throw new Error("Utilisateur non identifié.");
    }
    if (!/^[0-9]{6}$/.test(pin)) {
        throw new Error("Le PIN doit contenir exactement 6 chiffres.");
    }

    const cle = obtenirCle(userId);
    const existant = await lireDonnee("parametres", cle);
    if (existant) {
        throw new Error("Un PIN existe déjà pour ce compte sur cet appareil.");
    }

    const sel = genererAleatoire(LONGUEUR_SEL);
    const empreinte = await deriverPIN(pin, sel);

    await ajouterDonnee("parametres", {
        cle,
        user_id: userId,
        empreinte,
        sel: convertirHex(sel),
        iterations: NOMBRE_ITERATIONS,
        tentatives: 0,
        bloque_jusqua: null,
        cree_le: new Date().toISOString()
    });

    return true;
}

// VERIFICATION DU PIN
export async function verifierPIN(userId, pin) {
    if (!/^[0-9]{6}$/.test(pin)) {
        throw new Error("Veuillez saisir un PIN valide à 6 chiffres.");
    }

    const cle = obtenirCle(userId);
    const enregistrement = await lireDonnee("parametres", cle);
    if (!enregistrement) {
        throw new Error("Aucun PIN local pour ce compte.");
    }

    if (
        enregistrement.bloque_jusqua &&
        Date.now() < new Date(enregistrement.bloque_jusqua).getTime()
    ) {
        throw new Error("Trop de tentatives. Réessayez dans 5 minutes.");
    }

    const empreinte = await deriverPIN(
        pin,
        hexVersTableau(enregistrement.sel),
        enregistrement.iterations || NOMBRE_ITERATIONS
    );

    if (!comparerSecurise(empreinte, enregistrement.empreinte)) {
        enregistrement.tentatives = (enregistrement.tentatives || 0) + 1;

        if (enregistrement.tentatives >= MAX_TENTATIVES) {
            enregistrement.tentatives = 0;
            enregistrement.bloque_jusqua =
                new Date(Date.now() + DUREE_BLOCAGE).toISOString();
        }

        await ajouterDonnee("parametres", enregistrement);
        throw new Error("PIN incorrect.");
    }

    enregistrement.tentatives = 0;
    enregistrement.bloque_jusqua = null;
    await ajouterDonnee("parametres", enregistrement);
    return true;
}

// VERIFIER SI UN PIN EXISTE
export async function possedePIN(userId) {
    if (!userId) return false;

    const enregistrement = await lireDonnee("parametres", obtenirCle(userId));
    return Boolean(enregistrement);
}
