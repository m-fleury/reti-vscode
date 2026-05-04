"use strict";
/**
 * Based on code by Michel Giehl (c) 2021, licensed under the MIT License.
 * Original source available under MIT License.
 * Modifications made by [Malte Pullich] (c) 2025.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerNames = void 0;
exports.decompile = decompile;
exports.registerNames = ["PC", "IN1", "IN2", "ACC", "SP", "BAF", "CS", "DS", "I"];
function toSigned(num) {
    return num - Math.pow(2, 21);
}
function decompileLoad(instruction) {
    let mode = (instruction >>> 28) & 0x3;
    let addr = (instruction >>> 25) & 0x7;
    let dest = (instruction >>> 22) & 0x7;
    let param = instruction & 0x3fffff;
    switch (mode) {
        case 0:
            return `LOAD ${exports.registerNames[dest]} ${param}`;
        case 1:
            return `LOADIN ${exports.registerNames[addr]} ${exports.registerNames[dest]} ${toSigned(param)}`;
        case 3:
            return `LOADI ${exports.registerNames[dest]} ${toSigned(param)}`;
    }
}
function decompileStore(instruction) {
    let mode = (instruction >>> 28) & 0x3;
    let source = (instruction >>> 25) & 0x7;
    let dest = (instruction >>> 22) & 0x7;
    let param = instruction & 0x3fffff;
    switch (mode) {
        case 0:
            return `STORE ${exports.registerNames[source]} ${param}`;
        case 1:
            return `STOREIN ${exports.registerNames[dest]} ${exports.registerNames[source]} ${toSigned(param)}`;
        case 3:
            return `MOVE ${exports.registerNames[source]} ${exports.registerNames[dest]}`;
    }
}
function decompileJump(instruction) {
    let condition = (instruction >>> 27) & 0x7;
    let j = (instruction >>> 25) & 0x3;
    let param = toSigned(instruction & 0x3fffff);
    if (j == 1)
        return `INT ${param}`;
    else if (j == 2)
        return "RTI";
    let conditions = [
        "NIX",
        ">",
        "==",
        ">=",
        "<",
        "!=",
        "<=",
        ""
    ];
    if (condition == 0) {
        return "NOP";
    }
    return `JUMP${conditions[condition]} ${param}`;
}
function decompileCompute(instruction) {
    let computeImmidiate = (instruction >>> 29) & 1 ? "I" : "";
    let registerOnly = (instruction >>> 28) & 1;
    let func = (instruction >>> 25) & 0x7;
    let dest = (instruction >>> 22) & 0x7;
    let source = (instruction >>> 19) & 0x7;
    let param = instruction & 0x3ffff;
    // param is only 19 bits long if command is register only
    if (registerOnly) {
        param = instruction & 0x7ffff;
    }
    let s = registerOnly ? exports.registerNames[source] : param;
    let funcs = [
        "ADD",
        "SUB",
        "MULT",
        "DIV",
        "MOD",
        "OPLUS",
        "OR",
        "AND",
    ];
    return `${funcs[func]}${computeImmidiate} ${exports.registerNames[dest]} ${s}`;
}
function decompile(instruction) {
    let instructionType = instruction >>> 30;
    switch (instructionType) {
        case 0:
            return decompileCompute(instruction);
        case 1:
            return decompileLoad(instruction);
        case 2:
            return decompileStore(instruction);
        case 3:
            return decompileJump(instruction);
    }
    return "";
}
//# sourceMappingURL=reti_decompiler.js.map