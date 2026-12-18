import { type Program } from "align-language";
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
  let rules: string = program.games[0].name + "\n\n";

  let col: string = "3";
  let row: string = "3";

  if (program.games[0].board!.shape.$type == "SquareShape") {
    col = program.games[0].board!.shape.$cstNode!.text.split(" ")[1];
    row = col;
  } else {
    col = program.games[0].board!.shape.$cstNode!.text.split(" ")[1];
    row = program.games[0].board!.shape.$cstNode!.text.split(" ").at(-1)!;
  }

  rules += "Deux joueurs, X et O, placent chacun leur tour un symbole dans une case vide d'une grille " + col + "x" + row + ".\n";

  rules += "Le premier joueur qui parvient à aligner ";
  rules += program.games[0].rules[0].exact ? "exactement " : "";
  rules += program.games[0].rules[0].length + " de ses symboles (horizontalement, verticalement ou diagonale) ";
  rules += program.games[0].rules[0].outcome === "win" ? "gagne" : "perd";
  rules += " la partie.\n";

  if (program.games[0].placement?.mode == "gravity") {
    rules += "Les pions sont affectés par la gravité, ainsi, si un pion est posé sur une case et que la case en dessous ne comporte pas de pion, il tombe automatiquement en bas.\n";
  }

  rules += "Si la grille est remplie sans qu'aucun joueur n'ait réussie à aligner " + program.games[0].rules[0].length + " symboles, la partie est nulle.\n";

  return rules;
}
