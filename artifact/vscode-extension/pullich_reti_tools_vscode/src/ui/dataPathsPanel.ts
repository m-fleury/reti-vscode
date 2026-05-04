/**
 * Tuvia Navon (c) 2026.
 */

import * as vscode from 'vscode';
import * as fs from 'fs';
import { IBaseVisualizationState, IWebviewMessage, ReTI_os_VisualizationState, ReTIVizualisationState } from '../reti/ReTIInterfaces';

export class VisualizerPanel {
    public static currentPanel: VisualizerPanel | undefined;
    public static readonly viewType = 'retiVisualizer';

    private readonly _panel: vscode.WebviewPanel;
    private _disposables: vscode.Disposable[] = [];

    private readonly _extensionUri: vscode.Uri;

    private _onWebviewReadyCallback: (() => void) | undefined;
    private _isReady: boolean = false;

    public setOnWebviewReady(callback: () => void) {
        this._onWebviewReadyCallback = callback;
        if (this._isReady) {
            console.log("[VisualizerPanel] Webview was already ready. Triggering callback now.");
            this._onWebviewReadyCallback();
            this._onWebviewReadyCallback = undefined;
        }
    }

    public postMessageToWebview(message: IWebviewMessage) {
        if (this._panel && this._panel.webview) {
            this._panel.webview.postMessage(message);
        }
    }


    public static async createOrShow(extensionUri: vscode.Uri) {

        if (VisualizerPanel.currentPanel) {
            VisualizerPanel.currentPanel._panel.reveal();
            return;
        }

        const waitForGroupChange = new Promise<void>((resolve) => {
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

        const panel = vscode.window.createWebviewPanel(
            VisualizerPanel.viewType,
            'ReTI Visualizer',
            vscode.ViewColumn.Beside,
            {
                enableScripts: true,
                localResourceRoots: [vscode.Uri.joinPath(extensionUri, 'static')],
                retainContextWhenHidden: true
            }
        );

        VisualizerPanel.currentPanel = new VisualizerPanel(panel, extensionUri);

        if (vscode.window.tabGroups.all.length < 2) {
            await waitForGroupChange;
        }

        try {
            await vscode.commands.executeCommand('workbench.action.toggleEditorGroupLayout');
            await vscode.commands.executeCommand('workbench.action.moveActiveEditorGroupUp');

        } catch (e) {
            console.error("Layout switch failed:", e);
        }
    }

    private constructor(panel: vscode.WebviewPanel, extensionUri: vscode.Uri) {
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

    public onDidReceiveMessage(listener: (e: any) => any, thisArgs?: any, disposables?: vscode.Disposable[]) {
        return this._panel.webview.onDidReceiveMessage(listener, thisArgs, disposables);
    }

    public onDidDispose(listener: () => void, thisArgs?: any, disposables?: vscode.Disposable[]) {
        this._panel.onDidDispose(listener, thisArgs, disposables);
    }

    public updateData(data: ReTIVizualisationState) {
        if (data.mode === 'os')
        {console.log("Sende an Webview. Hat SRAM?", data.sram ? "Ja" : "NEIN (Doppelt verpackt?)", "Keys:", Object.keys(data));}
        this.postMessageToWebview({ command: 'update', payload: data });
    }


    public dispose() {
        VisualizerPanel.currentPanel = undefined;
        this._panel.dispose();
        while (this._disposables.length) {
            const x = this._disposables.pop();
            if (x) { x.dispose(); }
        }
    }

    private _getHtmlForWebview(webview: vscode.Webview) {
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