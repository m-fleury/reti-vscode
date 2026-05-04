"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReTI = exports.computeCode = exports.conditionCode = exports.registerCode = exports.opType = void 0;
exports.stateToString = stateToString;
const retiUtility_js_1 = require("../../util/retiUtility.js");
const chunkSize = 2 ** 16;
var opType;
(function (opType) {
    opType[opType["COMPUTE"] = 0] = "COMPUTE";
    opType[opType["LOAD"] = 1] = "LOAD";
    opType[opType["STORE"] = 2] = "STORE";
    opType[opType["JUMP"] = 3] = "JUMP";
})(opType || (exports.opType = opType = {}));
var registerCode;
(function (registerCode) {
    registerCode[registerCode["PC"] = 0] = "PC";
    registerCode[registerCode["IN1"] = 1] = "IN1";
    registerCode[registerCode["IN2"] = 2] = "IN2";
    registerCode[registerCode["ACC"] = 3] = "ACC";
})(registerCode || (exports.registerCode = registerCode = {}));
var conditionCode;
(function (conditionCode) {
    conditionCode[conditionCode["LESS"] = 1] = "LESS";
    conditionCode[conditionCode["EQUAL"] = 2] = "EQUAL";
    conditionCode[conditionCode["GREATER"] = 4] = "GREATER";
})(conditionCode || (exports.conditionCode = conditionCode = {}));
var computeCode;
(function (computeCode) {
    computeCode[computeCode["SUB"] = 2] = "SUB";
    computeCode[computeCode["ADD"] = 3] = "ADD";
    computeCode[computeCode["OPLUS"] = 4] = "OPLUS";
    computeCode[computeCode["OR"] = 5] = "OR";
    computeCode[computeCode["AND"] = 6] = "AND";
})(computeCode || (exports.computeCode = computeCode = {}));
function stateToString(state) {
    let result = "";
    result += "Registers:\n";
    result += `PC: ${state.registers[0]}\n`;
    result += `IN1: ${state.registers[1]}\n`;
    result += `IN2: ${state.registers[2]}\n`;
    result += `ACC: ${state.registers[3]}\n`;
    result += "\nData:\n";
    for (let [address, data] of state.data) {
        result += `${address}: ${(0, retiUtility_js_1.binToHex)(data)}\n`;
    }
    return result;
}
class ReTI {
    // Memory is stored in chunks of size specified in chunkSize in the constructor.
    memory;
    registers;
    shadow;
    constructor(code, data) {
        this.memory = new Map();
        this.shadow = { memory: [], codeSize: code.length };
        this.registers = new Array(4).fill(0);
        this.memory.set(0, code);
        this.shadow.memory[0] = true;
        if (data.length <= chunkSize) {
            this.memory.set(1, [...data, ...new Array(chunkSize - data.length).fill(0)]);
            this.shadow.memory.push(true);
        }
        else {
            let i = 1;
            while (data.length > 0) {
                this.memory.set(i, data.splice(0, chunkSize));
                i++;
                this.shadow.memory.push(true);
            }
        }
    }
    // Sets the data memory to the given data.
    setMemory(data) {
        // Resetting memory except code.
        this.shadow.memory = [false];
        for (let key of this.memory.keys()) {
            if (key !== 0) {
                this.memory.delete(key);
            }
        }
        // Setting the new data.
        if (data.length <= chunkSize) {
            this.memory.set(1, [...data, ...new Array(chunkSize - data.length).fill(0)]);
            this.shadow.memory[1] = true;
        }
        else {
            let i = 1;
            while (data.length > 0) {
                this.memory.set(i, data.splice(0, chunkSize));
                i++;
                this.shadow.memory.push(true);
            }
        }
    }
    // TODO: Do I continue to handle 0 as 0 + codeSize or do I throw an error?
    // Give an adress and a value both as number to write the value of the word to the data memory.
    setData(address, data) {
        // TODO: If I don't want to handle 0 as 0 + codeSize, I have to remove the - this.shadow.codeSize
        if (address >= 2 ** 32 - this.shadow.codeSize || this.shadow.memory[Math.floor(address / chunkSize)] === false) {
            return 1;
        }
        let memoryChunk = this.memory.get(Math.floor(address / chunkSize) + 1);
        // This will initialize a new chunk of memory if nothing has been stored at the address yet.
        if (this.shadow.memory[Math.floor(address / chunkSize) + 1] === undefined || memoryChunk === undefined) {
            this.memory.set(Math.floor(address / chunkSize) + 1, new Array(chunkSize).fill(0));
            this.shadow.memory[Math.floor(address / chunkSize) + 1] = true;
            memoryChunk = this.memory.get(Math.floor(address / chunkSize) + 1);
        }
        // True means the address is a writable data cell (not code).
        if (this.shadow.memory[Math.floor(address / chunkSize) + 1] === true) {
            if (memoryChunk === undefined) {
                return 1;
            }
            memoryChunk[address % chunkSize] = data;
        }
        return 0;
    }
    // Returns the word stored add the given adress as a number.
    getCode(address) {
        if (address >= this.shadow.codeSize) {
            return 0;
        }
        let code = this.memory.get(0);
        if (code === undefined) {
            return 0;
        }
        return code[address];
    }
    // Returns the word stored at the given adress as a number.
    getData(address) {
        if (address >= Math.min(this.shadow.memory.length * chunkSize, 2 ** 32)) {
            return 0;
        }
        let memoryChunk = this.memory.get(Math.floor(address / chunkSize) + 1);
        if (memoryChunk === undefined) {
            return 0;
        }
        return memoryChunk[address % chunkSize] === undefined ? 0 : memoryChunk[address % chunkSize];
    }
    // Returns the value of the register.
    // Use the registerCode enum to get the register.
    getRegister(register) {
        if (register === registerCode.PC) {
            return (0, retiUtility_js_1.immediateUnsigned)(this.registers[register]);
        }
        return (0, retiUtility_js_1.immediateAsTwoc)(this.registers[register]);
    }
    // Sets the value of the register.
    // Use the registerCode enum to set the register.
    setRegister(register, value) {
        this.registers[register] = value & (0, retiUtility_js_1.generateBitMask)(32);
    }
    // For debugging purposes. Returns the state of the ReTI (registers, data and code) as a string.
    dumpState() {
        let state = "";
        state += "Registers:\n";
        state += `PC: ${this.getRegister(registerCode.PC)}\n`;
        state += `IN1: ${this.getRegister(registerCode.IN1)}\n`;
        state += `IN2: ${this.getRegister(registerCode.IN2)}\n`;
        state += `ACC: ${this.getRegister(registerCode.ACC)}\n`;
        state += "\nCode:\n";
        for (let i = 0; i < this.shadow.codeSize; i++) {
            state += `${i}: ${(0, retiUtility_js_1.binToHex)(this.getCode(i))}\n`;
        }
        state += "\nData:\n";
        for (let [address, data] of this.getNonZeroData()) {
            if (address < this.shadow.codeSize) {
                continue;
            }
            state += `${address}: ${(0, retiUtility_js_1.binToHex)(data)}\n`;
        }
        return state;
    }
    getRealAddress(chunkKey, arrayIndex) {
        return (chunkKey - 1) * chunkSize + arrayIndex + this.shadow.codeSize;
    }
    getNonZeroData() {
        const nonZero = new Map();
        this.memory.forEach((chunk, chunkKey) => {
            for (let i = 0; i < chunk.length; i++) {
                if (chunkKey === 0) {
                    continue;
                }
                const address = this.getRealAddress(chunkKey, i);
                if (chunk[i] !== 0) {
                    nonZero.set(address, chunk[i]);
                }
            }
        });
        return nonZero;
    }
    exportState() {
        return { registers: [...this.registers], data: this.getNonZeroData(), endCondition: "" };
    }
}
exports.ReTI = ReTI;
//# sourceMappingURL=retiStructure_ti.js.map