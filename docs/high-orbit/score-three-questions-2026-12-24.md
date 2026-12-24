# Pat's three questions — Muse answers (2026-12-24)

Nothing built; Pat picks. Model: `tools/agent/score_questions_model.py`
(self-test PASS; clear value nth = min(10n, 3000) × Fever, verified against
#17 figures 100→50,500, 300→451,500, 200×6→1,206,000). Static only, no
Godot here. Bot figures from Claude #17 8037025854 / 8047443052.

## 1. Boss break
**Sentence: Breaking a boss gives you your breath back — the screen clears,
and that safety is the reward, no points.**
Removes: the gold-50 exception, the only score source outside Chain/Fever.
200 bullets pay 10,000 today vs 1,206,000 as a throw (121×) — too small to
matter, too exceptional to explain. Counting them as Chain pays a jackpot
for spending nothing and rewards stalling a boss to fill the screen.
Wrong way: if the death spectacle is weak, the moment feels unrewarded —
fix that with spectacle, not points. A throw can't give safety for free;
that is exactly what a boss break already gives.

## 2. Extra ships
**Sentence: Extra ships at 2, 6 and 12 million — the first helps, the
third is earned.**
Numbers: bot finals 11.5M+, all won all three at 1/3/6M; today's third
(6M) sits at 52% of the bot floor — a formality mid-run. 12M sits just
above that floor (104%), so even bots don't always get it; a human third
ship becomes an event near the Admiral. 2M cannot be crossed by one
200-clear at full Fever (1.21M); it takes a 300-clear (2.71M) or honest
accumulation, so the first ship still rescues a struggling run early-mid.
6M keeps the middle where today's third was. Spacing doubles each time,
matching clear values growing quadratically to the 3,000 cap.
Wrong way: if human scores run far below bots, 12M is decorative and
survival gets harder than intended — log human score-at-death before
locking; if median good runs end under 8M, drop to 2/5/9M, same shape.
Not boss-tied: everyone would get them, and score would lose its one
survival stake.

## 3. Medals
**Sentence: Medals go — every point comes from shooting or letting go,
nothing falls to collect.**
Removes: an 11%-of-score ladder nothing in graft/Fever/let-go touches,
its HUD line, falling-object clutter (freeze-frame sweep's top
subtraction), and gold meaning two things. Gun kills already pay base ×
Fever, so kills are not unrewarded.
What the player loses: low-risk collection routing — a quiet texture
between throws. Wrong way: formations feel less worth finishing if the
only payoff is a number; watch Pat's next flight for whether kills read.
If they don't, the fix is kill feedback, not restoring a second currency.
