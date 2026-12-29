#!/usr/bin/env python3
"""Red price arithmetic for the Dec 29 economy template (static model, no Godot).

Fever x = 1 + 5*(plates/36)^2. Past x6 each graze climbs x0.17 to x12.
Template rule 4: a red that breaks plates leaves the climb number waiting
until the shell is grazed full again. This prices tanking a red.
"""
def fever(plates): return 1 + 5 * (plates / 36) ** 2

def tank_cost(plates, climb, break_n=3, climb_cut=0.0):
    """Multiplier paid during rebuild, and grazes to restore, after one red."""
    after = max(0, plates - break_n)
    if plates >= 36:  # number waits at climb (minus any proposed cut)
        paid = max(fever(after), climb - climb_cut)
    else:
        paid = fever(after)
    return paid, plates - after

def main():
    print(f"{'state':<22}{'red breaks':>10}{'paid while rebuilding':>24}{'grazes back':>13}")
    for plates, climb in [(18, fever(18)), (30, fever(30)), (36, 6.0), (36, 9.0), (36, 12.0)]:
        for n in (3, 6):
            paid, back = tank_cost(plates, climb, n)
            print(f"{plates} plates x{climb:<13.2f}{n:>10}{paid:>24.2f}{back:>13}")
    print("\nWith climb cut of x1.0 on red (proposal):")
    for climb in (6.0, 9.0, 12.0):
        paid, back = tank_cost(36, climb, 3, climb_cut=1.0)
        print(f"  full shell x{climb:.0f}: paid x{paid:.2f} while rebuilding, {back} grazes back, climb resumes x{climb-1:.0f}")
    # Claude's Dec 29 seed-6 numbers: holder 257 plates broken, ~4 grafted per broken
    print("\nHolder run: 257 plates broken by reds, ~1028 grafted (4:1 supply).")
    print("Typical run: 150 broken, ~1200 grafted (8:1 supply).")

def self_test():
    assert abs(fever(36) - 6.0) < 1e-9
    assert abs(fever(18) - 2.25) < 1e-9
    assert abs(fever(33) - 5.20) < 0.01
    paid, back = tank_cost(36, 12.0, 3)
    assert paid == 12.0 and back == 3          # the shrug: full pay, 3 grazes
    paid, back = tank_cost(36, 12.0, 6)
    assert paid == 12.0 and back == 6          # price alone cannot fix the climb
    paid, _ = tank_cost(36, 12.0, 3, climb_cut=1.0)
    assert paid == 11.0                        # climb cut is felt at once
    paid, _ = tank_cost(18, fever(18), 3)
    assert abs(paid - fever(15)) < 1e-9        # below full, red already costs
    print("self-test PASS")

if __name__ == "__main__":
    import sys
    self_test() if "--self-test" in sys.argv else main()
