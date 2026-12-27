# VECTOR ACADEMY

A cyberpunk training game about vectors, curves and very fast machines. Play a story of eight missions, pass 21 graded exams, or see how many nights you can survive: in street cars, a tank, an attack boat, a propeller plane, a jet, a gunship and a drone, and on foot.

![Six scenes: a desert town, a rescue at night, two armies, a dogfight, a survival night and a night raid](pictures/missions.jpg)

This is a game, not military training. The places, groups, machines, weapons, recipes and numbers are made up, and the enemies are machines. The formulas on the screen are school maths.

## Play

**Play it online: https://ruibinray.github.io/MadCybor/** (the first visit downloads about 3.6 MB)

Or download the folder and open `index.html` in a browser (Chrome or Edge). There's nothing to install and no server: it runs offline.

| | Keyboard and mouse | PS5 DualSense |
|---|---|---|
| Drive, fly, walk | WASD | left stick (a car: R2 and L2 for the pedals) |
| Look, aim, point the nose | mouse | right stick |
| Fire | left click | R2 (in a car: R1) |
| Second weapon, or aim on foot | right click | L2 |
| Another kind of missile | Y | D-pad left |
| Boost, run | Shift | Circle (gunship and on foot: L1) |
| Slide, jump, climb, air brake | Space | Cross |
| Sink, crouch | C | Circle |
| Flares, or a grenade on foot | X | R1 |
| Reload, or back on the road | R | Square |
| Get in or out, use, switch off a guard from behind | F | Triangle |
| Send the drone | G | D-pad up |
| Change weapon | 1 to 8 | D-pad left and right |
| Radar: near, middle, far | T | D-pad right (on foot: touchpad) |
| Goggles in the dark | B | D-pad down |
| Change the view | V | R3 |
| Map | Tab | Create |
| Pause | Esc | Options |

On a phone, turn it sideways: the left thumb moves, the right thumb looks, and the buttons are on the right. Tap the radar to change how far it looks. If a car or the tank is stuck, RESET puts it back on level ground. The controller and the phone buttons have not been tried on real devices yet.

GRAPHICS starts on AUTO, which lowers the picture quality by itself on a slow computer. If the game still runs slow, open SETTINGS and set GRAPHICS to MEDIUM or LOW. SETTINGS also has VIEW ANGLE, to see more or less to the sides, LOOK SPEED, for mouse, stick and finger, and TOUCH BUTTONS, to show the phone buttons always or never.

## What is in it

### Operations: a story of eight missions

Defend the camp, spy in a desert town, free four captured soldiers at night, hunt one target, lead a tank battle, win the sky in a jet, raid a town in the dark, and fight the last battle with everyone.

- **STORY:** when you fall, you go back to the last checkpoint.
- **CAMPAIGN:** when you fall, the whole mission starts again.
- **ONE MISSION:** play any of the eight, in any order.
- **EASY, NORMAL and HARD** change how many enemies there are, how well they aim, how far they see and how much they can take.
- **Sneak or shoot:** three groups guard the desert town, and each sees in its own way. The Odds see in a wide cone, the Primes only where their spot of light falls, the Hollow Set only near but all round. Crouch, stay in the dark, shoot out the lamps, switch a guard off from behind, or shoot your way in.

### Survival

By day you look for material and blueprints, and build weapons, turrets and walls from 14 recipes. By night you hold the yard. Every night is worse, and you have one life.

### 21 graded exams on two maps

![A street car at night on a wet city street](pictures/island.jpg)

- **The Island:** a neon night world with twelve exams. A city, a canyon shaped like a sine wave, a rig in a storm, bases, and tunnels under a mountain.
- **The Proving Ground:** a real-looking battlefield with nine exams. Snow mountains, pine forest, rainforest, desert, a river and the sea, with rain, snow and dust storms. Pick it with MAP on the title screen.
- **Marks:** each exam is graded from S to F for time, aim and care. S needs 95 of 100 marks. There is a time limit: when time is up, it is an F.

![Six places on the second map: snow mountains, desert, sea, snowy forest, rainforest and river](pictures/proving-ground.jpg)

### And more

- **Two armies:** on the Proving Ground, soldiers, tanks, gunships and jets of both sides fight each other, with you or without you.
- **Night:** searchlights, lanterns and goggles. In the dark the enemy sees less than half as far, but a light on you gives you away.
- **Radar and missiles:** hills and flying low hide things from the radar. There are three kinds of missiles, each good for something else.
- **Open Range:** every machine and every base, with no marks. Press Tab to travel.
- **Seven kinds of machines and your own feet:** three street cars, a tank, a boat, a propeller plane, a jet, a gunship and a drone, plus eight hand weapons.
- **Shooting and driving you can feel:** weapons kick back and are reloaded step by step, shots throw up dust and sparks and leave holes, missiles leave smoke behind them, cars change gear and throw sparks when they scrape a wall.
- **The maths on the screen:** each machine shows the formula it moves by, with your own live numbers in it.
- **The Lab:** marks become credits, and credits buy upgrades, cars and paint.

The enemy is NULL, a rogue simulation.

## How it is made

Plain JavaScript with three.js (`vendor/three.js`, MIT licence), without a build step. Every tuning value is in `config.js`. The land of the second map is invented: `tools/make_field.js` works out its heights from the shape in `maps.js`, with no real map data. The war machines and the hand weapons are invented designs, modelled in Blender by the scripts in `blender/` and packed by `tools/pack_war.js`. Textures, light, sound, buildings and NULL's biggest machines are made by the code while the game loads. The street cars, some street and roof pieces, building fronts and adverts come from [OVERCLOCK GP](https://github.com/RuibinRay/OverClock). `assets/provenance.yaml` lists where each file came from.
