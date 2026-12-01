// ---------- v45: no deaths under a white-out ----------
// Pat: "during the bright white flashes ... too often im getting killed while the screen is white and i cant see",
// and the bullets must clear while the white covers the screen, never blink out while you can still see them.
// The white overlay is min(0.8, flash * 2) (halved under reduced motion), so at FLASH_WASH it is 60% or more white:
//   - while it is that bright every enemy bullet is cancelled, the moment it is fired too
//   - while any white shows (FLASH_SAFE and up), and a beat after, nothing can kill the ship
//   - through a boss's whole staged death (the blasts and the white pulses) no new bullets come out at all,
//     and the ship cannot be hit; the bullets on screen went when the death began, under its own white flash
const FLASH_WASH = 0.3, FLASH_SAFE = 0.1;
let washSafe = 0;
const flashLevel = () => flash * (RM ? 0.5 : 1);
function bossDyingNow() { for (const e of enemies) if (e.boss && e.dying && !e.deathDone) return true; return false; }
// runs at the end of every play frame, after anything that can fire, before anything is drawn
function flashSafety(dt) {
  const f = flashLevel();
  if (f >= FLASH_WASH) { if (eBullets.length) cancelBullets(); washSafe = Math.max(washSafe, 0.3); }
  else if (f >= FLASH_SAFE) washSafe = Math.max(washSafe, 0.2);
  else washSafe = Math.max(0, washSafe - dt);
  if (bossDyingNow()) { eBullets.length = 0; washSafe = Math.max(washSafe, 0.3); }
}
const shipShielded = () => washSafe > 0 || flashLevel() >= FLASH_SAFE || bossDyingNow();
