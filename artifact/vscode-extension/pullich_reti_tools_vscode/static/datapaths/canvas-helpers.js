/**
 * Based on code by Michel Giehl (c) 2021, licensed under the MIT License.
 * Original source available under MIT License.
 * Modified by Tuvia Navon (c) 2026.
 * Summary of Changes:
 *  - Assembeled the helper functions at one place. Functions copied from Malte Pullich.
 */

export const CS = 6;
export const registerNames = ["PC", "IN1", "IN2", "ACC", "SP", "BAF", "CS", "DS", "I"];
export const registerDriverNames = ["0Ld", "PCLd", "IN1Ld", "IN2Ld", "ACCLd", "SPLd", "BAFLd", "CSLd", "DSLd", "0Rd", "IRd", "DRd"];
export const registerToDataPathDriverNames = ["PCDd", "IN1Dd", "IN2Dd", "ACCDd", "SPDd", "BAFDd", "CSDd", "DSDd"];
export const phaseNames = ["Fetch P0", "Fetch P2", "Fetch P3", "Execute P0", "Execute P1", "Execute P2", "Execute P3"];
export let settings = {
    numberStyle: "dec",
    showAnimation: true,
    canvasScale: 1.0
};


export const convertToUpperNumber = (num) => {
    const upperNumbers = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
    if (typeof num !== 'number' || num === 0) return upperNumbers[0];

    let str = "";
    let n = num;
    while (n > 0) {
        str = upperNumbers[n % 10] + str;
        n = Math.floor(n / 10);
    }
    return str;
};

export const stringifyNumber = (n) => {
    if (typeof n !== 'number') return "0";
    switch (settings.numberStyle) {
        case 'hex': return "0x" + (n >>> 0).toString(16).toUpperCase();
        case 'bin': return "0b" + (n >>> 0).toString(2);
        default: return n.toString();
    }
}


function toSigned(num) {
    return num - Math.pow(2, 21)
}

function decompileLoad(instruction) {
    let mode = (instruction >>> 28) & 0x3
    let addr = (instruction >>> 25) & 0x7
    let dest = (instruction >>> 22) & 0x7
    let param = instruction & 0x3fffff
    switch (mode) {
        case 0:
            return `LOAD ${registerNames[dest]} ${param}`
        case 1:
            return `LOADIN ${registerNames[addr]} ${registerNames[dest]} ${toSigned(param)}`
        case 3:
            return `LOADI ${registerNames[dest]} ${toSigned(param)}`
    }
}

function decompileStore(instruction) {
    let mode = (instruction >>> 28) & 0x3
    let source = (instruction >>> 25) & 0x7
    let dest = (instruction >>> 22) & 0x7
    let param = instruction & 0x3fffff
    switch (mode) {
        case 0:
            return `STORE ${registerNames[source]} ${param}`
        case 1:
            return `STOREIN ${registerNames[dest]} ${registerNames[source]} ${toSigned(param)}`
        case 3:
            return `MOVE ${registerNames[source]} ${registerNames[dest]}`
    }
}

function decompileJump(instruction) {
    let condition = (instruction >>> 27) & 0x7
    let j = (instruction >>> 25) & 0x3
    let param = toSigned(instruction & 0x3fffff)
    if (j == 1)
        return `INT ${param}`
    else if (j == 2)
        return "RTI"
    let conditions = [
        "NIX",
        ">",
        "==",
        ">=",
        "<",
        "!=",
        "<=",
        ""
    ]
    if (condition == 0) {
        return "NOP"
    }
    return `JUMP${conditions[condition]} ${param}`
}

function decompileCompute(instruction) {
    let computeImmidiate = (instruction >>> 29) & 1 ? "I" : ""
    let registerOnly = (instruction >>> 28) & 1
    let func = (instruction >>> 25) & 0x7
    let dest = (instruction >>> 22) & 0x7
    let source = (instruction >>> 19) & 0x7
    let param = instruction & 0x3ffff
    // param is only 19 bits long if command is register only
    if (registerOnly) {
        param = instruction & 0x7ffff
    }
    let s = registerOnly ? registerNames[source] : param

    let funcs = [
        "ADD",
        "SUB",
        "MULT",
        "DIV",
        "MOD",
        "XOR",
        "OR",
        "AND",
    ]
    return `${funcs[func]}${computeImmidiate} ${registerNames[dest]} ${s}`
}

export function decompile(instruction) {
    let instructionType = instruction >>> 30
    switch (instructionType) {
        case 0:
            return decompileCompute(instruction)
        case 1:
            return decompileLoad(instruction)
        case 2:
            return decompileStore(instruction)
        case 3:
            return decompileJump(instruction)
    }
    return ""
}
