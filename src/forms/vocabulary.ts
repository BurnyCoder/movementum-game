/**
 * The versioned list of everything a row may say: twelve forms with their sliders, the shared rule card, and the
 * readings, directions and events that sliders can refer to.
 *
 * Why one file: the row checker, the slider cards in the game, the glitch finder and the "how much did the forms grow?"
 * experiment all read this list. Nothing here knows a game or a glitch; those names exist only in data/.
 * Research behind the forms: research/general-forms-draft.json and research/rows-problems.json.
 */

/** Raised whenever a slider, reading, direction or event is added; the change is logged in docs/forms-changelog.md. */
export const VOCABULARY_VERSION = 1;

/** What a number measures. The simulation works in metres, seconds, kilograms and radians; rows may use any listed unit. */
export type Dimension = 'speed' | 'accel' | 'length' | 'time' | 'rate' | 'angle' | 'spin' | 'factor' | 'count' | 'drag' | 'any';

/** How a slider is filled in: a number (or expression), one of some words, a direction, yes/no, or structured data. */
export type SliderKind = 'number' | 'choice' | 'direction' | 'flag' | 'text' | 'list' | 'map';

export interface Slider {
  kind: SliderKind;
  /** Only for numbers: what is measured. */
  dim?: Dimension;
  /** The value that does nothing (or leaves the original behaviour alone). */
  neutral: number | string | boolean | null;
  /** Sensible range for the slider in the game; typing a value outside is allowed. */
  range?: [number, number];
  choices?: readonly string[];
  /** One plain sentence shown on the card. */
  help: string;
}

const num = (dim: Dimension, neutral: number | string | null, lo: number, hi: number, help: string): Slider => ({ kind: 'number', dim, neutral, range: [lo, hi], help });
const pick = (choices: readonly string[], help: string): Slider => ({ kind: 'choice', neutral: choices[0]!, choices, help });
const axis = (neutral: string | null, help: string): Slider => ({ kind: 'direction', neutral, help });
const flag = (help: string, neutral = false): Slider => ({ kind: 'flag', neutral, help });
const text = (help: string): Slider => ({ kind: 'text', neutral: null, help });
const list = (help: string): Slider => ({ kind: 'list', neutral: null, help });
const map = (help: string): Slider => ({ kind: 'map', neutral: null, help });

/** Named moments inside one tick, in the default order. A rule may pick any of them, or several. */
export const SLOTS = [
  'input', 'timers', 'blast', 'stuck', 'ground', 'jump', 'state', 'friction', 'accelerate', 'force',
  'before move', 'move', 'hit', 'after move', 'late force', 'landing', 'end',
] as const;
export type Slot = (typeof SLOTS)[number];

/** Settings every rule has, whatever its form. */
export const CARD: Record<string, Slider> = {
  when: { kind: 'list', neutral: 'tick', help: 'The event that starts the rule. "tick" means every step.' },
  if: list('Conditions that must all hold. A list inside the list means "one of these".'),
  slot: { kind: 'list', neutral: null, help: 'Where in the tick the rule runs. Several slots are allowed.' },
  tag: text('What part this rule plays (friction, gravity, limit ...), so that an action can mute it.'),
  strength: num('factor', 1, 0, 3, '0 is off, 1 is the original, more exaggerates as far as it can. What kicks, blasts, memories and settings take away goes on by equal shares. A pull does more of the same in each step and can stop you. Actions, places, choices, stored numbers that are set, timers and limits that are normally "none" are only on or off: any strength above 0 is the original.'),
  delay: num('time', 0, 0, 2, 'Wait this long after the event.'),
  lasts: num('time', 0, 0, 5, 'Keep running this long after the event instead of once.'),
  spread: num('time', 0, 0, 2, 'Pay the change out over this long instead of at once.'),
  early: num('time', 0, 0, 0.5, 'An event this much too early still counts once the conditions hold.'),
  late: num('time', 0, 0, 0.5, 'The conditions may have ended this long ago.'),
  cooldown: num('time', 0, 0, 30, 'Shortest time between two uses.'),
  uses: num('count', null, 1, 10, 'How often it may run before it is refilled.'),
  refill: list('Events that give the uses back.'),
  reset: list('Events that end the cooldown.'),
  every: num('time', 0, 0, 10, 'Run only this often, on its own clock.'),
  repeat: num('count', 1, 1, 500, 'Uses per tick.'),
  keepIf: { kind: 'list', neutral: null, help: 'Keep the change only if this quantity went up or down.' },
  then: list('Events this rule raises after it ran.'),
  each: pick(['tick', 'substep'], 'Run once per tick, or once per collision substep.'),
  clock: pick(['time', 'tick'], 'Amounts are per second, or a fixed amount per use.'),
  on: pick(['self', 'other', 'both'], 'Only for the rules of thrown things: whom it moves when it goes off. You, everybody else, or both.'),
};

export const FORM_IDS = ['pull', 'kick', 'turn', 'memory', 'blast', 'spring', 'carry', 'ground', 'hit', 'action', 'clock', 'place'] as const;
export type FormId = (typeof FORM_IDS)[number];
/** Rules of these forms do nothing themselves. They answer questions of the simulation, such as "how steep may a floor be?". */
export const ANSWERS = ['ground', 'hit', 'clock'] as const satisfies readonly FormId[];
const ACTING = ['slot', 'spread', 'early', 'late', 'cooldown', 'uses', 'refill', 'reset', 'every', 'repeat', 'keepIf', 'then', 'each', 'clock'];
/** Sliders of the rule card without a meaning for this form: what says how or how often a rule acts. The ground is asked about in two slots, so that one counts. */
export const idle = (form: FormId, key: string): boolean => (ANSWERS as readonly string[]).includes(form) && ACTING.includes(key) && !(form === 'ground' && key === 'slot');

export interface FormInfo {
  title: string;
  plain: string;
  formula: string;
  slot: Slot;
  sliders: Record<string, Slider>;
}

export const FORMS: Record<FormId, FormInfo> = {
  pull: {
    title: 'Pull toward a speed',
    plain: 'Speed limit, friction and engine in one. A limit of 0 is friction; no limit is an engine.',
    formula: 'gap = limit - measured speed; change = min(largest, (base + share x gap + drag x gap^2) x time), at most reach x gap; base and share differ above and below the limit',
    slot: 'accelerate',
    sliders: {
      measure: axis('flat', 'Which part of your speed is compared with the limit: flat, total, or along a direction.'),
      limit: num('speed', null, -100, 100, 'The speed it pulls toward. Empty means no limit.'),
      push: axis(null, 'Direction of the correction. Empty means the measured direction.'),
      baseBelow: num('accel', 0, 0, 200, 'Push while below the limit.'),
      baseAbove: num('accel', 0, 0, 200, 'Correction while above the limit.'),
      shareBelow: num('rate', 0, -15, 60, 'Extra push per missing metre per second.'),
      shareAbove: num('rate', 0, -15, 60, 'Extra correction per metre per second too fast.'),
      drag: num('drag', 0, -0.1, 0.1, 'Correction that grows with the square of the speed.'),
      lowest: num('speed', 0, 0, 5, 'Speeds under this count as this, so that things come to rest.'),
      largest: num('speed', 'none', 0, 50, 'Largest change per use.'),
      reach: num('factor', 1, 0, 3, 'How far it may go toward the limit. More than 1 overshoots.'),
      sideways: num('factor', 0, 0, 1.5, 'How much of the speed crosswise to the measured direction is corrected as well.'),
      relativeTo: axis(null, 'Measure speed against this moving thing instead of the world (ground, touched, held, wind, giver), or against a direction.'),
      relativeScale: num('factor', 1, -5, 5, 'Multiple of that thing\'s speed. For a direction it is the speed itself.'),
      verticalCounts: num('factor', 1, 0, 1, 'How much of your up and down speed is measured.'),
      verticalChanges: num('factor', 1, 0, 1, 'How much of the correction reaches your up and down speed.'),
      test: pick(['from here on', 'only exactly here'], 'Whether the limit stops you beyond it, or only when hit exactly.'),
      stopBelow: num('speed', 0, 0, 1, 'Slower than this becomes a full stop.'),
      wholeShrinks: flag('A loss shrinks your whole speed by the same share, up and down included, even if only the flat part is measured.'),
      eachAxis: flag('Every direction of the world is handled on its own, as if they were separate speeds.'),
    },
  },
  kick: {
    title: 'Kick',
    plain: 'A change at one moment: keep part of the old speed, add some, hold it between a floor and a ceiling.',
    formula: 'for each direction: new = clamp(keep x old + add, floor, ceiling)',
    slot: 'jump',
    sliders: {
      parts: list('One entry per direction: axis, keep, add, floor, ceiling.'),
      axis: axis('up', 'Direction of a single-part kick.'),
      keep: num('factor', 1, -3, 5, 'Share of the old speed that stays.'),
      add: num('speed', 0, -50, 50, 'Speed added.'),
      floor: num('speed', '-none', -50, 50, 'At least this fast afterwards.'),
      ceiling: num('speed', 'none', 0, 100, 'At most this fast afterwards.'),
      largest: num('speed', 'none', 0, 100, 'Largest change per use.'),
      total: num('speed', 'none', 0, 1000, 'Total speed may not end above this.'),
      other: num('factor', 0, 0, 1, 'Share of the opposite kick the other body feels.'),
    },
  },
  turn: {
    title: 'Turn',
    plain: 'Steer without paying speed.',
    formula: 'goal = blend of your motion and the new direction; move toward it by at most the largest change',
    slot: 'accelerate',
    sliders: {
      what: pick(['velocity', 'facing'], 'What turns.'),
      toward: axis('keys', 'Where to turn to.'),
      share: num('factor', 0, 0, 1, 'Share of the way per use.'),
      rate: num('spin', 0, 0, 20, 'Turn speed. Can be a curve of your speed.'),
      push: num('speed', 0, 0, 100, 'Sideways push that is then stretched back to the old speed.'),
      goalLength: num('factor', 0, 0, 1, '0 cuts the corner, 1 stretches the goal back to your old speed.'),
      largest: num('speed', 'none', 0, 100, 'Largest change per use.'),
      lowestKept: num('factor', 0, 0, 1, 'At least this share of the old speed stays.'),
      highestKept: num('factor', 'none', 0, 3, 'At most this share of the old speed stays.'),
      vertical: flag('Turn up and down speed too.'),
    },
  },
  memory: {
    title: 'Memory',
    plain: 'A stored number: charge, timer, buff or leftover.',
    formula: 'value = clamp(keep x value + add + (fill - leak - leakShare x value) x time, smallest, largest)',
    slot: 'timers',
    sliders: {
      name: text('Which stored value this is.'),
      set: num('any', null, 0, 100, 'Replace the value with this.'),
      keep: num('factor', 1, -2, 2, 'Share of the old value that stays.'),
      add: num('any', 0, -100, 100, 'Added once per use.'),
      fill: num('any', 0, 0, 1000, 'Added per second.'),
      leak: num('any', 0, 0, 1000, 'Taken away per second, never past the smallest value.'),
      leakShare: num('rate', 0, 0, 60, 'Share that leaks away per second.'),
      smallest: num('any', 0, -1000, 1000, 'Lower end.'),
      largest: num('any', 'none', 0, 1000, 'Upper end.'),
      beyond: pick(['stop', 'wrap'], 'What happens past the ends: stop there, or wrap round like an old counter.'),
      grid: num('any', 0, 0, 1, 'The value is rounded to steps of this size.'),
    },
  },
  blast: {
    title: 'Blast',
    plain: 'An explosion or hit that pushes away from a point.',
    formula: 'push = direction x min(largest, damage(distance) x push per point x size factor) x after',
    slot: 'blast',
    sliders: {
      damage: num('any', 0, 0, 500, 'Damage points at the centre.'),
      falloff: list('Share of the damage over distance, as points of a curve from 0 to 1 of the reach.'),
      reach: num('length', 0, 0, 20, 'How far it reaches.'),
      measuredTo: pick(['nearest of feet and centre', 'centre', 'feet', 'your surface'], 'Which point of you the distance is measured to.'),
      aimedFrom: pick(['lifted point', 'where it hit'], 'Where the push comes from if the blast was lifted off the surface.'),
      walls: pick(['do not matter', 'block it'], 'Whether a wall between you and the blast protects you.'),
      reachTo: pick(['the same point', 'your surface'], 'What must be within reach: that same point, or any part of your body.'),
      aimOffset: num('length', 0, -1, 1, 'The push is aimed this far above your centre.'),
      lift: num('length', 0, 0, 3, 'The blast point is pulled off the surface by this.'),
      perPoint: num('speed', 0, 0, 0.5, 'Speed per damage point. May differ on the ground and in the air.'),
      sizePower: num('factor', 0, 0, 2, 'How much harder a smaller body is thrown.'),
      smallest: num('speed', 0, 0, 50, 'Smallest push.'),
      largest: num('speed', 'none', 0, 100, 'Largest push.'),
      largestUp: num('speed', 'none', 0, 100, 'Largest upward part.'),
      after: num('factor', 1, 0, 5, 'Factor applied after the limits.'),
      keep: num('factor', 1, 0, 5, 'Share of your old speed that stays.'),
    },
  },
  spring: {
    title: 'Spring and push-out',
    plain: 'Pull or push toward a point, a height or a surface: ropes, hover, suspension, being squeezed out of a wall.',
    formula: 'stretch = distance - rest; force = stiffness x stretch^power - damping x speed, or speed = share x stretch / time',
    slot: 'force',
    sliders: {
      target: pick(['overlap', 'anchor', 'height', 'path', 'tilt', 'held'], 'What it works on: depth inside a solid, a point, height above ground, a rail, your tilt, or the thing you hold.'),
      rest: num('length', 0, 0, 100, 'Length or height at which it does nothing.'),
      acts: pick(['both', 'too far', 'too close'], 'When it acts.'),
      direction: axis(null, 'Direction of the push. Empty means toward the target or out of the solid.'),
      result: pick(['force', 'speed', 'position'], 'What it changes.'),
      stiffness: num('any', 0, 0, 5000, 'Push per metre of stretch.'),
      power: num('factor', 1, -2, 3, 'Curve of the spring; 1 is an ordinary one.'),
      damping: num('rate', 0, 0, 100, 'Loss while it moves.'),
      factor: num('factor', 1, 0, 100, 'Extra factor, for example a curve of speed.'),
      share: num('factor', 0, 0, 3, 'Share of the overlap turned into speed per tick.'),
      dead: num('length', 0, 0, 0.1, 'Stretch that is ignored.'),
      largest: num('speed', 'none', 0, 50, 'Largest speed it may give.'),
      keep: num('factor', 1, 0, 1, 'Share of that speed you keep afterwards.'),
      other: num('factor', 0, 0, 1, 'Share of the push the other side feels.'),
      sum: num('factor', 0, 0, 1, '0 uses only the deepest overlap, 1 adds all of them.'),
      rounds: num('count', 1, 1, 10, 'Overlaps are looked for and solved this many times per use, so that one wall can push you into the next.'),
      snapTo: pick(['nearest way out', 'grid line ahead'], 'Which way a push-out goes.'),
      grid: num('length', 0, 0, 2, 'Tile size for "grid line ahead".'),
      letsGoAt: num('length', 'none', 0, 100, 'It breaks beyond this stretch.'),
    },
  },
  carry: {
    title: 'Carried along',
    plain: "Take on something else's motion: conveyors, lifts, wind, push zones, a moving wall.",
    formula: "for each direction: change = share x min(cap, giver's speed - already x your speed)",
    slot: 'before move',
    sliders: {
      giver: pick(['ground', 'zone', 'touched', 'held', 'trail', 'wind'], 'Whose motion you take on.'),
      sideways: num('factor', 0, -1, 3, 'Share of its sideways speed.'),
      up: num('factor', 0, -1, 3, 'Share of its upward speed.'),
      down: num('factor', 0, -1, 3, 'Share of its downward speed.'),
      capSideways: num('speed', 'none', 0, 100, 'Largest sideways speed taken.'),
      capUp: num('speed', 'none', 0, 100, 'Largest upward speed taken.'),
      already: num('factor', 0, 0, 1, 'Leave out the part you already have.'),
      as: pick(['moves you', 'your speed'], 'It only moves you while it lasts, or it becomes your own speed.'),
      remembered: num('time', 0, 0, 1, 'Still counts this long after contact.'),
    },
  },
  ground: {
    title: 'Ground check',
    plain: 'When you count as standing.',
    formula: 'standing = floor within the probe, slope not too steep, not moving away faster than the lift-off speed',
    slot: 'ground',
    sliders: {
      probe: num('length', 0, 0, 0.5, 'How far below you floor still counts.'),
      steepest: num('factor', 0.7, 0, 1, 'Smallest upward part of the floor normal that you can stand on (1 is flat).'),
      liftOff: num('speed', 'none', 0, 20, 'Moving away faster than this means you are not standing.'),
      alongNormal: num('factor', 0, 0, 1, 'Lift-off is measured straight up (0) or along the floor normal (1).'),
      snapDown: num('length', 0, 0, 1, 'Pulled down onto floor this close.'),
      snapUp: num('length', 0, 0, 30, 'Lifted onto floor this far above your feet.'),
      wipeUp: flag('Standing sets your up and down speed to zero.'),
      counts: pick(['as measured', 'always', 'never'], 'Force the answer.'),
    },
  },
  hit: {
    title: 'Hit response',
    plain: 'What a wall, floor or ceiling does to your speed.',
    formula: 'v = v - bounce x (part into the surface); then part of the lost speed is given back along the surface',
    slot: 'hit',
    sliders: {
      where: pick(['any', 'floor', 'wall', 'ceiling'], 'Which surfaces these values are for.'),
      bounce: num('factor', 1, 0, 2.5, '1 slides along the surface, 2 bounces fully.'),
      upward: num('factor', 0, 0, 1, 'Direction of the bounce, from surface normal (0) to straight up (1).'),
      lossAlong: num('factor', 0, 0, 1, 'Speed lost along the surface, per unit of approach speed.'),
      givenBack: num('factor', 0, 0, 1.5, 'Share of the lost speed that comes back along the surface.'),
      oldWay: num('factor', 0, 0, 1, '1 gives it back in the old direction instead of along the surface.'),
      readBack: num('factor', 0, 0, 1, 'Stored speed is replaced by the distance really moved.'),
      blocked: pick(['slide', 'stay'], 'A blocked step slides on, or leaves you where you were.'),
      slideUses: pick(['rest of the step', 'whole step', 'whole tick'], 'How much time a slide may use: what is left of the step, the whole step again, or the whole tick, however small the steps are.'),
      stepUp: num('length', 0, 0, 1, 'Ledges this high are climbed without a jump.'),
      edgeDrop: num('length', 'none', 0, 200, 'A step that would leave no floor within this distance under your feet is refused.'),
      restStill: flag('No move at all while standing without flat speed.'),
      whenStuck: num('factor', 1, 0, 1, 'Share of your speed kept while you are stuck inside a solid.'),
      collide: pick(['along the path', 'end point only', 'nothing'], 'Whether collision looks along the way, only where you end up, or not at all.'),
      uphill: pick(['flat speed kept', 'total speed kept'], 'What a body that moved level keeps when it starts to climb a slope: walkers add the upward part, wheels turn their speed.'),
    },
  },
  action: {
    title: 'Action',
    plain: 'What your body is doing: a slide, a dash, a shield, being held in a wall.',
    formula: 'enter on an event; while active other rules are scaled, your shape changes and standing may be forced',
    slot: 'state',
    sliders: {
      name: text('Name of the action. Other rules can ask for it.'),
      end: flag('This rule ends the action instead of starting it.'),
      again: pick(['ignored', 'start over'], 'What happens if it is started while it already runs: nothing, or its time starts again.'),
      longest: num('time', 'none', 0, 10, 'Ends by itself after this long.'),
      shortest: num('time', 0, 0, 5, 'Cannot be ended or replaced before this.'),
      priority: num('count', 0, 0, 10, 'A running action with a higher number cannot be replaced.'),
      mutes: map('Factor per rule tag while it lasts: 0 switches those rules off. A formula is read again every tick, so rules can fade back in.'),
      standing: pick(['as measured', 'always', 'never'], 'Force the ground check while it lasts.'),
      height: num('factor', 1, 0.1, 2, 'Body height while it lasts.'),
      headStays: num('factor', 0, 0, 1, 'In the air: 0 keeps your feet in place, 1 keeps your head in place.'),
      beside: flag('Runs next to other actions instead of taking their place. Only its mutes count then.'),
    },
  },
  clock: {
    title: 'Clock and number grid',
    plain: 'How often the game thinks and how coarsely it stores numbers.',
    formula: 'substeps = max(fixed, floor(travel / largest travel) + 1); stored = round(value / grid) x grid',
    slot: 'input',
    sliders: {
      rate: num('count', null, 10, 1000, 'Ticks per second. A fixed number for the whole run; the last block that sets it wins.'),
      substeps: num('count', 1, 1, 16, 'Collision steps per tick.'),
      travel: num('length', 'none', 0.05, 5, 'Largest distance per substep.'),
      world: num('factor', 1, 0, 4, 'Speed of time for everything else. Several of these multiply.'),
      moving: num('factor', 1, 0, 4, 'Speed of time for your movement. Several of these multiply.'),
      gridSpeed: num('speed', 0, 0, 1, 'Your speed is rounded to steps of this size.'),
      gridWay: pick(['nearest', 'toward zero'], 'How speed is rounded: to the nearest step, or by cutting off the rest.'),
      gridPlace: num('length', 0, 0, 1, 'Your position is rounded to steps of this size.'),
      largestSpeed: num('speed', 'none', 0, 1000, 'Largest speed the number can hold.'),
      beyond: pick(['stop', 'wrap'], 'What happens past the largest speed.'),
      bank: num('count', 0, 0, 120, 'Unused ticks that may be saved up.'),
      spend: num('count', 1, 1, 60, 'Most ticks used at once.'),
      hold: list('Conditions under which time is saved instead of used.'),
    },
  },
  place: {
    title: 'Move to a place',
    plain: 'Be somewhere else in one step: portals, respawns, being pushed through a floor.',
    formula: 'position = target + offset, or the first free spot of a search; v = keep x v, turned with the exit',
    slot: 'after move',
    sliders: {
      what: pick(['you', 'anchor', 'saved place', 'held thing'], 'What is put there: you, the anchor of a rope, a remembered spot, or a loose thing you grab.'),
      to: pick(['here', 'last place', 'exit', 'anchor', 'saved', 'search', 'thrown', 'aim', 'nowhere'], 'Where to. "aim" is the first surface in the given direction; "nowhere" lets go.'),
      direction: axis('view', 'Direction of "aim".'),
      offset: list('Extra distance, as a direction and a length.'),
      search: list('Directions to try, in order.'),
      step: num('length', 0.025, 0.005, 1, 'Step size of the search.'),
      furthest: num('length', 0, 0, 50, 'How far each direction is searched, or how far the aim reaches.'),
      onFail: pick(['go back', 'stay there'], 'If nowhere is free: be where you were, or stay where the last direction ended.'),
      keep: num('factor', 1, 0, 3, 'Share of your speed that stays.'),
      turned: num('factor', 0, 0, 1, '1 turns your speed with the exit.'),
      smallest: num('speed', 0, 0, 100, 'Leave at least this fast.'),
      largest: num('speed', 'none', 0, 100, 'Leave at most this fast.'),
      throughFor: num('time', 0, 0, 2, 'Solids are ignored this long.'),
      through: pick(['everything', 'what you touch'], 'Which solids are ignored: all, or only the one you stand on or touch.'),
      give: pick(['nothing', 'swap', 'take its speed'], 'With a thrown thing: just go there, swap places, or take over its speed.'),
    },
  },
};

/** Numbers a rule can read from the world while it runs. Stored values are read as "mem:name", event ages as "since:event". */
export const READINGS: Record<string, { dim: Dimension; help: string }> = {
  'speed': { dim: 'speed', help: 'total speed' },
  'flat speed': { dim: 'speed', help: 'speed without the up and down part' },
  'up speed': { dim: 'speed', help: 'upward speed, negative while falling' },
  'fall speed': { dim: 'speed', help: 'downward speed, 0 while rising' },
  'drive': { dim: 'speed', help: 'signed speed along your facing, for bodies that store it as one number' },
  'wish speed': { dim: 'speed', help: 'speed your keys ask for' },
  'push so far': { dim: 'speed', help: 'change along your motion that this tick has made already' },
  'impact speed': { dim: 'speed', help: 'speed into the surface at the last hit' },
  'lost speed': { dim: 'speed', help: 'speed taken away by the last hit' },
  'real speed': { dim: 'speed', help: 'distance really moved in the last tick, per second' },
  'speed before': { dim: 'speed', help: 'total speed at the start of the tick' },
  'flat speed before': { dim: 'speed', help: 'flat speed at the start of the tick' },
  'giver speed': { dim: 'speed', help: 'speed of the thing you stand on or touch' },
  'gravity': { dim: 'accel', help: 'pull of all gravity rules here' },
  'dt': { dim: 'time', help: 'length of this step' },
  'time': { dim: 'time', help: 'time since the start' },
  'air time': { dim: 'time', help: 'time since you last stood' },
  'ground time': { dim: 'time', help: 'time since you landed' },
  'stuck time': { dim: 'time', help: 'time spent stuck inside a solid' },
  'height': { dim: 'length', help: 'height of your feet' },
  'above ground': { dim: 'length', help: 'distance from your feet to the floor' },
  'fallen': { dim: 'length', help: 'height lost since the highest point of this flight' },
  'depth': { dim: 'length', help: 'how deep you overlap a solid' },
  'distance': { dim: 'length', help: 'distance to the anchor point' },
  'travelled': { dim: 'length', help: 'distance moved since the start' },
  'body height': { dim: 'length', help: 'height of your body now' },
  'slope': { dim: 'factor', help: 'upward part of the surface normal, 1 is flat' },
  'climb': { dim: 'factor', help: 'how steeply your motion goes up the slope, negative downhill' },
  'support': { dim: 'factor', help: 'share of your foot that is on the ground' },
  'surface friction': { dim: 'factor', help: 'friction of the surface under you' },
  'mass': { dim: 'any', help: 'your mass' },
  'ledge': { dim: 'length', help: 'height above your feet of the ledge right in front of you, up to 3 m; 0 if there is none or no room on it' },
  'contacts': { dim: 'count', help: 'surfaces touched in the last step' },
  'view to travel': { dim: 'angle', help: 'angle between view and motion' },
  'keys to travel': { dim: 'angle', help: 'angle between pressed direction and motion' },
  'keys to facing': { dim: 'angle', help: 'angle between the pressed direction and where your body faces' },
  'view to wall': { dim: 'angle', help: 'angle between view and the way into the wall' },
  'view pitch': { dim: 'angle', help: 'how far up you look' },
  'slip': { dim: 'angle', help: 'angle between facing and motion' },
  'turn rate': { dim: 'spin', help: 'how fast your view turns' },
  'steer': { dim: 'factor', help: 'left and right input, -1 to 1' },
  'throttle': { dim: 'factor', help: 'forward and back input, -1 to 1' },
  'keys held': { dim: 'count', help: 'how many direction keys are held' },
  'blast distance': { dim: 'length', help: 'distance to the blast point' },
  'random': { dim: 'factor', help: 'repeatable random number from 0 to 1' },
};

/** Directions. Put "-" in front to flip one. Structured directions can blend, rotate or flatten these. */
export const AXES: Record<string, string> = {
  'up': 'straight up', 'down': 'straight down',
  'view': 'where you look, up and down included', 'facing': 'where your body points, flat',
  'side': 'to the right of your body', 'keys': 'the direction your keys ask for',
  'travel': 'your flat motion', 'motion': 'your motion, up and down included', 'beside travel': 'square to your flat motion, to the left',
  'normal': 'away from the surface you stand on or touched last', 'wall': 'away from the wall, flat', 'along wall': 'along the wall, the way you move',
  'downhill': 'down the slope under you', 'slope travel': 'your motion laid onto the slope under you',
  'anchor': 'toward the anchor point', 'around anchor': 'square to the line to the anchor, flat',
  'blast': 'away from the blast point', 'giver': 'the way the thing you touch moves', 'wind': 'the way the wind blows',
  'old motion': 'your motion at the start of this step', 'exit': 'out of the exit', 'gravity': 'the way gravity pulls',
};

/** Moving things that a Pull can measure your speed against ("relativeTo"). */
export const MOVERS: Record<string, string> = {
  'ground': 'what you stand on', 'touched': 'what you touched last', 'held': 'the thing you hold', 'wind': 'the wind', 'giver': 'whatever carried you last',
};
/** Things that can be measured by a Pull besides a direction. */
export const MEASURES = ['flat', 'speed', 'drive'] as const;

/** Events. "press:key", "release:key", "enter:tag", "leave:tag", "start:action", "end:action" and "x:anything" take a name. */
export const EVENTS: Record<string, string> = {
  'tick': 'every step', 'jump': 'a jump rule ran', 'takeoff': 'you stopped standing', 'land': 'you started standing',
  'wall': 'you touched a wall', 'ceiling': 'you touched a ceiling', 'hit': 'you touched anything',
  'stuck': 'you are inside a solid', 'unstuck': 'you got free', 'blast': 'a blast reached you',
  'place': 'you were moved to a place', 'throw': 'you threw something',
  'pause': 'the game was paused', 'resume': 'the game went on', 'load': 'a saved state was loaded',
};
export const EVENT_PREFIXES = ['press', 'release', 'enter', 'leave', 'start', 'end', 'x'] as const;

/** Yes/no facts for conditions. "key:jump", "action:slide", "in:water", "on:ice" take a name. Put "!" in front to negate. */
export const FACTS: Record<string, string> = {
  'standing': 'you count as standing', 'touching wall': 'a wall was touched in the last step', 'touching ceiling': 'a ceiling was touched in the last step',
  'stuck': 'you overlap a solid', 'crouched': 'your body is lowered', 'holding': 'you hold something', 'moving': 'you move at all',
  'rising': 'you move up', 'falling': 'you move down', 'keys pressed': 'any direction key is held', 'anchored': 'an anchor point is set',
};
export const FACT_PREFIXES = ['key', 'action', 'in', 'on'] as const;

/**
 * Buttons. The names say what the player presses, not what happens; rules decide that. "load" stands for saving and loading at once, and "pause"
 * for opening and closing a menu: both leave you where you are, but rules can listen to them (events load, pause and resume).
 */
export const KEYS = ['forward', 'back', 'left', 'right', 'jump', 'crouch', 'sprint', 'dash', 'fire', 'alt', 'use', 'swap', 'load', 'pause'] as const;
export type Key = (typeof KEYS)[number];
