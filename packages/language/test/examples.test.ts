import { describe, expect, test } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";
import { EmptyFileSystem } from "langium";
import { parseDocument } from "langium/test";
import { createAlignServices, isSquareShape, type Game, type Program } from "align-language";

// The services are created for each program: Align has cross-references, and with shared
// services a program would see the names declared in the programs parsed before it.

async function assertModelNoErrors(modelText: string): Promise<Program> {
  const services = createAlignServices(EmptyFileSystem).Align;
  const doc = await parseDocument(services, modelText);
  await services.shared.workspace.DocumentBuilder.build([doc], { validation: true });
  const model = doc.parseResult.value as Program;
  // only errors count: a program with warnings is still accepted
  expect((doc.diagnostics ?? []).filter((d) => d.severity === 1)).toEqual([]);
  return model;
}

/* Every diagnostic of a program, as `error: message` or `warning: message`. */
async function diagnosticsOf(modelText: string): Promise<string[]> {
  const services = createAlignServices(EmptyFileSystem).Align;
  const doc = await parseDocument(services, modelText);
  await services.shared.workspace.DocumentBuilder.build([doc], { validation: true });
  return (doc.diagnostics ?? []).map((d) => `${d.severity === 1 ? "error" : "warning"}: ${d.message}`);
}

/** Returns the lines where an error is reported. */
async function assertModelErrors(modelText: string): Promise<number[]> {
  const services = createAlignServices(EmptyFileSystem).Align;
  const doc = await parseDocument(services, modelText);
  await services.shared.workspace.DocumentBuilder.build([doc], { validation: true });
  const diagnostics = doc.diagnostics ?? [];
  expect(diagnostics.length).toBeGreaterThan(0);
  return diagnostics.map((d) => d.range.start.line + 1);
}

const examples = path.resolve(__dirname, "../../../examples");
const read = (...parts: string[]) => fs.readFileSync(path.join(examples, ...parts), "utf-8");
const listExamples = (...parts: string[]) =>
  fs.readdirSync(path.join(examples, ...parts)).filter((dir) => dir.startsWith("example_"));
const valid = listExamples();
const invalid = listExamples("invalid");
const flagged = listExamples("flagged");

/* Number of cells a game can use: the board area minus the blocked cells. */
function playableCells(game: Game): number {
  const board = game.board!;
  const shape = board.shape;
  const area = isSquareShape(shape) ? shape.size * shape.size : shape.width * shape.height;
  return area - board.cells.length;
}

describe("Test the examples", () => {
  test.each(valid)("%s", async (dir) => {
    await assertModelNoErrors(read(dir, "program.align"));
  });
});

describe("Test illegal programs", () => {
  // the first line of an invalid program is `// error: line n`
  test.each(invalid)("invalid/%s", async (dir) => {
    const text = read("invalid", dir, "program.align");
    const expected = Number(text.match(/^\/\/ error: line (\d+)/)![1]);
    expect(await assertModelErrors(text)).toContain(expected);
  });
});

describe("Test flagged programs", () => {
  // the grammar accepts them, but the validator reports them: the first line of the program is the
  // the first line of an invalid program is `// error: line n` or `// warning: line n`
  test.each(flagged)("flagged/%s", async (dir) => {
    const text = read("flagged", dir, "program.align");
    const expected = text.match(/^\/\/ (.*)/)![1];
    expect(await diagnosticsOf(text)).toContain(expected);
  });
});


describe("Test the AST", () => {
  // programs written in the test
  test("Squava, written in the test", async () => {
    const program = await assertModelNoErrors(`
      game Squava {
          board square 5
          swap
          win line 4
          lose line 3
      }
    `);
    const squava = program.games[0];
    expect(squava.swap).toBe(true);
    expect(squava.rules.map((r) => r.outcome)).toEqual(["win", "lose"]);
  });

  test("a rectangular board needs `by`, written in the test", async () => {
    const lines = await assertModelErrors(`
      game Bad {
          board rect 7 6
          win line 4
      }
    `);
    expect(lines).toContain(3);
  });

  // examples/ programs: expected values from the properties.md
  test("Connect Four: 7x6 board with gravity, 42 playable cells, win with 4", async () => {
    const [game] = (await assertModelNoErrors(read("example_03_connect_four", "program.align"))).games;
    expect(game.board!.shape.$type).toBe("RectShape");
    expect(playableCells(game)).toBe(42);
    expect(game.placement!.mode).toBe("gravity");
    expect(game.rules).toHaveLength(1);
    expect(game.rules[0].outcome).toBe("win");
    expect(game.rules[0].length).toBe(4);
  });

  test("Tic-Tac-Mo has 3 players and 15 playable cells", async () => {
    const [game] = (await assertModelNoErrors(read("example_04_tic_tac_mo", "program.align"))).games;
    expect(game.players).toBe(3);
    expect(playableCells(game)).toBe(15);
  });

  test("Connect6: one stone at the first turn, then two", async () => {
    const [game] = (await assertModelNoErrors(read("example_07_connect6", "program.align"))).games;
    expect(playableCells(game)).toBe(361);
    expect([game.placement!.firstTurn, game.placement!.nextTurn]).toEqual([1, 2]);
  });

  test("the Gomoku program has 5 games and Gomoku9 refers to Gomoku", async () => {
    const { games } = await assertModelNoErrors(read("example_08_gomoku", "program.align"));
    expect(games.map((g) => g.name)).toEqual(["Gomoku", "GomokuFreestyle", "Gomoku9", "Gomoku13", "Gomoku19"]);
    const gomoku9 = games.find((g) => g.name === "Gomoku9")!;
    expect(gomoku9.parent?.ref?.name).toBe("Gomoku");
    expect(playableCells(gomoku9)).toBe(81);
    // the exact line comes from Gomoku (5 exactly)
    expect(games[0].rules[0].exact).toBe(true);
    expect(games[1].rules[0].exact).toBe(false);
  });

  test("MisereFour has 2 blocked cells (4,1) and (4,2): 40 playable cells and a lose rule", async () => {
    const [game] = (await assertModelNoErrors(read("example_11_MisereFour", "program.align"))).games;
    expect(game.board!.cells.map((c) => [c.col, c.row])).toEqual([[4, 1], [4, 2]]);
    expect(playableCells(game)).toBe(40);
    expect(game.rules[0].outcome).toBe("lose");
  });

  test("the ephemeral Tic-Tac-Toe keeps the last 3 stones", async () => {
    const [game] = (await assertModelNoErrors(read("example_06_tic_tac_toe_ephemere", "program.align"))).games;
    expect(game.lifetime!.keepLast).toBe(3);
  });
});

/* Autre example du dépôt de Mathieu Acher */
// describe('Test the AST', () => {
//     test('Blitz chess, written in the test', async () => {
//         const game = await assertModelNoErrors(`
//         game BlitzChess
//         deck { 12 x Step  6 x Blitz  6 x Nap }
//         card Step  : move 1
//         card Blitz : move 2
//         card Nap   : pass
//         win by checkmate
//         check continues series
//         `);
//         expect(game.cards.length).toBe(3);
//         expect(game.check).toBe('continues');
//     });
//     test('the deck of the video has 56 cards', async () => {
//         const game = await assertModelNoErrors(read('example_01_video', 'program.chuno'));
//         const counts = game.deck.entries.map(e => e.count.$type === 'Constant' ? e.count.value : NaN);
//         expect(counts.reduce((a, b) => a + b, 0)).toBe(56);
//     });
//     test('the open program has two parameters, and Blitz refers to one of them', async () => {
//         const game = await assertModelNoErrors(read('example_08_open', 'program.chuno'));
//         expect(game.params.map(p => p.name)).toEqual(['fours', 'speed']);
//         const blitz = game.cards.find(c => c.name === 'Blitz')!.effect;
//         expect(isMove(blitz) && blitz.count.$type === 'ParamRef' && blitz.count.param.ref?.name).toBe('speed');
//     });
// });
