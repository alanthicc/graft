#!/usr/bin/env python3
"""Screens encounters in the real game: four levels of test pilot and four ways to play, two seeds each, then plain warnings and an order with reasons.
  python3 tools/agent/screen.py DIR [--picture] [--again]     DIR holds the encounter .json files (tools/agent/compose.mjs writes them)
Writes DIR/screen.json and DIR/screen.md; --picture also DIR/screen.png. --again flies one run twice and checks it is the same. GODOT=/path/to/godot
MEASURED is what happened in the game. HINT is a rule of thumb that can be wrong. No bot knows if a fight is fun: Pat decides."""
import json, os, subprocess, sys, glob, shutil
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
GODOT = os.environ.get("GODOT", "godot")
WHO = ["novice", "careful", "pat", "expert"]
STYLES = ["shooter", "greedy", "dodger", "hunter"]      # the same hands, four ways to play
SEEDS = [6, 9]
COLS = ["t", "shots", "near", "foes", "plates", "hole", "alive"]
WARN = {"empty_s": 1.5, "idle_s": 5.0, "wasted": 0.5, "peak": 800, "spot_runs": 3, "spot_s": 1.0, "graft_by": 6.0, "graft_10s": 5.0, "build": 1.3, "lull": 0.2}


def fly(path, who, seed):
    cmd = [GODOT, "--headless", "--path", "godot", "res://encounter_lab.tscn", "--", "--lab-screen", "--pilot", f"--who={'pat' if who == 'parked' else who}", f"--seed={seed}", f"--encounter={os.path.abspath(path)}"] + (["--lab-still"] if who == "parked" else [])
    r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, timeout=280)
    for line in r.stdout.splitlines():
        if line.startswith("SCREEN "):
            d = json.loads(line[7:])
            d["who"] = who
            return d
    bad = [l for l in (r.stdout + r.stderr).splitlines() if "LAB invalid" in l or "SCRIPT ERROR" in l]
    return {"error": bad[0] if bad else "no result", "who": who, "seed": seed}


def stretch(line, test, lo, hi):
    """longest time in a row that test holds, and when it starts"""
    best, at, start = 0.0, 0.0, None
    for row in line:
        t = row[0]
        if lo <= t <= hi and test(row):
            start = t if start is None else start
            if t - start > best:
                best, at = t - start, start
        else:
            start = None
    return round(best, 1), round(at, 1)


def judge(enc, runs):
    """one encounter: measured numbers, then warnings as (kind, weight, words)"""
    D, tier = enc["duration_s"], (enc.get("composer", {}).get("brief", {}) or {}).get("tier", enc.get("tier", 3))
    lines = [r["line"] for r in runs]
    mean = lambda f: sum(map(f, runs)) / len(runs)
    near = [sum(l[i][2] for l in lines if i < len(l)) / len(lines) for i in range(min(map(len, lines)))]
    m = {"peak": max(r["peak"] for r in runs), "near": round(sum(near) / len(near), 1), "grafts_10s": round(mean(lambda r: r["grafts"]) / D * 10, 1),
         "blue_share": round(mean(lambda r: r["blue"] / max(1, r["blue"] + r["pink"])), 2), "throws": round(mean(lambda r: len(r["throws"])), 1),
         "deaths": {w: round(sum(len(r["deaths"]) for r in runs if r["who"] == w) / len(SEEDS), 1) for w in WHO},
         "close_10s": round(mean(lambda r: r["close"]) / D * 10, 1), "panic": round(mean(lambda r: r["panic"]), 1),
         "build": 0.0, "lull_s": 0.0,
         "us_step": max(r["us_step"] for r in runs), "first_graft": max((r["first_graft"] if r["first_graft"] >= 0 else D) for r in runs)}
    out = []
    say = lambda kind, w, text: out.append({"kind": kind, "weight": w, "text": text})
    gaps = [stretch(l, lambda r: r[1] == 0 and r[3] == 0, 1.5, D - 1.5) for l in lines]
    g = max(gaps)
    hit = sum(x[0] >= WARN["empty_s"] for x in gaps)
    if hit >= len(runs) / 2:
        say("measured", 2, f"Dead time: nothing on screen for {g[0]} s, from {g[1]} s, in {hit} of {len(runs)} runs")
    idle = [stretch(l, lambda r: r[2] == 0 and r[6] == 1, 1.5, D - 1.5) for l in lines]
    i, hit = sorted(idle)[len(idle) // 2], sum(x[0] >= WARN["idle_s"] for x in idle)
    if hit >= len(runs) / 2:
        say("measured", 1, f"Nothing comes near the ship for {i[0]} s, from about {i[1]:.0f} s, in {hit} of {len(runs)} runs")
    # does it build? bullets near the ship in the last third (without the way out) against the first third
    n = len(near)
    first, late = sum(near[:n // 3]) / max(1, n // 3), sum(near[n * 2 // 3:int(n * 0.95)]) / max(1, int(n * 0.95) - n * 2 // 3)
    m["build"] = round(late / max(0.5, first), 1)
    if m["build"] < WARN["build"]:
        say("hint", 2, f"It does not build: the end asks {m['build']} times what the start asks")
    m["lull_s"] = round(sum(r[2] < 1 for l in lines for r in l if 3 < r[0] < D - 2 and r[6] == 1) / 10 / len(lines), 1)
    if m["lull_s"] > WARN["lull"] * D:
        say("measured", 1, f"Lulls: for {m['lull_s']} s of {D:.0f} no bullet is near the ship")
    dead = sorted((t, r["who"], r["seed"]) for r in runs for t in r["deaths"])
    done = -9.0
    for t, *_ in dead:
        crowd = {(w, s) for u, w, s in dead if t <= u <= t + WARN["spot_s"]}
        if t > done and len(crowd) >= WARN["spot_runs"]:
            xs = sorted(int(d.split("@")[1].split(",")[0]) for r in runs for d in r["died_to"] if t - 0.2 <= float(d.split(" ")[0]) <= t + WARN["spot_s"] + 0.2)
            same = any(xs[i + WARN["spot_runs"] - 1] - xs[i] <= 50 for i in range(len(xs) - WARN["spot_runs"] + 1))
            if same:
                say("measured", 3, f"Likely unfair spot: {len(crowd)} of {len(runs)} runs die in the same place around {t:.0f} s")
            else:
                say("hint", 1, f"Hardest moment around {t:.0f} s: {len(crowd)} of {len(runs)} runs die there, in different places")
            done = t + 2
    corner = {(r["who"], r["seed"]) for r in runs for d in r["died_to"] for x, y in [map(int, d.split("@")[1].split(" ")[0].split(","))] if y > 575 and not 75 < x < 285}
    if len(corner) >= WARN["spot_runs"]:
        say("measured", 2, f"Corner trap: {len(corner)} of {len(runs)} runs die pinned in a bottom corner")
    pb = mean(lambda r: r["point_blank"])
    if pb >= 2:
        say("measured", 2, f"About {pb:.0f} bullets a run start right on top of the ship")
    if m["peak"] > WARN["peak"] or any(r["refused"] for r in runs):
        say("measured", 3, f"Too many bullets for the game: {m['peak']} at once, {max(r['refused'] for r in runs)} refused")
    if any(r["stacked"] for r in runs):
        say("measured", 1, f"{max(r['stacked'] for r in runs)} pairs of ships sit on the same spot and look like one")
    total = sum(1 + int((e["end_s"] - e["start_s"]) / e["period_s"] + 1e-6) for e in enc["emitters"])
    lost = mean(lambda r: r["lost_bursts"]) / max(1, total)
    if lost > WARN["wasted"]:
        say("hint", 1, f"{lost:.0%} of the shooting never happens, because the ships die first")
    if m["first_graft"] > WARN["graft_by"]:
        say("hint", 1, f"One pilot got its first plate only after {m['first_graft']:.0f} s")
    if m["grafts_10s"] < WARN["graft_10s"]:
        say("hint", 2, f"Little to graft: {m['grafts_10s']} plates in 10 s")
    if m["throws"] < 0.5:
        say("hint", 1, "Most pilots never found a reason to throw")
    b, x = m["deaths"]["novice"], m["deaths"]["expert"]
    if x > 0.25 * tier * D / 20 + 0.5:
        say("hint", 2, f"The expert dies {x} times: hard for tier {tier}")
    if sum(m["deaths"].values()) == 0 and tier >= 3:
        say("hint", 2, f"Nobody dies, not even the novice: easy for tier {tier}")
    elif b < x:
        say("hint", 1, "The expert dies more than the novice, so the danger may be luck")
    # Pat, Dec 22: a shot that belongs to no drawing reads as garbage from a shotgun
    lone = sum(e["pattern"]["count"] <= 3 and e["pattern"]["type"] == "aimed" for e in enc["emitters"]) / max(1, len(enc["emitters"]))
    if lone > 0.5:
        say("hint", 3, f"{lone:.0%} of the guns only fire small aimed volleys: no drawing")
    return m, out, near


def styles(enc, runs):
    """four ways to play with equal hands: does each of them work, does one make the others pointless, and does shooting a part change anything"""
    total = sum(1 + int((e["end_s"] - e["start_s"]) / e["period_s"] + 1e-6) for e in enc["emitters"])
    out = {}
    for w in STYLES:
        mine = [r for r in runs if r["who"] == w]
        mean = lambda f: sum(map(f, mine)) / len(mine)
        out[w] = {"score": round(mean(lambda r: r["score"])), "deaths": round(mean(lambda r: len(r["deaths"])), 1), "kills": round(mean(lambda r: r["kills"]), 1),
                  "grafts": round(mean(lambda r: r["grafts"])), "stopped": round(mean(lambda r: r["lost_bursts"]) / max(1, total), 2)}
    warn, rank = [], sorted(out, key=lambda w: -out[w]["score"])
    for w in STYLES:
        if out[w]["deaths"] >= 2 and out[w]["deaths"] >= min(v["deaths"] for v in out.values()) + 2:
            warn.append({"kind": "measured", "weight": 1, "text": f"Punishes one way to play: the {w} dies {out[w]['deaths']} times"})
    if out["greedy"]["score"] < out["dodger"]["score"] * 1.5:
        warn.append({"kind": "hint", "weight": 1, "text": "Grafting hardly pays: riding the pink scores about what keeping away does"})
    if max(v["stopped"] for v in out.values()) < 0.05:
        warn.append({"kind": "hint", "weight": 1, "text": "Shooting ships down changes little: almost all the fire still comes"})
    return out, warn


def shape(enc):
    """what the guns do, to see if two versions are the same fight under two names"""
    return {(e["pattern"]["type"], e["pattern"]["count"], round(e["pattern"].get("spread_deg", 0) / 15), round(e["pattern"].get("angle_step_deg", 0)), e["pattern"]["sequence"][0]["ammo"]) for e in enc["emitters"]}


def picture(folder, rows):
    from PIL import Image, ImageDraw, ImageFont
    font = lambda n: ImageFont.load_default(n)
    jobs = []
    for r in rows:
        D = r["enc"]["duration_s"]
        segs = r["enc"]["phase_clock"]["phases"]
        r["shots"] = [(s["start_s"] + (s["end_s"] - s["start_s"]) * 0.6, os.path.join(folder, f".{r['name']}-{i}.png")) for i, s in enumerate(segs[:4])]
        jobs += [(r["path"], t, p) for t, p in r["shots"]]

    def shoot(j):
        subprocess.run(["xvfb-run", "-a", "-s", "-screen 0 720x1280x24", GODOT, "--path", "godot", "--rendering-driver", "opengl3", "--resolution", "720x1280", "res://encounter_lab.tscn", "--", "--lab-check", "--pilot", "--who=pat", "--look=4",
                        "--seed=6", f"--encounter={os.path.abspath(j[0])}", f"--lab-shot={os.path.abspath(j[2])}", f"--lab-at={j[1]:.2f}"], cwd=ROOT, capture_output=True, timeout=280, env=dict(os.environ, GALLIVM_PERF="no_aos_sampling"))
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(shoot, jobs))
    W, H, w, h = 1480, 700, 250, 444
    im = Image.new("RGB", (W, H * len(rows)), (14, 14, 18))
    d = ImageDraw.Draw(im)
    top = max(max(r["near"]) for r in rows) or 1
    for k, r in enumerate(rows):
        y = k * H
        d.text((24, y + 14), f"{k + 1}.  {r['title']}", font=font(32), fill=(240, 232, 214))
        for i, (t, p) in enumerate(r["shots"]):
            if os.path.exists(p):
                im.paste(Image.open(p).convert("RGB").resize((w, h)), (24 + i * (w + 8), y + 64))
                os.remove(p)
            d.text((26 + i * (w + 8), y + 512), r["parts"][i] if i < len(r["parts"]) else "", font=font(18), fill=(170, 164, 156))
        # how much comes at the player, second by second
        gx, gw, gy, gh = 24, 4 * (w + 8) - 8, y + 668, 110
        n = r["near"]
        sm = [sum(n[max(0, i - 5):i + 6]) / len(n[max(0, i - 5):i + 6]) for i in range(len(n))]
        pts = [(gx + gw * i / (len(sm) - 1), gy - gh * v / top) for i, v in enumerate(sm)]
        d.polygon([(gx, gy)] + pts + [(gx + gw, gy)], fill=(120, 34, 40))
        d.line(pts, fill=(235, 96, 84), width=3)
        d.text((gx + 4, gy + 4), "bullets coming at the ship, start to end", font=font(16), fill=(130, 124, 118))
        x, ty = 4 * (w + 8) + 44, y + 66
        for text, col in r["words"]:
            line = ""
            for word in text.split():
                if d.textlength(line + " " + word, font=font(20)) > W - x - 20:
                    d.text((x, ty), line, font=font(20), fill=col); ty += 26; line = word
                else:
                    line = (line + " " + word).strip()
            d.text((x, ty), line, font=font(20), fill=col); ty += 38
    im.save(os.path.join(folder, "screen.png"))


def main():
    folder = sys.argv[1]
    files = sorted(f for f in glob.glob(os.path.join(folder, "*.json")) if os.path.basename(f) != "screen.json")
    jobs = [(f, w, s) for f in files for w in WHO + STYLES for s in SEEDS] + [(f, "parked", SEEDS[0]) for f in files]      # parked: a ship that never moves
    with ThreadPoolExecutor(4) as ex:
        res = list(ex.map(lambda j: fly(*j), jobs))
        if "--again" in sys.argv:
            twice = fly(*jobs[0])
            same = all(twice.get(k) == res[0].get(k) for k in ("line", "deaths", "score", "grafts", "peak"))
            print("same run twice:", "identical" if same else "DIFFERENT")
    rows, bad = [], 0
    for f in files:
        enc = json.load(open(f))
        runs = [r for r, j in zip(res, jobs) if j[0] == f]
        broken = [r["error"] for r in runs if "error" in r]
        name = os.path.splitext(os.path.basename(f))[0]
        if broken:
            print(f"{name}: does not play: {broken[0]}"); bad += 1
            continue
        parked = [x for x in runs if x["who"] == "parked"][0]
        m, warn, near = judge(enc, [x for x in runs if x["who"] in WHO])
        m["styles"], more = styles(enc, [x for x in runs if x["who"] in STYLES])
        warn += more
        m["deaths"]["parked"] = len(parked["deaths"])
        if not parked["deaths"]:
            warn.append({"kind": "measured", "weight": 3, "text": "A ship that never moves survives: the fight asks nothing"})
        rows.append({"name": name, "path": f, "enc": enc, "m": m, "warn": warn, "near": near, "title": enc.get("composer", {}).get("candidate", enc.get("name", enc["id"])),
                     "parts": [s["pattern"].replace("-", " ") for s in enc.get("composer", {}).get("segments", [])]})
    for a in rows:
        for b in rows:
            if a is not b and len(shape(a["enc"]) & shape(b["enc"])) / max(1, len(shape(a["enc"]) | shape(b["enc"]))) > 0.7:
                a["warn"].append({"kind": "measured", "weight": 2, "text": f"Nearly the same fight as {b['title']}"})
    for r in rows:
        r["minus"] = sum(w["weight"] for w in r["warn"])
    rows.sort(key=lambda r: (r["minus"], -r["m"]["grafts_10s"]))
    md = ["# Screening", "", "Flown in the real game by four levels of test pilot and four ways to play, two seeds each. MEASURED happened in the game; HINT is a rule of thumb. Fewest warnings first. This says nothing about fun.", ""]
    for k, r in enumerate(rows):
        m = r["m"]
        md += [f"## {k + 1}. {r['title']} (`{r['name']}.json`), {r['minus']} against it", "", " > ".join(r["parts"]), "",
               f"- Most bullets at once {m['peak']}, near the ship {m['near']} on average, blue {m['blue_share']:.0%}, plates in 10 s {m['grafts_10s']}, throws {m['throws']}", f"- Close calls in 10 s {m['close_10s']}, throws to stay alive {m['panic']}", f"- The end asks {m['build']} times what the start asks; lulls add up to {m['lull_s']} s",
               "- Deaths: " + ", ".join(f"{w} {n}" for w, n in m["deaths"].items()), "- Ways to play (score, deaths, ships shot down, share of the fire they stopped): " + "; ".join(f"{w} {v['score'] / 1000:.0f}k, {v['deaths']}, {v['kills']}, {v['stopped']:.0%}" for w, v in m["styles"].items()), f"- Slowest step {m['us_step']} us (headless, this machine)"]
        md += [f"- {w['kind'].upper()} ({w['weight']}): {w['text']}" for w in r["warn"]] or ["- No warnings"]
        md.append("")
        r["words"] = [(f"Most bullets at once: {m['peak']}", (240, 232, 214)), (f"Plates in 10 seconds: {m['grafts_10s']}", (240, 232, 214)),
                      (f"Deaths: novice {m['deaths']['novice']}, careful {m['deaths']['careful']}, like you {m['deaths']['pat']}, expert {m['deaths']['expert']}, a ship that never moves {m['deaths']['parked']}", (240, 232, 214))] + \
                     [(w["text"], (255, 190, 90) if w["kind"] == "measured" else (176, 170, 160)) for w in r["warn"]]
    open(os.path.join(folder, "screen.md"), "w").write("\n".join(md))
    json.dump([{k: r[k] for k in ("name", "title", "parts", "m", "warn", "minus")} for r in rows], open(os.path.join(folder, "screen.json"), "w"), indent=1)
    print("\n".join(md))
    if "--picture" in sys.argv and rows:
        picture(folder, rows)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
