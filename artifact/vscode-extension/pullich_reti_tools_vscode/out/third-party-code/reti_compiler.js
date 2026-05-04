"use strict";
/**
 * Based on code by Michel Giehl (c) 2021, licensed under the MIT License.
 * Original source available under MIT License.
 * Modifications made by [Malte Pullich] (c) 2025.
 * Modifications made by Tuvia Navon (c) 2026.
 * Summary of Modifications:
 *  - Adapted one line to strict ts linting rules
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.compile = exports.compileSingle = exports.compileCompute = exports.compileJump = exports.compileStore = exports.compileLoad = exports.register = exports.CompilationError = void 0;
const retiStructure_os_1 = require("../reti/os/retiStructure_os");
class CompilationError extends Error {
    message;
    constructor(message) {
        super();
        this.message = message;
    }
}
exports.CompilationError = CompilationError;
const decodeRegister = new Map([
    ["PC", 0],
    ["IN1", 1],
    ["IN2", 2],
    ["ACC", 3],
    ["SP", 4],
    ["BAF", 5],
    ["CS", 6],
    ["DS", 7],
]);
/**
 * parses number, throws CompilationError if NaN.
 * @param str string to convert to number
 * @returns parsed number
 * @throws CompilationError
 */
const getNumber = (str) => {
    const num = Number.parseInt(str);
    if (isNaN(num)) {
        throw new CompilationError("Integer value expected");
    }
    return num;
};
const toUnsigned = (num) => {
    return num + Math.pow(2, 21);
};
const toSigned = (num) => {
    return num - Math.pow(2, 21);
};
const register = (name) => {
    if (decodeRegister.has(name)) {
        return decodeRegister.get(name);
    }
    throw new CompilationError(`Invalid register ${name}`);
};
exports.register = register;
const compileLoad = (args) => {
    if (args.length < 3)
        throw new CompilationError("Not enough arguments provided");
    let instruction = 0;
    switch (args[0].toLowerCase()) {
        case "load":
            instruction = (1 << 30) | 0 << 28;
            instruction |= (0, exports.register)(args[1]) << 22; // destination
            instruction |= getNumber(args[2]);
            break;
        case "loadin":
            instruction = (1 << 30) | 1 << 28;
            instruction |= (0, exports.register)(args[1]) << 25; // source
            instruction |= (0, exports.register)(args[2]) << 22; // destination
            instruction |= toUnsigned(getNumber(args[3]));
            break;
        case "loadi":
            instruction = (1 << 30) | 3 << 28;
            instruction |= (0, exports.register)(args[1]) << 22; // destination
            instruction |= toUnsigned(getNumber(args[2]));
            break;
        default:
            throw new CompilationError(`Invalid instruction ${args[0]}`);
    }
    return instruction >>> 0;
};
exports.compileLoad = compileLoad;
const compileStore = (args) => {
    let instruction = 0;
    switch (args[0].toLowerCase()) {
        case "store":
            instruction = 2 << 30 | 0 << 28;
            instruction |= (0, exports.register)(args[1]) << 25; // source
            instruction |= getNumber(args[2]);
            break;
        case "storein":
            instruction = 2 << 30 | 1 << 28;
            instruction |= (0, exports.register)(args[1]) << 22; // destination
            instruction |= (0, exports.register)(args[2]) << 25; // source
            instruction |= toUnsigned(getNumber(args[3]));
            break;
        case "move":
            instruction = 2 << 30 | 3 << 28;
            instruction |= (0, exports.register)(args[1]) << 25; // source
            instruction |= (0, exports.register)(args[2]) << 22; // destination
            break;
        default:
            throw new CompilationError(`Invalid instruction ${args[0]}`);
    }
    return instruction >>> 0;
};
exports.compileStore = compileStore;
const compileJump = (args) => {
    let instruction = 0;
    instruction = 3 << 30;
    if (args[0].toLowerCase() === "int") {
        instruction |= 1 << 25;
        if (args.length !== 2) {
            throw new CompilationError(`Expected 1 argument, ${args.length - 1} provided.`);
        }
        instruction |= toUnsigned(getNumber(args[1]));
        return instruction;
    }
    else if (args[0].toLowerCase() === "rti") {
        instruction |= 2 << 25;
        return instruction;
    }
    else if (args[0].toLowerCase() === "ivte") {
        instruction |= 3 << 25;
        if (args.length !== 2) {
            throw new CompilationError(`Expected 1 argument, ${args.length - 1} provided.`);
        }
        let param = getNumber(args[1]); // MODIFICATION [Tuvia Navon]
        let immediate = (0, retiStructure_os_1.to32Bit)(param);
        instruction |= immediate;
        return instruction;
    }
    switch (args[0].toLowerCase()) {
        case "nop":
            instruction |= 0 << 27;
            break;
        case "jump>":
            instruction |= 1 << 27;
            break;
        case "jump==":
            instruction |= 2 << 27;
            break;
        case "jump>=":
            instruction |= 3 << 27;
            break;
        case "jump<":
            instruction |= 4 << 27;
            break;
        case "jump!=":
            instruction |= 5 << 27;
            break;
        case "jump<=":
            instruction |= 6 << 27;
            break;
        case "jump":
            instruction |= 7 << 27;
            break;
        default:
            throw new CompilationError(`Invalid instruction ${args[0]}`);
    }
    if (args.length > 1) {
        instruction |= toUnsigned(getNumber(args[1]));
    }
    return instruction >>> 0;
};
exports.compileJump = compileJump;
const compileCompute = (args) => {
    if (args.length != 3)
        throw new CompilationError(`Expected 3 arguments, ${args.length} provided.`);
    let instruction = 0;
    let isImmidiate = args[0].toLocaleLowerCase().at(-1) === "i";
    let isRegisterOnly = decodeRegister.has(args[2].toUpperCase());
    let instrType = isImmidiate ? args[0].substring(0, args[0].length - 1) : args[0];
    switch (instrType.toLowerCase()) {
        case "add":
            instruction = 0;
            break;
        case "sub":
            instruction = 1 << 25;
            break;
        case "mult":
            instruction = 2 << 25;
            break;
        case "div":
            instruction = 3 << 25;
            break;
        case "mod":
            instruction = 4 << 25;
            break;
        case "oplus":
            instruction = 5 << 25;
            break;
        case "or":
            instruction = 6 << 25;
            break;
        case "and":
            instruction = 7 << 25;
            break;
        default:
            throw new CompilationError(`Invalid instruction ${args[0]}`);
    }
    instruction |= (0, exports.register)(args[1]) << 22;
    if (isRegisterOnly) {
        instruction |= 1 << 28;
        instruction |= (0, exports.register)(args[2]) << 19;
    }
    else {
        instruction |= getNumber(args[2]);
    }
    if (isImmidiate) {
        instruction |= 1 << 29;
    }
    return instruction >>> 0;
};
exports.compileCompute = compileCompute;
const compileSingle = (instruction) => {
    const args = instruction.split(";")[0].split("//")[0].split("#")[0].trim().split(" ");
    const command = args.at(0)?.toLowerCase();
    if (command === "" || command === null || command === undefined) {
        throw new CompilationError("No command provided");
    }
    if (command.includes("load")) {
        return (0, exports.compileLoad)(args);
    }
    else if (command.includes("store") || command.includes("move")) {
        return (0, exports.compileStore)(args);
    }
    else if (command.includes("jump") || ["nop", "int", "rti"].includes(command.toLowerCase()) || command.includes("ivte")) {
        return (0, exports.compileJump)(args);
    }
    else {
        return (0, exports.compileCompute)(args);
    }
};
exports.compileSingle = compileSingle;
const compile = (data) => {
    const result = new Array();
    for (let i = 0; i < data.length; i++) {
        const args = data[i].split(";")[0].split("#")[0].split("//")[0].trim().split(" ");
        if (args.length === 0 || args[0] === "") {
            continue;
        }
        try {
            const res = (0, exports.compileSingle)(data[i]);
            result.push(res);
        }
        catch (e) {
            if (e instanceof CompilationError) {
                throw new CompilationError(`${e.message} in line ${i + 1}: "${data[i]}"`);
            }
        }
    }
    return result;
};
exports.compile = compile;
//# sourceMappingURL=reti_compiler.js.map