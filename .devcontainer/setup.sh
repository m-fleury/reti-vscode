#!/bin/bash
set -e

mkdir -p artifact/python-tools/test-logs

WORKSPACE_DIR=$(pwd)

echo "--- Building Python Tools ---"
cd "$WORKSPACE_DIR/artifact/python-tools"
npm install 
npm run compile

echo "--- Building VS Code Extension ---"
cd "$WORKSPACE_DIR/artifact/vscode-extension/pullich_reti_tools_vscode"
npm install --legacy-peer-deps
npm run compile-tests
npm run compile

echo "--- READY! Press F5 to start. ---"