"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.disassembleWord = disassembleWord;
const console_1 = require("console");
const reti_decompiler_1 = require("../../third-party-code/reti_decompiler");
function disassembleWord(word) {
    try {
        const result = (0, reti_decompiler_1.decompile)(word);
        if (result === undefined) {
            throw (0, console_1.error)("Invalid instruction.");
        }
        return { instruction: result ?? "???", explanation: [] };
    }
    catch (err) {
        return { instruction: "???", explanation: [["Error", 0, err.message ?? err.toString()]] };
    }
}
//# sourceMappingURL=disassembler_os.js.map