#!/usr/bin/env python3
"""One-rule score arithmetic for Pat's three questions (2026-12-24).
Clear value: nth thing pays min(10*n, 3000), times Fever (max x6 seen in thread).
Static model only; bot figures quoted from #17 8037025854 / 8047443052.
"""
def clear_base(n): return sum(min(10*i,3000) for i in range(1,n+1))
def main():
    for n in (50,100,200,300,491,561,800):
        print(f"clear {n}: base {clear_base(n):,}  x6 {clear_base(n)*6:,}")
    print("\nboss-break gold today: 200 bullets = 10,000; same as throw x6 =", f"{clear_base(200)*6:,}")
    print("ratio throw/gold:", round(clear_base(200)*6/10000))
    print("\nextends: bot finals 11.5M+ (all won 1/3/6M); biggest clear 27-41% of run")
    for name,marks in [("today",[1,3,6]),("proposed",[2,6,12]),("stingy",[3,7,12])]:
        print(name, marks, "third as % of 11.5M bot floor:", round(marks[2]/11.5*100), "%")
    # one throw crossing marks
    for n in (150,200,250,300):
        print(f"one {n}-clear at x6 = {clear_base(n)*6:,} -> crosses {[m for m in (2,6,12) if clear_base(n)*6>=m*1_000_000]}M marks alone")
if __name__=="__main__":
    assert clear_base(100)==50500 and clear_base(300)==451500 and clear_base(800)==1951500
    assert clear_base(200)*6==1206000
    print("self-test PASS\n"); main()
