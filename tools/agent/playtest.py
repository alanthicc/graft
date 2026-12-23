#!/usr/bin/env python3
"""Four kinds of player fly the whole stage and keep a diary (godot/scripts/playtest.gd). Run it, then read it; it cannot say "fun".
  playtest.py run OUT [--seeds 6,9] [--flags "--fever --fv=cure:0.03"] [--project godot]   GODOT=/path/to/godot, two at a time
  playtest.py read OUT [OUT2 ...]                                                           one table per folder"""
import sys, os, re, glob, subprocess, statistics as st
from concurrent.futures import ThreadPoolExecutor
WHO = ['beginner', 'careful', 'pat', 'expert']
def opt(n, d): return sys.argv[sys.argv.index(n) + 1] if n in sys.argv else d
def run(out):
    os.makedirs(out, exist_ok=True); G = os.environ['GODOT']; fl = opt('--flags', '').split(); pr = opt('--project', 'godot')
    def one(a):
        w, s = a
        with open(f'{out}/{w}_{s}.txt', 'w') as f:
            subprocess.run([G, '--headless', '--path', pr, '--', '--bot', '--pilot', f'--who={w}', '--diary', f'--seed={s}', '--secs=420'] + fl, stdout=f, stderr=subprocess.STDOUT, timeout=400)
    with ThreadPoolExecutor(2) as ex: list(ex.map(one, [(w, s) for s in opt('--seeds', '6,9').split(',') for w in WHO]))
def parse(p):
    T = open(p).read(); D = re.findall(r'^D (\d+) (\S+) n=(\d+) sick=(\d+)% foes=(\d+) near=(\d+) gap=(\S+) pink=(\d+) graft\+(\d+) kill\+(\d+)( DEAD)?', T, re.M)
    th = [dict(t=float(a), sec=b, n=int(c), sick=int(d), wiped=int(e), kills=int(f), wait=float(g), kind=h) for a, b, c, d, e, f, g, h in re.findall(r'^T (\S+) (\S+) plates=(\d+) sick=(\d+)% wiped=(\d+) kills=(\d+) waited=(\S+) (\S+)', T, re.M)]
    X = re.findall(r'^X (\S+) (\S+) by=(\S+) shown=(\S+)s plates=(\d+) sick=(\d+)%', T, re.M)
    S = dict(re.findall(r'(\w+)=([\d.]+)', re.search(r'^S .*', T, re.M)[0]))
    c = re.search(r'HIGH ORBIT CLEAR t=([\d.]+) boss=([\d.]+)', T)      # the last boss gets a section of his own, the tally after him none
    if c:
        end, bt = float(c[1]), float(c[1]) - float(c[2]); nm = lambda t, q: 'ADMIRAL' if float(t) >= bt else q
        D = [(d[0], nm(d[0], d[1])) + d[2:] for d in D if float(d[0]) <= end]
        X = [(x[0], nm(x[0], x[1])) + x[2:] for x in X]; [t.update(sec=nm(t['t'], t['sec'])) for t in th]
    # dull: four seconds or more with nothing grafted, at most one kill a second and nothing near
    dull = 0; q = 0; spans = []
    for d in D:
        calm = int(d[8]) == 0 and int(d[9]) <= 1 and int(d[5]) <= 1 and not d[10]
        q = q + 1 if calm else 0
        if q == 4: dull += 4; spans.append((int(d[0]) - 3, d[1]))
        elif q > 4: dull += 1
    big = [t for t in th if t['wiped'] >= 25 or t['kills'] >= 6]
    return dict(D=D, th=th, X=X, S=S, dull=dull, spans=spans, big=big, clear='HIGH ORBIT CLEAR' in T, err='SCRIPT ERROR' in T)
def read(out):
    print(f'\n== {out}\nwho       score  deaths cheap  throws big  gap_between_big  waited  tempted  sick>33%  clutch  dull  grafts/min')
    for w in WHO:
        R = [parse(p) for p in sorted(glob.glob(f'{out}/{w}_*.txt'))]
        if not R: continue
        m = lambda f: st.mean(f(r) for r in R); secs = m(lambda r: float(r['S']['secs']))
        gaps = [b['t'] - a['t'] for r in R for a, b in zip(r['big'], r['big'][1:])]
        cheap = m(lambda r: sum(1 for x in r['X'] if 0 <= float(x[3]) < .7))
        sick = m(lambda r: 100 * sum(int(d[3]) > 33 for d in r['D']) / max(1, len(r['D'])))
        waits = [t['wait'] for r in R for t in r['th'] if t['kind'] == 'choice']
        print(f"{w:9}{m(lambda r: float(r['S']['score']))/1e6:5.2f}M {m(lambda r: float(r['S']['deaths'])):6.1f} {cheap:5.1f} {m(lambda r: len(r['th'])):6.1f} {m(lambda r: len(r['big'])):4.1f} {st.mean(gaps) if gaps else 0:12.0f} s {st.mean(waits) if waits else 0:9.1f} s {m(lambda r: float(r['S']['tempted'])):6.0f} s {sick:7.0f}% {m(lambda r: float(r['S']['clutch'])):7.0f} {100*m(lambda r: r['dull'])/secs:5.0f}% {60*m(lambda r: float(r['S']['grafts']))/secs:8.0f}" + ('' if all(r['clear'] for r in R) else '  NOT CLEARED') + ('  ERRORS' if any(r['err'] for r in R) else ''))
    A = [parse(p) for p in glob.glob(f'{out}/*_*.txt')]; sec = {}
    for r in A:
        for d in r['D']:
            e = sec.setdefault(d[1], [0, 0, 0, 0, 0, 0]); e[0] += 1; e[1] += int(d[8]); e[2] += int(d[9]); e[4] += int(d[3])
        for x in r['X']: sec.setdefault(x[1], [0]*6)[3] += 1
        for t in r['big']: sec.setdefault(t['sec'], [0]*6)[5] += 1
    print('section                 secs  grafts/min kills/min deaths/run sick  big throws/run')
    for k, e in sec.items(): print(f'{k:22} {e[0]/len(A):5.0f} {60*e[1]/max(1,e[0]):9.0f} {60*e[2]/max(1,e[0]):9.0f} {e[3]/len(A):9.1f} {e[4]/max(1,e[0]):5.0f}% {e[5]/len(A):8.1f}')
    sp = {}
    for r in A:
        for t, s in r['spans']: sp[s] = sp.get(s, 0) + 1
    q = {}
    for r in A:
        for t, z in r['spans']: q.setdefault(z, []).append(t)
    print('dull stretches start at:', {k: sorted(v) for k, v in q.items()})
    print('dull stretches by section:', dict(sorted(sp.items(), key=lambda q: -q[1])))
if sys.argv[1] == 'run': run(sys.argv[2])
else: [read(o) for o in sys.argv[2:]]
