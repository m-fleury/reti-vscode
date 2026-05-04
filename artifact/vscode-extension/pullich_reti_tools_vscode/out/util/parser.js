"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseDotReti = parseDotReti;
exports.parseString = parseString;
exports.parseLine = parseLine;
exports.parseDotRetiAs = parseDotRetiAs;
// // This function takes the file as vscode.TextDocument type and returns the contents as a string.
// export function parse(document: vscode.TextDocument): string[][]
// {
//     const fileExtension = path.extname(document.uri.fsPath);
//     if (fileExtension === '.reti') {
//         return parseDotReti(document);
//     } else if (fileExtension === '.retias') {
//         return parseDotRetiAs(document);
//     } else {
//         vscode.window.showErrorMessage("Unsupported file type. Please use .reti or .retias files.");
//         return [];
//     }
// }
// Takes a valid .reti document and returns an array containing each instruction split into its components.
function parseDotReti(document) {
    return parseString(document.getText());
}
function parseString(code) {
    let instructionStrings = code.split(/\r?\n/).map(line => line.split(';')[0].trim()).filter(instruction => instruction !== '');
    let instructionsSplit = instructionStrings.map(instruction => instruction.split(' ').map(component => component.trim()).filter(component => component !== ""));
    return instructionsSplit;
}
function parseLine(line) {
    let instruction = line.split(';')[0].trim();
    let split = instruction.split(' ').map(component => component.trim()).filter(component => component !== "");
    return split;
}
function parseDotRetiAs(document) {
    const raw = document.getText().replace(/\s+/g, '');
    const instructions = [];
    for (let i = 0; i < raw.length; i += 8) {
        let chunk = raw.slice(i, i + 8);
        if (chunk.length < 8) {
            chunk = chunk.padEnd(8, '0');
        }
        instructions.push(parseInt(chunk, 16));
    }
    return instructions;
}
//# sourceMappingURL=parser.js.map