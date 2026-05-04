/**
 * VS Code API Mock
 * ----------------
 * This file mocks the 'vscode' module to allow running the ReTI emulator
 * in a headless Node.js environment (for automated Python testing).
 * * It redirects output to the console and forces specific configuration values.
 */


export interface OutputChannel {
    appendLine(value: string): void;
    append(value: string): void;
    show(preserveFocus?: boolean): void;
    dispose(): void;
    replace(value: string): void;
    clear(): void;
    hide(): void;
}

export interface CancellationToken {
    isCancellationRequested: boolean;
    onCancellationRequested: any;
}

export interface TextDocument {
    getText(): string;
    lineCount: number;
}

export const window = {
    createOutputChannel: (name: string): OutputChannel => {
        return {
            appendLine: (val) => console.log(`Mock-Output: ${name} ${val}`),
            append: (val) => process.stdout.write(val),
            show: () => { },
            dispose: () => { },
            replace: () => { },
            clear: () => { },
            hide: () => { }
        };
    },
    showErrorMessage: (msg: string) => console.error("ERROR: " + msg),
    showInformationMessage: (msg: string) => console.log("INFO: " + msg),
    setStatusBarMessage: () => { }
};

export interface ConfigurationChangeEvent {
    affectsConfiguration(section: string): boolean;
}

export const workspace = {
    getConfiguration: (section: string) => {
        return {
            get: <T>(key: string, defaultValue?: T): T => {
                if (key === 'isOS') return true as unknown as T;
                return defaultValue as T;
            },
            update: () => Promise.resolve()
        };
    },
    onDidChangeConfiguration: (callback: (e: ConfigurationChangeEvent) => any) => {
        return { dispose: () => { } };
    }
};

export const commands = {
    registerCommand: () => { return { dispose: () => { } } },
    executeCommand: async () => { }
};

export class Position {
    constructor(public line: number, public character: number) { }
}
export class Range {
    constructor(public start: Position, public end: Position) { }
}