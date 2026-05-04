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
const retiStructure_ti_1 = require("../reti/ti/retiStructure_ti");
const retiUtility_1 = require("../util/retiUtility");
suite('ReTIStructure Test Suite', async () => {
    vscode.window.showInformationMessage('Start all ReTIStructure tests.');
    let reti = new retiStructure_ti_1.ReTI([(0, retiUtility_1.generateBitMask)(32), 0b1111_1100 | (0, retiUtility_1.generateBitMask)(24)], [0]);
    test("Create a ReTIStructure object", async () => {
        let expectedData = "Registers\nPC: 0\nIN1: 0\nIN2: 0\nACC: 0\nData\nCode\n";
        assert.notStrictEqual(reti.dumpState(), expectedData);
    });
    test("Get code", async () => {
        assert.strictEqual(reti.getCode(0), (0, retiUtility_1.generateBitMask)(32));
        let expectedData = 0b1111_1100 | (0, retiUtility_1.generateBitMask)(24);
        assert.strictEqual(reti.getCode(1), expectedData);
        assert.strictEqual(reti.getCode(2), 0);
    });
    test("Set and get data", async () => {
        assert.strictEqual(reti.getData(487), 0);
        reti.setData(0, 0b110);
        reti.setData(22, 0b110);
        let expectedData = 0b110;
        assert.strictEqual(reti.getData(0), expectedData);
        assert.strictEqual(reti.getData(22), expectedData);
        // Testing wether adresses between the two cells have been initialized
        for (let i = 1; i < 22; i++) {
            expectedData = 0;
            assert.strictEqual(reti.getData(i), expectedData);
        }
    });
    test("Get register", async () => {
        let expectedData = 0;
        assert.strictEqual(reti.getRegister(0), expectedData);
        reti.setRegister(retiStructure_ti_1.registerCode.PC, 0b110);
        reti.setRegister(retiStructure_ti_1.registerCode.IN1, 0);
        reti.setRegister(retiStructure_ti_1.registerCode.IN2, 2);
        reti.setRegister(retiStructure_ti_1.registerCode.ACC, 1);
        expectedData = 6;
        assert.strictEqual(reti.getRegister(retiStructure_ti_1.registerCode.PC), expectedData);
        expectedData = 0;
        assert.strictEqual(reti.getRegister(retiStructure_ti_1.registerCode.IN1), expectedData);
        expectedData = 2;
        assert.strictEqual(reti.getRegister(retiStructure_ti_1.registerCode.IN2), expectedData);
        expectedData = 1;
        assert.strictEqual(reti.getRegister(retiStructure_ti_1.registerCode.ACC), expectedData);
    });
    test("Test get non zero data", async () => {
        reti = new retiStructure_ti_1.ReTI([(0, retiUtility_1.generateBitMask)(32), 0b1111_1100 | (0, retiUtility_1.generateBitMask)(24)], [0]);
        reti.setData(42, 42);
        reti.setData(1, 22);
        let expectedData = new Map();
        expectedData.set(0, (0, retiUtility_1.generateBitMask)(32));
        expectedData.set(1, 0b1111_1100 | (0, retiUtility_1.generateBitMask)(24));
        expectedData.set(2, 22);
        expectedData.set(42, 42);
        let data = reti.getNonZeroData();
    });
});
//# sourceMappingURL=ReTIStructure.test.js.map