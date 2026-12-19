"""Install the generated rig into a disposable Godot production snapshot for review."""

import argparse
import json
import re
import shutil
from pathlib import Path


def replace_function(text, name, replacement):
    pattern = rf'^func {name}\([^\n]*\n.*?(?=^func |^# -{{10,}}|\Z)'
    result, count = re.subn(pattern, replacement.strip() + '\n\n', text, flags=re.M | re.S)
    if count != 1:
        raise ValueError(f'Expected one {name}, found {count}')
    return result


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('generated', type=Path)
    p.add_argument('godot', type=Path)
    args = p.parse_args()
    generated, project = args.generated, args.godot
    manifest_file = project / 'art/manifest.json'
    manifest = json.loads(manifest_file.read_text())
    manifest.update(json.loads((generated / 'manifest.json').read_text()))
    manifest_file.write_text(json.dumps(manifest, separators=(',', ':'))+'\n')
    for image in (generated / 'art').glob('*.png'):
        shutil.copyfile(image, project / 'art' / image.name)
        # Never use a previous design's normal map with a newly sized image.
        (project / 'art/n' / image.name).unlink(missing_ok=True)
    shutil.copyfile(generated / 'hunter_rig.json', project / 'data/hunter_rig.json')
    target = project / 'scripts/hunter.gd'
    text = target.read_text(encoding='utf-8')
    text = replace_function(text, 'rg', '''
func rg() -> Dictionary:
	var rk := roll_k()
	if rk != 0 and rig.roll.has(str(rk)): return rig.roll[str(rk)]
	return rig.frames[key()]
''')
    text = replace_function(text, '_bake', '''
func _bake(k: String):
	if bakes.has(k): return bakes[k]
	if not g.tex.has(k): return null
	var src: Texture2D = g.tex[k]
	var h := src.get_height()
	bakes[k] = {"w": src.get_width(), "h": h, "seg": float(h) / SEG}
	return bakes[k]
''')
    text = text.replace('var pin := Vector2(root[0] + off[0] + bake.w / 2.0, root[1] + off[1])',
                        'var pin := Vector2(root[0], root[1])')
    text = text.replace('func _sash_step(k: String, root: Array, off: Array, ph: float, dt: float)',
                        'func _sash_step(k: String, root: Array, _off: Array, ph: float, dt: float)')
    text = replace_function(text, '_sash_draw', '''
func _sash_draw(k: String, X: float, Y: float) -> void:
	var side_key := "l" if k == "hv_tl" else "r"
	var texture_key := key() + "_s" + side_key
	if not g.tex.has(texture_key): return
	if roll_k() != 0 or not sash.has(k):
		g._spr(texture_key, Vector2(X, Y))
		return
	var tx: Texture2D = g.tex[texture_key]
	var st: Dictionary = sash[k]
	var root: Vector2 = st.p[0]
	var w := float(tx.get_width())
	var h := float(tx.get_height())
	var px := 59.5
	var py := 79.0
	var top := clampf(py + root.y, 0.0, h - 1.0)
	var x0 := roundf(X - px)
	var y0 := Y - py
	# A contiguous mesh of strips shares boundary vertices, with the root held
	# at the registered position. Movement deforms only the cloth texture.
	for i in SEG:
		var a: Vector2 = st.p[i] - root
		var b: Vector2 = st.p[i+1] - root
		var ya := lerpf(top, h, float(i) / SEG)
		var yb := lerpf(top, h, float(i+1) / SEG)
		var ax := clampf(a.x, -32.0, 32.0)
		var bx := clampf(b.x, -32.0, 32.0)
		var points := PackedVector2Array([Vector2(x0+ax, y0+ya), Vector2(x0+w+ax, y0+ya),
			Vector2(x0+w+bx, y0+yb), Vector2(x0+bx, y0+yb)])
		var uv := PackedVector2Array([Vector2(0, ya/h), Vector2(1, ya/h), Vector2(1, yb/h), Vector2(0, yb/h)])
		g.draw_polygon(points, PackedColorArray([Color.WHITE]), uv, tx)
''')
    before = '''\tif hb > 0.05:
\t\tvar R := 7 + int(jr(3 * hb))
\t\tfor j in range(-R, R + 1):
\t\t\tvar hw := R - absi(j)
\t\t\tg.draw_rect(Rect2(X - hw, Y + j, 2 * hw + 1, 1), Color(PL[1], 0.42 * hb))'''
    after = '''\tif hb > 0.05 and rig.heart.has(k):
\t\tvar H: Array = rig.heart[k]
\t\tfor i in range(0, H.size(), 2):
\t\t\tg.draw_rect(Rect2(X + H[i], Y + H[i+1], 1, 1), Color(PL[1], 0.42 * hb))'''
    if before not in text:
        raise ValueError('Expected the original Hunter pulse block')
    text = text.replace(before, after)
    before = '\tfor e in [[r.nl, -1.0], [r.nr, 1.0]]:'
    after = '''\tvar emitters := [[r.nl, -1.0], [r.nr, 1.0]]
\tif roll_k() != 0 and r.nl == r.nr: emitters.resize(1)
\tfor e in emitters:'''
    if before not in text:
        raise ValueError('Expected the original Hunter engine emitter loop')
    text = text.replace(before, after)
    target.write_text(text, encoding='utf-8')
    print('Installed Hunter v03 assets and isolated drawing-only hook')


if __name__ == '__main__':
    main()
