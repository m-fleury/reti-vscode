"use strict";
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
exports.showQuizPanel = showQuizPanel;
const vscode = __importStar(require("vscode"));
const fs = __importStar(require("fs"));
/**
 * Creates and displays the quiz panel webview inside VS Code.
 * This function loads an HTML file, replaces necessary imports with secure URIs,
 * and sets up the webview for interaction.
 *
 * @param {vscode.ExtensionContext} context - The extension context, used for resolving paths.
 */
function showQuizPanel(context) {
    const panel = vscode.window.createWebviewPanel('reti.quiz', 'ReTI Quiz', vscode.ViewColumn.One, {
        enableScripts: true,
        localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'static/quiz_website')],
    });
    const htmlPath = vscode.Uri.joinPath(context.extensionUri, 'static/quiz_website', 'quizPanel.html');
    fs.readFile(htmlPath.fsPath, 'utf8', (err, htmlContent) => {
        if (err) {
            vscode.window.showErrorMessage('Failed to read HTML file');
            return;
        }
        // Generate secure URIs for the JavaScript and CSS import to enable them to load in the webview.
        const retiUri = panel.webview.asWebviewUri(vscode.Uri.joinPath(context.extensionUri, 'static/quiz_website', 'reti.js'));
        const cssUri = panel.webview.asWebviewUri(vscode.Uri.joinPath(context.extensionUri, 'static/quiz_website', 'quizPanelvs.css'));
        const faviconUri = panel.webview.asWebviewUri(vscode.Uri.joinPath(context.extensionUri, 'static/quiz_website', 'favicon.ico'));
        htmlContent = htmlContent
            .replace('quizPanel.css', cssUri.toString())
            .replace('favicon.ico', faviconUri.toString())
            .replace('./reti.js', retiUri.toString());
        panel.webview.html = htmlContent;
    });
}
//# sourceMappingURL=quizPanel.js.map