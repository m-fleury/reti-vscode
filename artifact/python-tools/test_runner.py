import argparse
import json
import logging
import pathlib
import subprocess
import sys
from dataclasses import dataclass
from typing import Optional
import random

# Register-Mapping for ReTI OS
ACC = 3


@dataclass(frozen=True)
class ReTITest:
    name: str
    code: list[str]
    expected_acc: Optional[int] = None
    expect_error: bool = False
    max_steps: int = 1000


class ReTIOracle:
    """
    Simulates ReTI outcomes in Python
    """
    @staticmethod
    def to_signed32(n: int) -> int:
        n = n & 0xFFFFFFFF
        return (n ^ 0x80000000) - 0x80000000

    @staticmethod
    def calculate(operator: str, a: int, b: int) -> int:
        res = 0
        match operator:
            case 'ADD' | 'ADDI':
                res = a + b
            case 'SUB' | 'SUBI':
                res = a - b
            case 'MULT' | 'MULTI':
                res = a * b
            case 'DIV' | 'DIVI':
                if b == 0:
                    return 0
                res = int(a / b)
            case 'AND' | 'ANDI':
                res = a & b
            case 'OPLUS' | 'OPLUSI':
                res = a ^ b
            case 'OR' | 'ORI':
                res = a | b

        return ReTIOracle.to_signed32(res)


class ReTIFuzzer:
    @staticmethod
    def generate_safe_tests(count: int = 50) -> list[ReTITest]:
        tests = []
        operators = ['ADD', 'SUB', 'MULT', 'DIV', 'AND', 'OPLUS']
        logging.info(f"Generating {count} SAFE fuzzing tests (Register Mode)...")

        for i in range(count):
            limit = 2**21 - 1
            a = random.randint(-limit - 1, limit)
            b = random.randint(-limit - 1, limit)
            op = random.choice(operators)

            code = [
                f"LOADI ACC {a}",
                f"LOADI IN1 {b}",
                f"{op} ACC IN1"
            ]
            expected = ReTIOracle.calculate(op, a, b)
            tests.append(ReTITest(
                name=f"SafeFuzz #{i + 1} [{op} ACC={a} IN1={b}]",
                code=code,
                expected_acc=expected
            ))

        return tests

    @staticmethod
    def generate_breaking_tests(count: int = 50) -> list[ReTITest]:
        tests = []
        operators = ['ADDI', 'SUBI', 'MULTI', 'DIVI', 'ANDI', 'OPLUSI']

        logging.info(f"Generating {count} BUG-HUNTING tests (Negative Immediates)...")
        for i in range(count):
            a = random.randint(-1000, 1000)
            b = random.randint(-1000, -1)
            operator = random.choice(operators)

            code = [
                f"LOADI ACC {a}",
                f"{operator} ACC {b}"
            ]

            expected_acc = ReTIOracle.calculate(operator, a, b)

            tests.append(ReTITest(
                name=f"BugHunt #{i + 1} [{operator} ACC={a} {b}]",
                code=code,
                expected_acc=expected_acc
            ))

        return tests


def run_emulator(cli_path: pathlib.Path, test_case: ReTITest) -> bool:
    """
    Runs a single test againt emulator.
    """
    payload = {
        "code": test_case.code,
        "maxSteps": test_case.max_steps
    }

    logging.debug(f"Running test '{test_case.name}' with {len(test_case.code)} lines of code.")

    try:
        process = subprocess.Popen(
            ['node', str(cli_path.absolute())],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            encoding='utf-8'
        )

        stdout, stderr = process.communicate(input=json.dumps(payload))

        if process.returncode != 0:
            if test_case.expect_error:
                logging.info(f"{test_case.name}: PASS (Expected Crash occurred)")
                return True
            else:
                logging.error(f"{test_case.name}: CRASH (Node Error: {stderr.strip()})")
                return False

        result = json.loads(stdout)

        if result["status"] == "error":
            if test_case.expect_error:
                logging.info(f"{test_case.name}: PASS (Expected Error: {result.get('error')})")
                return True
            else:
                logging.error(f"{test_case.name}: FAIL (Emulator Error: {result.get('error')})")
                return False

        if test_case.expect_error:
            logging.error(f"{test_case.name}: FAIL (Expected Error, but got Success)")
            return False

        # normalize ReTI-output
        actual_acc = ReTIOracle.to_signed32(result["registers"][ACC])

        if test_case.expected_acc is not None:
            if actual_acc == test_case.expected_acc:
                logging.info(f"{test_case.name}: PASS (ACC = {actual_acc})")
                return True
            else:
                logging.error(
                    f"{test_case.name}: FAIL (Expected ACC {test_case.expected_acc}, got {actual_acc})" +
                    (f", Generated Opcodes: {result['opcodes']}" if "opcodes" in result else "")
                    )
                return False

        logging.info(f"{test_case.name}: PASS (No assertions)")
        return True

    except json.JSONDecodeError:
        logging.critical(f"JSON ERROR: Emulator output invalid. Raw: {stdout}")
        return False
    except Exception as e:
        logging.critical(f"SYSTEM ERROR: {e}")
        return False


if __name__ == '__main__':
    parser = argparse.ArgumentParser(
        prog='test_runner.py',
        description='ReTI Hardware Verification Suite'
    )

    parser.add_argument(
        '-c', '--cli',
        type=pathlib.Path,
        default=pathlib.Path('dist/cli.js'),
        help='Path to the compiled cli.js file'
    )

    parser.add_argument(
        '-v', '--verbose',
        action='store_true',
        help='Enable verbose output'
    )

    parser.add_argument('-m', '--mode',
                        choices=['safe', 'bugs', 'all'],
                        default='all',
                        help='Mode: "safe" for working tests, "bugs" to demonstrate emulator flaws')

    parser.add_argument('-f', '--fuzz',
                        type=int,
                        default=50,
                        help='Number of random fuzz tests to run'
                        )

    args = parser.parse_args()

    log_level = logging.DEBUG if args.verbose else logging.INFO

    for handler in logging.root.handlers[:]:
        logging.root.removeHandler(handler)

    log_dir = pathlib.Path("test-logs")
    log_dir.mkdir(parents=True, exist_ok=True)
    log_file_path = log_dir / "test_run.log"

    f_handler = logging.FileHandler(log_file_path, mode='w')
    f_handler.setLevel(log_level)

    formatter = logging.Formatter('[%(asctime)s] [%(levelname)s] %(message)s', datefmt='%H:%M:%S')
    f_handler.setFormatter(formatter)

    logger = logging.getLogger()
    logger.setLevel(log_level)
    logger.addHandler(f_handler)

    if not args.cli.exists():
        logging.critical(f"CLI file not found at: {args.cli.absolute()}")
        sys.exit(1)

    print(f"Test Suite started. Results are being written to {log_file_path}...", flush=True)

    logging.info(f"Starting Test Suite using CLI: {args.cli}")

    # Some basic manual tests to check everything is fine
    basic_tests = [
        # ALU Basics
        ReTITest("Basic Addition: [10 + 5]", ["LOADI ACC 10", "ADDI ACC 5"], expected_acc=15),
        ReTITest("Silent Overflow: [-1 + 1]", ["LOADI ACC -1", "ADDI ACC 1"], expected_acc=0),
        ReTITest("Negative Result: [10 - 20]", ["LOADI ACC 10", "SUBI ACC 20"], expected_acc=-10),

        # Division & Hardware Quirks
        ReTITest("Division by Zero: [100 / 0]", ["LOADI ACC 100", "DIVI ACC 0"], expected_acc=0),

        # Immediate & Sign Extension
        ReTITest("Sign Ext (-1): [LOADI ACC -1]", ["LOADI ACC -1"], expected_acc=-1),
        ReTITest("Sign Ext (Max 22bit): [LOADI ACC 2097151]", ["LOADI ACC 2097151"], expected_acc=2097151),
        ReTITest("Sign Ext Boundary (Neg): [LOADI ACC -2097152]", ["LOADI ACC -2097152"], expected_acc=-2097152),

        # Memory Safety
        ReTITest("Memory Store/Load", ["LOADI ACC 42", "STORE ACC 0", "LOADI ACC 0", "LOAD ACC 0"], expected_acc=42),
        ReTITest("Memory Out of Bounds: [STORE ACC 6000]", ["LOADI ACC 0", "STORE ACC 6000"], expect_error=True),

        # Logic
        ReTITest("Bitwise AND: [-1 & 15]", ["LOADI ACC -1", "ANDI ACC 15"], expected_acc=15),
        ReTITest("Bitwise XOR: [15 ^ 15]", ["LOADI ACC 15", "XORI ACC 15"], expected_acc=0),
    ]

    safe_tests = []
    buggy_tests = []

    if args.mode in ['safe', 'all']:
        safe_tests.extend(ReTIFuzzer.generate_safe_tests(args.fuzz))

    if args.mode in ['bugs', 'all']:
        buggy_tests.extend(ReTIFuzzer.generate_breaking_tests(args.fuzz))

    passed_count = 0
    logging.info(40 * "-")
    logging.info("Manual Simple Default Behaviour Tests")
    for test in basic_tests:
        if run_emulator(args.cli, test):
            passed_count += 1

    if len(safe_tests) > 0:
        logging.info(40 * "-")
        logging.info(f"Running {args.fuzz} Safe Tests")
        for test in safe_tests:
            if run_emulator(args.cli, test):
                passed_count += 1

    if len(buggy_tests) > 0:
        logging.info(40 * "-")
        logging.info(f"Running {args.fuzz} Bugs Provoking Tests")
        for test in buggy_tests:
            if run_emulator(args.cli, test):
                passed_count += 1

    logging.info("-" * 40)
    logging.info(f"Result: {passed_count}/{len(basic_tests) + len(safe_tests) + len(buggy_tests)} tests passed.")

    if passed_count < len(basic_tests):
        sys.exit(1)
