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
exports.ReTIConfig = void 0;
const vscode = __importStar(require("vscode"));
class ReTIConfig {
    static get version() {
        return vscode.workspace
            .getConfiguration('reti')
            .get('version', 'Basic ReTI (TI)');
    }
    static get isOS() {
        return this.version.includes('Extended');
    }
    static get isTI() {
        return this.version.includes('Basic');
    }
    static get radix() {
        const format = vscode.workspace
            .getConfiguration('reti')
            .get('number_style', 'Decimal');
        switch (format) {
            case 'Binary': return 2;
            case 'Hexadecimal': return 16;
            default: return 10;
        }
    }
    static onDidChange(callback) {
        vscode.workspace.onDidChangeConfiguration(event => {
            if (event.affectsConfiguration('reti.version') ||
                event.affectsConfiguration('reti.number_style')) {
                callback();
            }
        });
    }
}
exports.ReTIConfig = ReTIConfig;
//# sourceMappingURL=config.js.map