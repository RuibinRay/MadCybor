# VECTOR ACADEMY

A cyberpunk training game about vectors, curves and very fast machines. Drive, fly and fight through 21 graded exams on two maps: in street cars, a tank, an attack boat, a propeller plane, a jet, a gunship and a drone, and on foot.

![Six places on the second map: snow mountains, desert, sea, snowy forest, rainforest and river](pictures/proving-ground.jpg)

This is a game, not military training. The places, machines, weapons and numbers are made up. The formulas on the screen are school maths.

## Play

**Play it online: https://ruibinray.github.io/MadCybor/** (the first visit downloads about 4 MB)

Or download the folder and open `index.html` in a browser (Chrome or Edge). There's nothing to install and no server: it runs offline.

| | Keyboard and mouse | PS5 DualSense |
|---|---|---|
| Drive, fly, walk | WASD | left stick (a car: R2 and L2 for the pedals) |
| Look, aim, point the nose | mouse | right stick |
| Fire | left click | R2 (in a car: R1) |
| Second weapon, or aim on foot | right click | L2 |
| Boost, run | Shift | Circle (gunship and on foot: L1) |
| Slide, jump, climb, air brake | Space | Cross |
| Sink, duck | C | Circle |
| Flares, or a grenade on foot | X | R1 |
| Reload, or back on the road | R | Square |
| Get in or out | F | Triangle |
| Send the drone | G | D-pad up |
| Change weapon | 1 to 4 | D-pad left and right |
| Change the view | V | R3 |
| Map | Tab | Create |
| Pause | Esc | Options |

On a phone, turn it sideways: the left thumb moves, the right thumb looks, and the buttons are on the right. If a car or the tank is stuck, RESET puts it back on level ground. The controller and the phone buttons have not been tried on real devices yet.

GRAPHICS starts on AUTO, which lowers the picture quality by itself on a slow computer. If the game still runs slow, open SETTINGS and set GRAPHICS to MEDIUM or LOW. SETTINGS also has LOOK SPEED, for mouse, stick and finger, and TOUCH BUTTONS, to show the phone buttons always or never.

## What is in it

![A street car at night on a wet city street](pictures/island.jpg)

- **The Island:** a neon night world with twelve exams. A city, a canyon shaped like a sine wave, a rig in a storm, bases, and tunnels under a mountain.
- **The Proving Ground:** a daylight world with nine exams. Snow mountains, pine forest, rainforest, desert, a river and the sea, with friendly tanks, enemy ships and drones, and rain, snow and dust storms. Pick it with MAP on the title screen.
- **Open Range:** every machine and every base, with no marks. Press Tab to travel.
- **Seven machines and your own feet:** three street cars, a tank, a boat, a propeller plane, a jet, a gunship and a drone, plus four hand weapons.
- **The maths on the screen:** each machine shows the formula it moves by, with your own live numbers in it.
- **The Lab:** marks become credits, and credits buy upgrades, cars and paint.

The enemy is NULL, a rogue simulation.

## How it is made

Plain JavaScript with three.js (`vendor/three.js`, MIT licence), without a build step. Every tuning value is in `config.js`. The land of the second map is invented: `tools/make_field.js` works out its heights from the shape in `maps.js`, with no real map data. Textures, light, sound and most machines are made by the code while the game loads. The street cars, some street and roof pieces, building fronts and adverts come from [OVERCLOCK GP](https://github.com/RuibinRay/OverClock). `assets/provenance.yaml` lists where each file came from.
