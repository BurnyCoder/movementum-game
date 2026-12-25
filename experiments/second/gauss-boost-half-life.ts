// Second version of sheet `gauss-boost-half-life`: the recoil of a charged gauss shot fired in the air.
// Sources: dlls/gauss.cpp, dlls/weapons.cpp and pm_shared/pm_shared.c of
// https://github.com/ValveSoftware/halflife ; the weapon runs after the move of the same tick
// (ReHLDS sv_user.cpp:1024 PM_Move, then :1035 PlayerPostThink -> CBasePlayerWeapon::ItemPostFrame).
import { add, flat, halfLifeTick, hlStart, mul, play, U, view, world, type Result, type Sheet, type Tick } from './a-tools';

/** Other readings, filled in by `run`. */
export const variants: Record<string, number> = {};

export function run(s: Sheet): Result {
  // ASSUMPTION: single player, where a full charge takes 4 s and the recoil never changes the upward speed.
  variants['multiplayer (full charge after 1.5 s, recoil also up)'] = playGauss(s, true).value;
  return playGauss(s, false);
}

/** Also used by `quickgauss-half-life`, whose sheet presses the extra key "load". */
export function playGauss(s: Sheet, multiplayer: boolean): Result {
  const room = world(s), p = hlStart(s);
  const fullCharge = multiplayer ? 1.5 : 4; // GetFullChargeTime, gauss.cpp:46
  // ASSUMPTION: the weapon is out and ready at the start and there is enough ammunition to finish the charge.
  const gun = { charging: false, start: 0, idleAfter: 0 }; // m_fInAttack, m_flStartCharge, m_flTimeWeaponIdle
  let loadHeld = false;

  /** CGauss::StartFire, gauss.cpp:312: damage 200 at full charge, less before; recoil 5 u/s per point of damage. */
  function fire(k: Tick, time: number): void {
    const charged = time - Math.min(gun.start, time);
    const damage = charged > fullCharge ? 200 : 200 * charged / fullCharge;
    const up = p.vel[2];
    p.vel = add(p.vel, mul(view(k.yaw, k.pitch).forward, -5 * damage));
    if (!multiplayer) p.vel[2] = up;
    gun.charging = false;
    gun.idleAfter = time + 2;
  }

  return play(s, k => {
    // ASSUMPTION: the clock of the game is 0 at the start of the run.
    const time = k.n * s.tick;
    const load = k.keys.has('load');
    // Loading a saved game keeps the player and the weapon, but the start of the charge is not in the save
    // table (dlls/weapons.cpp:1612 is commented out; hldoc weapons.rst, "quick gauss"), so it comes back as 0.
    // ASSUMPTION: "load" is a save and a load at the moment of the press, before the tick is played.
    if (load && !loadHeld) gun.start = 0;
    loadHeld = load;

    halfLifeTick(p, k, s.tick, room);
    if (k.keys.has('alt')) { // CGauss::SecondaryAttack, gauss.cpp:172
      if (!gun.charging) { gun.charging = true; gun.start = time; gun.idleAfter = time + 0.5; }
      if (gun.start < time - 10) throw new Error('charged too long'); // the gun would hurt the player
    } else if (gun.charging && gun.idleAfter <= time) fire(k, time); // CGauss::WeaponIdle, gauss.cpp:557
    return flat(p.vel) * U;
  });
}
