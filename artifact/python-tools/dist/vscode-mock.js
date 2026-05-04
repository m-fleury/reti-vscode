"use strict";
/**
 * VS Code API Mock
 * ----------------
 * This file mocks the 'vscode' module to allow running the ReTI emulator
 * in a headless Node.js environment (for automated Python testing).
 * * It redirects output to the console and forces specific configuration values.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.Range = exports.Position = exports.commands = exports.workspace = exports.window = void 0;
exports.window = {
    createOutputChannel: (name) => {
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
    showErrorMessage: (msg) => console.error("ERROR: " + msg),
    showInformationMessage: (msg) => console.log("INFO: " + msg),
    setStatusBarMessage: () => { }
};
exports.workspace = {
    getConfiguration: (section) => {
        return {
            get: (key, defaultValue) => {
                if (key === 'isOS')
                    return true;
                return defaultValue;
            },
            update: () => Promise.resolve()
        };
    },
    onDidChangeConfiguration: (callback) => {
        return { dispose: () => { } };
    }
};
exports.commands = {
    registerCommand: () => { return { dispose: () => { } }; },
    executeCommand: async () => { }
};
class Position {
    line;
    character;
    constructor(line, character) {
        this.line = line;
        this.character = character;
    }
}
exports.Position = Position;
class Range {
    start;
    end;
    constructor(start, end) {
        this.start = start;
        this.end = end;
    }
}
exports.Range = Range;
//# sourceMappingURL=vscode-mock.js.map