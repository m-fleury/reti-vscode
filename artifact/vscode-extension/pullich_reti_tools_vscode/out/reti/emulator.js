"use strict";
/**
 * Based on code by Malte Pullich (c) 2025, licensed under the MIT License.
 * Original source available under MIT License.
 * Modified by Tuvia Navon (c) 2026.
 * Summary of Changes:
 *  - Added one function for data exchange with visualizatio panel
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
exports.createEmulator = createEmulator;
const config_1 = require("../config");
const EmTI = __importStar(require("./ti/emulator_ti"));
const EmOS = __importStar(require("./os/emulator_os"));
function createEmulator(code, isrs, outPutChannel) {
    try {
        if (config_1.ReTIConfig.isOS) {
            return new EmOS.EmulatorOS(code, isrs, outPutChannel);
        }
        else {
            return new EmTI.Emulator(code, isrs, outPutChannel);
        }
    }
    catch (err) {
        console.error("Emulator creation failed.", err);
        throw err;
    }
}
//# sourceMappingURL=emulator.js.map