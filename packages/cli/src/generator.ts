import { Game, type Program } from "align-language";
import { expandToNode, joinToNode, toString } from "langium/generate";
import * as fs from "node:fs";
import * as path from "node:path";
import { extractDestinationAndName } from "./util.js";

export function generateJavaScript(model: Program, filePath: string, destination: string | undefined): string {
  const data = extractDestinationAndName(filePath, destination);
  const generatedFilePath = `${path.join(data.destination, data.name)}.js`;

  const fileNode = expandToNode`
        "use strict";

        ${joinToNode(model.games, (Game) => `console.log('Hello, ${Game.name}!');`, { appendNewLineIfNotEmpty: true })}
    `.appendNewLineIfNotEmpty();

  if (!fs.existsSync(data.destination)) {
    fs.mkdirSync(data.destination, { recursive: true });
  }
  fs.writeFileSync(generatedFilePath, toString(fileNode));
  return generatedFilePath;
}

export function generateRules(program: Program): string {
  let rules: string = "";

  // Parce qu'on n'a pas mis dans la grammaire la définition des symboles
  let possible_symbols: string[] = ["X", "O", "Y", "Z"];

  // TODO Remplacer par fonction récursive pour gérer le cas d'enfant d'enfant ?
  // TODO Mettre dans un ordre bien les différentes règles

  for (let index = 0; index < program.games.length; index++) {
    let parent_bool: boolean = program.games[index].parent?.ref != null;
    let parent: Game | null = null;
    if (parent_bool) {
      parent = program.games[index].parent?.ref!;
    }

    // valeurs par défaut
    let nb_players: number = 2;
    let col: string = "3";
    let row: string = "3";
    let exact: string = "";
    let length: number = 0;

    // TODO ajouter cas plusieurs règles
    let outcome: string = "wins";

    // TODO changer en string pour gérer anywhere / gravity / adjacent
    let gravity: boolean = false;

    let lifetime: boolean = false;
    let lifetime_nb: number = 0;

    // TODO ajouter placement (là part du principe que tout est anywhere)
    let placement_first_turn: number = 1;
    let placement_then: number = 1;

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

    if (program.games[index].placement?.firstTurn != null) {
      placement_first_turn = program.games[index].placement?.firstTurn!;
      placement_then = program.games[index].placement?.nextTurn!;
    } else if (parent_bool && parent!.placement?.firstTurn != null) {
      placement_first_turn = parent!.placement?.firstTurn!;
      placement_then = parent!.placement?.nextTurn!;
    }

    if (program.games[index].rules[0]?.exact != null) {
      exact = program.games[index].rules[0].exact ? "exactly " : "";
    } else if (parent_bool && parent!.rules[0]?.exact != null) {
      exact = parent!.rules[0].exact ? "exactly " : "";
    }

    if (program.games[index].rules[0]?.length != null) {
      length = program.games[index].rules[0].length;
    } else if (parent_bool && parent!.rules[0]?.length != null) {
      length = parent!.rules[0].length!;
    }

    if (program.games[index].rules[0]?.outcome != null) {
      outcome = program.games[index].rules[0].outcome == "win" ? "wins" : "loses";
    } else if (parent_bool && parent!.rules[0]?.outcome != null) {
      outcome = parent!.rules[0].outcome == "win" ? "wins" : "loses";
    }

    if (program.games[index].placement?.mode != null) {
      gravity = program.games[index].placement?.mode == "gravity";
    } else if (parent_bool && parent!.placement?.mode != null) {
      gravity = parent!.placement?.mode == "gravity";
    }

    if (program.games[index].lifetime != null) {
      lifetime = true;
      lifetime_nb = program.games[index].lifetime!.keepLast;
    } else if (parent_bool && parent!.lifetime != null) {
      lifetime = true;
      lifetime_nb = parent!.lifetime!.keepLast!;
    }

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

    rules += "The first player to line up " + exact + length + " of their symbols (horizontaly, vertically or diagonally) " + outcome + " the game.\n";

    if (gravity) {
      rules += "The pieces are affected by gravity, so if a piece is placed on a cell and there is no piece on the cell below it, it automatically falls down.\n";
    }

    if (lifetime) {
      rules += "Each player can have at most " + lifetime_nb + " symbols on the grid. When a player places one more than that, the oldest is removed from the grid.\n";
      rules += "The grid can never be filled so the game can't end in a draw.\n";
    } else {
      rules += "If the grid is filled without either player managing to line up " + length + " symbols, the game is a draw.\n";
    }

    rules += "\n\n";

    // console.log(program.games[index]);
  }

  return rules.trimEnd();
}
