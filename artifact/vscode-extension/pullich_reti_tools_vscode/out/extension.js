"use strict";
/**
 * Based on code by Malte Pullich (c) 2025, licensed under the MIT License.
 * Original source available under MIT License.
 * Modifications made by Tuvia Navon (c) 2026.
 * Summary of Modifications:
 *  - Added visualized emulation command
 * 	- Added button commands for visual emulation web view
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
exports.activate = activate;
exports.deactivate = deactivate;
// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
const vscode = __importStar(require("vscode"));
const path = __importStar(require("path"));
const parser_1 = require("./util/parser");
const quizPanel_1 = require("./ui/quizPanel");
const randomReti_1 = require("./util/randomReti");
const retiUtility_1 = require("./util/retiUtility");
const disassembler_ti_1 = require("./reti/ti/disassembler_ti");
const disassembler_1 = require("./reti/disassembler");
const AsmTI = __importStar(require("./reti/ti/assembler_ti"));
const AsmOS = __importStar(require("./reti/os/assembler_os"));
const node_1 = require("vscode-languageclient/node");
const config_1 = require("./config");
const Net = __importStar(require("net"));
const crypto_1 = require("crypto");
const os_1 = require("os");
const path_1 = require("path");
const process_1 = require("process");
const retiDebugSession_1 = require("./debug/retiDebugSession");
const activateReTIDebug_1 = require("./debug/activateReTIDebug");
const assembler_1 = require("./reti/assembler");
const emulator_1 = require("./reti/emulator");
const memoryView_provider_1 = require("./ui/memoryView_provider");
// === START MODIFICATION [Tuvia Navon] ===
const dataPathsPanel_1 = require("./ui/dataPathsPanel");
const emulator_os_1 = require("./reti/os/emulator_os");
// === END MODIFICATION [Tuvia Navon] ===
const runMode = 'inline';
let languageClient = undefined;
// === START MODIFICATION [Tuvia Navon] ===
let showDetailedPhases;
let triggerNextStep;
// === END MODIFICATION [Tuvia Navon] ===
function activate(context) {
    const output = vscode.window.createOutputChannel('ReTI');
    output.appendLine('ReTI extension activated');
    output.appendLine(`Current ReTI mode: ${config_1.ReTIConfig.version}`);
    output.appendLine(`isTI: ${config_1.ReTIConfig.isTI}  isOS: ${config_1.ReTIConfig.isOS}`);
    context.subscriptions.push(output);
    const serverModule = context.asAbsolutePath(path.join('static', 'language-server', 'server.js'));
    let debugOptions = { execArgv: ['--nolazy', '--inspect=6009'] };
    let serverOptions = {
        run: { module: serverModule, transport: node_1.TransportKind.ipc },
        debug: { module: serverModule, transport: node_1.TransportKind.ipc, options: debugOptions }
    };
    let clientOptions = {
        documentSelector: [{ scheme: 'file', language: 'reti' }],
        synchronize: {
            fileEvents: vscode.workspace.createFileSystemWatcher('**/.clientrc')
        }
    };
    languageClient = new node_1.LanguageClient('ReTI', 'ReTI Language Server', serverOptions, clientOptions);
    (async () => {
        const client = new node_1.LanguageClient('ReTI', 'ReTI Language Server', serverOptions, clientOptions);
        await client.start();
        languageClient = client;
        const mode = config_1.ReTIConfig.isOS ? 'OS' : 'TI';
        client.sendNotification('reti/setMode', mode);
        config_1.ReTIConfig.onDidChange(() => {
            const newMode = config_1.ReTIConfig.isOS ? 'OS' : 'TI';
            client.sendNotification('reti/setMode', newMode);
        });
    })();
    // #region register Memory View
    const memoryViewProvider = new memoryView_provider_1.MemoryViewProvider(context.extensionUri);
    context.subscriptions.push(vscode.window.registerWebviewViewProvider(memoryView_provider_1.MemoryViewProvider.viewType, memoryViewProvider));
    // #endregion
    let emulateTokenSource = undefined;
    const EmulateCommand = vscode.commands.registerCommand('reti.emulate', async () => {
        if (emulateTokenSource) {
            vscode.window.showErrorMessage("Emulation already in progress.");
            return;
        }
        const editor = vscode.window.activeTextEditor;
        // === START MODIFICATION [Tuvia Navon] ===
        if (!editor)
            return;
        const assembled = await getAssembledCode(editor);
        if (!assembled)
            return;
        emulateTokenSource = new vscode.CancellationTokenSource();
        const outputChannel = vscode.window.createOutputChannel("ReTI Emulator");
        let emulator = (0, emulator_1.createEmulator)(assembled, [], outputChannel);
        try {
            vscode.window.showInformationMessage("Emulation started (Fast).");
            const finalState = await emulator.emulate(emulateTokenSource.token);
            outputChannel.appendLine(`Emulation finished. Final state: ${finalState}`);
            outputChannel.show();
            vscode.window.showInformationMessage("Emulation finished.");
        }
        catch (e) {
            outputChannel.appendLine(`Error: ${e}`);
            outputChannel.show();
        }
        finally {
            if (emulateTokenSource) {
                emulateTokenSource.dispose();
                emulateTokenSource = undefined;
            }
        }
    });
    // === START MODIFICATION [Tuvia Navon] ===
    const EmulateVizCommand = vscode.commands.registerCommand('reti.emulateViz', async () => {
        if (emulateTokenSource) {
            vscode.window.showErrorMessage("Emulation already in progress.");
            return;
        }
        const editor = vscode.window.activeTextEditor;
        if (!editor)
            return;
        const assembled = await getAssembledCode(editor);
        if (!assembled)
            return;
        await dataPathsPanel_1.VisualizerPanel.createOrShow(context.extensionUri);
        const panel = dataPathsPanel_1.VisualizerPanel.currentPanel;
        if (!panel) {
            vscode.window.showErrorMessage("Could not start visualizer.");
            return;
        }
        emulateTokenSource = new vscode.CancellationTokenSource();
        const outputChannel = vscode.window.createOutputChannel("ReTI Visualizer");
        let emulator = (0, emulator_1.createEmulator)(assembled, [], outputChannel);
        await vscode.commands.executeCommand('setContext', 'reti.simulationRunning', true);
        showDetailedPhases = true;
        await vscode.commands.executeCommand('setContext', 'reti.phasesActive', showDetailedPhases);
        vscode.window.setStatusBarMessage("ReTI Visualizer is ready.", 5000);
        let currentPhase = 0;
        let preStepState;
        let postStepState;
        const runStepLogic = () => {
            const mode = showDetailedPhases ? 'phase' : 'instruction';
            if (mode === 'instruction') {
                emulator.step();
                currentPhase = 0;
                if (emulator.getState) {
                    const visualizationState = emulator.getState();
                    if (visualizationState.mode === 'os') {
                        if (panel) {
                            panel.updateData({
                                ...visualizationState,
                                phase: 3,
                                showDetailedPhases: false
                            });
                        }
                    }
                }
            }
            else {
                const currentState = emulator.getState();
                // This logic applies for ReTI os, not for ReTI ti 
                // (other number of phases etc.)
                if (currentState.mode === 'os') {
                    if (currentPhase === 0) {
                        preStepState = emulator.getState();
                        emulator.step();
                        postStepState = emulator.getState();
                    }
                    if (preStepState.mode !== 'os' || postStepState.mode !== 'os') {
                        vscode.window.showErrorMessage("Visual Emulator getting ReTI states with inconsistent mode");
                        return;
                    }
                    let stateToSend = { ...preStepState };
                    // to show the correct acutal instruction as text also in phases 0-2
                    stateToSend.currentInstruction = postStepState.currentInstruction;
                    if (stateToSend.registers && preStepState && preStepState.registers) {
                        // registers update in execute P2 = global phase 5
                        if (currentPhase > 4) {
                            stateToSend = { ...postStepState };
                        }
                        // sram and UART aupdate in execute P1 = global phase 4
                        else if (currentPhase > 3) {
                            stateToSend.sram = [...postStepState.sram];
                            stateToSend.uart = [...postStepState.uart];
                        }
                        // Instruction-register already updates at fetch phase P2 = global phase 1
                        if (currentPhase > 0 && currentPhase < 5) {
                            stateToSend.registers[emulator_os_1.osRegisterCode.I] = postStepState.registers[emulator_os_1.osRegisterCode.I];
                        }
                    }
                    if (stateToSend) {
                        if (panel) {
                            panel.updateData({
                                ...stateToSend,
                                phase: currentPhase,
                                showDetailedPhases: true
                            });
                        }
                    }
                    currentPhase = (currentPhase + 1) % 7;
                }
            }
        };
        triggerNextStep = runStepLogic;
        // Initialization (works only for ReTI os by now)
        panel.setOnWebviewReady(() => {
            preStepState = emulator.getState();
            emulator.step();
            postStepState = emulator.getState();
            if (preStepState.mode === 'os' && postStepState.mode === 'os') {
                let stateToSend = { ...postStepState };
                stateToSend.registers[0] = preStepState.registers[0];
                if (stateToSend) {
                    panel.updateData({
                        ...stateToSend,
                        phase: 0,
                        showDetailedPhases: showDetailedPhases
                    });
                }
                currentPhase++;
            }
        });
        panel.onDidDispose(() => {
            if (emulateTokenSource) {
                emulateTokenSource.cancel();
                emulateTokenSource.dispose();
                emulateTokenSource = undefined;
            }
            vscode.commands.executeCommand('setContext', 'reti.simulationRunning', false);
            triggerNextStep = undefined;
            outputChannel.appendLine("Visualizer Panel closed. Emulation stopped.");
            outputChannel.dispose();
        });
    });
    const ShowPhasesCommand = vscode.commands.registerCommand('reti.emulateViz.showPhases', async () => {
        showDetailedPhases = true;
        await vscode.commands.executeCommand('setContext', 'reti.phasesActive', true);
        vscode.window.setStatusBarMessage(`ReTI: Detailed Phases ON`, 2000);
    });
    const HidePhasesCommand = vscode.commands.registerCommand('reti.emulateViz.hidePhases', async () => {
        showDetailedPhases = false;
        await vscode.commands.executeCommand('setContext', 'reti.phasesActive', false);
        vscode.window.setStatusBarMessage(`ReTI: Detailed Phases OFF`, 2000);
    });
    const VisualEmulateNextStepCommand = vscode.commands.registerCommand('reti.emulateViz.nextStep', () => {
        if (triggerNextStep) {
            triggerNextStep();
        }
    });
    const StopEmulationCommand = vscode.commands.registerCommand('reti.stopEmulation', () => {
        if (emulateTokenSource) {
            emulateTokenSource.cancel();
            emulateTokenSource.dispose();
            emulateTokenSource = undefined;
        }
        else {
            vscode.window.showInformationMessage("No emulation to stop.");
        }
        vscode.commands.executeCommand('setContext', 'reti.simulationRunning', false);
    });
    // === END MODIFICATION [Tuvia Navon] ===
    const QuizCommand = vscode.commands.registerCommand('reti.quiz', () => {
        (0, quizPanel_1.showQuizPanel)(context);
    });
    const RandomCommand = vscode.commands.registerCommand('reti.generate', async () => {
        const val = await vscode.window.showInputBox({ prompt: "Enter desired length of random code (Max 4096). If left empty, a random length will be chosen." });
        const iSize = await vscode.window.showInputBox({ prompt: "Enter desired bitsize of the immediate value (Max 24). If left empty, the max size (24) will be chosen." });
        let iSizeVal = parseInt(iSize || "24");
        if (iSizeVal < 0) {
            iSizeVal = 0;
        }
        if (iSizeVal > 24) {
            iSizeVal = 24;
        }
        if (isNaN(iSizeVal)) {
            iSizeVal = 24; // Default to 24 bits if not specified
        }
        let code = [];
        if (val === undefined) {
            return;
        }
        else if (val === "") {
            code = (0, randomReti_1.randomReti)(null, iSizeVal);
        }
        else {
            let value = parseInt(val);
            if (value < 0) {
                value = 0;
            }
            if (value > 4096) {
                value = 4096;
            }
            vscode.window.showInformationMessage(`Generating ${value} random instructions...`);
            for (let i = 0; i < value; i++) {
                code.push((0, randomReti_1.randomInstruction)(iSizeVal));
            }
        }
        let content = "";
        let maxInstructionLength = 0;
        let maxHexLength = 0;
        let maxBinLength = 0;
        vscode.window.showInformationMessage(`Formatting step 1/2...`);
        // Determining the maximum length of each part of each line to make the output well formatted
        for (let i = 0; i < code.length; i++) {
            const instruction = (0, disassembler_ti_1.decodeInstruction)(code[i])[0];
            const hex = (0, retiUtility_1.binToHex)(code[i]);
            const bin = (0, retiUtility_1.hexToBin)(hex).padStart(32, '0').replace(/(.{4})/g, '$1 ');
            maxInstructionLength = Math.max(maxInstructionLength, instruction.length);
            maxHexLength = Math.max(maxHexLength, hex.length);
            maxBinLength = Math.max(maxBinLength, bin.length);
        }
        vscode.window.showInformationMessage(`Formatting step 2/2...`);
        for (let i = 0; i < code.length; i++) {
            const instruction = (0, disassembler_ti_1.decodeInstruction)(code[i])[0];
            const hex = (0, retiUtility_1.binToHex)(code[i]);
            const bin = (0, retiUtility_1.hexToBin)(hex).padStart(32, '0').replace(/(.{4})/g, '$1 ');
            const paddedInstruction = instruction.padEnd(maxInstructionLength, ' ');
            const paddedHex = hex.padStart(maxHexLength, ' ');
            const paddedBin = bin.padStart(maxBinLength, ' ');
            content += `${paddedInstruction} ; ${paddedHex} | ${paddedBin} \n`;
        }
        const tempFile = await vscode.workspace.openTextDocument({ content: content, language: 'reti' });
        // Show the document in a new editor window
        await vscode.window.showTextDocument(tempFile);
    });
    const AssembleCommand = vscode.commands.registerCommand('reti.assemble', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            return;
        }
        const document = editor.document;
        if (document.languageId !== 'reti') {
            vscode.window.showErrorMessage("Unsupported file type. Please use .reti files.");
            return;
        }
        const code = (0, parser_1.parseDotReti)(document);
        const assembler = config_1.ReTIConfig.isOS ? AsmOS : AsmTI;
        const mode = config_1.ReTIConfig.isOS ? "Extended ReTI (OS)" : "Basic ReTI (TI)";
        vscode.window.showInformationMessage(`Assembling using ${mode} assembler`);
        const assembled = await assembler.assembleFile(code);
        const formatted = assembled
            .map(([instruction]) => `${(0, retiUtility_1.binToHex)(instruction)}`)
            .join('\n');
        const tempFile = await vscode.workspace.openTextDocument({
            content: formatted,
            language: 'retias'
        });
        await vscode.window.showTextDocument(tempFile);
    });
    const DisassembleCommand = vscode.commands.registerCommand('reti.disassemble', async () => {
        const editor = vscode.window.activeTextEditor;
        if (editor) {
            const document = editor.document;
            if (document.languageId !== 'retias') {
                vscode.window.showErrorMessage("Unsupported file type. Please use .retias files.");
                return;
            }
            const instructions = (0, parser_1.parseDotRetiAs)(document);
            let content = "; " + config_1.ReTIConfig.version + " \n";
            let maxInstructionLength = 0;
            let code = [];
            // Extra step needed for formatting. Determines the maximum length of any instruction.
            for (let i = 0; i < instructions.length; i++) {
                const instruction = (0, disassembler_1.disassembleWord)(instructions[i]).instruction;
                maxInstructionLength = Math.max(maxInstructionLength, instruction.length);
                code.push(instruction);
            }
            for (let i = 0; i < code.length; i++) {
                const command = code[i];
                const paddedCommand = command.padEnd(maxInstructionLength, ' ');
                content += `${paddedCommand} ; ${(0, retiUtility_1.binToHex)(instructions[i])} \n`;
            }
            const tempFile = await vscode.workspace.openTextDocument({ content: content, language: 'reti' });
            await vscode.window.showTextDocument(tempFile);
        }
    });
    context.subscriptions.push(EmulateCommand, EmulateVizCommand, QuizCommand, RandomCommand, AssembleCommand, StopEmulationCommand, DisassembleCommand, ShowPhasesCommand, HidePhasesCommand, VisualEmulateNextStepCommand); // MODIFICATION [Tuvia Navon]
    switch (runMode) {
        case 'server':
            // run the debug adapter as a server inside the extension and communicate via a socket
            (0, activateReTIDebug_1.activateReTIDebug)(context, new ReTIDebugAdapterServerDescriptorFactory());
            break;
        case 'namedPipeServer':
            // run the debug adapter as a server inside the extension and communicate via a named pipe (Windows) or UNIX domain socket (non-Windows)
            (0, activateReTIDebug_1.activateReTIDebug)(context, new ReTIDebugAdapterNamedPipeServerDescriptorFactory());
            break;
        case 'external':
        default:
            // run the debug adapter as a separate process
            (0, activateReTIDebug_1.activateReTIDebug)(context, new DebugAdapterExecutableFactory());
            break;
        case 'inline':
            // run the debug adapter inside the extension and directly talk to it
            (0, activateReTIDebug_1.activateReTIDebug)(context);
            break;
    }
}
class DebugAdapterExecutableFactory {
    // The following use of a DebugAdapter factory shows how to control what debug adapter executable is used.
    // Since the code implements the default behavior, it is absolutely not neccessary and we show it here only for educational purpose.
    createDebugAdapterDescriptor(_session, executable) {
        // param "executable" contains the executable optionally specified in the package.json (if any)
        // use the executable specified in the package.json if it exists or determine it based on some other information (e.g. the session)
        if (!executable) {
            const command = "absolute path to my DA executable";
            const args = [
                "some args",
                "another arg"
            ];
            const options = {
                cwd: "working directory for executable",
                env: { "envVariable": "some value" }
            };
            executable = new vscode.DebugAdapterExecutable(command, args, options);
        }
        // make VS Code launch the DA executable
        return executable;
    }
}
class ReTIDebugAdapterServerDescriptorFactory {
    server;
    createDebugAdapterDescriptor(session, executable) {
        if (!this.server) {
            // start listening on a random port
            this.server = Net.createServer(socket => {
                const session = new retiDebugSession_1.ReTIDebugSession(activateReTIDebug_1.workspaceFileAccessor);
                session.setRunAsServer(true);
                session.start(socket, socket);
            }).listen(0);
        }
        // make VS Code connect to debug server
        return new vscode.DebugAdapterServer(this.server.address().port);
    }
    dispose() {
        if (this.server) {
            this.server.close();
        }
    }
}
class ReTIDebugAdapterNamedPipeServerDescriptorFactory {
    server;
    createDebugAdapterDescriptor(session, executable) {
        if (!this.server) {
            // start listening on a random named pipe path
            const pipeName = (0, crypto_1.randomBytes)(10).toString('utf8');
            const pipePath = process_1.platform === "win32" ? (0, path_1.join)('\\\\.\\pipe\\', pipeName) : (0, path_1.join)((0, os_1.tmpdir)(), pipeName);
            this.server = Net.createServer(socket => {
                const session = new retiDebugSession_1.ReTIDebugSession(activateReTIDebug_1.workspaceFileAccessor);
                session.setRunAsServer(true);
                session.start(socket, socket);
            }).listen(pipePath);
        }
        // make VS Code connect to debug server
        return new vscode.DebugAdapterNamedPipeServer(this.server.address());
    }
    dispose() {
        if (this.server) {
            this.server.close();
        }
    }
}
// This method is called when your extension is deactivated
function deactivate() {
    // Deactivate the language client
    if (!languageClient) {
        return undefined;
    }
    return languageClient.stop();
    // TODO: Add disposing of debugger
}
// === START MODIFICATION [Tuvia Navon] ===
async function getAssembledCode(editor) {
    let code = [];
    let assembled = [];
    if (editor.document.languageId === 'reti') {
        code = (0, parser_1.parseDotReti)(editor.document);
        if (code.length === 0) {
            vscode.window.showErrorMessage("No code to emulate.");
            return null;
        }
        for (let line of code) {
            const [errcode, instruction, message] = (0, assembler_1.assembleLine)(line);
            if (errcode !== 0) {
                vscode.window.showErrorMessage(`Error when assembling: ${instruction} | ${message}`);
                return null;
            }
            assembled.push(instruction);
        }
    }
    else if (editor.document.languageId === 'retias') {
        assembled = (0, parser_1.parseDotRetiAs)(editor.document);
    }
    else {
        vscode.window.showErrorMessage("Unsupported file type. Please use .reti or .retias files.");
        return null;
    }
    return assembled;
}
// === END MODIFICATION [Tuvia Navon] ===
//# sourceMappingURL=extension.js.map