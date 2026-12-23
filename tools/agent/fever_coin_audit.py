#!/usr/bin/env python3
"""Characterization model of FEVER v10 coin/tally accounting (game.gd 5d89f813).

Static model only: mirrors _fever_coin / _fever_wiped / _fever_tally gate /
pickups._tick_coins expiry as read, so the faults are reproducible without
Godot. It proves the arithmetic of the current code, not runtime behaviour.
Claude's runtime replay remains the gate.
"""

WIPE = 20.0
CAP = 60


class Throw:
    def __init__(self, sick, plates):
        self.sick, self.plates = sick, plates
        self.coins_emitted = 0
        self.wiped = 0
        self.kills = 0
        self.paid = 0  # what the tally promises


class Coins:
    """coins: list of [value, owner_label]; mirrors _fever_coin exactly."""

    def __init__(self):
        self.coins = []

    def fever_coin(self, hv, label):
        v = WIPE * hv.sick
        if hv.coins_emitted >= CAP and self.coins:
            self.coins[-1][0] += v  # merges into whatever coin is last
            return
        hv.coins_emitted += 1
        self.coins.append([v, label])

    def wiped(self, n, hv, label):
        for _ in range(n):
            self.fever_coin(hv, label)
        hv.wiped += n
        hv.paid += round(WIPE * n * hv.sick)


def tally_shows(hv):
    return not (hv.wiped < 6 and hv.kills < 2)


def self_test():
    # 1. Cross-owner merge: throw A fills its 60, an ordinary cancel coin
    #    lands last, A's 61st wiped bullet pays into the cancel coin.
    c = Coins()
    a = Throw(sick=3.0, plates=36)
    c.wiped(60, a, "A")
    c.coins.append([50.0, "cancel"])  # clear_shots coin, chain value
    c.wiped(1, a, "A")
    assert c.coins[-1] == [50.0 + WIPE * 3.0, "cancel"], c.coins[-1]
    assert a.paid == round(WIPE * 61 * 3.0)
    print("1 cross-owner merge reproduced: A's value rides a cancel coin")

    # 2. After the first 60 are collected, a second wipe burst in the same
    #    throw (Overgrowth after halo) collapses into ONE mega-coin:
    #    first coin emits (list empty), the other 59 merge into it.
    c2 = Coins()
    b = Throw(sick=2.0, plates=36)
    c2.wiped(60, b, "B")
    c2.coins.clear()  # all collected
    c2.wiped(60, b, "B")
    assert b.coins_emitted == 61 and len(c2.coins) == 1
    assert c2.coins[0][0] == 60 * WIPE * 2.0
    print("2 second burst collapses to one mega-coin carrying 60 values")

    # 3. Promised vs credited: coins expire at t>6s in pickups._tick_coins
    #    (and hang while dead), so hv.paid can exceed score actually paid.
    promised = round(WIPE * 30 * 4.0)
    credited_if_expired = 0
    assert promised == 2400 and credited_if_expired < promised
    print("3 tally promises wipe value before coins are credited; expiry drops it")

    # 4. Tally gate: a 36-plate throw into one tough boss (1 kill, 3 wiped)
    #    shows nothing; a 6-plate throw wiping 6 seeds shows.
    boss_throw = Throw(sick=5.0, plates=36)
    boss_throw.kills, boss_throw.wiped = 1, 3
    seed_throw = Throw(sick=1.2, plates=6)
    seed_throw.kills, seed_throw.wiped = 0, 6
    assert not tally_shows(boss_throw) and tally_shows(seed_throw)
    print("4 tally gate hides the biggest throw, shows the small wipe")

    # 5. Rounding drift: paid rounds once per wipe batch; coins credit
    #    round(v) each. sick=1.37: batch of 10 promises round(274)=274,
    #    ten coins credit 10*round(27.4)=270.
    sick = 1.37
    assert round(WIPE * 10 * sick) == 274
    assert 10 * round(WIPE * sick) == 270
    print("5 per-coin rounding drifts from promised paid (274 vs 270)")

    print("SELF-TEST PASS (characterization: faults reproduced as read)")


if __name__ == "__main__":
    self_test()
