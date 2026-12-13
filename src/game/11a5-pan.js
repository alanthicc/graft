// ---------- the side pan (bio test stage only) ----------
// Dec 13 (Pat 10:23 AM: "does the game feel too cramped?... should the playing field shift in that direction to
// reveal more game able area? Like in dodonpachi"; 10:24 AM "Yes"): in the bio Stage 2 the field is 480 wide, 60 more
// on each side of the 360 screen. The view slides up to 60 toward the side you fly to, eased, so the ship can step
// round the big bosses without the art shrinking. The far background slides half as far (with mirrored edges), and
// the HUD, banners and screen flashes stay where they are. Enemies still enter and aim as before.
const PAN = 60;
let camX = 0, bgPanX = 0;
const panOn = () => bioLook && !menuBg() && state !== 'hangar' && state !== 'gallery';
const fieldL = () => panOn() ? -PAN : 0, fieldR = () => panOn() ? W + PAN : W;
function panUpdate(dt) {
  const tgt = panOn() && player.alive ? clamp((player.x - W / 2) / (W / 2 + PAN - 10), -1, 1) * PAN : panOn() ? camX : 0;
  camX += (tgt - camX) * Math.min(1, dt * 4);
  if (Math.abs(camX) < 0.01) camX = 0;
}
const camPx = () => PIX ? Math.round(camX * PXS) / PXS : camX;
