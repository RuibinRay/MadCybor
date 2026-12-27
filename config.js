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
  wind_volume: { value: 1, min: 0, max: 3, step: 0.1 }, // the air that rushes by, and the ground under the wheels
  mouse_sens: { value: 1, min: 0.2, max: 3, step: 0.1 },
  view_angle: { value: 1, min: 0.8, max: 1.3, step: 0.05 }, // how wide you see, times what each machine has of its own
  gravity: { value: 18, min: 8, max: 30, step: 0.5 }, // m/s2, for cars, shells and jumps

  // Street cars. Speeds in m/s, accelerations in m/s2, turns in radians a second.
  car_speed: { value: 62, min: 30, max: 110, step: 1 },
  car_accel: { value: 21, min: 8, max: 45, step: 0.5 },
  car_brake: { value: 38, min: 15, max: 70, step: 1 },
  car_turn: { value: 2.05, min: 1, max: 4, step: 0.05 },
  car_grip: { value: 6.2, min: 1, max: 14, step: 0.2 }, // how fast sideways speed dies
  car_slide_grip: { value: 1.5, min: 0.3, max: 6, step: 0.1 }, // the same with the handbrake on
  car_rattle: { value: 1, min: 0, max: 3, step: 0.1 }, // how much a car or a tank shakes on rough ground
  car_pull: { value: 1, min: 0, max: 3, step: 0.1 }, // how far the camera falls back when you speed up, and closes in when you brake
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
  // The three kinds of seeker, each against a plain one (1). How one works is a rule of play: far or near, nimble or fast, fooled by flares or not. All invented.
  cos_damage: { value: 1, min: 0.2, max: 4, step: 0.05 }, // COSINE
  cos_range: { value: 0.75, min: 0.2, max: 3, step: 0.05 },
  cos_speed: { value: 1, min: 0.3, max: 3, step: 0.05 },
  cos_turn: { value: 1.35, min: 0.2, max: 3, step: 0.05 },
  cos_lock: { value: 0.7, min: 0.2, max: 3, step: 0.05 },
  cos_blast: { value: 1, min: 0.2, max: 5, step: 0.1 },
  cos_fool: { value: 1, min: 0, max: 1, step: 0.05 }, // how often a flare fools it
  sec_damage: { value: 1.2, min: 0.2, max: 4, step: 0.05 }, // SECANT
  sec_range: { value: 1.9, min: 0.2, max: 3, step: 0.05 },
  sec_speed: { value: 1.7, min: 0.3, max: 3, step: 0.05 },
  sec_turn: { value: 0.75, min: 0.2, max: 3, step: 0.05 },
  sec_lock: { value: 1.5, min: 0.2, max: 3, step: 0.05 },
  sec_blast: { value: 1.1, min: 0.2, max: 5, step: 0.1 },
  sec_fool: { value: 0.35, min: 0, max: 1, step: 0.05 },
  int_damage: { value: 2.3, min: 0.2, max: 5, step: 0.05 }, // INTEGRAL
  int_range: { value: 1, min: 0.2, max: 3, step: 0.05 },
  int_speed: { value: 0.75, min: 0.3, max: 3, step: 0.05 },
  int_turn: { value: 0.9, min: 0.2, max: 3, step: 0.05 },
  int_lock: { value: 1.1, min: 0.2, max: 3, step: 0.05 },
  int_blast: { value: 2.6, min: 0.2, max: 5, step: 0.1 },
  int_fool: { value: 0, min: 0, max: 1, step: 0.05 },

  // Radar
  radar_turn: { value: 2.2, min: 0.5, max: 8, step: 0.1 }, // seconds for the beam to go round once
  radar_range: { value: 2600, min: 400, max: 6000, step: 100 }, // metres, from a machine
  radar_foot: { value: 180, min: 40, max: 800, step: 10 }, // metres, on foot and from the drone
  radar_near: { value: 32, min: 0, max: 200, step: 2 }, // nearer than this you know of them without it
  radar_low: { value: 45, min: 0, max: 200, step: 5 }, // whatever flies lower than this stays hidden from it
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
  duck_speed: { value: 3, min: 0.5, max: 8, step: 0.1 }, // crouching: quiet, and faster than a guard on its round
  // Missions
  origin_hp: { value: 900, min: 100, max: 6000, step: 50 }, // what you guard in the first mission
  scout_range: { value: 130, min: 30, max: 400, step: 5 }, // from how far you can mark a guard by looking at it
  scout_time: { value: 1.1, min: 0.2, max: 5, step: 0.1 }, // and for how long you must look
  chief_speed: { value: 4.6, min: 1, max: 10, step: 0.1 }, // the Denominator, running for its car
  chief_walk: { value: 2.3, min: 0.5, max: 5, step: 0.1 }, // and on its round
  chase_far: { value: 420, min: 50, max: 2000, step: 10 }, // its car goes slower while you are further away than this (m)
  chase_slow: { value: 14, min: 4, max: 40, step: 1 }, // and this is how fast, then (m/s)
  yard_hold: { value: 48, min: 5, max: 240, step: 1 }, // seconds in the yard of the Kasbah until it is yours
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
  foe_share: { value: 0.6, min: 0, max: 1, step: 0.05 }, // how often an enemy picks one of your friends instead of you, when both are as near
  npc_most: { value: 5, min: 1, max: 40, step: 1 }, // so many of them aim at you at once while you have friends about; the others find somebody else
  npc_damage: { value: 0.4, min: 0.05, max: 2, step: 0.05 }, // what the two armies do to each other, against what you do: they wait for you to decide it
  friend_aim: { value: 1, min: 0.2, max: 2, step: 0.05 },
  last_digit_hp: { value: 3000, min: 600, max: 12000, step: 100 }, // the giant at the end of the last mission
  friend_room: { value: 1.9, min: 0, max: 5, step: 0.1 }, // friends on foot keep this far from your eyes (m)
  moth_leash: { value: 70, min: 20, max: 400, step: 5 }, // how far a drone in a battle chases before it turns back (m)
  rotor_top: { value: 100, min: 30, max: 400, step: 5 }, // no gunship follows anybody higher than this above the ground
  friend_help: { value: 0.5, min: 0, max: 2, step: 0.05 }, // in the battles of the campaign: how much of that your friends do. Below 1 the line falls when you push it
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
  up_seek: { value: 0.14, min: 0, max: 0.4, step: 0.01 }, // seekers: harder, and quicker to lock
  up_radar: { value: 0.2, min: 0, max: 0.6, step: 0.02 }, // radar: further
  par_scale: { value: 1, min: 0.5, max: 2, step: 0.05 }, // stretches every exam's par time
  late_zero: { value: 0.8, min: 0.1, max: 3, step: 0.05 }, // so much over the par, as a share of it, and all marks for time are gone
  limit_scale: { value: 3, min: 1, max: 10, step: 0.1 }, // the time limit is so many times the par: after it the exam is not passed
  limit_least: { value: 180, min: 30, max: 900, step: 10 }, // but it is never shorter than this, in seconds
  care_hulls: { value: 1, min: 0.2, max: 4, step: 0.1 }, // so many whole hulls of damage and all marks for care are gone
  retake_cost: { value: 15, min: 0, max: 40, step: 1 }, // marks lost each time a machine is lost

  mark_time: { value: 45, min: 0, max: 100, step: 1 }, // how the 100 marks are shared out
  mark_aim: { value: 25, min: 0, max: 100, step: 1 },
  mark_care: { value: 30, min: 0, max: 100, step: 1 },
  mark_hit_rate: { value: 0.54, min: 0.1, max: 1, step: 0.02 }, // share of shots on target that earns full marks for aim
  grade_s: { value: 95, min: 50, max: 100, step: 1 }, // marks needed: S is for the best of the best, one retake and it is gone
  grade_a: { value: 84, min: 40, max: 100, step: 1 },
  grade_b: { value: 70, min: 20, max: 100, step: 1 },
  grade_c: { value: 52, min: 0, max: 100, step: 1 },
  pay_scale: { value: 1, min: 0.2, max: 5, step: 0.1 },

  // The levels of the story, the campaign and the survival. NORMAL is 1 throughout, and so are all exams
  easy_n: { value: 0.7, min: 0.2, max: 1, step: 0.05 }, // how many there are
  easy_aim: { value: 0.6, min: 0.2, max: 1, step: 0.05 },
  easy_dmg: { value: 0.6, min: 0.1, max: 1, step: 0.05 },
  easy_sight: { value: 0.8, min: 0.3, max: 1, step: 0.05 },
  easy_hull: { value: 0.85, min: 0.3, max: 1, step: 0.05 },
  hard_n: { value: 1.5, min: 1, max: 3, step: 0.05 },
  hard_aim: { value: 1.6, min: 1, max: 3, step: 0.05 },
  hard_dmg: { value: 1.4, min: 1, max: 3, step: 0.05 },
  hard_sight: { value: 1.25, min: 1, max: 2, step: 0.05 },
  hard_hull: { value: 1.15, min: 1, max: 3, step: 0.05 },

  // Survival (craft.js): days, nights and what a thing costs
  day_first: { value: 120, min: 20, max: 600, step: 5 }, // seconds of light on the first day
  day_length: { value: 95, min: 20, max: 600, step: 5 }, // and on every other
  day_crates: { value: 14, min: 0, max: 60, step: 1 }, // chests in the town each day
  crate_gap: { value: 11, min: 2, max: 60, step: 1 }, // metres between two of them
  crate_sight: { value: 75, min: 10, max: 400, step: 5 }, // from how far they are marked
  craft_cost: { value: 1, min: 0.2, max: 4, step: 0.05 }, // times the material a recipe asks for
  first_plate: { value: 5, min: 0, max: 100, step: 1 }, // in your pockets when you begin
  first_coil: { value: 2, min: 0, max: 100, step: 1 },
  stuff_life: { value: 150, min: 10, max: 900, step: 10 }, // seconds until dropped material is gone
  fix_plate: { value: 2, min: 0, max: 20, step: 1 }, // plates to mend a turret or a wall
  dawn_mend: { value: 40, min: 0, max: 400, step: 5 }, // health you get back in the morning
  night_first: { value: 6, min: 1, max: 60, step: 1 }, // troopers in the first night
  night_more: { value: 2.5, min: 0, max: 20, step: 0.5 }, // and so many more in each night after it
  night_calm: { value: 8, min: 0, max: 60, step: 0.5 }, // seconds of dark before the first of them come
  night_gap: { value: 7, min: 1, max: 60, step: 0.5 }, // seconds between two groups in the first night
  night_faster: { value: 0.4, min: 0, max: 5, step: 0.1 }, // and so many fewer each night
  night_gap_least: { value: 3, min: 0.5, max: 30, step: 0.5 },
  night_crowd: { value: 2, min: 1, max: 20, step: 1 }, // every so many nights one more group comes at the same time
  night_leash: { value: 75, min: 20, max: 900, step: 5 }, // metres from the yard before they come after you
  night_most: { value: 11, min: 2, max: 40, step: 1 }, // so many at the same time
  night_most_more: { value: 1, min: 0, max: 5, step: 0.5 }, // and so many more each night
  night_sting: { value: 0.06, min: 0, max: 1, step: 0.01 }, // how much harder they hit each night
  night_sharp: { value: 0.05, min: 0, max: 1, step: 0.01 }, // and how much better they aim
  night_hull: { value: 0.05, min: 0, max: 1, step: 0.01 }, // how much tougher they are each night
  night_golem: { value: 1.8, min: 0.2, max: 10, step: 0.1 }, // times the hull a golem has elsewhere
  night_pay: { value: 80, min: 0, max: 2000, step: 10 }, // credits for the first night
  night_pay_more: { value: 25, min: 0, max: 1000, step: 5 }, // and so many more for each after it
  turret_hp: { value: 420, min: 40, max: 5000, step: 20 },
  turret_power: { value: 2, min: 0.2, max: 20, step: 0.1 }, // times an enemy's bolt
  wall_hp: { value: 520, min: 40, max: 5000, step: 20 },
  slow_reach: { value: 6, min: 2, max: 20, step: 0.5 }, // metres
  slow_least: { value: 0.14, min: 0.02, max: 1, step: 0.02 }, // how slow, in the middle of the field
  slow_life: { value: 110, min: 5, max: 900, step: 5 }, // seconds it holds one of them
  // and the weapons that you can only make
  sine_damage: { value: 14, min: 1, max: 80, step: 1 }, // 14 times a second, times 1 + sin
  sine_omega: { value: 9, min: 1, max: 40, step: 0.5 }, // how fast the wave runs
  sine_through: { value: 0.85, min: 0.1, max: 1, step: 0.05 }, // what is left of it behind each one it goes through
  chain_damage: { value: 60, min: 5, max: 400, step: 5 },
  chain_links: { value: 6, min: 1, max: 20, step: 1 },
  chain_reach: { value: 10, min: 2, max: 40, step: 0.5 }, // metres from one to the next
  chain_less: { value: 0.84, min: 0.1, max: 1, step: 0.02 }, // times that at each link
  chain_cone: { value: 0.09, min: 0.01, max: 0.6, step: 0.01 }, // how exactly you must look at the first
  disc_damage: { value: 95, min: 5, max: 500, step: 5 },
  disc_speed: { value: 44, min: 5, max: 150, step: 1 },
  disc_walls: { value: 6, min: 0, max: 30, step: 1 }, // how many walls it comes back from
  disc_turn: { value: 0.9, min: 0, max: 3, step: 0.05 }, // how far off its way it looks for the next one, after a wall
  disc_life: { value: 5, min: 0.5, max: 30, step: 0.5 },
  square_gain: { value: 1.6, min: 1, max: 5, step: 0.1 }, // what squaring a weapon does to it

  // The two armies
  cadet_hp: { value: 75, min: 10, max: 400, step: 5 }, // a soldier of yours
  buddy_hp: { value: 170, min: 20, max: 1000, step: 10 }, // one with a name, who goes down and gets up again
  buddy_mend: { value: 9, min: 1, max: 60, step: 1 }, // after so many seconds
  ftank_hp: { value: 420, min: 80, max: 2000, step: 10 },
  ally_hp: { value: 900, min: 100, max: 5000, step: 50 }, // a friend's tank that drives along with you
  ally_mend: { value: 14, min: 1, max: 90, step: 1 }, // seconds until its crew has it running again
  ace_hp: { value: 190, min: 30, max: 1000, step: 10 }, // jets with a pilot who thinks: yours
  hawk_hp: { value: 160, min: 30, max: 1000, step: 10 }, // and theirs
  ace_flares: { value: 0.6, min: 0, max: 1, step: 0.05 }, // how often such a pilot drops flares in time
  ace_dart: { value: 85, min: 10, max: 400, step: 5 }, // what their seekers do to each other
  rotor_hp: { value: 280, min: 40, max: 2000, step: 10 }, // their gunship
  fcopter_hp: { value: 340, min: 40, max: 2000, step: 10 }, // yours
  wasp_hp: { value: 45, min: 5, max: 300, step: 5 },
  war_size: { value: 1, min: 0, max: 2, step: 0.1 }, // how many fight at the front on the open range; 0: nobody
  war_pool: { value: 34, min: 5, max: 200, step: 1 }, // so many of theirs come before the line breaks
  war_rest: { value: 50, min: 5, max: 600, step: 5 }, // seconds until the next battle
  war_pay: { value: 150, min: 0, max: 2000, step: 10 },
  sky_every: { value: 70, min: 0, max: 600, step: 5 }, // seconds, more or less, between jets of both sides meeting overhead; 0: never

  // The night on the field (night.js)
  night_sight: { value: 0.42, min: 0.1, max: 1, step: 0.02 }, // how far the dark lets anybody see, as a share of the day
  flash_time: { value: 1.7, min: 0, max: 8, step: 0.1 }, // seconds a shot gives its place away
  flare_every: { value: 17, min: 0, max: 120, step: 1 }, // seconds, more or less, between lights falling over a battle; 0: none
  flare_life: { value: 24, min: 4, max: 90, step: 1 },
  flare_fall: { value: 4.2, min: 0.5, max: 20, step: 0.1 }, // metres a second
  flare_up: { value: 125, min: 40, max: 400, step: 5 }, // how high it bursts
  flare_light: { value: 170, min: 0, max: 4000, step: 10 },
  flare_glow: { value: 0.07, min: 0, max: 1, step: 0.01 }, // what it adds to trees, grass and smoke
  lantern_reach: { value: 5.5, min: 3, max: 9, step: 0.25 },
  lantern_light: { value: 26, min: 0, max: 80, step: 2 },
  lamp_hp: { value: 55, min: 5, max: 500, step: 5 }, // a searchlight
  lamp_speed: { value: 15, min: 2, max: 60, step: 1 }, // metres a second its spot moves
  lamp_spot: { value: 7, min: 2, max: 25, step: 0.5 }, // how wide the spot is
  lamp_lift: { value: 3.8, min: 0, max: 8, step: 0.1 }, // it stands on the roof of a watchtower
  goggles_gain: { value: 15, min: 2, max: 60, step: 1 }, // how much the goggles make of little light

  // Sneaking: the guards of SIFR
  guard_hp: { value: 80, min: 5, max: 600, step: 5 },
  guard_off: { value: 2.6, min: 1, max: 20, step: 0.1 }, // times the damage to one that does not know you are there
  guard_slow: { value: 0.32, min: 0.02, max: 3, step: 0.02 }, // how fast it notices you a second, at the end of its sight
  guard_fast: { value: 2.4, min: 0.1, max: 12, step: 0.1 }, // and right before its eyes. 1 is full
  guard_calm: { value: 0.24, min: 0.02, max: 2, step: 0.02 }, // how fast it forgets
  guard_call: { value: 2.4, min: 0, max: 10, step: 0.1 }, // seconds from seeing you to the alarm: stop it before that
  guard_hold: { value: 8, min: 1, max: 40, step: 0.5 }, // seconds without seeing you until it only searches
  guard_search: { value: 28, min: 3, max: 120, step: 1 },
  guard_walk: { value: 1.5, min: 0.4, max: 5, step: 0.1 },
  search_wide: { value: 15, min: 2, max: 60, step: 1 }, // metres round the last place it saw you
  alarm_time: { value: 45, min: 5, max: 240, step: 5 },
  alarm_near: { value: 60, min: 10, max: 250, step: 5 }, // metres: these come to fight, the others go looking
  husk_sight: { value: 22, min: 0, max: 80, step: 1 }, // from how far they see one of their own on the ground
  odds_sight: { value: 30, min: 5, max: 120, step: 1 },
  odds_angle: { value: 52, min: 10, max: 120, step: 1 }, // degrees to each side
  primes_sight: { value: 90, min: 10, max: 250, step: 5 },
  primes_spot: { value: 5.5, min: 1, max: 20, step: 0.5 }, // how wide the violet spot is
  primes_rest: { value: 2.6, min: 0.3, max: 12, step: 0.1 }, // seconds it looks at one place
  primes_follow: { value: 6.2, min: 0.5, max: 25, step: 0.1 }, // metres a second it can follow you
  prime_tell: { value: 1.2, min: 0.3, max: 4, step: 0.05 }, // seconds from its line to its shot
  prime_shot: { value: 3.2, min: 0.2, max: 12, step: 0.1 }, // times a soldier's bolt
  hollow_sight: { value: 10, min: 2, max: 60, step: 0.5 }, // to all sides
  low_sight: { value: 0.6, min: 0.1, max: 1, step: 0.02 }, // crouching: from how much nearer they notice you
  reed_near: { value: 2.2, min: 0.5, max: 12, step: 0.1 }, // reeds hide you until they are this near
  takedown_reach: { value: 1.9, min: 0.8, max: 5, step: 0.1 },
  takedown_time: { value: 0.75, min: 0.1, max: 4, step: 0.05 },
  noise_run: { value: 13, min: 0, max: 60, step: 0.5 }, // metres your steps are heard
  noise_walk: { value: 5.5, min: 0, max: 40, step: 0.5 },
  noise_duck: { value: 1, min: 0, max: 20, step: 0.5 },
  noise_shot: { value: 70, min: 5, max: 300, step: 5 },
  noise_hush: { value: 7, min: 0, max: 60, step: 0.5 }, // the quiet pistol
  noise_lure: { value: 12, min: 0, max: 60, step: 0.5 }, // and what its shot strikes: they go and look
  cones_easy: { value: 75, min: 0, max: 200, step: 5 }, // metres round you in which their sight is drawn on the ground; on HARD never
  cones_normal: { value: 45, min: 0, max: 200, step: 5 },
  limit_damage: { value: 40, min: 1, max: 300, step: 1 }, // times guard_off on a guard that does not know you: one shot for the Odds and the Primes, two for the Hollow Set
  over_back: { value: 2.6, min: 0.8, max: 8, step: 0.1 }, // the camera behind you on foot
  over_side: { value: 0.6, min: 0, max: 2, step: 0.05 },

  // The look
  neon: { value: 1, min: 0, max: 2.5, step: 0.05 }, // contour lines, grids and edges
  torch: { value: 20, min: 0, max: 80, step: 1 }, // your light underground, on foot
  headlights: { value: 40, min: 0, max: 160, step: 2 }, // and from a machine
  lamp_light: { value: 90, min: 0, max: 400, step: 5 }, // from the nearest street lamp
  foe_glow: { value: 0.7, min: 0, max: 2, step: 0.05 }, // how brightly enemies glow when they are far away
  supply_size: { value: 1, min: 0.4, max: 3, step: 0.1 }, // second map: the boxes a beaten enemy leaves; 1 is about half a metre wide
  supply_air: { value: 2.4, min: 1, max: 6, step: 0.1 }, // how much larger one is that hangs from its parachute
  supply_glow: { value: 0.3, min: 0, max: 2, step: 0.05 }, // the light round it by day; more at night
  far_make: { value: 75, min: 20, max: 400, step: 5 }, // metres at which a machine changes to its light make, with fewer parts
  // How the weapon in your hands moves
  recoil_spring: { value: 420, min: 80, max: 1200, step: 10 },
  recoil_damp: { value: 25, min: 4, max: 80, step: 1 },
  recoil_back: { value: 2.3, min: 0, max: 8, step: 0.1 },
  recoil_rise: { value: 3.2, min: 0, max: 12, step: 0.1 },
  recoil_side: { value: 1.6, min: 0, max: 8, step: 0.1 },
  flash_size: { value: 1, min: 0, max: 3, step: 0.05 },
  reload_tilt: { value: 0.52, min: 0, max: 1.4, step: 0.02 },
  reload_nose: { value: 0.2, min: -0.8, max: 0.8, step: 0.02 },
  reload_lift: { value: 0.03, min: -0.2, max: 0.2, step: 0.005 },
  sprint_turn: { value: 0.72, min: -1.4, max: 1.4, step: 0.02 },
  throw_wait: { value: 0.16, min: 0, max: 0.4, step: 0.01 }, // seconds from the key to the grenade leaving your hand
  hole_size: { value: 1, min: 0, max: 3, step: 0.1 }, // the marks that shots leave on walls
  trail_time: { value: 3, min: 0, max: 8, step: 0.2 }, // seconds that the smoke behind a missile hangs in the air
  spark_streak: { value: 0.03, min: 0, max: 0.1, step: 0.005 }, // seconds of its flight that a spark is seen as
  eye_adapt: { value: 0.75, min: 0, max: 3, step: 0.05 }, // how much lighter deep shade under trees gets once your eyes are used to it
  bloom: { value: 0.42, min: 0, max: 1.5, step: 0.02 },
  fog: { value: 1, min: 0, max: 3, step: 0.05 },
  vectors: { value: 1, min: 0, max: 1, step: 1 }, // the arrows drawn on your machine
  auto_fps_low: { value: 50, min: 25, max: 100, step: 1 }, // AUTO graphics: below this many pictures a second it looks for the reason
  auto_fps_high: { value: 57, min: 30, max: 140, step: 1 }, // and above this many it brings sharpness back
  auto_share: { value: 0.6, min: 0.3, max: 0.95, step: 0.05 }, // drawing counts as the reason when it takes this share of the time
  auto_first: { value: 11, min: 3, max: 30, step: 1 }, // what one picture should cost at the start, in milliseconds
};
