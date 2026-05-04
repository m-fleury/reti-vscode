"use strict";
/**
 * Based on code by Malte Pullich (c) 2025, licensed under the MIT License.
 * Original source available under MIT License.
 * Modified by Tuvia Navon (c) 2026.
 * Summary of Changes:
 *  - Added one function for data exchange with visualization panel
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.Emulator = void 0;
const vscode = __importStar(require("vscode"));
const retiStructure_ti_1 = require("./retiStructure_ti");
const retiUtility_1 = require("../../util/retiUtility");
const assembler_ti_1 = require("./assembler_ti");
class ReTIPort_ti {
    ti;
    constructor(ti) {
        this.ti = ti;
    }
    getRegister(index) { return this.ti.getRegister(index); }
    setRegister(index, value) { this.ti.setRegister(index, value); }
    getMem(addr) { return this.ti.getData(addr); }
    setMem(addr, value) { this.ti.setData(addr, value); }
    getCode(addr) { return this.ti.getCode(addr); }
    codeSize() { return this.ti.shadow.codeSize; }
    getPC() { return this.ti.getRegister(0); }
    setPC(v) { this.ti.setRegister(0, v); }
}
class Emulator {
    inIsr = false;
    reti;
    initial_data;
    outPutChannel;
    architecture;
    retiPort;
    getRegisterCodes() {
        return {
            "PC": 0,
            "IN1": 1,
            "IN2": 2,
            "ACC": 3
        };
    }
    constructor(code, data, outPutChannel) {
        this.initial_data = data;
        this.reti = new retiStructure_ti_1.ReTI(code, [...data]);
        this.outPutChannel = outPutChannel;
        this.retiPort = new ReTIPort_ti(this.reti);
    }
    setArchitecture(architecture) {
        this.architecture = architecture;
    }
    isValidPC(pc) {
        // Turn pc into unsigned number.
        pc = (0, retiUtility_1.immediateUnsigned)(pc);
        return pc < this.reti.shadow.codeSize;
    }
    async emulate(token, breakpoints) {
        let end_cnd = "";
        while (true) {
            if (token.isCancellationRequested) {
                this.outPutChannel?.appendLine("Emulation stopped.");
                end_cnd = "Emulation stopped.";
                break;
            }
            await new Promise((resolve) => setImmediate(resolve, 0));
            let pc = this.reti.getRegister(retiStructure_ti_1.registerCode.PC);
            if (pc >= this.reti.shadow.codeSize) {
                this.outPutChannel?.appendLine(`Stopping emulation. PC is out of code range. PC = ${pc}`);
                end_cnd = "PC out of code range.";
                break;
            }
            let instruction = this.reti.getCode(pc);
            if (this.execute(instruction) !== 0) {
                this.outPutChannel?.appendLine(`Stopping emulation. Invalid instruction @${pc}.`);
                end_cnd = "Invalid Instruction.";
                break;
            }
            let nextPC = this.reti.getRegister(retiStructure_ti_1.registerCode.PC);
            if (pc === nextPC) {
                this.outPutChannel?.appendLine(`Stopping emulation. Instruction @${pc} causes infinite loop.`);
                end_cnd = "Instruction causes infinite loop.";
                break;
            }
            if (nextPC >= this.reti.shadow.codeSize) {
                this.outPutChannel?.appendLine(`Stopping emulation. Instruction @${pc} causes PC to be out of code range. PC = ${nextPC}`);
                end_cnd = "PC out of code range.";
                break;
            }
            if (breakpoints?.has(this.getRegister(retiStructure_ti_1.registerCode.PC))) {
                this.outPutChannel?.appendLine("Stopping emulation. Breakpoint reached.");
                end_cnd = "Breakpoint reached.";
                break;
            }
        }
        this.outPutChannel?.show();
        let export_state = this.reti.dumpState();
        export_state += "\n" + end_cnd;
        return export_state;
    }
    // Resets ReTI to starting state.
    // Registers = 0, data = starting_data
    reset() {
        this.reti.setMemory([...this.initial_data]);
        for (let i = 0; i < 4; i++) {
            this.reti.setRegister(i, 0);
        }
    }
    step() {
        const instruction = this.reti.getCode(this.reti.getRegister(retiStructure_ti_1.registerCode.PC));
        return this.execute(instruction);
    }
    execute(instruction) {
        if (typeof instruction !== 'number') {
            let errCode = 0;
            let errMessage = "";
            [errCode, instruction, errMessage] = (0, assembler_ti_1.assembleLine)(instruction);
            if (errCode !== 0) {
                vscode.window.showErrorMessage(`Error when parsing: ${errMessage}`);
                return 0;
            }
        }
        let operation = instruction >> 30 & 0b11;
        switch (operation) {
            case retiStructure_ti_1.opType.COMPUTE:
                return this.executeCompute(instruction);
            case retiStructure_ti_1.opType.LOAD:
                return this.executeLoad(instruction);
            case retiStructure_ti_1.opType.STORE:
                return this.executeStore(instruction);
            case retiStructure_ti_1.opType.JUMP:
                return this.executeJump(instruction);
            // Should not be needed because checking for 2 bits only has 4 possible combinations.
            default:
                return 1;
        }
    }
    // TODO: What should the real behaviour be when an invalid compute code is given? Abort or NOP?
    // Idea: JUMP 0 ends execution
    executeCompute(instruction) {
        let mi = instruction >> 29 & 0b1;
        let f = instruction >> 26 & 0b111;
        let destination = instruction >> 24 & 0b11;
        let immediate = instruction & (0, retiUtility_1.generateBitMask)(24);
        if (mi === 1) {
            immediate = this.reti.getData((0, retiUtility_1.immediateUnsigned)(immediate));
        }
        let result = 0;
        switch (f) {
            case retiStructure_ti_1.computeCode.SUB:
                result = this.reti.getRegister(destination) - immediate;
                break;
            case retiStructure_ti_1.computeCode.ADD:
                result = this.reti.getRegister(destination) + immediate;
                break;
            case retiStructure_ti_1.computeCode.OPLUS:
                result = this.reti.getRegister(destination) ^ immediate;
                break;
            case retiStructure_ti_1.computeCode.OR:
                result = this.reti.getRegister(destination) | immediate;
                break;
            case retiStructure_ti_1.computeCode.AND:
                result = this.reti.getRegister(destination) & immediate;
                break;
            default:
                this.outPutChannel?.appendLine(`Invalid compute code for compute operation: ${f} at PC = ${this.getRegister(retiStructure_ti_1.registerCode.PC)}.`);
                return 1;
        }
        this.reti.setRegister(destination, result < 0 ? (0, retiUtility_1.immediateAsTwoc)(result, 32) : result);
        if (destination !== retiStructure_ti_1.registerCode.PC) {
            this.reti.setRegister(retiStructure_ti_1.registerCode.PC, this.reti.getRegister(retiStructure_ti_1.registerCode.PC) + 1);
        }
        return 0;
    }
    // TODO: What if the immediate is calling a register where code is saved?
    executeLoad(instruction) {
        let mode = instruction >> 28 & 0b11;
        let destination = instruction >> 24 & 0b11;
        let immediate = instruction & (0, retiUtility_1.generateBitMask)(24);
        switch (mode) {
            case 0b00:
                immediate = this.reti.getData((0, retiUtility_1.immediateUnsigned)(immediate));
                break;
            case 0b11:
                immediate = (0, retiUtility_1.immediateAsTwoc)(immediate);
                break;
            default:
                let immediateTwoc = (0, retiUtility_1.immediateAsTwoc)(immediate);
                let IN1 = this.reti.getRegister(mode);
                let address = (0, retiUtility_1.immediateUnsigned)(IN1 + immediateTwoc);
                immediate = this.reti.getData(address);
                break;
        }
        this.reti.setRegister(destination, immediate);
        if (destination !== retiStructure_ti_1.registerCode.PC) {
            this.reti.setRegister(retiStructure_ti_1.registerCode.PC, this.reti.getRegister(retiStructure_ti_1.registerCode.PC) + 1);
        }
        return 0;
    }
    // TODO: What if the immediate is referencing a register where code is saved?
    executeStore(instruction) {
        let mode = instruction >> 28 & 0b11;
        let source = instruction >> 26 & 0b11;
        let destination = instruction >> 24 & 0b11;
        let immediate = instruction & (0, retiUtility_1.generateBitMask)(24);
        switch (mode) {
            // STORE
            case 0b00:
                this.reti.setData((0, retiUtility_1.immediateUnsigned)(immediate), this.reti.getRegister(retiStructure_ti_1.registerCode.ACC));
                break;
            // MOVE
            case 0b11:
                this.reti.setRegister(destination, this.reti.getRegister(source));
                break;
            // STOREIN1 and STOREIN2, both are handled the same. Mode := registerCode.IN1 or registerCode.IN2
            default:
                immediate = (0, retiUtility_1.immediateAsTwoc)(immediate);
                this.reti.setData((0, retiUtility_1.immediateUnsigned)(this.reti.getRegister(mode) + immediate), this.reti.getRegister(retiStructure_ti_1.registerCode.ACC));
                break;
        }
        if (destination !== retiStructure_ti_1.registerCode.PC || mode !== 0b11) {
            this.reti.setRegister(retiStructure_ti_1.registerCode.PC, this.reti.getRegister(retiStructure_ti_1.registerCode.PC) + 1);
        }
        return 0;
    }
    // TODO: What if PC would be < 0? What if PC would be > codeSize?
    // If < 0: PC would be handled as an unsigned number so that is not possible, but it 
    // would lead to undefined behaviour in the code since it would be a huge number.
    // If > codeSize the next iteration of the loop will just stop execution.
    executeJump(instruction) {
        let condition = instruction >> 27 & 0b111;
        let immediate = (0, retiUtility_1.immediateAsTwoc)(instruction & (0, retiUtility_1.generateBitMask)(24));
        let lt = condition >> 2 & 0b1;
        let eq = condition >> 1 & 0b1;
        let gt = condition & 0b1;
        let ACC = this.reti.getRegister(retiStructure_ti_1.registerCode.ACC);
        // NOTE: Even if the jump command would cause PC to be negative (negative immediate > PC) PC would
        // turn out to be a positive number probably outside of the code range since PC is always handled as an unsigned number.
        // This is not addressed as the ReTI would probably also not do this. Instead it will be handled in the next iteration of
        // instruction very likely as PC being outside of code range.
        if ((gt && (ACC > 0)) || (eq && (ACC === 0)) || (lt && (ACC < 0))) {
            this.reti.setRegister(retiStructure_ti_1.registerCode.PC, this.reti.getRegister(retiStructure_ti_1.registerCode.PC) + immediate);
        }
        else {
            this.reti.setRegister(retiStructure_ti_1.registerCode.PC, this.reti.getRegister(retiStructure_ti_1.registerCode.PC) + 1);
        }
        return 0;
    }
    // Returns tuple of [is of call type, target_pc]
    // Call types for this Emulator all jump instructions.
    // Returns true for the first value if the current instruction is a jump instruction.
    // Returns the PC the reti will have after this instruction.
    isCallInstruction() {
        const instruction = this.reti.getCode(this.reti.getRegister(retiStructure_ti_1.registerCode.PC));
        let operation = instruction >> 30 & 0b11;
        let f = instruction >> 26 & 0b111;
        let immediate = (0, retiUtility_1.immediateAsTwoc)(instruction & (0, retiUtility_1.generateBitMask)(24));
        if (f === retiStructure_ti_1.opType.JUMP) {
            return [true, this.reti.getRegister(retiStructure_ti_1.registerCode.PC) + immediate];
        }
        else {
            return [false, this.reti.getRegister(retiStructure_ti_1.registerCode.PC) + 1];
        }
    }
    exportState() {
        return this.reti.dumpState();
    }
    getRegister(register) {
        return this.reti.getRegister(register);
    }
    setRegister(register, value) {
        this.reti.setRegister(register, value);
    }
    getData(address) {
        return this.reti.getData(address);
    }
    setData(address, value) {
        this.reti.setData(address, value);
    }
    getCurrentInstruction() {
        return this.reti.getCode(this.reti.getRegister(retiStructure_ti_1.registerCode.PC));
    }
    // === START MODIFICATION [Tuvia Navon]: ===
    // By now just dummy elements
    getState() {
        return {
            mode: 'ti',
            memory: [],
            registers: [],
            currentInstruction: 0
        };
    }
}
exports.Emulator = Emulator;
//# sourceMappingURL=emulator_ti.js.map