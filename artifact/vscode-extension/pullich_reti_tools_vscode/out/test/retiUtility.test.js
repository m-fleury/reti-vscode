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
const assert = __importStar(require("assert"));
const vscode = __importStar(require("vscode"));
const retiUtility_1 = require("../util/retiUtility");
suite('retiUtility Test Suite', async () => {
    vscode.window.showInformationMessage('Start all ReTIStructure tests.');
    test('Test generateBitMask()', async () => {
        for (let i = 0; i < 31; i++) {
            let expectedData = (2 ** i);
            assert.strictEqual((0, retiUtility_1.generateBitMask)(i), expectedData - 1);
        }
    });
    test('Test binToHex()', async () => {
        let hex = (0, retiUtility_1.binToHex)(0b0111_0011_0000_0000_0000_0000_0000_0001);
        assert.strictEqual(hex, '73000001');
        hex = (0, retiUtility_1.binToHex)("0111 0011 0000 0000 0000 0000 0000 0001");
        assert.strictEqual(hex, '73000001');
        hex = (0, retiUtility_1.binToHex)(0b1100_0000_0000_0000_0000_0000_0000_0000);
        assert.strictEqual(hex, 'c0000000');
        hex = (0, retiUtility_1.binToHex)("1100 0000 0000 0000 0000 0000 0000 0000");
        assert.strictEqual(hex, 'c0000000');
        hex = (0, retiUtility_1.binToHex)(0b0000_0000_0000_0000_0000_0000_0000_0000);
        assert.strictEqual(hex, '00000000');
        hex = (0, retiUtility_1.binToHex)("0000 0000 0000 0000 0000 0000 0000 0000");
        assert.strictEqual(hex, '00000000');
        hex = (0, retiUtility_1.binToHex)(0b1111_1111_1111_1111_1111_1111_1111_1111);
        assert.strictEqual(hex, 'ffffffff');
        hex = (0, retiUtility_1.binToHex)("1111 1111 1111 1111 1111 1111 1111 1111");
        assert.strictEqual(hex, 'ffffffff');
        hex = (0, retiUtility_1.binToHex)(0b0000_1111_0000_0000_0000_0000_0000_0001);
        assert.strictEqual(hex, '0f000001');
        hex = (0, retiUtility_1.binToHex)("0000 1111 0000 0000 0000 0000 0000 0001");
        assert.strictEqual(hex, '0f000001');
        hex = (0, retiUtility_1.binToHex)(0b1000_0000_0000_0000_0000_0000_0000_0011);
        assert.strictEqual(hex, '80000003');
        hex = (0, retiUtility_1.binToHex)("1000 0000 0000 0000 0000 0000 0000 0011");
        assert.strictEqual(hex, '80000003');
    });
    test("Testing hexToBin()", async () => {
        for (let i = 0; i < 32; i++) {
            let number = 2 ** i;
            let hex = (0, retiUtility_1.binToHex)(number);
            let bin = (0, retiUtility_1.hexToBin)(hex);
            assert.strictEqual(bin, number.toString(2).padStart(32, '0'));
        }
    });
});
//# sourceMappingURL=retiUtility.test.js.map