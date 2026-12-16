"""Synthetic-only persistence and consumer tests. Never echo the tested bytes."""
from pathlib import Path
import os
import subprocess
import sys
import tempfile
from dispatch import CORRECTIONS, corrections

stamp = "13:40:12.345678"
marker = "inert-fifo-sentinel-71"
for phrase, language in CORRECTIONS.items():
    voice = " "*18 + "SD rate 40, pitch 50, volume 100, language " + ("en-us" if language=="en" else "zh-cn")
    spoken = f"{stamp} - SPEECH DISPATCHER: Speaking '{phrase}' as string"
    mark = '<mark name="0:1"/>'
    delivery = f"{stamp} - SPEECH DISPATCHER: Speaking '<speak>{mark}{phrase}</speak>' "
    inputs = [voice, spoken, delivery, "clipboard "+delivery,
              delivery.replace(phrase, phrase+marker),
              delivery.replace(phrase, marker+phrase),
              delivery.replace(phrase, "a"*24+mark+"b"*24),
              delivery.replace(phrase, "Save "+mark+"password"),
              voice+marker, marker+voice,
              "clipboard "+spoken, marker+" SD rate language "+marker,
              spoken.replace(phrase,phrase+marker), spoken+marker,
              spoken.replace(stamp,"25:99:00.000000"), spoken.replace(phrase,"Save password "+marker),
              spoken.replace(phrase,"Update password "+marker), spoken.replace(phrase,"A"*48),
              spoken.replace(phrase,"unrelated "+marker)]
    with tempfile.TemporaryDirectory() as home:
        out=Path(home)/"output"
        out.mkdir()
        fifo = out/"orca-debug.log"
        os.mkfifo(fifo)
        with subprocess.Popen([sys.executable,str(Path(__file__).with_name("dispatch.py"))],
                              env={**os.environ,"HOME":home},stdout=subprocess.PIPE,
                              stderr=subprocess.PIPE) as child:
            with fifo.open("w") as pipe:
                pipe.write("\n".join(inputs)+"\n")
            assert child.communicate(timeout=10)==(b"",b"") and child.returncode==0
        log=(out/"dispatch.log").read_text()
        assert marker not in log and phrase not in log
        valid=f"VOICE {language}\nCORRECTION {language} {stamp}\n"
        assert log==valid+"INVALID\n"*3+"PROMPT\n"+"INVALID\n"*3+"PROMPT\n"*2+"INVALID\n"
        assert corrections(valid,language,1,final=True)==[stamp]
        for poisoned in (log, valid+marker, valid.strip()+marker, valid+valid, valid.replace(language,"xx")):
            try:
                corrections(poisoned,language,1,final=True)
            except ValueError as exc:
                assert marker not in str(exc)
            else:
                raise AssertionError("Unexpected reader event accepted")
print("PASS bilingual dispatch persistence and downstream rejection")
