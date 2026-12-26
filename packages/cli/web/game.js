// Moteur commun à toutes les variantes. 
const SYMBOL_ALPHABET = [
    'X', 'O', 'Y', 'Z',
    'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J',
    'K', 'L', 'M', 'N', 'P', 'Q', 'R', 'S', 'T', 'U',
    'V', 'W',
    'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j',
    'k', 'l', 'm', 'n', 'p', 'q', 'r', 's', 't', 'u',
    'v', 'w',
    '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
    '!', '@', '#', '$', '%', '^', '&', '*', '(', ')',
    '-', '_', '=', '+', '[', ']', '{', '}', '|', '\\',
    ';', ':', '\'', '"', ',', '.', '<', '>', '/', '?'
];

// Génère un symbole unique à partir de son indice (sinon on peut pas avoir 3998 joueurs)
function generateSymbol(index) {
    const base = SYMBOL_ALPHABET.length;
    let n = index;
    let result = '';

    do {
        result = SYMBOL_ALPHABET[n % base] + result;
        n = Math.floor(n / base) - 1;
    } while (n >= 0);

    return result;
}

// Génère autant de symboles que de joueurs
const SYMBOLS = Array.from(
    { length: GAME.players },
    (_, i) => generateSymbol(i)
);
const DIRS = { horizontal: [1, 0], vertical: [0, 1], diagonal: [1, 1], antidiagonal: [1, -1] };
const key = (c, r) => c + ',' + r; // colonne et ligne à partir de 1, ligne 1 en bas

// Case (c, r) après application des bords reliés, ou null si hors plateau
function cellAt(c, r) {
    if (GAME.wrap === 'horizontal' || GAME.wrap === 'both') c = (c - 1 + GAME.width) % GAME.width + 1;
    if (GAME.wrap === 'vertical' || GAME.wrap === 'both') r = (r - 1 + GAME.height) % GAME.height + 1;
    return c >= 1 && c <= GAME.width && r >= 1 && r <= GAME.height ? key(c, r) : null;
}

const state = {
    board: new Map(), // case -> numéro du camp (0 = X)
    history: SYMBOLS.map(() => []), // pions de chaque camp, du plus ancien au plus récent
    player: 0, placed: 0, turn: 1, out: new Set(), over: false, // joueur courant, nombre de pions posés dans ce tour, numéro du tour, joueurs éliminés, partie terminée
    seats: SYMBOLS.map((_, i) => i + 1), // quel joueur dans chaque camp (change avec swap)
    message: ''
};
for (const s of GAME.start) { // cases initiales
    state.board.set(key(s.col, s.row), s.owner - 1);
    state.history[s.owner - 1].push(key(s.col, s.row));
}

const isFree = k => !state.board.has(k) && !GAME.blocked.includes(k); // case libre pour jouer
const allCells = () => Array.from({ length: GAME.width * GAME.height },
    (_, i) => [i % GAME.width + 1, Math.floor(i / GAME.width) + 1]); // toutes les cases du plateau, de gauche à droite et de bas en haut

// Case réellement jouée pour un clic en (c, r)
function target(c, r) {
    if (GAME.mode === 'gravity') { // on ne peut jouer que dans une colonne et le pion tombe jusqu'à la première case libre
        let row = GAME.height;
        if (!isFree(key(c, row))) return { error: 'Cette colonne est pleine.' };
        while (row > 1 && isFree(key(c, row - 1))) row--;
        return { c, r: row };
    }
    if (GAME.blocked.includes(key(c, r))) return { error: 'Cette case est bloquée.' }; // cases bloquées interdites
    if (state.board.has(key(c, r))) return { error: 'Cette case est déjà prise.' }; // cases occupées interdites
    if (GAME.mode === 'adjacent' && state.board.size > 0) { // il faut jouer à côté d'un pion déjà posé
        const near = Object.values(DIRS).flatMap(([x, y]) => [cellAt(c + x, r + y), cellAt(c - x, r - y)]); // cases voisines
        if (!near.some(k => state.board.has(k))) return { error: 'Il faut jouer à côté dun pion.' }; // TODO : vérifier que c'est bien un pion du joueur courant, pas d'un autre joueur
    }
    return { c, r };
}

// Cases alignées avec (c, r) dans une direction, sans compter deux fois sur un bord relié
function line(c, r, [x, y]) {
    const cells = new Set([key(c, r)]); // cases alignées avec (c, r) dans la direction (x, y)
    for (const sign of [1, -1]) { // on explore dans les deux sens
        for (let i = 1; ; i++) { // on avance
            const k = cellAt(c + sign * i * x, r + sign * i * y); // case suivante dans la direction
            if (k === null || cells.has(k) || state.board.get(k) !== state.player) break; // hors plateau, déjà comptée ou occupée par un autre joueur
            cells.add(k); // on ajoute la case à l'ensemble
        }
    }
    return [...cells]; // on retourne un tableau pour pouvoir comparer la longueur avec rule.length
}

const playerName = side => 'Joueur ' + state.seats[side] + ' (' + SYMBOLS[side] + ')'; // nom du joueur pour l'affichage

function end(message, cells = []) { // fin de partie
    state.over = true;
    state.message = message; // message affiché
    state.winning = cells; // cases gagnantes pour les mettre en évidence
}

function nextPlayer() { // on passe au joueur suivant
    do state.player = (state.player + 1) % GAME.players; while (state.out.has(state.player)); // on saute les joueurs éliminés
    state.placed = 0; // nombre de pions posés dans ce tour
    state.turn++; // numéro du tour
}

function play(c, r) { // on joue un pion dans la case (c, r)
    if (state.over) return; // on peut pas jouer si la partie est terminée
    const move = target(c, r); // on calcule la case réellement jouée
    if (move.error) { state.message = move.error; return; } // on affiche l'erreur si la case est invalide
    state.message = ''; // on efface le message d'erreur précédent
    const side = state.player; // numéro du camp du joueur courant
    state.board.set(key(move.c, move.r), side); // on marque la case comme occupée par le joueur courant
    state.history[side].push(key(move.c, move.r)); // on ajoute la case à l'historique du joueur courant
    if (GAME.keepLast && state.history[side].length > GAME.keepLast) state.board.delete(state.history[side].shift()); // on supprime le pion le plus ancien si on ne garde que les derniers
    state.placed++; // on incrémente le nombre de pions posés dans ce tour

    let eliminated = false; // le joueur courant est-il éliminé ?
    for (const rule of GAME.rules) { // dans l'ordre d'écriture
        const found = rule.dirs.map(d => line(move.c, move.r, DIRS[d])) // on calcule les lignes dans toutes les directions de la règle
            .find(cells => rule.exact ? cells.length === rule.length : cells.length >= rule.length); // on cherche une ligne qui satisfait la règle
        if (!found) continue; // aucune ligne ne satisfait la règle, on passe à la règle suivante
        if (rule.outcome === 'win') return end(playerName(side) + ' gagne !', found); // le joueur courant a gagné, on termine la partie
        state.out.add(side); // le joueur courant est éliminé
        const left = [...Array(GAME.players).keys()].filter(p => !state.out.has(p)); // joueurs encore dans la partie
        if (left.length === 1) return end(playerName(left[0]) + ' gagne : ' + playerName(side) + ' a formé une ligne perdante.', found); // un seul joueur restant, il gagne
        state.message = playerName(side) + ' est éliminé.'; // on affiche le message d'élimination
        eliminated = true; // on continue la partie avec les autres joueurs
        break;
    }

    const quota = state.turn === 1 ? GAME.first : GAME.next; // nombre de pions à poser dans ce tour
    if (eliminated || state.placed >= quota) nextPlayer(); // on passe au joueur suivant si le joueur courant est éliminé ou a posé tous ses pions
    if (!allCells().some(([x, y]) => !target(x, y).error)) end('Match nul : plus aucun coup possible.'); // plus aucune case libre pour jouer, la partie est terminée
}

function show() { // on affiche le plateau et le message d'état
    const board = document.getElementById('board');
    board.style.gridTemplateColumns = 'repeat(' + GAME.width + ', var(--cell))'; // on adapte la grille à la largeur du plateau
    board.replaceChildren(); // on vide le plateau avant de le remplir
    for (let r = GAME.height; r >= 1; r--) {
        for (let c = 1; c <= GAME.width; c++) {
            const k = key(c, r);
            const cell = document.createElement('button');
            cell.className = 'cell';
            if (GAME.blocked.includes(k)) cell.classList.add('blocked');
            if (state.winning?.includes(k)) cell.classList.add('winning'); // on met en évidence les cases gagnantes
            if (state.board.has(k)) { // case occupée par un joueur
                const owner = state.board.get(k);
                cell.textContent = SYMBOLS[owner];
                // Couleur générée automatiquement pour chaque joueur
                const hue = (owner * 137.508) % 360;
                cell.style.setProperty('--player-hue', hue.toFixed(2));
            }
            cell.addEventListener('click', () => { play(c, r); show(); }); // on joue un pion dans la case cliquée et on met à jour l'affichage
            board.append(cell); // on ajoute la case au plateau
        }
    }
    const turn = state.over ? '' : 'Au tour de ' + playerName(state.player) + '. '; // on affiche le joueur courant
    document.getElementById('status').textContent = turn + state.message; // on affiche le message d'état
    const swap = document.getElementById('swap'); // bouton pour échanger les camps
    if (swap) swap.hidden = !(state.turn === 2 && state.placed === 0 && !state.swapped && !state.over); // on ne peut échanger les camps qu'au début du deuxième tour, avant que le joueur courant ait posé un pion et si la partie n'est pas terminée
}

document.getElementById('swap')?.addEventListener('click', () => {// on échange les camps des deux premiers joueurs si swap
    [state.seats[0], state.seats[1]] = [state.seats[1], state.seats[0]]; // on échange les camps des deux premiers joueurs
    state.swapped = true; // on ne peut plus échanger les camps après le premier échange
    show();
});
document.getElementById('restart').addEventListener('click', () => location.reload()); // on recharge la page pour recommencer une partie
show();
