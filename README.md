# Projet DSL

On explore la famille alignement. 

Le périmètre contient les jeux où des joueurs posent des pions à tour de rôle sur un plateau discret et où le résultat dépend de la formation d'une ligne de pions d'une longueur donnée. Elle est assez riche pour un DSL : il y a un bon nombre de paramètres (taille et forme du plateau, longueur de ligne, directions autorisées, mode de placement, nombre de joueurs, but du jeu) ce qui produit des milliers de variantes. Ce n'est pas non plus trop compliqué : le moteur est simple (poser des pions, tester les lignes). Plusieurs de ces jeux sont dans Ludii, qui sert d'oracle. Elle exclut les jeux solitaires et les jeux dont le but n'est pas un alignement (connexion comme Hex, semailles comme Awari...).

## Le langage

Un programme est une suite de jeux. Un jeu est écrit dans cet ordre et chaque clause est facultative :

| Clause | Sens | Par défaut |
|---|---|---|
| `players N` | nombre de joueurs | 2 |
| `board square N` / `board rect L by H` | plateau : `blocked (c,l), …` = cases inutilisables / `wrap horizontal\|vertical\|both` = bords reliés | plateau 3x3 sans cases inutilisables et sans bords reliés |
| `placement anywhere\|gravity\|adjacent` | où poser : `stones 2` ou `stones 1 then 2` = pions par tour | C, 1 pion |
| `start player P at (c,l) …` | pions déjà posés au départ | plateau vide |
| `keep last N stones` | chaque joueur ne garde que ses N derniers pions | tous |
| `swap` | le joueur 2 peut échanger les camps après le 1er tour | non |
| `win line N` / `lose line N` | fin de partie : `exactly`, `along d1, d2…` | `win`, les 4 directions |

Colonnes et lignes se numérotent à partir de 1 et la ligne 1 est en bas. Les règles `win`/`lose` sont testées dans l'ordre d'écriture après chaque pion. Un jeu peut en étendre un autre (`extends`) et n'écrire que ce qui change. Une clause réécrite remplace celle du parent en entier.

Quand un joueur forme une ligne `lose` à plus de deux joueurs, il perd (ses pions restent) et le dernier joueur restant gagne.


## Tutoriel

1. Le programme le plus simple. Plateau 3x3, trois alignés gagnent, 2 joueurs, pose libre et 4 directions par défaut.

```align
game TicTacToe {
    board square 3
    win line 3
}
```

2. Un autre plateau et la gravité : Puissance 4.

```align
game ConnectFour {
    board rect 7 by 6
    placement gravity
    win line 4
}
```

3. Une variante par héritage : le Gomoku (cinq exactement) et ses presets.

```align
game Gomoku {
    board square 15
    win line 5 exactly
}

game GomokuFreestyle extends Gomoku {
    win line 5
}

game Gomoku9 extends Gomoku {
    board square 9
}
```

4. Misère avec plusieurs règles : Squava (4 gagnent, 3 perdent, avec échange).

```align
game Squava {
    board square 5
    swap
    win line 4
    lose line 3
}
```

Le tutoriel complet est dans `docs/SYNTAX.md`. Les erreurs que la grammaire refuse sont dans `examples/invalid/` et celles que le validateur signale dans `examples/flagged/`.

## 2. Reproduire



```sh
git clone https://github.com/elenrvnkr/projet-dsl
cd projet-dsl
npm install
npm run check
```

`npm run check` fait :

1. `npm run langium:generate` : génère le code TypeScript à partir de la grammaire
2. `npm run build` : compile le projet
3. `npm test` : tests du langage et du CLI
4. `npm run rules` : écrit `rules.txt` à côté de chaque `examples/example_*/program.align`
5. `npm run pages` : écrit les pages dans `generated/` (une par jeu jouable).


| Page dans `generated/` | Programme | Variante |
|---|---|---|
| `TicTacToe.html` | `example_01_tic_tac_toe` | 3x3, trois alignés |
| `TicTacToeMisere.html` | `example_02_tic_tac_toe_misere` | 3x3, ne doit pas en aligner 3 |
| `ConnectFour.html` | `example_03_connect_four` | 7x6 avec gravité |
| `TicTacMo.html` | `example_04_tic_tac_mo` | 5x3, 3 joueurs |
| `TicTacToeEphemere.html` | `example_06_tic_tac_toe_ephemere` | 3 pions gardés par joueur |
| `Squava.html` | `example_09_squava` | 4 gagnent, 3 perdent, échange |
| `CylindricFour.html` | `example_10_cylindric_connect_four` | bords gauche et droit reliés |
