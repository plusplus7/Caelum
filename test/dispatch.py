"""Reduce the isolated Orca FIFO to closed, validated events before persistence."""
from pathlib import Path
import re

# The time is always ASCII UTC, to microsecond precision. The SD settings
# continuation has no time prefix. Neither payload is copied to the log.
TIME = r"(?:[01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9][.][0-9]{6}"
LEVEL = r"-?(?:100|[0-9]{1,2})"
VOICE = re.compile(rf" {{18}}SD rate {LEVEL}, pitch {LEVEL}, volume {LEVEL}, language (en-us|zh-cn)")
SPOKEN = re.compile(rf"({TIME}) - SPEECH DISPATCHER: Speaking '(.*)' as string")
CORRECTIONS = {
    "Local sign-in code. Incorrect sign-in code. Check the original launch terminal and try again. password text.": "en",
    "本机登录码. 登录码错误。请核对原启动终端中的登录码并重试。 password text.": "zh",
}


def event(line):
    voice = VOICE.fullmatch(line)
    if voice:
        return "VOICE en" if voice[1]=="en-us" else "VOICE zh"
    if not re.match(r"^[0-9:.]+ - SPEECH DISPATCHER: Speaking ", line):
        return None
    match = SPOKEN.fullmatch(line)
    if match and match[2] in CORRECTIONS:
        return "CORRECTION " + CORRECTIONS[match[2]] + " " + match[1]
    # The pinned dispatcher sends SSML after logging the plain utterance.
    # Remove only its word offsets. Inspect the delivery copy independently,
    # but never count it as another correction.
    unmarked = re.sub(r'<mark name="[0-9]+:[0-9]+"/>', "", line)
    if re.search(r"(save|update) password", unmarked, re.I):
        return "PROMPT"
    if re.search(r"[0-9a-f]{48}", line, re.I) or re.search(r"[0-9a-f]{48}", unmarked, re.I):
        return "INVALID"
    delivery = re.fullmatch(rf"{TIME} - SPEECH DISPATCHER: Speaking '<speak>(.*)</speak>' ", unmarked)
    if delivery and delivery[1] in CORRECTIONS:
        return None
    if re.search(r"incorrect sign-in code|登录码错误", unmarked, re.I):
        return "INVALID"
    return None


def corrections(records, language, count, final=False):
    """Validate again at the consumer boundary. Never quote an offending record."""
    times = []
    voice = False
    for record in records.splitlines():
        if record in ("VOICE en", "VOICE zh"):
            voice |= record == "VOICE " + language
            continue
        match = re.fullmatch(rf"CORRECTION (en|zh) ({TIME})", record)
        if not match or match[1] != language:
            raise ValueError("Invalid reader event or password prompt")
        times.append(match[2])
    if len(times) != count or (final and not voice):
        raise ValueError("Unexpected reader count or voice")
    return times


def main():
    out = Path.home() / "output"
    with (out/"dispatch.log").open("w", buffering=1) as result, (out/"orca-debug.log").open(errors="replace") as pipe:
        for line in pipe:
            record = event(line.rstrip("\n"))
            if record:
                print(record, file=result)


if __name__ == "__main__":
    main()
