#!/usr/bin/env python3
"""Run only inside the isolated reader image with the verified synthetic demo."""
from array import array
from hashlib import sha256
import wave
import gi
gi.require_version("Atspi", "2.0")
from gi.repository import Atspi
from subprocess import Popen, run
from pathlib import Path
import re, time, json, os
from datetime import datetime, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread

home = Path.home()
out = home / "output"
mode = home / "fail-route"
# Refuse to read an arbitrary atlas, even when launched by mistake.
assert sha256((home / "site/routes.json").read_bytes()).hexdigest() == "a1ac9bdf95d0a2f102525fcd82a9bef00a577c4a7030be581ba7009874c37d0c"
assert not mode.exists()
local = os.environ.get("LOCAL_READER")
paging = os.environ.get("PAGING")
dispatch_log = out / ("dispatch.log" if local=="code" else "orca-debug.log")
if paging:
    assert paging in ("en","zh-CN")
    from paging import fixture, exercise
    sample = fixture(json.loads((home / "site/routes.json").read_bytes()))


class Handler(SimpleHTTPRequestHandler):
    # Isolated synthetic transport for the actual local client and Orca reader.
    def do_POST(self):
        if local != "1" or self.path != "/view" or mode.exists():
            self.send_error(403)
            return
        keys = json.loads(self.headers.get("X-Slots", "[]"))
        data = dict(challenge="synthetic",rows=[dict(key=k,number="NH007") for k in keys]) if keys else {}
        self.send_response(200)
        self.send_header("Content-Type","application/json")
        self.end_headers()
        self.wfile.write(json.dumps(data).encode())


    def do_GET(self):
        if local=="1" and self.path=="/index.html":
            self.send_response(200)
            self.send_header("X-Atlas-Instance","synthetic")
            self.end_headers()
        elif local=="1" and self.path in ("/","/atlas.js","/local.js"):
            if self.path=="/":
                deadline=int(time.time()*1000)+900000
                response=(home/"site/index.html").read_text().replace("<main>",f'<main><aside id="local" data-instance="synthetic" data-until="{deadline}"></aside><script defer src="/local.js"></script>').encode()
            else:
                response=(home/"test"/("local-atlas.js" if self.path=="/atlas.js" else "local.js")).read_bytes()
            self.send_response(200)
            self.send_header("Content-Type","text/html" if self.path=="/" else "text/javascript")
            self.end_headers()
            self.wfile.write(response)
        elif self.path == "/routes.json" and paging:
            self.send_response(200)
            self.send_header("Content-Type","application/json")
            self.end_headers()
            self.wfile.write(json.dumps(sample).encode())
        elif self.path == "/routes.json" and mode.exists():
            if mode.read_text() == "invalid":
                self.send_response(200)
                self.send_header("Content-Type","application/json")
                self.end_headers()
                self.wfile.write(b'{"private":"synthetic-marker"}')
            else:
                self.send_error(503)
        else:
            super().do_GET()
(home / "site/probe.html").write_text("<!doctype html><html lang=en><meta charset=utf-8><title>Narrow reader harness</title><body style=margin:0><iframe title=\"Caelum narrow viewport\" width=320 height=812 style=border:0 src=/" + ("#zh-CN" if paging=="zh-CN" else "") + "></iframe></body></html>")
if local=="code":
    import sys, base64
    from dispatch import corrections
    from http.server import HTTPServer
    # stdout is a private request pipe. Keep browser, tool and exception
    # diagnostics away from it and discard all unstructured output.
    transport = sys.stdout
    sys.stdout = sys.stderr = open(os.devnull, "w")
    language = "zh" if paging=="zh-CN" else "en"
    port, code = json.loads(sys.stdin.readline())

    posts=0
    class Relay(SimpleHTTPRequestHandler):
        def do_GET(self):
            global posts
            if self.command=='POST':
                posts+=1
            headers = {k.lower():v for k,v in self.headers.items() if k.lower() in
                       ("host","origin","sec-fetch-site","x-live","x-slots","x-confirm")}
            auth=self.headers.get("Authorization")
            if auth is not None:
                if auth=="Bearer "+code:
                    headers["authorization"]="correct"
                elif auth=="Bearer "+wrong:
                    headers["authorization"]="wrong"
                else:
                    raise ValueError("Unknown authorization")
            print(json.dumps([self.command,self.path,headers]),file=transport,flush=True)
            status,fields,body=json.loads(sys.stdin.readline())
            self.send_response_only(status)
            for name,value in fields.items():
                if name not in ("connection","keep-alive","transfer-encoding"):
                    self.send_header(name,value)
            self.end_headers()
            try:
                self.wfile.write(base64.b64decode(body))
            except BrokenPipeError:
                pass  # Superseded foreground request.
        do_POST=do_GET

    server=HTTPServer(("127.0.0.1",int(port)),Relay)
    address=f"http://127.0.0.1:{port}/"+("#zh-CN" if paging=="zh-CN" else "")
else:
    server = ThreadingHTTPServer(("127.0.0.1", 8765), partial(Handler, directory=home / "site"))
    address="http://127.0.0.1:8765/probe.html"

desktop = local in ("desktop-headings","file-desktop-headings")
if local in ("file","file-headings","file-desktop-headings"):
    server.server_close()
    probe=home/"site/probe.html"
    probe.write_text('<!doctype html><body style="margin:0"><iframe title="Offline" width=320 height=812 style="border:0" src="synthetic.html'+("#en" if paging=="en" else "")+'"></iframe></body>')
    address=(home/"site/synthetic.html").as_uri()+("#en" if paging=="en" else "") if desktop else probe.as_uri()
else:
    Thread(target=server.serve_forever, daemon=True).start()
    if desktop:
        address="http://127.0.0.1:8765/"+("#zh-CN" if paging=="zh-CN" else "")
profile = home / "profile"
(profile / "user.js").write_text("""
user_pref("browser.shell.checkDefaultBrowser", false);
user_pref("browser.aboutwelcome.enabled", false);
user_pref("datareporting.policy.dataSubmissionPolicyBypassNotification", true);
user_pref("datareporting.healthreport.uploadEnabled", false);
user_pref("browser.startup.firstrunSkipsHomepage", true);
user_pref("accessibility.force_disabled", -1);
""")
with open(os.devnull if local=="code" else out / "firefox.log","w") as f:
    browser = Popen(["firefox-esr", "--no-remote", "--profile", str(profile), *([] if local=="code" else ["--kiosk"]), address], stdout=f, stderr=f)

def call(*args):
    return run(args, check=True, text=True, capture_output=True).stdout.strip()

def key(*names):
    call("xdotool", "key", "--clearmodifiers", *names)

def walker(a, depth=0):
    if depth > 19:
        return
    yield a
    for i in range(a.get_child_count()):
        child = a.get_child_at_index(i)
        if child:
            yield from walker(child, depth + 1)

def snapshot():
    root = Atspi.get_desktop(0)
    for app in walker(root):
        try:
            states = app.get_state_set()
            if states and states.contains(Atspi.StateType.FOCUSED):
                yield app.get_name(), app.get_role_name()
        except Exception:
            continue

def focus_label():
    return list(snapshot())

def focus(pattern):
    for attempt in range(45):
        state = focus_label()
        if any(re.search(pattern, label or "", re.I) for label, _ in state):
            print("Focus matched", flush=True)
            return True
        key("Tab")
        time.sleep(.13)
    print("Focus not found", flush=True)
    return False

# Match only the speech produced during each key action, never earlier tab speech.
expected = {
    "A": ("Close flight details", "Selected From HND · Tokyo. To SIN · Singapore. All Nippon Airways · 2022"),
    "B": ("Airport", "Selection removed. Flights 1. Distance 6,300.00 km. Directed routes 1. Airports 2. Countries / regions 2. Continents 2"),
    "C": ("Airline", "No matching flights. Reset filters to see all flights."),
    "D": ("Try again", "Atlas unavailable Check your connection or verify the v2 build"),
    # Recovery requires focus on Year. Orca may suppress a repeated combo name.
    "E": ("Year", None),
}
expected.update(F=expected["D"], G=expected["E"])

captures = []

def capture(label, action, wait=5):
    start = datetime.now(timezone.utc)

    print("Start:", label, start.isoformat(), flush=True)
    pcm = out / (label + ".pcm")
    wav = out / (label + ".wav")
    with pcm.open("wb") as target:
        process = Popen(["parec", "--device=atlas_reader.monitor", "--rate=16000",
                         "--channels=1", "--format=s16le", "--raw"], stdout=target)
        time.sleep(.32)
        try:
            action()
            time.sleep(wait)
        finally:
            process.terminate()
            process.wait()
    print("Step:", label, datetime.now(timezone.utc).isoformat(), flush=True)
    run(["python3", "/opt/atlas-reader/audio.py", str(pcm), str(wav)], check=True)
    target, phrase = expected[label[0]]
    assert any(name.startswith(target) for name, _ in focus_label()), label
    if phrase:
        captures.append((label, wav, start, phrase))
    else:
        print(f"Confirmed {label} focus on {target} via AT-SPI", flush=True)

def verify(label, wav, start, phrase):
    trace = dispatch_log.read_text(errors="replace")
    if local=="code":
        speech = corrections(trace,language,3,final=True)
    else:
        speech = [line for line in trace.splitlines()
                  if "SPEECH DISPATCHER: Speaking" in line and "as string" in line]
    assert not any("synthetic-marker" in line or "routes.json" in line for line in speech)
    with wave.open(str(wav)) as recording:
        rate = recording.getframerate()
        assert recording.getnchannels() == 1 and recording.getsampwidth() == 2
        audio = array("h", recording.readframes(recording.getnframes()))
    matches = []
    ranges=0
    for match in speech:
        dispatched = datetime.strptime(match.split()[0], "%H:%M:%S.%f").time()
        seconds = (datetime.combine(start.date(), dispatched, timezone.utc) - start).total_seconds() % 86400
        if seconds < len(audio) / rate:
            ranges+=len(re.findall(r"(?:of 99[.]|共 99 项。)",match))
            if local=="code" or phrase in match:
                matches.append(seconds)
    if paging and local!="code":
        assert ranges==(0 if label.startswith("R") else 1), (label,ranges)
    assert matches and (not paging or len(matches)==1), label
    seconds=matches[0]
    # A non-silent recording after dispatch is required, not just key echo beforehand.
    after = audio[int(rate*seconds):]
    active = sum(abs(sample)>100 for sample in after)
    assert active > rate / 5, label
    if local=="code":
        return active
    print(f"Matched {label} at +{seconds:.3f}s, {active} active samples.", flush=True)
    print(call("sha256sum", str(wav)), flush=True)

Atspi.init()
for _ in range(25):
    time.sleep(1)
    p = run(["xdotool", "search", "--onlyvisible", "--name", "Mozilla Firefox"], capture_output=True, text=True)
    if p.returncode == 0:
        wid = p.stdout.splitlines()[-1]
        call("xdotool", "windowsize", wid, "1280" if desktop else "375", "812")
        call("xdotool", "windowfocus", wid)
        print(call("xdotool", "getwindowgeometry", wid), flush=True)
        break
else:
    raise SystemExit("Caelum Firefox window unavailable")

time.sleep(2)
narrow=False
for doc in walker(Atspi.get_desktop(0)):
    if doc.get_role_name() in ("document web", "document frame"):
        component = doc.get_component_iface()
        if component:
            pos = component.get_extents(Atspi.CoordType.SCREEN)
            if pos:
                print("AT-SPI document extent", pos.width, pos.height, flush=True)

                narrow |= (pos.width, pos.height) == (320, 812)
assert desktop or narrow or local=="code"

def choose_last():
    key("space")
    time.sleep(.45)
    key("End")
    time.sleep(.6)
    key("Return")

def committed_year():
    # Read the selected option of the collapsed native Year combo, not a
    # highlighted menu item or the year in an earlier speech message.
    combos = [obj for obj in walker(Atspi.get_desktop(0))
              if obj.get_role_name() == "combo box" and obj.get_name() == "Year"]
    assert len(combos) == 1, "Year control unavailable"
    combo = combos[0]
    assert not combo.get_state_set().contains(Atspi.StateType.EXPANDED), "Year menu still open"
    selected = [item.get_name() for item in walker(combo)
                if item.get_role_name() == "menu item"
                and item.get_state_set().contains(Atspi.StateType.SELECTED)]
    assert selected == ["2022"], "Unexpected committed year"
    print("Confirmed committed Year 2022 via AT-SPI", flush=True)

if desktop or local in ("headings","file-headings"):
    zh=paging=="zh-CN"
    title="分组里程" if zh else "Distance by group"
    flights="航班" if zh else "Flights"
    width=1280 if desktop else 320
    for expanded in (False,True):
        objects=list(walker(Atspi.get_desktop(0)))
        headings=[o for o in objects if o.get_role_name()=="heading" and o.get_attributes().get("level")=="2"]
        print(address,width,paging,expanded,[o.get_name() for o in headings],flush=True)
        documents=[(o.get_name(),o.get_component_iface().get_extents(Atspi.CoordType.SCREEN).width)
                   for o in objects if o.get_role_name()=="document web"]
        assert width in [w for _,w in documents], documents
        first,second=headings
        assert first.get_name().startswith(flights) and second.get_name()==title
        toggle,=[o for o in objects if "button" in o.get_role_name() and (o.get_name() or "").startswith(title) and o.get_state_set().contains(Atspi.StateType.EXPANDABLE)]
        assert toggle.get_state_set().contains(Atspi.StateType.EXPANDED)==expanded
        key("ctrl+Home")
        time.sleep(.8)
        offset=dispatch_log.stat().st_size
        key("2")
        time.sleep(1)
        key("ctrl+Home")
        time.sleep(.8)
        key("shift+2")
        time.sleep(1)
        key("Shift_L","Shift_L")
        time.sleep(.5)
        speech=[l for l in dispatch_log.read_bytes()[offset:].decode(errors="replace").splitlines()
                if "SPEECH DISPATCHER: Speaking" in l and "as string" in l]
        print(speech,flush=True)
        assert flights in str(speech) and title+" heading 2" in str(speech)
        if not expanded:
            assert toggle.get_action_iface().do_action(0)
            time.sleep(.8)
            key("Insert+a")
            time.sleep(.6)
    raise SystemExit(0)

if local=="file":
    zh=paging=="zh-CN"
    def names():
        result=[]
        for o in walker(Atspi.get_desktop(0)):
            value=o.get_name() or ""
            if not value and o.get_text_iface():
                value=Atspi.Text.get_text(o,0,-1)
            result.append(value or "")
        return result
    def back(pattern):
        for _ in range(40):
            if any(pattern in (name or "") for name,_ in focus_label()):
                return
            key("shift+Tab")
            time.sleep(.16)
        raise AssertionError(pattern)
    assert any("Private copy" in n for n in names())
    assert any("私人副本" in n for n in names())
    assert focus("NH007")
    title="分组里程" if zh else "Distance by group"
    assert focus(title)
    key("Return")
    time.sleep(.5)
    def speak(action,phrase):
        time.sleep(.6)
        offset=dispatch_log.stat().st_size
        action()
        time.sleep(2)
        # Orca buffers its debug file. Flush trailing dispatch records with
        # modifier-only input, without advancing focus or reading an entry.
        print("Offline focus",focus_label(),flush=True)
        key("Shift_L","Shift_L")
        time.sleep(.4)
        text=dispatch_log.read_bytes()[offset:].decode(errors="replace")
        lines=[l for l in text.splitlines() if "SPEECH DISPATCHER: Speaking" in l and "as string" in l]
        print("Native offline",paging,phrase,[l[-170:] for l in lines],flush=True)
        assert sum(l.count(phrase) for l in lines)==1
        return lines
    landed=False
    for start, end, forward in [(9,16,True),(17,17,True),(9,16,False),(1,8,False),(9,16,True)]:
        next_page=title+(" · 下一页" if zh else " · Next")
        if not forward:
            back(title+(" · 上一页" if zh else " · Previous"))
        elif not landed:
            assert focus(next_page)
        else:
            back(next_page)
        prefix=(f"{title}第 {start} 至 {end} 项，共 17 项。" if zh else f"{title} {start} to {end} of 17. ")
        landed=True
        lines=speak(lambda:key("Return"),prefix)
        assert sum(line.count("HND → SIN") for line in lines)==1
        assert any((n or "").startswith(prefix) for n,_ in focus_label())
        key("Tab")
        lines=speak(lambda:key("shift+Tab"),"HND → SIN")
        assert all(prefix not in line for line in lines)
        key("shift+Tab")
        time.sleep(1)
        assert not any("HND → SIN" in (n or "") for n,_ in focus_label())
        lines=speak(lambda:key("Tab"),"HND → SIN")
        assert all(prefix not in line for line in lines)
    back("排序" if zh else "Sort by")
    speak(choose_last,"第 1 至 8 组，共 17 组" if zh else "1 to 8 of 17 groups")
    assert any(("排序" if zh else "Sort by") in (n or "") for n,_ in focus_label())
    back(title)
    key("Return")
    time.sleep(.6)
    assert not any("HND → SIN" in n for n in names())
    key("Return")
    time.sleep(.6)
    assert any("HND → SIN" in n for n in names())
    back("年份" if zh else "Year")
    choose_last()
    time.sleep(1)
    assert title+(" 1 组" if zh else " 1 group") in names(), [n for n in names() if title in n]
    key("ctrl+l")
    call("xdotool","type",(home/"site/broken.html").as_uri())
    key("Return")
    time.sleep(2)
    assert any("intact local copy" in n for n in names()) and any("完整的本地副本" in n for n in names())
    assert not any("NH007" in n for n in names())
    print("Offline reader passed",paging,flush=True)
    browser.terminate()
    browser.wait(timeout=10)
    raise SystemExit(0)

if local=="setup":
    browser.terminate()
    browser.wait(timeout=10)
    raise SystemExit(0)

if local=="code":
    gi.require_version("Gtk","3.0")
    from gi.repository import Gtk, Gdk
    clipboard=Gtk.Clipboard.get(Gdk.SELECTION_CLIPBOARD)
    def paste(value):
        clipboard.set_text(value,-1)
        key("ctrl+v")
        until=time.monotonic()+.6
        while time.monotonic()<until:
            Gtk.main_iteration_do(False)
            time.sleep(.005)
        clipboard.clear()

    zh=paging=="zh-CN"
    label="本机登录码" if zh else "Local sign-in code"
    assert focus(label)
    expected["T"]=(label,"登录码错误。请核对原启动终端中的登录码并重试。" if zh else
                   "Incorrect sign-in code. Check the original launch terminal and try again.")
    def check_manager():
        for node in walker(Atspi.get_desktop(0)):
            if node.get_state_set().contains(Atspi.StateType.SHOWING):
                # Firefox exposes a passive address-bar key for password fields.
                # Check the actual prompt independently of its closed launcher.
                name=node.get_name() or ""
                if node.get_role_name()=="button" and name.startswith("Open save password message"):
                    assert not node.get_state_set().contains(Atspi.StateType.EXPANDED)
                    continue
                assert not re.search(r"(save|update) password",name,re.I)
    wrong="0"*48 if code!="0"*48 else "1"*48
    for i,value in enumerate(["Ａ"*48,"Ａ"*48,wrong]):
        paste(value)
        if i==1:
            key("Tab")
            time.sleep(.6)
        capture("T"+str(i),lambda:key("Return"),6)
        check_manager()
        assert (posts==0 if i<2 else posts>0)
        field=next(n for n in walker(Atspi.get_desktop(0)) if n.get_role_name()=="password text"
                   and n.get_state_set().contains(Atspi.StateType.FOCUSED))
        assert field.get_text_iface().get_character_count()==0
        rect=field.get_component_iface().get_extents(Atspi.CoordType.SCREEN)
        assert 0<=rect.x<rect.x+rect.width<=375 and 0<=rect.y<rect.y+rect.height<=812
        assert expected["T"][1] in field.get_name()
        corrections(dispatch_log.read_text(errors="replace"),language,i+1)
    paste(code)
    if zh:
        key("Tab")
        time.sleep(.6)
    key("Return")
    time.sleep(2)
    check_manager()
    assert focus("HND.*SIN")
    time.sleep(2)
    assert any("NH007" in (name or "") for name,_ in focus_label())
    browser.terminate()
    browser.wait(timeout=10)
    assert not (profile/"logins.json").exists() or not json.loads((profile/"logins.json").read_text())["logins"]
    samples=[verify(*recording) for recording in captures]
    print(json.dumps(["verified",samples]),file=transport,flush=True)
    raise SystemExit(0)

if local=="1":
    zh=paging=="zh-CN"
    assert focus("本机登录码" if zh else "Local sign-in code")
    key(*(["a"] * 48))
    key("Return")
    time.sleep(1)
    assert focus("线宽" if zh else "Line width")
    key("Right")
    time.sleep(2)
    key("KP_Enter")
    time.sleep(2)
    assert focus("HND.*SIN")
    time.sleep(2)
    assert any("NH007" in (name or "") for name,_ in focus_label())
    print("Native focus exposes synthetic number",paging,flush=True)
    key("KP_Enter")
    time.sleep(5)
    assert any("NH007" in (name or "") for name,_ in focus_label())
    key("Down")
    time.sleep(.6)
    key("Up")
    time.sleep(.6)
    mode.touch()
    key("KP_Enter")
    time.sleep(5.2)
    assert not any("NH007" in (n.get_name() or "") for n in walker(Atspi.get_desktop(0)))
    key("Down")
    key("Up")
    time.sleep(.7)
    assert focus("HND.*SIN")
    expected["N"]=("从 HND" if zh else "From HND","到 SIN" if zh else "To SIN")
    capture("N-safe",lambda:key("Tab"),10)
    key("shift+Tab")
    time.sleep(1)
    assert not any("NH007" in (name or "") for name,_ in focus_label())
    browser.terminate()
    browser.wait(timeout=10)
    paging_language=paging
    paging=None
    for recording in captures:
        verify(*recording)
    trace=dispatch_log.read_text(errors="replace")
    dispatch=[line for line in trace.splitlines() if "SPEECH DISPATCHER: Speaking" in line]
    for phrase in ["1.75 像素" if zh else "1.75 px","NH007"]:
        matching=[line for line in dispatch if phrase in line]
        print("Reader dispatch",phrase,len(matching),flush=True)
    print("Confirmed safe navigation",paging_language,flush=True)
    raise SystemExit(0)

if paging:
    exercise(paging, Atspi, walker, key, expected, capture)
    for _ in range(3):
        key("Tab")
        time.sleep(.25)
    browser.terminate()
    browser.wait(timeout=10)
    for recording in captures:
        verify(*recording)
    log=dispatch_log.read_text(errors="replace")
    assert re.search(r"SD rate .*language "+("zh" if paging=="zh-CN" else "en"), log)
    print("Confirmed reader language",paging,flush=True)
    raise SystemExit(0)

if not focus(r"^Year$"):
    raise SystemExit("Year unavailable")
choose_last()
time.sleep(2)
committed_year()
if not focus(r"HND.*SIN"):
    raise SystemExit("Route unavailable")
time.sleep(2)
committed_year()
route = ("From HND · Tokyo. To SIN · Singapore. All Nippon Airways · 2022", "toggle button")
assert route in focus_label(), "Expected the 2022 outbound HND–SIN row before A-select"
print("Confirmed filtered route", flush=True)
capture("A-select", lambda: key("Return"), 12)
if not focus(r"^Airport$"):
    raise SystemExit("Airport unavailable")
time.sleep(2)
capture("B-loss-one-commit", choose_last, 18)
if not focus(r"^Airline$"):
    raise SystemExit("Airline unavailable")
time.sleep(2)
capture("C-empty-one-commit", choose_last, 18)
capture("D-new-load-failure", lambda: (mode.touch(), key("ctrl+r")), 14)
mode.unlink()
capture("E-retry", lambda: key("Return"), 5)
capture("F-malformed", lambda: (mode.write_text("invalid"), key("ctrl+r")), 14)
mode.unlink()
capture("G-retry", lambda: key("Return"), 5)
# Flush pending debug output with focus events outside the recording windows.
for _ in range(3):
    key("Tab")
    time.sleep(.25)
browser.terminate()
browser.wait(timeout=10)
for recording in captures:
    verify(*recording)
