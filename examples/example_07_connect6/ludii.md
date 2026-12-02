# Ludii : Connect6

- Fichier : `ludii/Connect6.lud` sans options.
- Ludii : `(board  (square 19))`, une pièce `Marker` pour chaque joueur, `(move Add (to (sites Empty)))`, fin `if (is Line 6 All) (result Mover Win)`. Ludii a des métadonnées (description, IA, graphique) que nous n'avons pas.
- Notre DSL : `board square 19`, `win line 6`. 
