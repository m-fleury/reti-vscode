[![Review Assignment Due Date](https://classroom.github.com/assets/deadline-readme-button-22041afd0340ce965d47ae6ef1cefeee28c7c493a6346c4f15d667ab976d596c.svg)](https://classroom.github.com/a/nkxJlVK3)

# ReTI Data Path Visualization & Verification

## Credits & Attribution
This project builds upon the **vscode-reti** extension developed by **Malte Pullich** as part of his Bachelor's thesis at the University of Freiburg. It also uses a Konva-based hardware visualization by [**Michel Giehl**](https://github.com/michel-giehl/Reti-Emulator).

* **Original Sources:** [mlt279/vscode-reti](https://github.com/mlt279/vscode-reti), [michel-giehl/Reti-Emulator](https://github.com/michel-giehl/Reti-Emulator)
* **License:** The original code is used under the MIT License (see [artifact/vscode-extension/pullich_reti_tools_vscode/LICENSE.txt](artifact/vscode-extension/pullich_reti_tools_vscode/LICENSE.txt)).

## Code Attribution & Ownership
To strictly separate original third-party code from my contributions, here is the exact breakdown of the repository structure:

* **`artifact/python-tools/assets/`**: Original code by Malte Pullich & Michel Giehl. One modification: Added small method in `artifact/python-tools/assets/reti/os/emulator_os.ts`
* **`artifact/vscode-extension/pullich_reti_tools_vscode/`**: The core extension code by Malte Pullich. Specific files within this directory were modified by me to implement the UI integration and Webview logic (these modifications are explicitly marked with headers in the respective source files).
* **`artifact/python-tools/` (Root Files)**: All files directly in this folder (e.g., `test_runner.py`, `cli.ts`, `vscode-mock.ts`, `package.json`) were **100% newly written by me (Tuvia Navon)** for the verification suite and CLI bridging.
* **Root Configuration (`Dockerfile`, `docker-compose.yml`, Dev Container setup)**: 100% created by me.

---

## My Contributions
* **Data Path Visualization:** Ported the Konva-based hardware visualization by [**Michel Giehl**](https://github.com/michel-giehl/Reti-Emulator) to VS Code, integrating it as a responsive webview component.
* **UI Integration:** Integrated the visualization into Pullichs emulation and debugging sessions. Implemented automatic editor splitting to ensure the visualization remains visible (on the right or bottom) alongside the assembly code.
* **Hardware Verification:** Developed a Python-based test suite (`test_runner.py`) to verify the ReTI Emulator's compute logic against a reference oracle, featuring random fuzz testing for signed 22-bit immediates.

---

## Setup & Execution

To ensure a consistent environment (Node.js v20, Python 3) and avoid local dependency conflicts, this project is fully containerized using **Docker**.

### Option 1: Full Development Environment (VS Code Dev Container)
We highly recommend using the Dev Container. It provides a fully configured, isolated environment where you can review, run, and modify the code without installing any local dependencies.
* **Prerequisites:** Docker and the VS Code **"Dev Containers"** extension.
* **Launch:** Open the project root in VS Code. When prompted, click **"Reopen in Container"**.
* **Automatic Setup:** The container installs all dependencies and compiles the TypeScript code automatically. *(Note: The initial build will take a few minutes as it sets up a full Ubuntu environment with Docker-in-Docker capabilities)*.
* **Review & Interact:** Inside the Dev Container, you have full access to Python, Node.js, and Docker. You can easily modify source files, run the Python scripts manually, or execute `docker-compose up --build` directly within the integrated terminal.
* **Launch the Extension:** Press **F5** to launch the "Extension Development Host". This automatically opens a sample workspace to try out the ReTI visualization immediately.

### ⚠️ Important: Enable ReTI-OS Mode
The hardware visualization and the provided test suites currently **only support the extended ReTI architecture (ReTI-OS)**. Please ensure this mode is active before starting the emulation or debugging session:
1. Open the VS Code Settings (`Ctrl+,` on Windows/Linux, `Cmd+,` on macOS).
2. Type `reti` into the search bar.
3. Locate the setting for the ReTI architecture/mode (*Reti: Version*).
4. Make sure it is set to **`Extended ReTI (OS)`** (and *not* `Basic ReTI (TI)`).

### Option 2: Headless Verification (Docker Compose)
If you only want to run the Python verification suite against the emulator without opening the IDE, you can use the standalone Docker setup.
* **Prerequisites:** Docker
* **Command:** Run `docker-compose up --build` in the project root.
* **Execution:** The suite spins up an Ubuntu 22.04 container, compiles the necessary CLI tools, and runs the Python oracle to detect implementation flaws.
* **Results:** To ensure clean execution, the output is not strictly bound to the terminal. Once the container exits, check `./artifact/python-tools/test-logs/test_run.log` on your host machine for the detailed test report.

### Option 3: Quick Start via .vsix (No Build Required)
If you experience local setup issues with Docker or simply want to evaluate the hardware visualization immediately, you can install the pre-compiled extension directly. 
*(Note: This option only installs the UI and visualization features. To execute the Python-based hardware verification, please use Option 1 or 2).*
* **Prerequisites:** Visual Studio Code.
* **Locate the File:** Find the `reti-1.0.1-feature-dual-reti.vsix` file in the repository (located in the `release/` folder).
* **Installation:** 1. Open Visual Studio Code.
  2. Navigate to the **Extensions** view (`Ctrl+Shift+X` or `Cmd+Shift+X` on Mac).
  3. Click the **"..."** (Views and More Actions) menu at the top right of the Extensions panel.
  4. Select **"Install from VSIX..."** and choose the provided `.vsix` file.
  *(Alternatively, you can simply drag and drop the `.vsix` file into the Extensions panel).*
* **Execution:** Open any folder containing a `.reti` assembly file in extended ReTI (ReTI OS) style, open the file, and trigger the visualization by pressing the editor title menu button `emulate with visualization` (under the "play" button).

### ⚠️ Important: Enable ReTI-OS Mode
The hardware visualization and the provided test suites currently **only support the extended ReTI architecture (ReTI-OS)**. Please ensure this mode is active before starting the emulation or debugging session:
1. Open the VS Code Settings (`Ctrl+,` on Windows/Linux, `Cmd+,` on macOS).
2. Type `reti` into the search bar.
3. Locate the setting for the ReTI architecture/mode (*Reti: Version*).
4. Make sure it is set to **`Extended ReTI (OS)`** (and *not* `Basic ReTI (TI)`).

### Option 4: Native Setup (Non-Containerized)
If you prefer not to use Docker, you can set up the environment manually on your host machine.

* **Prerequisites:** Node.js: Version 20.x (as used in the build environment). Python: Version 3.11 or higher (for the verification oracle).
1. Build Python Tools & CLI: The Python test runner relies on a TypeScript-based CLI bridge that must be compiled first:

```Bash
cd artifact/python-tools
npm install
npm run compile
```
2. Build VS Code Extension
The extension folder integrates several independent sub-projects (original emulator logic by Pullich and visualization assets by Giehl) that use conflicting dependency versions.

[!CAUTION]
Important: You must use the `--legacy-peer-deps` flag during installation. Without it, the modern npm package manager will fail to resolve the mix of older Konva integrations and modern TypeScript/ESLint environments.

```Bash
cd artifact/vscode-extension/pullich_reti_tools_vscode
# Bypass strict dependency resolution
npm install --legacy-peer-deps 
# Compile logic and test suites
npm run compile-tests
npm run compile
```
3. Execution
To run tests: Ensure you are in `artifact/python-tools` and execute `python3 test_runner.py`.

To run the extension: Open the `pullich_reti_tools_vscode` folder in VS Code and press `F5` to start the Extension Development Host.

### ⚠️ Important: Enable ReTI-OS Mode
The hardware visualization and the provided test suites currently **only support the extended ReTI architecture (ReTI-OS)**. Please ensure this mode is active before starting the emulation or debugging session:
1. Open the VS Code Settings (`Ctrl+,` on Windows/Linux, `Cmd+,` on macOS).
2. Type `reti` into the search bar.
3. Locate the setting for the ReTI architecture/mode (*Reti: Version*).
4. Make sure it is set to **`Extended ReTI (OS)`** (and *not* `Basic ReTI (TI)`).
---


## Technical Implementation Details
* **Frontend Integration:** The visualization is hosted within a VS Code Webview, subscribing to emulator or debugger state changes to provide real-time hardware animation.
* **Verification Strategy:** The `test_runner.py` utilizes a custom fuzzer to generate edge cases, specifically targeting signed 22-bit immediate boundary conditions where emulator bugs are most likely to occur.
* **Containerization & Reproducibility:** Uses a multi-stage Docker build to keep the final runner image lean. Furthermore, the VS Code Dev Container setup (utilizing a Docker-in-Docker architecture) guarantees a reproducible review environment across all host operating systems without permission conflicts.

## Full Documentation (Project Report)
For an in-depth explanation of the architecture, design decisions, and the found implementation bugs, please refer to the official [report](./report/main.pdf):
- Chapter 3: Implementation of the Visualization & UI Commands.
- Chapter 4: Hardware Verification & Bug Hunting Analysis.
