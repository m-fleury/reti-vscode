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
// #region imports
const assert = __importStar(require("assert"));
const randomReti_1 = require("../util/randomReti");
const disassembler_ti_1 = require("../reti/ti/disassembler_ti");
const assembler_ti_1 = require("../reti/ti/assembler_ti");
const retiUtility_1 = require("../util/retiUtility");
//#endregion
suite('assembler Test Suite', async () => {
    test('Testing Assembly for 100 randomly generated instructions.', async () => {
        for (let i = 0; i < 100; i++) {
            let instruction = (0, randomReti_1.randomInstruction)(24);
            let code = (0, disassembler_ti_1.decodeInstruction)(instruction)[0];
            let result = (0, assembler_ti_1.assembleLine)(code.split(' '));
            let assembledCode = result[1];
            if (result[0] !== 0) {
                assert.strictEqual("Error when parsing: " + result[2], code);
            }
            if (instruction >> 27 !== 0b11000) {
                assert.strictEqual((0, retiUtility_1.hexToBin)((0, retiUtility_1.binToHex)(assembledCode)).padStart(32, '0').replace(/(.{4})/g, '$1_').slice(0, -1) + " | " + code, (0, retiUtility_1.hexToBin)((0, retiUtility_1.binToHex)(instruction)).padStart(32, '0').replace(/(.{4})/g, '$1_').slice(0, -1) + " | " + code);
            }
        }
    });
});
//# sourceMappingURL=assembler.test.js.map