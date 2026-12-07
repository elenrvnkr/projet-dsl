import { describe, expect, test } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";
import { EmptyFileSystem } from "langium";
import { parseDocument } from "langium/test";
import { createAlignServices, type Game } from "align-language";

// The services are created for each program: MiniChuno has cross-references, and with shared
// services a program would see the names declared in the programs parsed before it.

async function assertModelNoErrors(modelText: string): Promise<Game> {
  const services = createAlignServices(EmptyFileSystem).Align;
  const doc = await parseDocument(services, modelText);
  await services.shared.workspace.DocumentBuilder.build([doc], { validation: true });
  const model = doc.parseResult.value as Game;
  expect(model.$document?.diagnostics?.length).toBe(0);
  return model;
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
const valid = fs.readdirSync(examples).filter((dir) => dir.startsWith("example_"));
const invalid = fs.readdirSync(path.join(examples, "invalid")).filter((dir) => dir.startsWith("example_"));
const flagged = fs.readdirSync(path.join(examples, "flagged")).filter((dir) => dir.startsWith("example_"));

describe("Test the examples", () => {
  test.each(valid)("%s", async (dir) => {
    await assertModelNoErrors(read(dir, "program.align"));
  });
});

describe("Test illegal programs", () => {
  // the first line of an invalid program is `// error: line n`
  test.each(invalid)("%s", async (dir) => {
    await assertModelErrors(read(path.join("invalid", dir), "program.align"));
  });
});

describe("Test flagged programs", () => {
  // not games, and yet the grammar accepts them: a validator will have to reject them
  test.each(flagged)("%s", async (dir) => {
    await assertModelNoErrors(read(path.join("flagged", dir), "program.align"));
  });
});

/** Autre example du dépôt de Mathieu Acher */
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
