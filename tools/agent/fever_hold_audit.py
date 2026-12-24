#!/usr/bin/env python3
"""Static sizing model for Muse's 2026-12-23 tonight break-it audit.

Mirrors only the arithmetic read from godot/bio 0a2fb5f8 game.gd:
buzz() 60..600, buzz_bank uncapped, release pays (plate value + bank)
x fever_mult x chain_mult; Overgrowth jackpot 10000 x chain x sick/2.
No Godot, no bot: rates are scenarios, not measurements.
"""
import argparse

def fever_mult(heat): return 1.0 + 5.0 * heat ** 2
def chain_mult(chain): return 1.0 + 0.5 * min(chain, 10)
def streak_mult(streak): return 1.0 + min(streak, 30) / 10.0

def hold(rate_per_s, seconds, heat=0.9, chain=3, streak=10):
    """Full-shell buzzes: immediate pay + uncapped bank paid on release."""
    n = int(rate_per_s * seconds)
    bank = sum(min(600.0, 60.0 * (i + 1)) for i in range(n))
    immediate = bank * chain_mult(chain) * streak_mult(streak)
    deferred = bank * fever_mult(heat) * chain_mult(chain)
    return n, bank, immediate, deferred

def overgrowth_now(heat=0.9, chain=3):
    # chain climbs +3 on the throw before value/jackpot are paid
    c = chain_mult(chain + 3)
    plate_value = 36 * 50.0 * 3.0
    return plate_value * fever_mult(heat) * c + 10000.0 * max(1, chain + 3) * fever_mult(heat) / 2

def strain_floor(strain): return int(strain) * 0.07

def self_test():
    assert abs(fever_mult(0.9) - 5.05) < 1e-9
    assert chain_mult(10) == 6.0 and streak_mult(30) == 4.0
    n, bank, imm, defer = hold(1.0, 10)
    assert (n, bank) == (10, 3300.0), (n, bank)
    assert defer > bank * 12  # sick x chain on the bank alone
    assert abs(strain_floor(6.0) - 0.42) < 1e-9
    assert abs(fever_mult(0.42) - 1.882) < 1e-9
    # two buzzes/sec for 10s already rivals cashing Overgrowth immediately
    _, _, imm2, defer2 = hold(2.0, 10)
    assert imm2 + defer2 > 0.5 * overgrowth_now()
    print("FEVER HOLD AUDIT SELF-TEST PASS")

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--self-test", action="store_true")
    a = ap.parse_args()
    if a.self_test:
        self_test(); return
    print(f"cash Overgrowth now (heat .9, chain 3->6): {overgrowth_now():,.0f}")
    for rate in (0.5, 1.0, 2.0, 4.0):
        n, bank, imm, defer = hold(rate, 10)
        print(f"hold 10s @ {rate}/s: {n} buzzes bank {bank:,.0f} "
              f"immediate {imm:,.0f} deferred {defer:,.0f} total {imm+defer:,.0f}")
    print(f"max multipliers: buzz immediate x{chain_mult(10)*streak_mult(30):.0f} "
          f"(600 -> {600*chain_mult(10)*streak_mult(30):,.0f} a graze)")

if __name__ == "__main__":
    main()
