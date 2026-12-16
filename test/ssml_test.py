"""Run with python3 -B test/ssml_test.py from the repository root.

Inject only into a disposable reader's FIFO. The normal reader, reducer and
reporter run unchanged. Require both languages to reject each case separately.
"""
import os
from pathlib import Path
import subprocess
import sys
import time
from dispatch import CORRECTIONS, corrections

credential = "ab71" * 12
extra = "inert-ssml-sentinel-71"
cases = ("credential", "appended")

if len(sys.argv) == 1:
    for case in cases:
        result = subprocess.run(["bash", "test/reader.sh"], capture_output=True,
                                env={**os.environ, "LOCAL_READER":"code", "SSML_NEGATIVE":case})
        output = result.stdout + result.stderr
        assert all(token.encode() not in output for token in (credential, extra))
        assert result.returncode == 1 and b"three corrections" not in output
        assert result.stderr.splitlines().count(b"Isolated reader verification failed") == 1
        for lang in ("en", "zh-CN"):
            assert result.stdout.splitlines().count(f"{lang} FIFO rejected".encode()) == 1
        print("PASS bilingual FIFO through failed reader report", case, flush=True)
    raise SystemExit(0)

# Inside the isolated image, wait for the first real plain-string dispatch.
lang, case = sys.argv[1:]
assert lang in ("en", "zh-CN") and case in cases
language = "en" if lang == "en" else "zh"
fifo = Path.home() / "output/orca-debug.log"
log = fifo.with_name("dispatch.log")
for _ in range(900):
    if log.exists() and "CORRECTION " in log.read_text():
        break
    time.sleep(.1)
else:
    raise SystemExit("No reader correction")
assert fifo.is_fifo()
corrections(log.read_text(), language, 1)
phrase = next(p for p, loc in CORRECTIONS.items() if loc == language)
payload = credential if case == "credential" else phrase + extra
line = f"""12:34:56.123456 - SPEECH DISPATCHER: Speaking '<speak><mark name="0:1"/>{payload}</speak>' """
with fifo.open("w") as pipe:
    # Orca may leave a partial settings line pending between dispatches.
    pipe.write("\n" + line + "\n")
for _ in range(100):
    records = log.read_text()
    assert credential not in records and extra not in records
    if records.splitlines().count("INVALID") == 1:
        corrections(records.replace("INVALID\n", ""), language, 1)
        print(lang, "FIFO rejected")
        break
    time.sleep(.02)
else:
    raise SystemExit("Missing fixed failure")
