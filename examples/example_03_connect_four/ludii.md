# Ludii : Connect-Four

- Fichier : `ludii/Connect Four.lud` sans options.
- Ludii : `(board  (rectangle 6 7))`, uniquement des pièces `Disc`, jouer : `move Add (to (forEach (sites Board) if:(< (size Stack at:(site)) "ColumnSize")) )stack:True` ou `move Add (to ("EmptyTop"))(then "Drop")`, fin `(end (if (is Line 4 byLevel:True)` ou `(end (if (is Line 4 through:(last To afterConsequence:True)))`. Ludii a des métadonnées (description, origine, IA) que nous n'avons pas.
- Notre DSL : `board rect 7 by 6`, `win line 4`. 