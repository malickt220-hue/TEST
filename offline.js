// ============================================
// SNAPE AQUA AFRICA
// GESTION DE LA CONNEXION INTERNET
// ============================================

// Verifier si Internet est disponible
export function estEnLigne() {
return navigator.onLine;
}

// Ecouter les changements de connexion
export function surveillerConnexion(callback) {

window.addEventListener("online", () => {
    callback(true);
});
window.addEventListener("offline", () => {
    callback(false);
});

}

// Obtenir le statut actuel
export function obtenirStatutConnexion() {
return {
enLigne: navigator.onLine,
horsLigne: !navigator.onLine
};
}