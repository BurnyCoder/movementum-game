/**
 * Runs two public re-implementations on the starts and inputs that experiments/public.ts prepared:
 *   prismarine-physics (https://github.com/PrismarineJS/prismarine-physics, MIT): gliding with an elytra in Minecraft
 *   lr-core (https://github.com/conundrumer/lr-core, MIT): the physics of Line Rider
 * Usage: node reference.mjs <tasks.json> <answers.json>. Units here are those of the games: blocks or pixels, per tick.
 */
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';

const need = createRequire(import.meta.url), tasks = JSON.parse(readFileSync(process.argv[2], 'utf8')), VERSION = '1.13.2';
const { Physics, PlayerState } = need('prismarine-physics'), { Vec3 } = need('vec3'), minecraft = need('minecraft-data')(VERSION);
const lineRider = need('lr-core/line-rider-engine'), { CollisionPoint } = need('lr-core/line-rider-engine/states');

/** Empty sky: every block is air. */
const sky = { getBlock: (position) => ({ type: 0, metadata: 0, position, shapes: [], boundingBox: 'empty' }) };
function glide({ start, views, rocket }) {
  const physics = Physics(minecraft, sky), keys = { forward: false, back: false, left: false, right: false, jump: false, sprint: false, sneak: false }, slots = [];
  slots[6] = { name: 'elytra' };
  const bot = {
    version: VERSION, jumpTicks: 0, jumpQueued: false, fireworkRocketDuration: rocket ? 1e6 : 0, inventory: { slots },
    entity: { position: new Vec3(0, 200, 0), velocity: new Vec3(...start), onGround: false, isInWater: false, isInLava: false, isInWeb: false, isCollidedHorizontally: false, isCollidedVertically: false, elytraFlying: true, yaw: 0, pitch: 0, attributes: {}, effects: {} },
  };
  return views.map(([yaw, pitch]) => {
    bot.entity.yaw = yaw; bot.entity.pitch = pitch;
    physics.simulatePlayer(new PlayerState(bot, keys), sky).apply(bot);
    const { x, y, z } = bot.entity.velocity;
    return [x, y, z];
  });
}

/** One contact point of a sled and a few lines; y points down. Returns its velocity after "frames" frames. */
function ride({ position, velocity, lines, frames }) {
  const Engine = lineRider.default;
  let engine = new Engine().setConstraints([]).setInitialStates([new CollisionPoint({ id: 'P', x: 0, y: 0, friction: 0 }, { position, velocity })]);
  engine = engine.addLine(lines.map((l, id) => lineRider.createLineFromJson({ id, type: l.red ? lineRider.LineTypes.ACC : lineRider.LineTypes.SOLID, ...l })));
  const p = engine.getStateMapAtFrame(frames).get('P');
  return [p.pos.x - p.prevPos.x, p.pos.y - p.prevPos.y];
}
writeFileSync(process.argv[3], JSON.stringify({ glides: tasks.glides.map(glide), rides: tasks.rides.map(ride) }));
