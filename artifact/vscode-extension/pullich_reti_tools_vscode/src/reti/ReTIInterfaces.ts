/**
 * Based on code by Malte Pullich (c) 2025.
 * Extended for Hardware Visualization by Tuvia Navon (c) 2026.
 * Summary of Changes:
 * 	- Added interfaces for visualizazion panel.
 */


export interface IReTIPort {
    getRegister(index: number): number;
    setRegister(index: number, value: number): void;

    getMem(addr: number): number;
    setMem(addr: number, value: number): void;

    getCode(addr: number): number;
    codeSize(): number;

    getPC(): number;
    setPC(v: number): void;
}

export interface IReTIArchitecture {
    readonly register_names: string[];

    step(_cpu: IReTIPort, _instruction: number): number;

    assemble?(tokens: string[]): [err: number, word: number, msg: string];
    disassemble?(word: number): string;
}

export interface IDisassemblerResult {
  instruction: string;
  explanation: [string, number, string][];
}

export interface ReTI_ti_State_Old {
    registers: number[];
    data: Map<number, number>;
    endCondition: string;
}

// === START MODIFICATION [Tuvia Navon] ===
export interface IBaseState {
    mode: 'os' | 'ti';
    registers: number[];
    currentInstruction: number;
}

export interface IBaseVisualizationState extends IBaseState {
    phase: number;
    showDetailedPhases: boolean;
}

export interface ReTI_os_State extends IBaseState {
    mode: 'os';
    sram: (number | null)[];
    eprom: (number | null)[];
    uart: number[];
    bds: number;
}

export interface ReTI_ti_State extends IBaseState {
    mode: 'ti';
    memory: number[];
}

export interface ReTI_os_VisualizationState extends IBaseVisualizationState {
    mode: 'os';
    sram: (number | null)[];
    eprom: (number | null)[];
    uart: number[];
    bds: number;
}

export interface ReTI_ti_VisualizationState extends IBaseVisualizationState {
    mode: 'ti';
    memory: number[];
}

export type ReTIState = ReTI_os_State | ReTI_ti_State;
export type ReTIVizualisationState = ReTI_ti_VisualizationState | ReTI_os_VisualizationState;

export interface IWebviewMessage {
    command: 'update' | 'init' | 'ready';
    payload?: ReTIState;
}
// === END MODIFICATION [Tuvia Navon] ===