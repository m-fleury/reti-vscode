import { EmulatorOS, osRegisterCode } from './assets/reti/os/emulator_os';
import { assembleFile } from './assets/reti/os/assembler_os';

interface ILogger {
    appendLine(value: string): void;
    append(value: string): void;
    show(preserveFocus?: boolean): void;
    dispose(): void;
    name: string;
    replace(value: string): void;
    clear(): void;
    hide(): void;
}

const consoleLogger: ILogger = {
    name: "HeadlessLogger",
    appendLine: (val: string) => console.error(`[EMU] ${val}`),
    append: (val: string) => console.error(`[EMU] ${val}`),
    show: () => { },
    dispose: () => { },
    replace: () => { },
    clear: () => { },
    hide: () => { }
};

// Input from python script
interface SimulationInput {
    code: string[];
    data?: number[];
    maxSteps?: number;
}


// Output for python script
interface SimulationResult {
    status: "success" | "error";
    error?: string;
    registers?: number[];
    steps?: number;
    sramSlice?: number[];
    opcodes?: string[];
}

async function runSimulation() {
    const chunks: Buffer[] = [];

    process.stdin.on('data', (chunk) => {
        chunks.push(Buffer.from(chunk));
    });

    process.stdin.on('end', async () => {
        try {
            const inputBuffer = Buffer.concat(chunks).toString('utf-8');

            if (!inputBuffer.trim()) {
                throw new Error("Input was empty.");
            }

            const input: SimulationInput = JSON.parse(inputBuffer);

            const maxSteps = input.maxSteps ?? 1000;
            const codeLines = input.code ?? [];

            const tokenizedCode: string[][] = codeLines.map(line =>
                line.trim().split(/\s+/).filter(t => t.length > 0)
            );

            const assemblyResult = await assembleFile(tokenizedCode);
            const opcodes: number[] = assemblyResult.map(tuple => tuple[0]);

            const isrs: number[] = [];

            const emulator = new EmulatorOS(opcodes, isrs, consoleLogger as any);

            let stepCount = 0;
            for (let i = 0; i < maxSteps; i++) {
                let old_pc = emulator.getRegister(osRegisterCode.PC);
                emulator.step();
                let new_pc = emulator.getRegister(osRegisterCode.PC);
                if (old_pc === new_pc) {
                    break;
                }
                stepCount++;
            }

            const registers: number[] = emulator.getRegistersRaw();

            const sramPreview: number[] = [];
            for (let i = 0; i < 10; i++) {
                sramPreview.push(emulator.getData(i));
            }

            const result: SimulationResult = {
                status: "success",
                steps: stepCount,
                registers: registers,
                sramSlice: sramPreview,
                opcodes: opcodes.map(op => "0x" + (op >>> 0).toString(16).toUpperCase().padStart(8, '0'))
            };

            console.log(JSON.stringify(result));

        } catch (error: unknown) {
            const errorMessage = error instanceof Error ? error.message : String(error);

            const errorResult: SimulationResult = {
                status: "error",
                error: errorMessage
            };
            console.log(JSON.stringify(errorResult));
            process.exit(1);
        }
    });
}

runSimulation()