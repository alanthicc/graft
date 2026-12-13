// ---------- the side pan (bio test stage only) ----------
// Dec 13 (Pat 10:23 AM: "does the game feel too cramped?... should the playing field shift in that direction to
// reveal more game able area? Like in dodonpachi"; 10:24 AM "Yes"): in the bio Stage 2 the field is 480 wide, 60 more
// on each side of the 360 screen. The view slides up to 60 toward the side you fly to, eased, so the ship can step
// round the big bosses without the art shrinking. The far background slides half as far (with mirrored edges), and
// the HUD, banners and screen flashes stay where they are. Enemies still enter and aim as before.
// Dec 13 (Pat 12:19 PM: "how far could we push the side pan... a bit further could help us with the overcrowding";
// 12:20 PM "yes"): 90 each way, a 540 field (1.5 screens). Past that a third of the field would sit off view at an edge.
const PAN = 90;
let camX = 0, bgPanX = 0;
const panOn = () => bioLook && !menuBg() && state !== 'hangar' && state !== 'gallery';
const fieldL = () => panOn() ? -PAN : 0, fieldR = () => panOn() ? W + PAN : W;
// Stage 2 waves were laid out for the 360 screen. spreadX stretches a wave's x out from the middle to fill the wider
// field (x 60 lands at 0, x 300 at 360) and keeps a big enemy m in from the field's edge. Off the bio stage it changes nothing.
const spreadX = (x, m) => panOn() ? clamp(W / 2 + (x - W / 2) * (W + 2 * PAN) / W, fieldL() + (m || 30), fieldR() - (m || 30)) : x;
function panUpdate(dt) {
  const tgt = panOn() && player.alive ? clamp((player.x - W / 2) / (W / 2 + PAN - 10), -1, 1) * PAN : panOn() ? camX : 0;
  camX += (tgt - camX) * Math.min(1, dt * 4);
  if (Math.abs(camX) < 0.01) camX = 0;
}
const camPx = () => PIX ? Math.round(camX * PXS) / PXS : camX;
