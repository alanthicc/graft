#!/usr/bin/env python3
"""The rhythm of a run as text: bullets on screen each 4 s, from bot logs made with --bot --pulse.
  python3 -I tools/agent/pulse.py LOG [LOG ...]
One row for each 4 s: time, stage clock, bullets (mean), enemies, plates, a bar, and the boss if one is up."""
import re, sys
for path in sys.argv[1:]:
    rows = [re.findall(r"=(\S+)", l) + [l.split()[1]] for l in open(path) if l.startswith("PULSE")]
    print(path)
    for i in range(0, len(rows), 4):
        c = rows[i:i + 4]
        m = lambda k: sum(float(r[k]) for r in c) / len(c)
        print("%4s s  st %5s  shots %4.0f near %3.0f foes %3.0f plates %3.0f %-34s %s d%s" % (
            c[0][-1], c[0][0], m(1), m(2), m(3), m(4), "#" * int(m(1) / 18), "" if c[0][6] == "-" else c[0][6], c[-1][7]))
