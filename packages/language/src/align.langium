grammar Align

// DSL de la famille alignement

// Point d'entrée du langage : un programme est une liste de jeux qu'on ajoute à la collection, chaque fichier valide doit contenir au moins un jeu
entry Program:
    (games+=Game)+;

// Un jeu, éventuellement dérivé d'un autre (si on a un preset)
Game:
    'game' name=ID ('extends' parent=[Game:ID])? '{' // Nom du jeu et éventuellement le nom d'un jeu parent dont on hérite
        ('players' players=INT)? // Nombre de joueurs
        (board=Board)? // Plateau
        (placement=Placement)?
        (start=Start)?
        (lifetime=Lifetime)?
        (swap?='swap')? // booleen
        (rules+=LineRule)* // Potentiellement plusieurs règles de victoire/défaite (1 ou plus)
    '}';

// Autres règles du jeu : décrit caractéristique du plateau, placement des pions, position initiale, durée de vie des pions et règles de fin de partie

// Plateau
Board:
    'board' shape=Shape
    ('blocked' cells+=Cell (',' cells+=Cell)*)?
    ('wrap' wrap=Wrap)?;

Shape: SquareShape | RectShape;
SquareShape: 'square' size=INT;
RectShape: 'rect' width=INT 'by' height=INT;

// (colonne, ligne), numérotées à partir de 1 et la ligne 1 est en bas
Cell: '(' col=INT ',' row=INT ')';

// Bords reliés : un bord est collé au bord opposé
Wrap returns string: 'horizontal' | 'vertical' | 'both';

// Coups
// anywhere : toute case vide / gravity : le pion tombe en bas de la colonne / adjacent : à côté d'un pion déjà posé
// stones 1 then 2 : 1 pion au premier tour, 2 ensuite / stones 2 : 2 pions à chaque tour
Placement:
    'placement' mode=PlacementMode ('stones' firstTurn=INT ('then' nextTurn=INT)?)?;
PlacementMode returns string: 'anywhere' | 'gravity' | 'adjacent';

// Position initiale : des pions déjà posés ???
Start: 'start' (stones+=Stone)+;
Stone: 'player' owner=INT 'at' cell=Cell;

// Chaque joueur ne garde que ses N derniers pions
Lifetime: 'keep' 'last' keepLast=INT 'stones';

// Fin de partie
// win : celui qui forme la ligne gagne / lose : celui qui forme la ligne perd
// Par défaut les 4 directions comptent
// exactly : la ligne doit avoir exactement cette longueur
LineRule:
    outcome=Outcome 'line' length=INT (exact?='exactly')?
    ('along' dirs+=Direction (',' dirs+=Direction)*)?;
Outcome returns string: 'win' | 'lose';
Direction returns string: 'horizontal' | 'vertical' | 'diagonal' | 'antidiagonal';

hidden terminal WS: /\s+/; // accepte les espaces, tabulations, retours à la ligne et ça ne pose pas de problème pour la grammaire (sinon chiant à gérer....)
terminal ID: /[_a-zA-Z][\w_]*/; // accepte les lettres, chiffres et underscore mais pas en premier caractère pour les identifiants
terminal INT returns number: /[0-9]+/; // accepte les chiffres pour les entiers (logique)
hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//; // accepte les commentaires multi-lignes (/* ... */) et ça ne pose pas de problème pour la grammaire
hidden terminal SL_COMMENT: /\/\/[^\n\r]*/; // accepte les commentaires sur une seule ligne (// ...) et ça ne pose pas de problème pour la grammaire
