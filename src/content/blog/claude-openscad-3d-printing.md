---
title: "Designing 3D prints with Claude and OpenSCAD"
description: "Planes, a gearbox and a fractal tree, all written as code by Claude in OpenSCAD, with renders, collision checks and airflow simulation to catch mistakes."
pubDate: 2026-12-24
tags: ["3d-printing", "openscad", "claude-code", "cfd"]
draft: false
image: ./openscad-drivetrain-cover.jpg
imageAlt: "Render of a 3D printable gearbox with a crank, locked to a differential with two wheels"
---

I've been using Claude to design things for 3D printing in [OpenSCAD](https://openscad.org),
where a model is a text file with code. You describe the part, Claude writes the code,
renders it, looks at the picture and fixes what's wrong. Everything is in one repo,
[tangara](https://github.com/martinschaer/tangara).

## Why OpenSCAD?

Because it's code. Claude can write it, diff it and run it from the command line, and
every dimension is a setting at the top of the file. A hole is too tight? Change one
number and export again:

```bash
openscad --backend=manifold -D 'fit=0.4' -D 'part="tail"' -o tail.stl glider.scad
```

Rendering is fast too. The gearbox and differential in the picture above take about a
second on my machine.

## What have I made so far?

I've printed all of these (the pictures in this post are renders):

- Twin-boom RC plane: 800 mm span, in the style of the P-38 (a prototype, with no control surfaces yet)
- Hand-launch glider: 11 printed parts and carbon tubes, with a script that weighs every part and works out the nose ballast (about 60 g)
- Differential: hold one wheel and the other turns twice as fast
- Three-speed gearbox: a knob slides the gears between ½×, 1×, 2× and neutral
- Fractal tree: 6,340 branch segments grown from a seed (change the number, get another tree)
- Phone stand: a twisted lattice, in the style of Shukhov's towers
- Psi wheel stand: a shell with a Voronoi pattern, to hold a toothpick with a piece of foil on top

![Renders of the phone stand, the fractal tree and the psi wheel stand](./openscad-small-models.png)

The gearbox and the differential are modules. Their bases lock together like a jigsaw and
their shafts share the same coupler, so you can put one in front of the other: crank,
gearbox, differential, wheels.

## How does Claude check its own models?

With a skill. I use the `openscad` one from
[mitsuhiko/agent-stuff](https://github.com/mitsuhiko/agent-stuff), which has scripts to
validate, preview and export a model. Its main rule is to render every model from several
angles and look at each image before calling it done.

Looking isn't enough for gears, so those were also checked with geometry:

- Intersect each pair of neighbouring parts, and expect nothing in common
- Turn the gears to several angles, and check that no teeth collide
- Slide the gearbox's knob along its whole travel in 0.5 mm steps
- Look for faces steeper than 45°, which would need supports

## What did it get wrong?

Mostly things that look fine in a render, and don't work on a printer:

- Parts starting in mid-air. The glider's fuselage had pieces hanging inside it, and the psi wheel stand had a cone whose tip started from nothing. Both now have something underneath to hold them up.
- Shafts that were too tight. The D-shaped holes in the differential had 0.15 mm of clearance, the same as the press fits. They now have their own setting, at 0.4 mm.
- A coupler that would push the modules apart. The first version drove through a single flat face, and by the numbers it would have lifted the next module off the table. The new one has fingers, so the forces cancel out.

## Can it test a plane before printing it?

Up to a point. The same file that makes the print also makes the mesh for
[SU2](https://su2code.github.io), an open source CFD (computational fluid dynamics) solver.
That pipeline is now a second skill, `su2-cfd`, so you can ask for the drag of a part.

![Pressure on the upper surface of the twin-boom plane, with low pressure in blue over the wing](./openscad-twinboom-cfd.png)

The simulation showed the air separating from the back of the fuselage, because the tail
cone closed too quickly. Claude made the fuselage 50 mm longer and ran it again, at 15 m/s:

| Fuselage | 280 mm | 330 mm |
| --- | --- | --- |
| Reversed flow on the skin | 12 cm² | under 1 cm² |
| Pressure drag | 31.7 mN | 23.7 mN |
| Friction drag | 31.9 mN | 34.5 mN |
| Total drag | 63.5 mN | 58.3 mN |

The separation is gone, but a longer fuselage has more skin, so the total only went down
by 8%. (These are simulated numbers for the fuselage alone, not measurements.)

If you have a 3D printer, give this a try: start with something small, and ask for the
dimensions as settings.
