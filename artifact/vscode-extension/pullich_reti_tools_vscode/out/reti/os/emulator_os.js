"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmulatorOS = exports.osRegisterCode = void 0;
const retiStructure_os_1 = require("./retiStructure_os");
var osRegisterCode;
(function (osRegisterCode) {
    osRegisterCode[osRegisterCode["PC"] = 0] = "PC";
    osRegisterCode[osRegisterCode["IN1"] = 1] = "IN1";
    osRegisterCode[osRegisterCode["IN2"] = 2] = "IN2";
    osRegisterCode[osRegisterCode["ACC"] = 3] = "ACC";
    osRegisterCode[osRegisterCode["SP"] = 4] = "SP";
    osRegisterCode[osRegisterCode["BAF"] = 5] = "BAF";
    osRegisterCode[osRegisterCode["CS"] = 6] = "CS";
    osRegisterCode[osRegisterCode["DS"] = 7] = "DS";
    osRegisterCode[osRegisterCode["I"] = 8] = "I";
    osRegisterCode[osRegisterCode["IVN"] = 9] = "IVN";
})(osRegisterCode || (exports.osRegisterCode = osRegisterCode = {}));
const SRAM_SIZE = (1 << 12);
const EPROM_SIZE = (1 << 8);
class EmulatorOS {
    inIsr = false;
    reti;
    outputChannel;
    getIsrLen() {
        return this.reti.numInstrsISRs;
    }
    getRegisterCodes() {
        return {
            "PC": 0,
            "IN1": 1,
            "IN2": 2,
            "ACC": 3,
            "SP": 4,
            "BAF": 5,
            "CS": 6,
            "DS": 7,
            "I": 8
        };
    }
    constructor(code, isrs, outPutChannel) {
        this.reti = new retiStructure_os_1.ReTI_os();
        this.outputChannel = outPutChannel;
        this.reti.readProgram(code, isrs);
        for (let i = 0; i <= 9; i++) {
            this.step();
        }
    }
    async emulate(token) {
        let end_cnd = "";
        while (true) {
            if (token.isCancellationRequested) {
                this.outputChannel?.appendLine("Emulation stopped.");
                end_cnd = "Emulation stopped.";
                break;
            }
            await new Promise((resolve) => setImmediate(resolve, 0));
            this.fetch();
            let old_pc = this.reti.getRegister(osRegisterCode.PC);
            this.execute();
            let new_pc = this.reti.getRegister(osRegisterCode.PC);
            if (old_pc === new_pc) {
                this.outputChannel?.appendLine("End of Program reached.");
                end_cnd = "End of Program.";
                break;
            }
        }
        this.outputChannel?.show();
        let export_state = this.reti.dumpState();
        export_state += "\n" + end_cnd;
        return export_state;
    }
    step() {
        this.fetch();
        this.execute();
        return 0;
    }
    toSimpleNum(num) {
        if (num >= Math.pow(2, 31)) {
            return num - Math.pow(2, 31);
        }
        if (num >= Math.pow(2, 30)) {
            return num - Math.pow(2, 30);
        }
        return num;
    }
    to32Bit(num) {
        return num >>> 0;
    }
    fetch() {
        let instr = this.reti.getRegister(osRegisterCode.PC);
        // TODO: Use getters and setters
        if (instr >= Math.pow(2, 31)) {
            this.reti.registers[osRegisterCode.I] = this.reti.sram[instr - Math.pow(2, 31)];
        }
        else if (instr >= Math.pow(2, 30)) {
            this.reti.registers[osRegisterCode.I] = this.reti.uart[instr - Math.pow(2, 30)];
        }
        else {
            this.reti.registers[osRegisterCode.I] = this.reti.eprom[instr];
        }
    }
    execute() {
        let instruction = this.reti.registers[osRegisterCode.I];
        let instructionType = instruction >>> 30;
        switch (instructionType) {
            case 0: // COMPUTE
                this.compute(instruction);
                break;
            case 1: // LOAD
                this.load(instruction);
                break;
            case 2: // STORE
                this.store(instruction);
                break;
            case 3: // JUMP
                this.jump(instruction);
                break;
        }
    }
    load(instruction) {
        let mode = (instruction >>> 28) & 0x3;
        let addr = (instruction >>> 25) & 0x7;
        let dest = (instruction >>> 22) & 0x7;
        let param = instruction & 0x3fffff;
        switch (mode) {
            case 0b00: // LOAD
                this.reti.memRead(param, dest);
                break;
            case 0b01: // LOADIN
                this.reti.memRead(this.reti.registers[addr] + this.toSigned(param), dest);
                break;
            case 0b11: // LOADI
                this.reti.registers[dest] = this.toSigned(param);
                break;
        }
        if (dest != osRegisterCode.PC) {
            this.reti.registers[osRegisterCode.PC]++;
        }
    }
    toSigned(num) {
        return num - Math.pow(2, 21);
    }
    store(instruction) {
        let mode = (instruction >>> 28) & 0x3;
        let source = (instruction >>> 25) & 0x7;
        let dest = (instruction >>> 22) & 0x7;
        let param = instruction & 0x3fffff;
        switch (mode) {
            case 0b00: // STORE
                this.reti.memWrite(param, this.reti.registers[source]);
                break;
            case 0b01: // STOREIN
                this.reti.memWrite(this.reti.registers[dest] + this.toSigned(param), this.reti.registers[source]);
                break;
            case 0b11: // MOVE
                this.reti.registers[dest] = this.to32Bit(this.reti.registers[source]);
                // don't increase PC if destination is PC
                if (dest == osRegisterCode.PC) {
                    return;
                }
        }
        this.reti.registers[osRegisterCode.PC]++;
    }
    jump(instruction) {
        let condition = (instruction >>> 27) & 0x7;
        let j = (instruction >>> 25) & 0x3;
        let param = this.toSigned(instruction & 0x3fffff);
        let accRegister = this.reti.registers[osRegisterCode.ACC];
        accRegister = ((~(accRegister >>> 0) + 1) * -1);
        const conditionMap = [
            false,
            accRegister > 0,
            accRegister == 0,
            accRegister >= 0,
            accRegister < 0,
            accRegister != 0,
            accRegister <= 0,
            true,
        ];
        // INT i
        if (j === 1) {
            this.inIsr = true;
            const isrIndex = param & 0xFF;
            const sp = osRegisterCode.SP;
            this.reti.registers[sp]--;
            // Return adress is the statement following the interrupt call.
            this.reti.memWrite(this.reti.registers[sp], this.reti.registers[osRegisterCode.PC] + 1);
            this.reti.registers[sp]--;
            this.reti.memWrite(this.reti.registers[sp], this.reti.registers[osRegisterCode.I]);
            const isrAddr = this.reti.sram[isrIndex];
            this.reti.registers[osRegisterCode.PC] = isrAddr;
            return;
        }
        // RTI
        if (j === 2) {
            this.inIsr = false;
            const sp = osRegisterCode.SP;
            this.reti.registers[osRegisterCode.I] = this.reti.memRead(this.reti.registers[sp], null);
            this.reti.registers[sp]++;
            this.reti.registers[osRegisterCode.PC] = this.reti.memRead(this.reti.registers[sp], null);
            this.reti.registers[sp]++;
            return;
        }
        if (conditionMap[condition]) {
            this.reti.registers[osRegisterCode.PC] += param;
            // animateCOMPUTEI(0, 0)
        }
        else {
            this.reti.registers[osRegisterCode.PC]++;
        }
        if (this.reti.getRegister(osRegisterCode.PC) > 500) {
            let x = 0;
        }
    }
    compute(instruction) {
        let computeImmidiate = (instruction >>> 29) & 1;
        let registerOnly = (instruction >>> 28) & 1;
        let func = (instruction >>> 25) & 0x7;
        let dest = (instruction >>> 22) & 0x7;
        let source = (instruction >>> 19) & 0x7;
        let param = instruction & 0x3ffff;
        // param is only 19 bits long if command is register only
        if (registerOnly) {
            param = instruction & 0x7ffff;
        }
        let s = registerOnly ? this.reti.registers[source] : param;
        // read from M[s] is not compute immidiate or register only
        s = computeImmidiate || registerOnly ? s : this.reti.memRead(s, null);
        let r = this.reti.registers[dest];
        switch (func) {
            case 0:
                r += s;
                break;
            case 1:
                r -= s;
                break;
            case 2:
                r *= s;
                break;
            case 3:
                r /= s;
                break;
            case 4:
                r %= s;
                break;
            case 5:
                r ^= s;
                break;
            case 6:
                r |= s;
                break;
            case 7:
                r &= s;
                break;
        }
        this.reti.registers[dest] = this.to32Bit(r);
        this.reti.registers[osRegisterCode.PC]++;
    }
    exportState() {
        return this.reti.dumpState();
    }
    // Interrupts are call instructions in this emulator.
    // If the instruction is an emulator this function will return: 
    // [true, current_pc + 1], since the resolved PC after an RTI will be
    // pc before INT + 1
    // else it will return [false, current_pc + 1]
    isCallInstruction() {
        let instruction = 0;
        let pc = this.reti.getRegister(osRegisterCode.PC);
        if (pc >= Math.pow(2, 31)) {
            instruction = this.reti.sram[pc - Math.pow(2, 31)];
        }
        else if (pc >= Math.pow(2, 30)) {
            instruction = this.reti.uart[pc - Math.pow(2, 30)];
        }
        else {
            instruction = this.reti.eprom[pc];
        }
        let instructionType = instruction >>> 30;
        let condition = (instruction >>> 27) & 0x7;
        let j = (instruction >>> 25) & 0x3;
        let param = this.toSigned(instruction & 0x3fffff);
        if (instructionType === 3) {
            let j = (instruction >>> 25) & 0x3;
            if (j === 1) {
                return [true, this.reti.registers[osRegisterCode.PC] + 1];
            }
        }
        return [false, this.reti.registers[osRegisterCode.PC] + 1];
    }
    getRegister(register) {
        return this.reti.getRegister(register);
    }
    setRegister(register, value) {
        this.reti.setRegister(register, value);
    }
    getData(address) {
        return this.reti.memRead(address, null);
    }
    setdata(adress, value) {
        return this.reti.memWrite(adress, value);
    }
    setData(address, value) {
        this.reti.memWrite(address, value);
    }
    getCurrentInstruction() {
        return this.reti.getRegister(osRegisterCode.I);
    }
    isValidPC(pc) {
        return pc > 0 && pc < 2 ** 32;
    }
    // === START MODIFICATION [Tuvia Navon ]===
    getState() {
        // Trick to preferably show only relevant memory cells:
        // Send only non-zero cells to front end...
        const makeSparseAndTrim = (arr, threshold = 0) => {
            const sparseArray = arr.map((val, index) => {
                if (index < threshold) {
                    return val;
                }
                if (val === 0) {
                    return null;
                }
                return val;
            });
            let lastIndex = sparseArray.length - 1;
            while (lastIndex >= 0 && sparseArray[lastIndex] === null) {
                lastIndex--;
            }
            const minLength = 5;
            if (lastIndex < minLength) {
                return sparseArray.slice(0, minLength);
            }
            return sparseArray.slice(0, lastIndex + 2);
        };
        const epromSparse = makeSparseAndTrim(Array.from(this.reti.eprom));
        const sramSparse = makeSparseAndTrim(Array.from(this.reti.sram));
        const registersCopied = Array.from(this.reti.registers);
        const uartCopied = Array.from(this.reti.uart);
        return {
            mode: 'os',
            registers: registersCopied,
            sram: sramSparse,
            eprom: epromSparse,
            uart: uartCopied,
            bds: this.reti.bds,
            currentInstruction: registersCopied[osRegisterCode.I]
        };
        // === END MODIFICATION [Tuvia Navon ]===
    }
}
exports.EmulatorOS = EmulatorOS;
//# sourceMappingURL=emulator_os.js.map