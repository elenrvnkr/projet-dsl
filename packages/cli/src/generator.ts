import type {Game, Program} from 'align-language';
import * as fs from 'node:fs';


// Applique l'héritage : une clause réécrite par l'enfant remplace celle du parent
function resolve(game: Game, seen: Set<Game> = new Set()) {
    if (seen.has(game)) throw new Error(`${game.name} : héritage circulaire.`);
    seen.add(game);
    const parent: Partial<Game> = game.parent?.ref ? resolve(game.parent.ref, seen) : {};
    return {
        name: game.name,
        players: game.players ?? parent.players,
        board: game.board ?? parent.board,
        placement: game.placement ?? parent.placement,
        start: game.start ?? parent.start,
        lifetime: game.lifetime ?? parent.lifetime,
        swap: game.swap || parent.swap === true,
        rules: game.rules.length > 0 ? game.rules : parent.rules ?? []
    };
}

// Les données d'un jeu pour web/game.js
function gameData(game: Game) {
    const { name, players = 2, board, placement, start, lifetime, swap, rules } = resolve(game);
    const shape = board?.shape;
    const width = !shape ? 3 : shape.$type === 'SquareShape' ? shape.size : shape.width;
    const height = !shape ? 3 : shape.$type === 'SquareShape' ? shape.size : shape.height;
    const data = {
        name, players, width, height, swap,
        wrap: board?.wrap,
        blocked: (board?.cells ?? []).map(c => `${c.col},${c.row}`),
        mode: placement?.mode ?? 'anywhere',
        first: placement?.firstTurn ?? 1,
        next: placement?.nextTurn ?? placement?.firstTurn ?? 1,
        start: (start?.stones ?? []).map(s => ({ owner: s.owner, col: s.cell.col, row: s.cell.row })),
        keepLast: lifetime?.keepLast,
        rules: rules.map(r => ({
            outcome: r.outcome, length: r.length, exact: r.exact,
            dirs: r.dirs.length > 0 ? r.dirs : ['horizontal', 'vertical', 'diagonal', 'antidiagonal']
        }))
    };
    return data;
}

export function generateHtml(game: Game): string {
    // packages/cli/web/game.js, lu à partir de packages/cli/out/ (le code compilé)
    const logic = fs.readFileSync(new URL('../web/game.js', import.meta.url), 'utf-8');
    const style = fs.readFileSync(new URL('../web/game.css', import.meta.url), 'utf-8');
    const data = gameData(game);
    return [
        '<!DOCTYPE html>',
        `<html lang="fr"><head><meta charset="utf-8"><title>${data.name}</title>`,
        `<style>:root { --width: ${data.width}; }\n${style}</style></head>`,
        `<body><h1>${data.name}</h1>`,
        '<p id="status"></p>',
        '<div id="board"></div>',
        `<p>${data.swap ? '<button id="swap" hidden>Joueur 2 : échanger les camps</button> ' : ''}<button id="restart">Recommencer</button></p>`,
        '<script>',
        `const GAME = ${JSON.stringify(data)};`,
        logic,
        '</script>',
        '</body></html>'
    ].join('\n');
}


// export function generateJavaScript(model: Program, filePath: string, destination: string | undefined): string {
//     const data = extractDestinationAndName(filePath, destination);
//     const generatedFilePath = `${path.join(data.destination, data.name)}.js`;
//
//     const fileNode = expandToNode`
//         "use strict";
//
//         ${joinToNode(model.games, Game => `console.log('Hello, ${Game.name}!');`, { appendNewLineIfNotEmpty: true })}
//     `.appendNewLineIfNotEmpty();
//
//     if (!fs.existsSync(data.destination)) {
//         fs.mkdirSync(data.destination, { recursive: true });
//     }
//     fs.writeFileSync(generatedFilePath, toString(fileNode));
//     return generatedFilePath;
// }

export function generateRules(program: Program): string {
  let rules: string = "";

  // Parce qu'on n'a pas mis dans la grammaire la définition des symboles
  let possible_symbols: string[] = ["X", "O", "Y", "Z"];

  for (let index = 0; index < program.games.length; index++) {
    let parent_bool: boolean = program.games[index].parent?.ref != null;
    let parent: Game | null = null;
    if (parent_bool) {
      parent = program.games[index].parent?.ref!;
    }

    let nb_players: number = 2;
    let col: string = "3";
    let row: string = "3";
    type Cell = [number, number];
    let blocked: Cell[] = [];

    let wrap: boolean = false;
    let wrap_type: string = "";

    type Rule = [string, number, string, string[]];
    let game_rules: Rule[] = [];

    let lifetime: boolean = false;
    let lifetime_nb: number = 0;

    type StartOptions = [number, Cell];
    let start: StartOptions[] = [];

    let placement_where: string = "anywhere";
    let placement_first_turn: number = 1;
    let placement_then: number = 1;

    let swap: boolean = false;

    let symbols: string = possible_symbols[0];

    if (program.games[index].players) {
      nb_players = program.games[index].players!;
    } else if (program.games[index].parent?.ref?.players) {
      nb_players = program.games[index].parent?.ref?.players!;
    }

    for (let i = 1; i < nb_players; i++) {
      symbols += ", " + possible_symbols[i];
    }

    if (program.games[index].board?.shape != null) {
      if (program.games[index].board!.shape.$type == "SquareShape") {
        col = program.games[index].board!.shape.$cstNode!.text.split(" ")[1];
        row = col;
      } else {
        col = program.games[index].board!.shape.$cstNode!.text.split(" ")[1];
        row = program.games[index].board!.shape.$cstNode!.text.split(" ").at(-1)!;
      }
    } else if (parent_bool && parent!.board?.shape != null) {
      if (parent!.board?.shape.$type == "SquareShape") {
        col = parent!.board?.shape.$cstNode!.text.split(" ")[1]!;
        row = col;
      } else {
        col = parent!.board?.shape.$cstNode!.text.split(" ")[1]!;
        row = parent!.board?.shape.$cstNode!.text.split(" ").at(-1)!;
      }
    }

    if (program.games[index].board?.wrap != null) {
      wrap = true;
      wrap_type = program.games[index].board?.wrap!;
    } else if (parent_bool && parent!.board?.wrap != null) {
      wrap = true;
      wrap_type = parent!.board?.wrap!;
    }

    if (program.games[index].board != null && program.games[index].board!.cells.length > 0) {
      blocked = program.games[index].board!.cells.map((cell) => [cell.col, cell.row]);
    } else if (parent_bool && parent!.board != null && parent!.board?.cells.length > 0) {
      blocked = parent!.board!.cells.map((cell) => [cell.col, cell.row]);
    }

    if (program.games[index].placement?.firstTurn != null) {
      placement_first_turn = program.games[index].placement?.firstTurn!;
      if (program.games[index].placement?.nextTurn != null) {
        placement_then = program.games[index].placement?.nextTurn!;
      } else {
        placement_then = placement_first_turn;
      }
    } else if (parent_bool && parent!.placement?.firstTurn != null) {
      placement_first_turn = parent!.placement?.firstTurn!;
      if (parent!.placement?.nextTurn != null) {
        placement_then = parent!.placement?.nextTurn!;
      } else {
        placement_then = placement_first_turn;
      }
    }

    /* WARNING : je suis partie du principe que si l'enfant a des règles, elles overrident complètement celles du parent
     * Par exemple si le parent a une win condition et qu'on veut rajouter une lose condition à l'enfant, il faut lui mettre les 2 règles (win et lose)
     */
    let dirs_default = ["horizontaly", "vertically", "diagonally"];
    let dirs = { horizontal: "horizontally", vertical: "vertically", diagonal: "diagonally", antidiagonal: "antidiagonally" };
    if (program.games[index].rules.length > 0) {
      game_rules = program.games[index].rules.map((rule) => [
        rule?.exact ? "exactly " : "",
        rule?.length ?? 0,
        rule?.outcome === "win" ? "wins" : "loses",
        rule?.dirs.length != 0 ? rule?.dirs.map((dir) => dirs[dir]) : dirs_default,
      ]);
    } else if (parent_bool && parent!.rules.length > 0) {
      game_rules = parent!.rules.map((rule) => [
        rule?.exact ? "exactly " : "",
        rule?.length ?? 0,
        rule?.outcome === "win" ? "wins" : "loses",
        rule?.dirs.length != 0 ? rule?.dirs.map((dir) => dirs[dir]) : dirs_default,
      ]);
    }

    if (program.games[index].placement?.mode != null) {
      placement_where = program.games[index].placement?.mode!;
    } else if (parent_bool && parent!.placement?.mode != null) {
      placement_where = program.games[index].placement?.mode!;
    }

    if (program.games[index].start != null) {
      start = program.games[index].start!.stones.map((stone) => [stone.owner, [stone.cell.col, stone.cell.row]]);
    } else if (parent_bool && parent!.start != null) {
      start = parent!.start!.stones.map((stone) => [stone.owner, [stone.cell.col, stone.cell.row]]);
    }

    if (program.games[index].lifetime != null) {
      lifetime = true;
      lifetime_nb = program.games[index].lifetime!.keepLast;
    } else if (parent_bool && parent!.lifetime != null) {
      lifetime = true;
      lifetime_nb = parent!.lifetime!.keepLast!;
    }

    if (program.games[index].swap != null) {
      swap = program.games[index].swap;
    } else if (parent_bool && parent!.swap != null) {
      swap = parent!.swap;
    }

  // TODO Vérifier que toutes les règles sont dans un ordre logique
    rules += program.games[index].name;
    if (parent_bool) {
      rules += ", variant of " + parent!.name;
    }
    rules += "\n\n";

    rules += nb_players + " players (" + symbols + "), play on a " + row + "x" + col + " (rows x columns) grid.\n";

    if (placement_first_turn == placement_then) {
      rules += "Each turn, each player can place " + placement_first_turn + " symbol(s) on empty cell(s).\n";
    } else {
      rules += "The first player can place " + placement_first_turn + " symbol(s) on empty cell(s) during the first turn. ";
      rules += "Then, each player can place " + placement_then + " symbol(s) on empty cell(s) per turn.\n";
    }

    if (placement_where == "gravity") {
      rules += "The pieces are affected by gravity, so if a piece is placed on a cell and there is no piece on the cell below it, it automatically falls down.\n";
    }
    // TODO vérifier et préciser si c'est à côté de ses propres pions ou n'importe
    else if (placement_where == "adjacent") {
      rules += "Each symbol must be placed next to an already existing symbol on the grid.\n";
    }

    for (let i = 0; i < game_rules.length; i++) {
      rules += "The first player to line up " + game_rules[i][0] + game_rules[i][1] + " of their symbols (" + game_rules[i][3][0];
      for (let j = 1; j < game_rules[i][3].length; j++) {
        rules += ", " + game_rules[i][3][j];
      }
      rules += "), " + game_rules[i][2] + " the game.\n";
    }

    if (wrap) {
      if (wrap_type == "horizontal" || wrap_type == "both") {
        rules += "The right and left sides are connected, so the column " + col + " is considered to be next to column 1. Lines of symbols can therefore straddle this border.\n";
      }
      if (wrap_type == "vertical" || wrap_type == "both") {
        rules += "The top and bottom sides are connected, so the row " + row + " is considered to be next to row 1. Lines of symbols can therefore straddle this border.\n";
      }
    }

    if (blocked.length > 0) {
      rules += "The following cell(s) are blocked (col x row, the numbering of rows start at the bottom) : (" + blocked[0][0] + ", " + blocked[0][1] + ")";
      for (let i = 1; i < blocked.length; i++) {
        rules += ", (" + blocked[i][0] + ", " + blocked[i][1] + ")";
      }
      rules += "\n";
    }

    for (let i = 0; i < start.length; i++) {
      rules += "Player " + start[i][0] + " starts in (" + start[i][1][0] + ", " + start[i][1][1] + ").\n";
    }

    if (swap) {
      rules += "After the first move, the second player can choose to exchange colors.\n";
    }

    if (lifetime) {
      rules += "Each player can have at most " + lifetime_nb + " symbols on the grid. When a player places one more than that, the oldest is removed from the grid.\n";
      rules += "The grid can never be filled so the game can't end in a draw.\n";
    } else if (game_rules.length > 0) {
      rules += "If the grid is filled without the win wondition being triggered, the game is a draw.\n";
    }

    rules += "\n\n";
  }

  return rules.trimEnd();
}
