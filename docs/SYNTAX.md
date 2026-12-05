# Apprendre le DSL alignement

Pour ceux qui connaissent le Morpion, Puissance 4 ou le Gomoku, mais pas ce langage. 

## 1. Un jeu

Un programme est une suite de jeux. Un jeu a un nom et un corps entre accolades.

```align
game TicTacToe {
    board square 3
    win line 3
}
```

Lecture : plateau carré 3x3, celui qui aligne 3 pions gagne. Tout le reste est implicite : 2 joueurs, un pion par tour sur n'importe quelle case vide, les 4 directions comptent (horizontale, verticale, deux diagonales), plateau plein = nul.

## 2. Plateau

`square N` pour un carré, `rect L by H` pour un rectangle.

```align
game ConnectFourBoard {
    board rect 7 by 6
    win line 4
}
```

## 3. Où peut-on poser ? (`placement`)

- `anywhere` : toute case vide (défaut)
- `gravity` : le pion tombe en bas de la colonne
- `adjacent` : à côté d'un pion déjà posé

```align
game ConnectFour {
    board rect 7 by 6
    placement gravity
    win line 4
}
```

On peut aussi fixer le nombre de pions posable par tour : `stones 2` (2 à chaque tour) ou
`stones 1 then 2` (1 au premier tour, 2 ensuite, comme au Connect6).

```align
game Connect6 {
    board square 19
    placement anywhere stones 1 then 2
    win line 6
}
```

## 4. Comment finit la partie ? (`win`, `lose`)

`win line N` : celui qui forme une ligne de N pions gagne. `lose line N` : il perd.

```align
game TicTacToeMisere {
    board square 3
    lose line 3
}
```

Deux précisions optionnelles, après la longueur :

- `exactly` : la ligne doit avoir exactement N pions (6 alignés ne comptent pas)
- `along d1, d2…` : seules ces directions comptent parmi `horizontal`, `vertical`, `diagonal`, `antidiagonal`

```align
game GomokuStandard {
    board square 15
    win line 5 exactly
}

game FourWithoutDiagonals {
    board rect 7 by 6
    placement gravity
    win line 4 along horizontal, vertical
}
```

On peut écrire plusieurs règles.

```align
game Squava {
    board square 5
    win line 4
    lose line 3
}
```

## 5. Joueurs

`players N` (2 par défaut) et `swap` autorise le second joueur à échanger les camps après le premier coup.

```align
game TicTacMo {
    players 3
    board rect 5 by 3
    win line 3
}

game SwapGomoku {
    board square 15
    swap
    win line 5
}
```

## 6. Presets

Un jeu peut en étendre un autre et n'écrire que ce qui change. Une clause réécrite remplace celle du parent.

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

Un même programme peut ainsi décrire toute une famille.

## 7. Plateaux et départs particuliers

- `blocked (colonne,ligne), …` : cases inutilisables. Colonnes et lignes se numérotent à partir de 1 et la ligne 1 est en bas.
- `wrap horizontal | vertical | both` : bords reliés (le bord gauche touche le bord droit...).
- `start player P at (c,l) …` : pions déjà posés au départ.
- `keep last N stones` : chaque joueur ne garde que ses N derniers pions.

```align
game MisereFour {
    board rect 7 by 6 blocked (4,1), (4,2)
    placement gravity
    lose line 4
}

game CylindricFour {
    board rect 7 by 6 wrap horizontal
    placement gravity
    win line 4
}

game ClusterGomoku {
    board square 9
    placement adjacent
    opening centre
    win line 5
}

game HandicapTicTacToe {
    board rect 4 by 3
    start player 2 at (2,2)
    win line 3
}

game TicTacToeEphemere {
    players 2
    board square 3
    placement anywhere
    keep last 3 stones
    win line 3
}
```