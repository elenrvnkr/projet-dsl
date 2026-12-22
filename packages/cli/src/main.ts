import type { Program } from 'align-language';
import { createAlignServices, AlignLanguageMetaData } from 'align-language';
import chalk from 'chalk';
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

export const generateAction = async (fileName: string, opts: GenerateOptions): Promise<void> => {
    const services = createAlignServices(NodeFileSystem).Align;
    const model = await extractAstNode<Program>(fileName, services);
    await fs.mkdir('generated', { recursive: true });
    await fs.writeFile(`generated/${model.games[1].name}.html`, generateHtml(model));
    //const generatedFilePath = generateJavaScript(model, fileName, opts.destination);
    //console.log(chalk.green(`JavaScript code generated successfully: ${generatedFilePath}`));
};

export const generateActionAst = async (fileName: string): Promise<void> => {
  const services = createAlignServices(NodeFileSystem).Align;
  const model = await extractAstNode<Program>(fileName, services);
  console.log(services.serializer.JsonSerializer.serialize(model, { space: 2 }));
};

export type GenerateOptions = {
  destination?: string;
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
    .option("-d, --destination <dir>", "destination directory of generating")
    .description('generates JavaScript code that prints "Hello, {name}!" for each greeting in a source file')
    .action(generateAction);

  program
    .command("ast")
    .argument("<file>", `source file (possible file extensions: ${fileExtensions})`)
    .description("prints the abstract syntax tree (AST) of a source file as JSON")
    .action(generateActionAst);

  program.command("rules").argument("<file>", "source file").description("prints the rules of the game, in English").action(rulesAction);

  program.parse(process.argv);
}
