// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is learning five very different vehicles through graded exams in one big neon world, then fighting on foot, fun for a whole rank?
// Date: 2026-12-24
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Every machine and weapon is invented: the numbers are picked for play, not taken from real ones.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.55, min: 0, max: 1, step: 0.05 },
  music_volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  sfx_volume: { value: 0.8, min: 0, max: 1, step: 0.05 },
  mouse_sens: { value: 1, min: 0.2, max: 3, step: 0.1 },
  gravity: { value: 18, min: 8, max: 30, step: 0.5 }, // m/s2, for cars, shells and jumps

  // Street cars. Speeds in m/s, accelerations in m/s2, turns in radians a second.
  car_speed: { value: 62, min: 30, max: 110, step: 1 },
  car_accel: { value: 21, min: 8, max: 45, step: 0.5 },
  car_brake: { value: 38, min: 15, max: 70, step: 1 },
  car_turn: { value: 2.05, min: 1, max: 4, step: 0.05 },
  car_grip: { value: 6.2, min: 1, max: 14, step: 0.2 }, // how fast sideways speed dies
  car_slide_grip: { value: 1.5, min: 0.3, max: 6, step: 0.1 }, // the same with the handbrake on
  wall_turn: { value: 1, min: 0, max: 3, step: 0.1 }, // how hard a wall turns a machine's nose along it
  car_boost: { value: 1.45, min: 1, max: 2.5, step: 0.05 },
  boost_time: { value: 3.2, min: 1, max: 8, step: 0.2 }, // seconds in a full tank
  boost_refill: { value: 0.16, min: 0.02, max: 0.6, step: 0.02 }, // a second

  // Tank
  tank_speed: { value: 24, min: 8, max: 45, step: 1 },
  tank_accel: { value: 13, min: 4, max: 30, step: 0.5 },
  tank_turn: { value: 1.15, min: 0.4, max: 2.5, step: 0.05 },
  turret_turn: { value: 1.9, min: 0.5, max: 5, step: 0.1 },
  shell_speed: { value: 210, min: 80, max: 400, step: 10 },
  shell_reload: { value: 1.5, min: 0.3, max: 4, step: 0.1 },
  shell_damage: { value: 120, min: 20, max: 400, step: 10 },
  range_keep: { value: 2, min: 0, max: 8, step: 0.25 }, // seconds the gun stays laid for an enemy's distance after the circle has left it, so that you can aim ahead

  // Boat
  boat_speed: { value: 42, min: 15, max: 80, step: 1 },
  boat_accel: { value: 15, min: 4, max: 30, step: 0.5 },
  boat_turn: { value: 1.25, min: 0.4, max: 3, step: 0.05 },

  // Things that fly
  jet_speed: { value: 190, min: 90, max: 320, step: 5 },
  jet_turn: { value: 1.15, min: 0.4, max: 2.5, step: 0.05 },
  plane_speed: { value: 88, min: 45, max: 140, step: 2 },
  plane_turn: { value: 0.95, min: 0.3, max: 2, step: 0.05 },
  drone_speed: { value: 27, min: 10, max: 60, step: 1 },
  drone_accel: { value: 3.4, min: 1, max: 9, step: 0.2 }, // how fast it takes up a new speed
  gunship_speed: { value: 58, min: 25, max: 110, step: 1 },
  gunship_accel: { value: 1.7, min: 0.5, max: 6, step: 0.1 },
  seeker_turn: { value: 1.7, min: 0.4, max: 4, step: 0.1 },
  lock_time: { value: 1.0, min: 0.2, max: 3, step: 0.1 },
  lock_switch: { value: 0.35, min: 0, max: 2, step: 0.05 }, // seconds the circle rests on another target before the seekers change over to it
  air_near: { value: 0.35, min: 0, max: 1, step: 0.05 }, // in the air: how much nearer counts against closer to the nose (radians a kilometre)

  // How much each machine can take, and what its weapons do. All invented.
  car_hp: { value: 220, min: 50, max: 800, step: 10 },
  tank_hp: { value: 700, min: 150, max: 2000, step: 25 },
  boat_hp: { value: 420, min: 100, max: 1500, step: 20 },
  plane_hp: { value: 260, min: 60, max: 900, step: 10 },
  jet_hp: { value: 300, min: 60, max: 900, step: 10 },
  gunship_hp: { value: 420, min: 100, max: 1500, step: 20 },
  drone_hp: { value: 60, min: 10, max: 300, step: 5 },
  drone_wide: { value: 0.045, min: 0, max: 0.2, step: 0.005 }, // how far shots go wide of a drone at speed, on the field (m for each m/s)
  gun_damage: { value: 11, min: 2, max: 40, step: 1 }, // one pulse bolt from a machine
  dart_damage: { value: 130, min: 20, max: 400, step: 10 }, // a seeker
  cube_damage: { value: 110, min: 20, max: 400, step: 10 }, // a drone's logic cube
  cube_break: { value: 2.2, min: 1, max: 6, step: 0.1 }, // times that, against a relay, a silo or a spire
  dart_reload: { value: 1.1, min: 0.2, max: 5, step: 0.1 },
  flare_reload: { value: 6, min: 1, max: 20, step: 0.5 },

  // On foot
  walk_speed: { value: 5.4, min: 3, max: 9, step: 0.1 },
  sprint_speed: { value: 9, min: 5, max: 14, step: 0.1 },
  swim_time: { value: 3.5, min: 1, max: 20, step: 0.5 }, // seconds in deep water before you are put back on dry land
  fire_buffer: { value: 0.2, min: 0, max: 0.5, step: 0.02 }, // a trigger press this many seconds early still fires
  jump_speed: { value: 7.4, min: 4, max: 12, step: 0.1 },
  foot_hp: { value: 100, min: 20, max: 400, step: 5 },
  foot_shield: { value: 75, min: 0, max: 300, step: 5 },
  rifle_damage: { value: 17, min: 4, max: 60, step: 1 }, // ITERATOR
  shotgun_damage: { value: 13, min: 3, max: 50, step: 1 }, // DIVIDER, each of ten pieces
  rail_damage: { value: 130, min: 20, max: 400, step: 5 }, // TANGENT
  launcher_damage: { value: 120, min: 20, max: 400, step: 5 }, // FACTORIAL
  grenade_damage: { value: 140, min: 20, max: 400, step: 5 }, // INTEGRAL
  shield_delay: { value: 3.5, min: 1, max: 10, step: 0.5 }, // seconds without a hit before it refills
  shield_refill: { value: 32, min: 5, max: 100, step: 1 }, // a second

  // The enemy's machines: how much they take
  trooper_hp: { value: 60, min: 10, max: 300, step: 5 },
  skitter_hp: { value: 22, min: 5, max: 100, step: 1 },
  skitter_leap: { value: 15, min: 8, max: 26, step: 0.5 }, // how fast it jumps at you (m/s)
  sentry_hp: { value: 170, min: 40, max: 800, step: 10 },
  moth_hp: { value: 45, min: 10, max: 300, step: 5 },
  moth_turns: { value: 0.7, min: 0, max: 3, step: 0.05 }, // when one drone opens fire, the others wait this long (s): a swarm never fires as one
  moth_wide: { value: 0.02, min: 0, max: 0.1, step: 0.005 }, // how far their shots go wide of something fast, on the field (m for each m/s)
  boat_wide: { value: 0.11, min: 0, max: 0.3, step: 0.01 }, // the same for a boat, on both maps: she is far bigger than a car
  mend_share: { value: 0.22, min: 0, max: 1, step: 0.01 }, // how much of its hull a machine gets back from a repair it drives through
  raider_hp: { value: 120, min: 30, max: 600, step: 10 },
  raider_turns: { value: 0.5, min: 0, max: 3, step: 0.05 }, // when one raider or hauler opens fire, the others of its kind wait this long (s)
  hauler_hp: { value: 260, min: 50, max: 1200, step: 10 },
  hauler_blind: { value: 17, min: 0, max: 40, step: 1 }, // closer than this behind a hauler, its gun cannot reach you (m)
  ntank_hp: { value: 340, min: 80, max: 1500, step: 10 },
  njet_hp: { value: 130, min: 30, max: 800, step: 10 },
  nboat_hp: { value: 300, min: 60, max: 1500, step: 10 },
  spire_hp: { value: 260, min: 60, max: 1500, step: 10 },
  golem_hp: { value: 900, min: 200, max: 4000, step: 50 },
  boss_hp: { value: 5200, min: 1000, max: 20000, step: 100 },
  relay_hp: { value: 220, min: 40, max: 1200, step: 10 },
  silo_hp: { value: 420, min: 80, max: 2000, step: 10 },
  core_hp: { value: 900, min: 100, max: 5000, step: 50 },
  // Only on the second map
  frigate_hp: { value: 1500, min: 200, max: 8000, step: 50 },
  divisor_hp: { value: 3600, min: 500, max: 20000, step: 100 }, // the flagship
  gunpit_hp: { value: 520, min: 80, max: 3000, step: 20 },
  radar_hp: { value: 240, min: 40, max: 1500, step: 10 },
  fuel_hp: { value: 200, min: 40, max: 1500, step: 10 },
  parked_hp: { value: 150, min: 30, max: 1000, step: 10 },
  rack_hp: { value: 320, min: 40, max: 2000, step: 10 },
  rack_range: { value: 430, min: 100, max: 1200, step: 10 }, // a drone rack starts breeding when you are this close (m)
  rack_most: { value: 4, min: 1, max: 16, step: 1 }, // and stops while this many of its drones fly
  sea_skim: { value: 22, min: 0, max: 120, step: 1 }, // metres above the water: below this a ship's seekers cannot find you
  ally_damage: { value: 45, min: 0, max: 200, step: 5 }, // one shell from a friend's tank
  catapult: { value: 2.6, min: 1, max: 6, step: 0.1 }, // times a jet's usual push, on our ship's deck
  dust_veil: { value: 0.05, min: 0, max: 0.3, step: 0.01 }, // how far shots go wide while a landed gunship stands in her own dust
  flypast: { value: 38, min: 0, max: 300, step: 2 }, // seconds, more or less, between friends flying past; 0: never
  bolt_damage: { value: 7, min: 1, max: 40, step: 0.5 }, // one of its bolts
  foe_shell_damage: { value: 60, min: 10, max: 300, step: 5 },
  foe_dart_damage: { value: 55, min: 10, max: 300, step: 5 },
  golem_dart_damage: { value: 26, min: 5, max: 150, step: 1 }, // each of the four from its back
  golem_dart_speed: { value: 70, min: 25, max: 160, step: 5 }, // at a machine in the open; slower under a cave's roof and at someone on foot
  golem_dart_turn: { value: 1.25, min: 0.4, max: 4, step: 0.05 },

  // The challenge
  foe_damage: { value: 1, min: 0.2, max: 3, step: 0.05 },
  foe_health: { value: 1, min: 0.3, max: 3, step: 0.05 },
  foe_aim: { value: 1, min: 0.2, max: 2, step: 0.05 }, // 1: as built; higher is sharper
  foe_share: { value: 0.6, min: 0, max: 1, step: 0.05 }, // how often a big enemy gun picks a friend's tank instead of you
  field_gun_hp: { value: 330, min: 80, max: 3000, step: 10 }, // the lighter gun dug in on land
  foe_sight: { value: 1, min: 0.3, max: 2, step: 0.05 },
  near_miss: { value: 9, min: 0, max: 30, step: 1 }, // your shots landing this close wake somebody who has not seen you (m)
  reset_room: { value: 22, min: 0, max: 60, step: 2 }, // metres of free way ahead that a place needs, so that R may bring you back to it
  reset_flat: { value: 0.82, min: 0, max: 1, step: 0.02 }, // how level that place must be: 1 is flat, 0.82 is a slope of 35 degrees
  reset_cover: { value: 2, min: 0, max: 8, step: 0.5 }, // seconds the enemy holds its fire after you are put back
  wood_hides: { value: 45, min: 5, max: 300, step: 5 }, // metres of wood in the way that hide you from an enemy, and an enemy from you
  up_engine: { value: 0.05, min: 0, max: 0.2, step: 0.01 }, // what one engine upgrade adds
  up_armour: { value: 0.15, min: 0, max: 0.4, step: 0.01 },
  up_guns: { value: 0.12, min: 0, max: 0.3, step: 0.01 },
  par_scale: { value: 1, min: 0.5, max: 2, step: 0.05 }, // stretches every exam's par time
  retake_cost: { value: 12, min: 0, max: 40, step: 1 }, // marks lost each time a machine is lost

  mark_time: { value: 45, min: 0, max: 100, step: 1 }, // how the 100 marks are shared out
  mark_aim: { value: 25, min: 0, max: 100, step: 1 },
  mark_care: { value: 30, min: 0, max: 100, step: 1 },
  mark_hit_rate: { value: 0.42, min: 0.1, max: 1, step: 0.02 }, // share of shots on target that earns full marks for aim
  grade_s: { value: 90, min: 50, max: 100, step: 1 }, // marks needed
  grade_a: { value: 78, min: 40, max: 100, step: 1 },
  grade_b: { value: 62, min: 20, max: 100, step: 1 },
  grade_c: { value: 45, min: 0, max: 100, step: 1 },
  pay_scale: { value: 1, min: 0.2, max: 5, step: 0.1 },

  // The look
  neon: { value: 1, min: 0, max: 2.5, step: 0.05 }, // contour lines, grids and edges
  torch: { value: 20, min: 0, max: 80, step: 1 }, // your light underground, on foot
  headlights: { value: 40, min: 0, max: 160, step: 2 }, // and from a machine
  lamp_light: { value: 90, min: 0, max: 400, step: 5 }, // from the nearest street lamp
  foe_glow: { value: 0.7, min: 0, max: 2, step: 0.05 }, // how brightly enemies glow when they are far away
  eye_adapt: { value: 0.75, min: 0, max: 3, step: 0.05 }, // how much lighter deep shade under trees gets once your eyes are used to it
  bloom: { value: 0.42, min: 0, max: 1.5, step: 0.02 },
  fog: { value: 1, min: 0, max: 3, step: 0.05 },
  vectors: { value: 1, min: 0, max: 1, step: 1 }, // the arrows drawn on your machine
  auto_fps_low: { value: 50, min: 25, max: 100, step: 1 }, // AUTO graphics: below this many pictures a second it looks for the reason
  auto_fps_high: { value: 57, min: 30, max: 140, step: 1 }, // and above this many it brings sharpness back
  auto_share: { value: 0.6, min: 0.3, max: 0.95, step: 0.05 }, // drawing counts as the reason when it takes this share of the time
  auto_first: { value: 11, min: 3, max: 30, step: 1 }, // what one picture should cost at the start, in milliseconds
};
