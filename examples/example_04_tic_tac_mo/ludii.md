# Ludii : Tic-Tac-Mo

- Fichier : `ludii/Tic-Tac-Mo.lud` sans options.
- Ludii : `(board (rectangle 3 5))`, trois pièces `Disc`, `Cross` et `Y`, `(move Add (to (sites Empty)))`, fin `Line3Win`. Ludii a des métadonnées (description, IA) que nous n'avons pas.
- Notre DSL : `board square 3`, `win line 3`. 


(game "Tic-Tac-Mo" 
    (players 3) 
    (equipment { 
        (board (rectangle 3 5)) 
        (piece "Disc" P1) 
        (piece "Cross" P2) 
        (piece "Y" P3) 
    }) 
    (rules 
        (play (move Add (to (sites Empty))))
        (end ("Line3Win"))
    )
)