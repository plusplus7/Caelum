"""Synthetic fixture and native paging actions for the isolated speech harness."""
import time
from subprocess import run


def fixture(demo):
    group = next(g for g in demo["groups"] if g["from"]=="HND" and g["airline"]=="NH" and g["to"]=="SIN")
    return dict(version=2,groups=[dict(group,year=1900+i) for i in range(99)],
                airports={k:demo["airports"][k] for k in ["HND","SIN"]},carriers={"NH":demo["carriers"]["NH"]})


def exercise(language, atspi, walker, key, expected, capture):
    zh=language=="zh-CN"
    def find(name):
        return next(obj for obj in walker(atspi.get_desktop(0)) if obj.get_name()==name)

    def focus(name,reverse=False):
        # Use native traversal throughout. Gecko's grab_focus can report a
        # transient button focus then deliver the next key to the document.
        control=find(name)
        for _ in range(90):
            if control.get_state_set().contains(atspi.StateType.FOCUSED):
                time.sleep(.55)
                if control.get_state_set().contains(atspi.StateType.FOCUSED):
                    return
            key("shift+Tab" if reverse else "Tab")
            time.sleep(.15)
        raise AssertionError(name)

    def turn(surface,title):
        for start in ([9,97] if surface=="G" else [33,65,97]):
            end=min(99,start+(7 if surface=="G" else 31))
            prefix=(f"{title}第 {start} 至 {end} 项，共 99 项。" if zh else
                    f"{title} {start} to {end} of 99. ")
            year=str(1899+start)
            if surface=="G":
                year=str(1999-start)
                name="HND → SIN · "+("5,300.00 公里" if zh else "5,300.00 km")+" · "+year+" · All Nippon Airways · "+(
                    "1 班 · 不含估算值" if zh else "1 flight · No estimates")
            else:
                name=("从 HND · 东京。到 SIN · 新加坡。" if zh else
                      "From HND · Tokyo. To SIN · Singapore. ")+"All Nippon Airways · "+year
            expected[surface]=(prefix+name,prefix+name)
            last=surface=="G" and start==97
            focus(title+((" · 末页" if zh else " · Last") if last else (" · 下一页" if zh else " · Next")),start not in (9,33) or surface=="Q")
            capture(surface+str(start),lambda:key("Return"),10)
            target=next(obj for obj in walker(atspi.get_desktop(0)) if obj.get_state_set().contains(atspi.StateType.FOCUSED))
            assert target.get_name()==prefix+name
            pos=target.get_component_iface().get_extents(atspi.CoordType.SCREEN)
            assert pos.y>=0 and pos.y+pos.height<=812, pos.y
            key("Tab")
            time.sleep(.8)
            assert not target.get_state_set().contains(atspi.StateType.FOCUSED)
            expected["R"]=(name,name)
            capture("R"+surface+str(start),lambda:key("shift+Tab"),9)
            assert target.get_state_set().contains(atspi.StateType.FOCUSED)
            assert target.get_name()==name
            pos=target.get_component_iface().get_extents(atspi.CoordType.SCREEN)
            assert pos.y>=0 and pos.y+pos.height<=812, pos.y

    turn("L","航班" if zh else "Flights")
    summary=next(obj for obj in walker(atspi.get_desktop(0)) if obj.get_role_name()=="button" and (obj.get_name() or "").startswith("分组里程" if zh else "Distance by group"))
    focus(summary.get_name())
    key("Return")
    time.sleep(.8)
    turn("G","分组里程" if zh else "Distance by group")
    focus("2D 地图" if zh else "2D map",True)
    key("Return")
    time.sleep(.6)
    canvas=next(obj for obj in walker(atspi.get_desktop(0))
                if (obj.get_name() or "").startswith("箭头仅作" if zh else "Indicative direction"))
    rect=canvas.get_component_iface().get_extents(atspi.CoordType.SCREEN)
    x=round(rect.x+rect.width/2+103.99*(rect.width-28)/360)
    y=round(rect.y+rect.height/2+11-1.36*(rect.width-28)/360)
    print("Tap",x,y,flush=True)
    run(["xdotool","mousemove",str(x),str(y),"click","1"],check=True)
    time.sleep(.8)
    turn("Q","选择重叠的航班" if zh else "Choose a flight")
