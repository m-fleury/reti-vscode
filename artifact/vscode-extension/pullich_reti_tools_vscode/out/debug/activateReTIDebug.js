/**
 * Based on code from vscode-mock-debug by Microsoft Corporation,
 * Modified by Malte Pullich (c) 2025.
 * Modified by Tuvia Navon (c) 2026.
 * * Summary of Changes:
 * - added functions for data exchange with visualizer panel
 */
'use strict';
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
exports.workspaceFileAccessor = void 0;
exports.activateReTIDebug = activateReTIDebug;
const vscode = __importStar(require("vscode"));
const retiDebugSession_1 = require("./retiDebugSession");
// === START MODIFICATION [Tuvia Navon ]===
const dataPathsPanel_1 = require("../ui/dataPathsPanel");
// === END MODIFICATION [Tuvia Navon ]===
function activateReTIDebug(context, factory) {
    context.subscriptions.push(vscode.commands.registerCommand('reti.debug.runEditorContents', (resource) => {
        let targetResource = resource;
        if (!targetResource && vscode.window.activeTextEditor) {
            targetResource = vscode.window.activeTextEditor.document.uri;
        }
        if (targetResource) {
            vscode.debug.startDebugging(undefined, {
                type: 'reti',
                name: 'Run File',
                request: 'launch',
                program: targetResource.fsPath,
            }, { noDebug: true });
        }
    }), vscode.commands.registerCommand('reti.debug.debugEditorContents', (resource) => {
        let targetResource = resource;
        if (!targetResource && vscode.window.activeTextEditor) {
            targetResource = vscode.window.activeTextEditor.document.uri;
        }
        if (targetResource) {
            vscode.debug.startDebugging(undefined, {
                type: 'reti',
                name: 'Debug File',
                request: 'launch',
                program: targetResource.fsPath,
                stopOnEntry: true
            });
        }
    }), vscode.commands.registerCommand('reti.debug.toggleFormatting', (variable) => {
        const ds = vscode.debug.activeDebugSession;
        if (ds) {
            ds.customRequest('toggleFormatting');
        }
    }));
    context.subscriptions.push(vscode.commands.registerCommand('reti.debug.getProgramName', config => {
        return vscode.window.showInputBox({
            placeHolder: "Please enter the name of a reti file in the workspace folder",
            value: "test.reti"
        });
    }));
    const provider = new ReTIConfigurationProvider();
    context.subscriptions.push(vscode.debug.registerDebugConfigurationProvider('reti', provider));
    context.subscriptions.push(vscode.debug.registerDebugConfigurationProvider('reti', {
        provideDebugConfigurations(folder) {
            return [
                {
                    name: "Dynamic Launch",
                    request: "launch",
                    type: "reti",
                    program: "${file}"
                },
                {
                    name: "Another Dynamic Launch",
                    request: "launch",
                    type: "reti",
                    program: "${file}"
                },
                {
                    name: "ReTI Launch",
                    request: "launch",
                    type: "reti",
                    program: "${file}"
                }
            ];
        }
    }, vscode.DebugConfigurationProviderTriggerKind.Dynamic));
    if (!factory) {
        factory = new InlineDebugAdapterFactory();
    }
    context.subscriptions.push(vscode.debug.registerDebugAdapterDescriptorFactory('reti', factory));
    if ('dispose' in factory && typeof factory.dispose === 'function') {
        context.subscriptions.push(factory);
    }
    // override VS Code's default implementation of the debug hover
    // here we match only Mock "variables", that are words starting with an '$'
    context.subscriptions.push(vscode.languages.registerEvaluatableExpressionProvider('reti', {
        provideEvaluatableExpression(document, position) {
            const VARIABLE_REGEXP = /\$[a-z][a-z0-9]*/ig;
            const line = document.lineAt(position.line).text;
            let m;
            while (m = VARIABLE_REGEXP.exec(line)) {
                const varRange = new vscode.Range(position.line, m.index, position.line, m.index + m[0].length);
                if (varRange.contains(position)) {
                    return new vscode.EvaluatableExpression(varRange);
                }
            }
            return undefined;
        }
    }));
    // override VS Code's default implementation of the "inline values" feature"
    context.subscriptions.push(vscode.languages.registerInlineValuesProvider('reti', {
        provideInlineValues(document, viewport, context) {
            const allValues = [];
            for (let l = viewport.start.line; l <= context.stoppedLocation.end.line; l++) {
                const line = document.lineAt(l);
                var regExp = /\$([a-z][a-z0-9]*)/ig; // variables are words starting with '$'
                do {
                    var m = regExp.exec(line.text);
                    if (m) {
                        const varName = m[1];
                        const varRange = new vscode.Range(l, m.index, l, m.index + varName.length);
                        // some literal text
                        //allValues.push(new vscode.InlineValueText(varRange, `${varName}: ${viewport.start.line}`));
                        // value found via variable lookup
                        allValues.push(new vscode.InlineValueVariableLookup(varRange, varName, false));
                        // value determined via expression evaluation
                        //allValues.push(new vscode.InlineValueEvaluatableExpression(varRange, varName));
                    }
                } while (m);
            }
            return allValues;
        }
    }));
    // === START MODIFICATION [Tuvia Navon ]===
    context.subscriptions.push(vscode.commands.registerCommand('reti.showDataPathsVisualizer', async () => {
        if (!vscode.debug.activeDebugSession || vscode.debug.activeDebugSession.type !== 'reti') {
            vscode.window.showErrorMessage("Visualization can only be manually triggered during an active ReTI debug session.");
            return;
        }
        await dataPathsPanel_1.VisualizerPanel.createOrShow(context.extensionUri);
    }));
    function ensureArray(maybeArray) {
        if (maybeArray && typeof maybeArray === 'object' && !Array.isArray(maybeArray)) {
            return Array.from(Object.values(maybeArray));
        }
        return maybeArray;
    }
    context.subscriptions.push(vscode.debug.onDidReceiveDebugSessionCustomEvent(e => {
        console.log(`[ReTI Debug] Custom Event received: ${e.event}`);
        if (e.event === 'visualize') {
            try {
                if (!e.body) {
                    console.error("[ReTI Debug] Event body is undefined/null!");
                    return;
                }
                console.log("[ReTI Debug] Body keys:", Object.keys(e.body));
                if (!dataPathsPanel_1.VisualizerPanel) {
                    console.error("[ReTI Debug] CRITICAL: VisualizerPanel class is undefined! Check imports.");
                    return;
                }
                if (dataPathsPanel_1.VisualizerPanel.currentPanel) {
                    console.log("[ReTI Debug] Panel active. Cleaning state...");
                    const visualizatonState = e.body;
                    if (visualizatonState.mode === 'os') {
                        visualizatonState.registers = ensureArray(visualizatonState.registers);
                        visualizatonState.sram = ensureArray(visualizatonState.sram);
                        visualizatonState.uart = ensureArray(visualizatonState.uart);
                        visualizatonState.eprom = ensureArray(visualizatonState.eprom);
                        console.log("[ReTI Debug] Sending update to Webview...");
                        dataPathsPanel_1.VisualizerPanel.currentPanel.updateData({
                            ...visualizatonState,
                            phase: 3,
                            showDetailedPhases: false
                        });
                        console.log("[ReTI Debug] Update sent.");
                    }
                }
                else {
                    console.warn("[ReTI Debug] No active VisualizerPanel found. Skipping update.");
                }
            }
            catch (error) {
                console.error("[ReTI Debug] CRASH inside visualize handler:", error);
            }
        }
    }));
}
// === END MODIFICATION [Tuvia Navon ]===
class ReTIConfigurationProvider {
    /**
     * Massage a debug configuration just before a debug session is being launched,
     * e.g. add all missing attributes to the debug configuration.
     */
    resolveDebugConfiguration(folder, config, token) {
        // if launch.json is missing or empty
        if (!config.type && !config.request && !config.name) {
            const editor = vscode.window.activeTextEditor;
            if (editor && editor.document.languageId === 'reti') {
                config.type = 'reti';
                config.name = 'Launch';
                config.request = 'launch';
                config.program = '${file}';
                config.stopOnEntry = true;
            }
        }
        if (!config.program) {
            return vscode.window.showInformationMessage("Cannot find a program to debug").then(_ => {
                return undefined; // abort launch
            });
        }
        return config;
    }
}
exports.workspaceFileAccessor = {
    isWindows: typeof process !== 'undefined' && process.platform === 'win32',
    async readFile(path) {
        let uri;
        try {
            uri = pathToUri(path);
        }
        catch (e) {
            return new TextEncoder().encode(`cannot read '${path}'`);
        }
        return await vscode.workspace.fs.readFile(uri);
    },
    async writeFile(path, contents) {
        await vscode.workspace.fs.writeFile(pathToUri(path), contents);
    }
};
function pathToUri(path) {
    try {
        return vscode.Uri.file(path);
    }
    catch (e) {
        return vscode.Uri.parse(path);
    }
}
class InlineDebugAdapterFactory {
    createDebugAdapterDescriptor(_session) {
        return new vscode.DebugAdapterInlineImplementation(new retiDebugSession_1.ReTIDebugSession(exports.workspaceFileAccessor));
    }
}
//# sourceMappingURL=activateReTIDebug.js.map