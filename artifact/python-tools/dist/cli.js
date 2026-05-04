"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const emulator_os_1 = require("./assets/reti/os/emulator_os");
const assembler_os_1 = require("./assets/reti/os/assembler_os");
const consoleLogger = {
    name: "HeadlessLogger",
    appendLine: (val) => console.error(`[EMU] ${val}`),
    append: (val) => console.error(`[EMU] ${val}`),
    show: () => { },
    dispose: () => { },
    replace: () => { },
    clear: () => { },
    hide: () => { }
};
async function runSimulation() {
    const chunks = [];
    process.stdin.on('data', (chunk) => {
        chunks.push(Buffer.from(chunk));
    });
    process.stdin.on('end', async () => {
        try {
            const inputBuffer = Buffer.concat(chunks).toString('utf-8');
            if (!inputBuffer.trim()) {
                throw new Error("Input was empty.");
            }
            const input = JSON.parse(inputBuffer);
            const maxSteps = input.maxSteps ?? 1000;
            const codeLines = input.code ?? [];
            const tokenizedCode = codeLines.map(line => line.trim().split(/\s+/).filter(t => t.length > 0));
            const assemblyResult = await (0, assembler_os_1.assembleFile)(tokenizedCode);
            const opcodes = assemblyResult.map(tuple => tuple[0]);
            const isrs = [];
            const emulator = new emulator_os_1.EmulatorOS(opcodes, isrs, consoleLogger);
            let stepCount = 0;
            for (let i = 0; i < maxSteps; i++) {
                let old_pc = emulator.getRegister(emulator_os_1.osRegisterCode.PC);
                emulator.step();
                let new_pc = emulator.getRegister(emulator_os_1.osRegisterCode.PC);
                if (old_pc === new_pc) {
                    break;
                }
                stepCount++;
            }
            const registers = emulator.getRegistersRaw();
            const sramPreview = [];
            for (let i = 0; i < 10; i++) {
                sramPreview.push(emulator.getData(i));
            }
            const result = {
                status: "success",
                steps: stepCount,
                registers: registers,
                sramSlice: sramPreview,
                opcodes: opcodes.map(op => "0x" + (op >>> 0).toString(16).toUpperCase().padStart(8, '0'))
            };
            console.log(JSON.stringify(result));
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            const errorResult = {
                status: "error",
                error: errorMessage
            };
            console.log(JSON.stringify(errorResult));
            process.exit(1);
        }
    });
}
runSimulation();
//# sourceMappingURL=cli.js.map