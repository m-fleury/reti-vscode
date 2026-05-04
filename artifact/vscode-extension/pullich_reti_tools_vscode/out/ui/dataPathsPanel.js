"use strict";
/**
 * Tuvia Navon (c) 2026.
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
exports.VisualizerPanel = void 0;
const vscode = __importStar(require("vscode"));
const fs = __importStar(require("fs"));
class VisualizerPanel {
    static currentPanel;
    static viewType = 'retiVisualizer';
    _panel;
    _disposables = [];
    _extensionUri;
    _onWebviewReadyCallback;
    _isReady = false;
    setOnWebviewReady(callback) {
        this._onWebviewReadyCallback = callback;
        if (this._isReady) {
            console.log("[VisualizerPanel] Webview was already ready. Triggering callback now.");
            this._onWebviewReadyCallback();
            this._onWebviewReadyCallback = undefined;
        }
    }
    postMessageToWebview(message) {
        if (this._panel && this._panel.webview) {
            this._panel.webview.postMessage(message);
        }
    }
    static async createOrShow(extensionUri) {
        if (VisualizerPanel.currentPanel) {
            VisualizerPanel.currentPanel._panel.reveal();
            return;
        }
        const waitForGroupChange = new Promise((resolve) => {
            const disposable = vscode.window.tabGroups.onDidChangeTabGroups(() => {
                if (vscode.window.tabGroups.all.length > 1) {
                    disposable.dispose();
                    resolve();
                }
            });
            setTimeout(() => {
                disposable.dispose();
                resolve();
            }, 1000);
        });
        const panel = vscode.window.createWebviewPanel(VisualizerPanel.viewType, 'ReTI Visualizer', vscode.ViewColumn.Beside, {
            enableScripts: true,
            localResourceRoots: [vscode.Uri.joinPath(extensionUri, 'static')],
            retainContextWhenHidden: true
        });
        VisualizerPanel.currentPanel = new VisualizerPanel(panel, extensionUri);
        if (vscode.window.tabGroups.all.length < 2) {
            await waitForGroupChange;
        }
        try {
            await vscode.commands.executeCommand('workbench.action.toggleEditorGroupLayout');
            await vscode.commands.executeCommand('workbench.action.moveActiveEditorGroupUp');
        }
        catch (e) {
            console.error("Layout switch failed:", e);
        }
    }
    constructor(panel, extensionUri) {
        this._panel = panel;
        this._extensionUri = extensionUri;
        this._panel.webview.html = this._getHtmlForWebview(this._panel.webview);
        this._panel.onDidDispose(() => this.dispose(), null, this._disposables);
        this._panel.webview.onDidReceiveMessage(message => {
            if (message.command === 'ready') {
                console.log("[VisualizerPanel] Received 'ready' from Webview.");
                this._isReady = true;
                if (this._onWebviewReadyCallback) {
                    console.log("[VisualizerPanel] Callback exists. Triggering now.");
                    this._onWebviewReadyCallback();
                    this._onWebviewReadyCallback = undefined;
                }
                if (vscode.debug.activeDebugSession && vscode.debug.activeDebugSession.type === 'reti') {
                    vscode.debug.activeDebugSession.customRequest('requestVisualize');
                }
            }
        }, null, this._disposables);
    }
    onDidReceiveMessage(listener, thisArgs, disposables) {
        return this._panel.webview.onDidReceiveMessage(listener, thisArgs, disposables);
    }
    onDidDispose(listener, thisArgs, disposables) {
        this._panel.onDidDispose(listener, thisArgs, disposables);
    }
    updateData(data) {
        if (data.mode === 'os') {
            console.log("Sende an Webview. Hat SRAM?", data.sram ? "Ja" : "NEIN (Doppelt verpackt?)", "Keys:", Object.keys(data));
        }
        this.postMessageToWebview({ command: 'update', payload: data });
    }
    dispose() {
        VisualizerPanel.currentPanel = undefined;
        this._panel.dispose();
        while (this._disposables.length) {
            const x = this._disposables.pop();
            if (x) {
                x.dispose();
            }
        }
    }
    _getHtmlForWebview(webview) {
        const konvaUri = webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'static', 'lib', 'konva.min.js'));
        const giehlCanvasUri = webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'static', 'datapaths', 'canvas.js'));
        const htmlPath = vscode.Uri.joinPath(this._extensionUri, 'static', 'datapaths', 'webview.html');
        let html = fs.readFileSync(htmlPath.fsPath, 'utf8');
        html = html.replace(/{{cspSource}}/g, webview.cspSource);
        html = html.replace(/{{konvaUri}}/g, konvaUri.toString());
        html = html.replace(/{{giehlCanvasUri}}/g, giehlCanvasUri.toString());
        return html;
    }
}
exports.VisualizerPanel = VisualizerPanel;
//# sourceMappingURL=dataPathsPanel.js.map