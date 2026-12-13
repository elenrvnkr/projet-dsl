# Comparaison entre l'AST et le métamodèle


## 1. Correspondance entre les concepts

| Métamodèle | AST | Comparaison et décision |
|---|---|---|
| `Program` | `Program` | Correspondance immédiate. Le programme contient une collection de `Game`. |
| `Game.name` | `Game.name` | Même information et même type (`String` / `string`). Correspondance directe. |
| `Game` contient `Board` | `Game.board?` | Le plateau est optionnel dans l'AST, contrairement au métamodèle. On conserve la grammaire. |
| `Board.width`, `Board.height` | `Board.shape` avec `RectShape` ou `SquareShape` | Les dimensions ne sont pas représentées directement dans l'AST. |
| `Board` contient `Cell` | `Board.cells: Array<Cell>` | Correspondance directe sur la relation de contenance. L'AST représente une collection de cellules. |
| `Cell.col` | `Cell.col` | Correspondance directe sur la colonne. |
| `Cell.row` | `Cell.row` | Correspondance directe sur la ligne. |
| `Cell.blocked`, `Cell.occupied` | Aucun attribut correspondant | Ces états ne sont pas présents dans l'AST. On conserve la grammaire telle quelle |
| `Goal` | `LineRule` | Les deux concepts représentent la même chose. L'AST ajoute les directions (`dirs`) et une issue (`outcome`). |
| `Goal.kind: Goalkind` et association avec `Direction` | `LineRule.dirs: Array<Directions>` | Le métamodèle représente une direction ou un type de but, tandis que l'AST autorise une collection de directions. |
| `Goal.length`, `Goal.exact` | `LineRule.length`, `LineRule.exact` | Correspondance directe sur les noms et les types (`int` / `number`, `boolean`). |
| Aucun attribut correspondant | `LineRule.outcome: Outcome` | L'AST contient une information supplémentaire sur le résultat de la règle. |
| `Players.count` et association `Game`–`Players` | `Game.players?: number` | L'AST représente directement le nombre de joueurs comme un attribut optionnel du jeu. Le métamodèle peut être simplifié en remplaçant la classe `Players` par `Game.players: int`. On conserve la grammaire. |
| `Placement.mode` | `Placement.mode` | Correspondance directe. |
| `Placement.first turn`, `Placement.next turn` | `Placement.first?`, `Placement.next?` | Les informations sont similaires mais leurs noms sont abrégés dans l'AST et elles sont optionnelles. |
| Aucun concept correspondant | `Lifetime.count` | L'AST permet de préciser un nombre de tours associé aux pions. |
| Aucun concept correspondant | `Start.stones` et `Stone` | L'AST permet de décrire la configuration initiale du jeu. |
| `Pawns.color`, `Pawns.canEat()` | Aucun équivalent direct |  |
| Aucun attribut correspondant | `Game.swap: boolean` | Cette option influence les règles de la partie. |
| Aucun concept correspondant | `Board.wrap?` | L'AST possède une option de bord du plateau. |
| Aucun concept correspondant | `Game.parent?: Reference<Game>` | Il s'agit d'une référence vers un autre jeu, utilisée pour réutiliser ou étendre une définition.  |
