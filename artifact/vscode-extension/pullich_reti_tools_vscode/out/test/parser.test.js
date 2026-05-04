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
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const parser = __importStar(require("../util/parser"));
suite('Parser Test Suite', async () => {
    vscode.window.showInformationMessage('Start all parser tests.');
    // #region Parse .reti file
    test("Open and parse a .reti file", async () => {
        const testFilePath = path.join(__dirname, "test.reti");
        const fileContent = "LOADI ACC 10;\nSTORE 1;\nSUBI ACC 1;\nJUMP= 2;\nJUMP -4;";
        fs.writeFileSync(testFilePath, fileContent);
        const document = await vscode.workspace.openTextDocument(testFilePath);
        await vscode.window.showTextDocument(document);
        let parsedData = parser.parseDotReti(document);
        let expectedData = [
            ['LOADI', 'ACC', '10'],
            ['STORE', '1'],
            ['SUBI', 'ACC', '1'],
            ['JUMP=', '2'],
            ['JUMP', '-4'],
        ];
        assert.deepStrictEqual(parsedData, expectedData);
        fs.unlinkSync(testFilePath);
    });
    test("Open and parse an empty file", async () => {
        const testFilePath = path.join(__dirname, "testEmpty.reti");
        const fileContent = "";
        fs.writeFileSync(testFilePath, fileContent);
        const document = await vscode.workspace.openTextDocument(testFilePath);
        await vscode.window.showTextDocument(document);
        let parsedData = parser.parseDotReti(document);
        let expectedData = [];
        assert.deepStrictEqual(parsedData, expectedData);
        fs.unlinkSync(testFilePath);
    });
    test("Open and parse a file only consisting of ';'", async () => {
        const testFilePath = path.join(__dirname, "testSemicolon.reti");
        const fileContent = ";;;;;;;;;;;;;;;;;;;;;;;;;";
        fs.writeFileSync(testFilePath, fileContent);
        const document = await vscode.workspace.openTextDocument(testFilePath);
        await vscode.window.showTextDocument(document);
        let parsedData = parser.parseDotReti(document);
        let expectedData = [];
        assert.deepStrictEqual(parsedData, expectedData);
        fs.unlinkSync(testFilePath);
    });
    test("Open and parse a file with only one instruction", async () => {
        const testFilePath = path.join(__dirname, "testSingleInstruction.reti");
        const fileContent = "LOADI ACC 10;";
        fs.writeFileSync(testFilePath, fileContent);
        const document = await vscode.workspace.openTextDocument(testFilePath);
        await vscode.window.showTextDocument(document);
        let parsedData = parser.parseDotReti(document);
        let expectedData = [
            ['LOADI', 'ACC', '10'],
        ];
        assert.deepStrictEqual(parsedData, expectedData);
        fs.unlinkSync(testFilePath);
    });
    test("Open and parse a file with only one instruction and a newline", async () => {
        const testFilePath = path.join(__dirname, "testSingleInstructionNewline.reti");
        const fileContent = "LOADI ACC 10;\n";
        fs.writeFileSync(testFilePath, fileContent);
        const document = await vscode.workspace.openTextDocument(testFilePath);
        await vscode.window.showTextDocument(document);
        let parsedData = parser.parseDotReti(document);
        let expectedData = [
            ['LOADI', 'ACC', '10'],
        ];
        assert.deepStrictEqual(parsedData, expectedData);
        fs.unlinkSync(testFilePath);
    });
    test("Open and parse a file with multiple semicolons", async () => {
        const testFilePath = path.join(__dirname, "testMultipleSemicolons.reti");
        const fileContent = "LOADI ACC 10;\nSTORE 1;\n;;\nSUBI ACC 1\n;;;;\nJUMP= 2;\nJUMP -4;";
        fs.writeFileSync(testFilePath, fileContent);
        const document = await vscode.workspace.openTextDocument(testFilePath);
        await vscode.window.showTextDocument(document);
        let parsedData = parser.parseDotReti(document);
        let expectedData = [
            ['LOADI', 'ACC', '10'],
            ['STORE', '1'],
            ['SUBI', 'ACC', '1'],
            ['JUMP=', '2'],
            ['JUMP', '-4'],
        ];
        assert.deepStrictEqual(parsedData, expectedData);
        fs.unlinkSync(testFilePath);
    });
    test("Open and parse a file with different linebreack characters (CR, LF)", async () => {
        const testFilePath = path.join(__dirname, "testLinebreaks.reti");
        const fileContent = "LOADI ACC 10;\rSTORE 1;\nSUBI ACC 1;\r\nJUMP= 2;\nJUMP -4;";
        fs.writeFileSync(testFilePath, fileContent);
        const document = await vscode.workspace.openTextDocument(testFilePath);
        await vscode.window.showTextDocument(document);
        let parsedData = parser.parseDotReti(document);
        let expectedData = [
            ['LOADI', 'ACC', '10'],
            ['STORE', '1'],
            ['SUBI', 'ACC', '1'],
            ['JUMP=', '2'],
            ['JUMP', '-4'],
        ];
        assert.deepStrictEqual(parsedData, expectedData);
        fs.unlinkSync(testFilePath);
    });
    // #endregion
    // #region Parse .retias file
    // #endregion
});
//# sourceMappingURL=parser.test.js.map