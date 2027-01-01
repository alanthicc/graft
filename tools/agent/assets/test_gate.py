import copy
import unittest

from check import ROOT, audit, read, validate


class Gate(unittest.TestCase):
    def setUp(self):
        self.atlas = read(ROOT / "godot/art/manifest.json")
        self.data = read(ROOT / "godot/data/assets/ho-gunship-runtime-baseline.json")

    def test_handoff(self):
        self.assertEqual(validate(self.data, self.atlas), 6)

    def test_legacy_read_only(self):
        self.assertEqual(audit(self.atlas)["muzzle_states"], ["o", "s"])

    def test_invalid_cases(self):
        for target, changes, reason in [
            ("source", {"sha256": "0"*64}, "hash"),
            ("gate", {"gate":"accepted"}, "build"),
            ("damage", {"debris":"danger"}, "hazardous"),
            (0, {"parent":"rear"}, "cyclic"),
            (0, {"sprite":"../bad"}, "identifier"),
            (0, {"sprite":"missing_ship"}, "missing"),
            (0, {"pivot":[-1,8]}, "pivot"),
            (0, {"cell":[100,300]}, "grid"),
            (1, {"sockets":{"left":[999,42]}}, "socket"),
            (3, {"mount":"absent"}, "mount"),
            (3, {"collision":[[0,0,-1]]}, "circle"),
            (3, {"emitters":[{"socket":"muzzle","compatibility":"blue"}]}, "compatibility"),
            (3, {"id":"rear"}, "duplicate"),
        ]:
            with self.subTest(reason=reason), self.assertRaisesRegex(ValueError,reason):
                record=copy.deepcopy(self.data)
                if isinstance(target,int):
                    record["layers"][target].update(changes)
                elif target=="gate":
                    record.update(changes)
                else:
                    record[target].update(changes)
                validate(record,self.atlas)


if __name__ == "__main__":
    unittest.main()
