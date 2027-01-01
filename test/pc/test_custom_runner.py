import re

# Lit le résultat des essais écrits avec essai.h, pour « python -m platformio test ».
# Une ligne par essai : « ok    <nom> » ou « ECHEC <nom> ».
from platformio.test.result import TestCase, TestStatus
from platformio.test.runners.base import TestRunnerBase


class CustomTestRunner(TestRunnerBase):
    def on_testing_line_output(self, line):
        if self.options.verbose:
            print(line, end="")
        text = line.strip()
        for start, status in (("ok    ", TestStatus.PASSED), ("ECHEC ", TestStatus.FAILED)):
            if text.startswith(start):
                case = TestCase(name=text[len(start):], status=status, stdout=text)
                self.test_suite.add_case(case)
                if status == TestStatus.FAILED or not self.options.verbose:
                    print("  " + text)
        # test_circuit.cpp a son propre bilan : « 355 verifications, 0 echec(s) ».
        total = re.match(r"(\d+) verifications, (\d+) echec\(s\)$", text)
        if total:
            status = TestStatus.FAILED if int(total.group(2)) else TestStatus.PASSED
            self.test_suite.add_case(TestCase(name=text, status=status, stdout=text))
            print("  " + text)
        if text.startswith("- ") or text.startswith("ECHEC ligne"):
            print("      " + text)   # le détail d'un échec
