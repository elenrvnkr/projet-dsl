import type { Program } from 'align-language';
import { createAlignServices, AlignLanguageMetaData } from 'align-language';
import { Command } from 'commander';
import { extractAstNode } from './util.js';
import { generateHtml, /*generateJavaScript */} from './generator.js';
import { NodeFileSystem } from 'langium/node';
import { generateRules } from "./generator.js";
import * as url from 'node:url';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
const __dirname = url.fileURLToPath(new URL('.', import.meta.url));

const packagePath = path.resolve(__dirname, "..", "package.json");
const packageContent = await fs.readFile(packagePath, "utf-8");

export const generateAction = async (fileName: string): Promise<void> => {
    const services = createAlignServices(NodeFileSystem).Align;
    const model = await extractAstNode<Program>(fileName, services);
    await fs.mkdir('generated', { recursive: true });
    let pages = 0;
    for (const game of model.games) { // une page par jeu du fichier
        await fs.writeFile(`generated/${game.name}.html`, generateHtml(game));
        console.log(`generated/${game.name}.html`);
        pages++;
    }
};

export const generateActionAst = async (fileName: string): Promise<void> => {
  const services = createAlignServices(NodeFileSystem).Align;
  const model = await extractAstNode<Program>(fileName, services);
  console.log(services.serializer.JsonSerializer.serialize(model, { space: 2 }));
};

export const rulesAction = async (fileName: string): Promise<void> => {
  const services = createAlignServices(NodeFileSystem).Align;
  const model = await extractAstNode<Program>(fileName, services);
  console.log(generateRules(model));
};

export default function (): void {
  const program = new Command();

  program.version(JSON.parse(packageContent).version);

  const fileExtensions = AlignLanguageMetaData.fileExtensions.join(", ");
  program
    .command("generate")
    .argument("<file>", `source file (possible file extensions: ${fileExtensions})`)
    .description('generates a playable HTML page for each game in the source file')
    .action(generateAction);

  program
    .command("ast")
    .argument("<file>", `source file (possible file extensions: ${fileExtensions})`)
    .description("prints the abstract syntax tree (AST) of a source file as JSON")
    .action(generateActionAst);

  program.command("rules").argument("<file>", "source file").description("prints the rules of the game, in English").action(rulesAction);

  program.parse(process.argv);
}
