"use strict";
// OS (Betriebssysteme) assembler wrapper based on Michel Giehl’s compiler
Object.defineProperty(exports, "__esModule", { value: true });
exports.assembleFile = assembleFile;
exports.assembleLine = assembleLine;
const reti_compiler_1 = require("../../third-party-code/reti_compiler"); // adjust path to where you keep his file
/**
 * Assembles a source file for the extended ReTI (OS).
 * Returns same structure as in assembler_ti: Array<[word, message]>.
 */
async function assembleFile(code) {
    try {
        const flatCode = code.map(tokens => tokens.join(" ")).join("\n");
        const result = (0, reti_compiler_1.compile)(flatCode.split(/\r?\n/));
        const assembled = [];
        for (let i = 0; i < result.length; i++) {
            assembled.push([result[i], `line ${i}`]);
        }
        return assembled;
    }
    catch (err) {
        return [[0, `OS assembler error: ${err.message ?? err.toString()}`]];
    }
}
function assembleLine(line) {
    const text = line.join(" ");
    try {
        const word = (0, reti_compiler_1.compile)([text])[0];
        return [0, word, "ok"];
    }
    catch (err) {
        return [-1, 0, `OS assembler error: ${err.message ?? err.toString()}`];
    }
}
//# sourceMappingURL=assembler_os.js.map