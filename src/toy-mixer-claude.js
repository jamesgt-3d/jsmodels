// Retro tilt-head stand mixer - printable, working toy (replicad model)
// Paste into https://studio.replicad.xyz/workbench
//
// Axes: +X = front (dial), -X = back (column), Z = up. Units: mm.
//
// SIZES (set "scale"): 1    = large, 243 x 163 mm footprint (Bambu X1/P1/A1 class beds)
//                      0.85 = 207 x 139 mm, comfortable on a Prusa MK3 / MK4
//                      0.65 = 158 x 106 mm, comfortable on a Prusa Mini / Bambu A1 mini
// Clearances, thread depth and gear backlash stay at printable real-world values at every scale.
//
// WHAT MOVES
//  - Turning the front dial turns a crown wheel inside the head. It drives a pinion on the
//    rear beater; the two beaters carry meshing spur gears, so they counter-rotate and their
//    loops pass through each other. One dial turn = 2.4 beater turns. Try "spin".
//  - The head is latched down by a spring lever inside the column. Pressing the side button
//    pushes the lever off its catch so the head can tilt back. Try "pressed" and "tilt".
//  - "explode" (0..1) pulls the parts apart in assembly order.
//
// Every returned body is ONE colour and ONE print job (no AMS needed). Part names end in
// their colour, e.g. Stand_teal; "_any" parts are hidden inside, so any filament will do.
// Nothing is a press fit: everything screws.
//
// SCREWS: all 12 screws have the same real size at every scale: a 7.8 mm thread and a 6 mm
// hex head on a round flange, driven with a metal 1/4" nut setter bit (set "nutSetter" to
// choose another hex size). Only their lengths follow the parts they hold.
// Print every screw LYING DOWN on its flat side (the flat runs along thread, shank and one
// face of the hex): no supports, and the layers run along the screw, so it cannot snap at
// the head. Before printing the mixer, set "screwTest" to true, print the test block and
// test screw at your scale, and set "screwFit" to the clearance of the hole (1 to 4
// notches = 0.2 / 0.3 / 0.4 / 0.5 mm) that turns smoothly without wobble.
//
// Parts come out numbered, one colour after the other (01_Stand_teal ...), so each print
// plate can take a run of consecutive numbers. Set "printLayout" to true to see every part
// turned to its print orientation and laid out on the floor by colour.
//
// PART                  COLOUR  PRINT ORIENTATION            JOINS WITH
// Stand                 teal    as modelled                  everything below
// Base rim              yellow  flat, wide side down         4 base screws into the stand
// Base frame            teal    flat, rounded edge up        sits on the base rim's step, clamped by the stand
// Bowl                  chrome  as modelled (foot down)      drops into the round seat in the base
// Lock lever            any     flat on its side             slides up from under the stand, held in by the rim
// Lock spring           any     flat on its side             drops into the lever shaft behind the lever (from the top, before the head goes on)
// Lock button           orange  cap down                     trapped by the bezel
// Button bezel          chrome  flange down                  screws into the column by hand (knurled rim)
// Head plate            orange  upside down (boss down)      2 hinge screws, 4 head screws
// Band                  chrome  as modelled                  slides over the plate boss
// Head shell            orange  as modelled                  4 head screws from below
// Crown wheel           any     flat face down               slides onto the dial rod (the flats drive it)
// Shaft spacer          any     on end                       on the dial rod
// Dial rod              any     lying on a flat              from the front through shell, spacer and crown
// Dial ring / trim      teal/chr flat                        slide onto the dial rod
// Dial plate            orange  face down                    screws onto the end of the rod, clamps ring and trim
// Dial pin              any     lying on a side              pushed up from below into the rod's groove; the head plate keeps it in; to remove, hook the nick through the notch beside it
// Pinion shaft x2       any     pinion down                  drop through the plate into the beater gears
// Beater gear x2        chrome  gear face down (neck up)     trapped by the housing halves; cross socket in the neck
// Whisk blade A/B x4    chrome  flat on the bed              B slides down into A's forked stem until the tip pads lock (a drop of glue on the pads keeps them together); the "+" pushes up into the gear's socket
// Housing half x2       teal    floor down                   one screw each into the plate
// Brow / top buttons    red/teal/chrome  cap down            pushed out by a spring, kept in by the bezel
// Brow / top bezels     chrome/orange    flange down         screw into the shell over the button by hand (knurled rim stands proud)
// Springs x3            any     standing on end              one under each push button, all the same
// Screws (all)          as named  LYING on the flat side, no supports

const { draw, drawCircle, drawEllipse, drawRoundedRectangle, makeCylinder } =
  replicad;

const defaultParams = {
  scale: 0.65, // 1 = large, 0.85 = Prusa MK3/MK4, 0.65 = Prusa Mini / Bambu A1 mini
  explode: 1, // 0 = assembled, 1 = fully exploded; in between the parts dock in assembly order
  tilt: 0, // head tilt in degrees, 0 = closed, 70 = fully open (display only)
  pressed: false, // lock button pushed in: the lever lets go of the head
  spin: 0, // dial angle in degrees; the beaters turn 2.4 times as far, in opposite directions
  threads: true, // false = plain pins and holes, for a quick preview
  fit: 0.25, // sliding clearance per side in real mm, the same at every scale
  screwFit: 0.3, // clearance per side in every thread, real mm: print the screw test, pick the best
  softEdges: true, // fillets; switch off if the kernel struggles
  knurls: 22, // grooves on the dial ring (0 = smooth)
  screwTest: false, // true = only the screw test block and a test screw
  nutSetter: 0, // hex heads across flats in real mm (5.5, 6, 7, 8, 10...); 0 = standard size for the scale
  printLayout: true, // true = every part turned to its print orientation, laid out on the floor by colour
};

const COLORS = {
  teal: "#1fb3b6",
  orange: "#f28a2e",
  chrome: "#cfd3d8",
  red: "#e4502e",
  yellow: "#f2b430",
  any: "#7d8791", // hidden inside: print it in whatever is on the printer
};

const attempt = (label, risky, fallback) => {
  try {
    return risky();
  } catch (e) {
    console.warn("[mixer] " + label + " failed, using fallback", e);
    return fallback();
  }
};

const section = (length, width, radius, cx, z) =>
  drawRoundedRectangle(length, width, radius)
    .translate(cx, 0)
    .sketchOnPlane("XY", z);

const loftThrough = (sections) =>
  sections[0].loftWith(sections.slice(1), { ruled: false });

// Extrude an XZ drawing across the model, centred on y = 0.
const acrossY = (drawing, width) =>
  drawing.sketchOnPlane("XZ", -width / 2).extrude(width);

// Extrude a YZ drawing along X, centred on x = 0.
const acrossX = (drawing, length) =>
  drawing.sketchOnPlane("YZ", -length / 2).extrude(length);

const cyl = (radius, height, at, dir = [0, 0, 1]) =>
  makeCylinder(radius, height, at, dir);

// Axis-aligned box from corner to corner.
const box = (x0, x1, y0, y1, z0, z1) =>
  drawRoundedRectangle(x1 - x0, y1 - y0)
    .translate((x0 + x1) / 2, (y0 + y1) / 2)
    .sketchOnPlane("XY", z0)
    .extrude(z1 - z0);

// Closed outline through a list of points.
const polygon = (points) =>
  points
    .slice(1)
    .reduce((pen, p) => pen.lineTo(p), draw(points[0]))
    .close();

// Round bar with two flats: the drive shape used on every shaft.
const doubleD = (radius, flat) =>
  drawCircle(radius).intersect(drawRoundedRectangle(2 * flat, 2 * radius + 2));

// Involute spur gear outline. Tooth 0 is centred on +X; "turn" (radians) rotates it.
// 25 degree pressure angle and stubby teeth, so 10 teeth still print strong.
const PRESSURE = (25 * Math.PI) / 180;
const ADDENDUM = 0.8;
const DEDENDUM = 1.05;
const gearOutline = (teeth, m, lash, turn = 0) => {
  const rp = (m * teeth) / 2;
  const rb = rp * Math.cos(PRESSURE);
  const ra = rp + ADDENDUM * m;
  const rr = rp - DEDENDUM * m;
  const inv = (a) => Math.tan(a) - a;
  const half = (r) =>
    ((Math.PI * m) / 2 - lash) / (2 * rp) +
    inv(PRESSURE) -
    inv(Math.acos(Math.min(1, rb / r)));
  const r0 = Math.max(rb, rr);
  const relief = 0.3 / rr; // the tooth root is cut back slightly so mating tips never rub it
  const flank = [];
  for (let s = 0; s <= 5; s++) {
    const r = r0 + ((ra - r0) * s) / 5;
    flank.push([r, half(r)]);
  }
  const polar = [];
  for (let i = 0; i < teeth; i++) {
    const c = turn + (2 * Math.PI * i) / teeth;
    if (rr < rb) polar.push([rr, c - half(rb) + relief]);
    flank.forEach(([r, h]) => polar.push([r, c - h]));
    flank
      .slice()
      .reverse()
      .forEach(([r, h]) => polar.push([r, c + h]));
    if (rr < rb) polar.push([rr, c + half(rb) - relief]);
  }
  return polygon(polar.map(([r, a]) => [r * Math.cos(a), r * Math.sin(a)]));
};

// Turn a shape built along +Z so that it points along another direction.
const aim = (shape, dir) => {
  if (dir === "+X") return shape.rotate(90, [0, 0, 0], [0, 1, 0]);
  if (dir === "-X") return shape.rotate(-90, [0, 0, 0], [0, 1, 0]);
  if (dir === "+Y") return shape.rotate(-90, [0, 0, 0], [1, 0, 0]);
  if (dir === "-Y") return shape.rotate(90, [0, 0, 0], [1, 0, 0]);
  if (dir === "-Z") return shape.rotate(180, [0, 0, 0], [1, 0, 0]);
  if (typeof dir === "number") return shape.rotate(dir, [0, 0, 0], [0, 1, 0]);
  return shape;
};

const main = (
  r,
  { scale, explode, tilt, pressed, spin, threads, fit, screwFit, softEdges, knurls, screwTest, nutSetter, printLayout }
) => {
  if (printLayout) {
    // print layout: everything as built, closed, nothing pressed or turned
    explode = 0;
    tilt = 0;
    pressed = false;
    spin = 0;
  }
  const fixed = [];

  // ---------------------------------------------------------------- scale
  // Everything is modelled at full size and scaled at the very end, so real-world
  // clearances and thread depths are divided by the scale here.
  const k = Math.max(0.5, Math.min(1.25, scale));
  const gap = fit / k; // sliding clearance per side
  const snug = 0.1 / k; // push-fit clearance per side
  const threadGap = screwFit / k; // clearance per side in every thread
  const real = (mm) => mm / k; // a size that stays the same in the real print at every scale
  // Printed rope thread: an off-centre circle twisted up the axis (12 mm crest at scale 1).
  const wave = Math.max(0.8 * k, 0.55) / k;
  const THREAD = { core: 6 - wave, wave, pitch: Math.max(3.5 * k, 2.4) / k };
  // The screws are the same real size at every scale (the mini's screws): 7.8 mm thread.
  const SCREW = { core: real(3.9 - 0.55), wave: real(0.55), pitch: real(2.4) };
  const SHANK = real(4.03); // plain shank radius of the screws
  const PIN = 5.2; // radius of the pinion shafts where they run in the plate
  // Screws print LYING DOWN on a flat that runs along thread, shank and head, so their layers
  // run along the screw. The head is an outside hex of a standard metric size (driven with a
  // metal nut setter bit) that lies on one of its own faces, in line with that flat.
  // Auto size: the largest standard hex whose half width is at most 0.8 of the thread radius,
  // so the flat leaves most of the thread and nothing overhangs much more than 45 degrees.
  const crestReal = (SCREW.core + SCREW.wave) * k;
  const hexReal =
    nutSetter > 0
      ? nutSetter
      : [13, 10, 8, 7, 6, 5.5].find((af) => af <= 1.6 * crestReal) || 5.5;
  const HEX = (hexReal - 0.1) / k; // printed 0.1 mm under size, so the metal bit slides on
  const FLAT = HEX / 2; // distance from the axis to the flat = one face of the hex
  const HEAD_R = real(5.85); // flange under the hex
  const FLANGE_H = real(1);
  const HEAD_H = real(3.9); // flange + hex
  const CLEAR = SHANK + real(0.4) + gap; // clearance holes, roomy enough for the small cone under the head
  // around the heads: room for a nut setter bit (outside about 1.5 x the hex size + 2 mm)
  const COUNTERBORE = Math.max(real(6.24), ((1.5 * hexReal + 2) / 2 + 0.6) / k);
  const stemR = Math.max(3, 2.5 / k); // stem of the side lock button
  const gearM = 2.5; // gear module
  const lash = 0.2 / k; // each gear tooth is thinned by this much

  // ---------------------------------------------------------------- exploded view
  const T = 1 - Math.max(0, Math.min(1, explode)); // 0 = exploded, 1 = assembled
  const away = (vec, from, to) => {
    const p = Math.max(0, Math.min(1, (T - from) / (to - from)));
    const left = 1 - p * p * (3 - 2 * p);
    return vec.map((v) => v * left);
  };
  const plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const still = [0, 0, 0];
  const headLift = away([0, 0, 115], 0.85, 0.93); // the whole head, lowered onto the column
  // Above the head plate, from low to high: pinion shafts, band, crown wheel + spacer, shell.
  // Below it: beater gears, then the whisks under them, screws off to the sides.
  const shellMove = plus(headLift, away([0, 0, 175], 0.71, 0.8));

  // ---------------------------------------------------------------- sizes
  const baseL = 240;
  const baseW = 160;
  const rimH = 8; // base plate, held on by four screws
  const zBase = 34; // top of the base
  const zHead = zBase + 112; // underside of the head = top of the column
  const headL = 200;
  const headW = 130;
  const headH = 170;
  const headR = 24; // plan corner radius and flank rounding of the head
  const plateT = 22; // orange strip under the band
  const bandH = 20;
  const zBand = zHead + plateT;
  const zShell = zBand + bandH; // the shell starts above the band
  const zTop = zHead + headH;
  const headCx = -5;
  const xBack = headCx - headL / 2;
  const xFront = headCx + headL / 2;
  const hx = (f) => headCx + (f * headL) / 2; // -1 = back, 1 = front
  const hz = (f) => zHead + f * headH; // 0 = underside, 1 = top
  const colX = -52;

  // hinge axis runs along Y through the middle of the head plate, at its rear
  const hingeX = xBack + plateT / 2;
  const hingeZ = zHead + plateT / 2;
  const knuckleR = 9.5;
  const knuckleHalf = 30;
  const maxTilt = 70; // past the balance point, so the open head stays up

  // gear train: dial shaft along X, crown wheel between the two beater axes
  const dialZ = hz(0.5);
  const wheelX = 45;
  const beaterGap = gearM * 15; // the beater gears have 15 teeth each
  const rearX = wheelX - beaterGap / 2;
  const frontX = wheelX + beaterGap / 2;
  const crownR = (gearM * 24) / 2; // 24 teeth on the crown, 10 on the pinion
  const ratio = 24 / 10;
  const shaftR = 6;
  const shaftFlat = shaftR - 2 * THREAD.wave; // = the root of the thread on the rod's end, so its flats run the whole length
  // Dial pin: a plain square pin pushed up from the shell's underside next to the rear end of
  // the dial rod, where it sits in a ring groove: the rod turns but cannot slide. The head
  // plate covers the pin's hole, so the pin needs no thread. The rear end carries no torque
  // (the crown wheel is in front of it), so the groove costs the drive nothing.
  const pinX = wheelX - 43; // in the rear bearing, behind the gear room
  const pinS = Math.max(4, 3 / k); // square side
  const grooveR = shaftFlat - real(1.3); // the pin reaches 1.3 mm into the rod even at its flats
  const pinTop = dialZ + shaftR + 1;
  // Pull-out notch: a brick-shaped pocket beside the pin at the bottom of its hole, on the side
  // away from the rod, with a matching nick in the pin, so a small flat screwdriver can hook the
  // pin and lever it down.
  const pinHoleY1 = grooveR + pinS + 2 * gap; // outer wall of the pin hole
  const notchD = real(2.5); // how far the pocket reaches past the hole wall
  const notchH = real(4.5); // pocket height above the shell's underside
  const nickD = real(1); // nick in the pin's outer face
  const nickZ0 = zShell + real(0.2) + real(1.2); // nick from 1.2 above the pin's bottom
  const nickZ1 = nickZ0 + real(1.6);
  const dialCore = shaftR - THREAD.wave; // thread on the front of the dial rod: crest = shaft radius
  const bossR = 9.5; // threaded boss on the back of the dial plate
  const tipR = 4.2;
  const tipFlat = 3.1;
  // bowl: sits in a shallow seat in the base, centred under the two beaters
  const bowlWall = Math.max(3, 2 / k);
  const bowlFoot = 40;
  const bowlRim = 66;
  const bowlSeat = 3; // depth of the seat in the base
  const zBowl = zBase - bowlSeat;
  const zRim = zBase + 72;
  const spun = (shape) => (spin ? shape.rotate(spin, [0, 0, dialZ], [1, 0, 0]) : shape);
  const turned = (shape, x, sense) =>
    spin ? shape.rotate(sense * ratio * spin, [x, 0, 0], [0, 0, 1]) : shape;

  // ---------------------------------------------------------------- thread helpers
  // Rod along +Z from z = 0. grow > 0 makes the matching hole cutter.
  const threadRod = (length, grow = 0, core = THREAD.core, spec = THREAD) =>
    threads
      ? drawCircle(core + grow)
        .translate(spec.wave, 0)
        .sketchOnPlane("XY")
        .extrude(length, { twistAngle: (360 * length) / spec.pitch })
      : cyl(core + (grow ? spec.wave + grow : 0), length, [0, 0, 0]);

  // Threaded hole cutter: starts 1 mm proud of the surface at "at", runs "depth" along dir.
  // Without "core" it is a hole for the screws; with one, for the bigger part threads.
  const tapHole = (depth, at, dir, core) =>
    aim(
      (core === undefined
        ? threadRod(depth + 1, threadGap, SCREW.core, SCREW)
        : threadRod(depth + 1, threadGap, core)
      ).translateZ(-1),
      dir
    ).translate(at);

  // Hexagon outline with two flats parallel to the y axis.
  const hexagon = (acrossFlats) => {
    const c = acrossFlats / Math.sqrt(3);
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = ((30 + 60 * i) * Math.PI) / 180;
      pts.push([c * Math.cos(a), c * Math.sin(a)]);
    }
    return polygon(pts);
  };

  // Screw along +Z: flange and hex head below z = 0, plain shank for "grip", then "thread".
  // The thread starts where the shank ends, so put "at + grip" on the face the matching
  // tapHole starts from. Everything on the +x side beyond FLAT is cut off: that is the face
  // the screw lies on when printed. A small cone where the shank meets the flange takes the
  // sharp inside corner away.
  const screw = ({ grip, thread }) => {
    let hexHead = hexagon(HEX).sketchOnPlane("XY", -HEAD_H).extrude(HEAD_H - FLANGE_H + 0.5);
    if (softEdges) {
      hexHead = attempt(
        "hex head chamfer",
        () => hexHead.clone().chamfer(real(0.4), (e) => e.inPlane("XY", -HEAD_H)),
        () => hexHead
      );
    }
    let body = cyl(HEAD_R, FLANGE_H, [0, 0, -FLANGE_H]).fuse(hexHead);
    if (grip > 0) {
      const cone = draw([SHANK - real(0.33), 0])
        .lineTo([SHANK + real(0.39), 0])
        .lineTo([SHANK - real(0.33), real(0.72)])
        .close()
        .sketchOnPlane("XZ")
        .revolve();
      body = body.fuse(cyl(SHANK, grip + 1, [0, 0, -1])).fuse(cone);
    }
    return body
      .fuse(threadRod(thread + 1, 0, SCREW.core, SCREW).translateZ(grip - 1))
      .cut(box(FLAT, 60, -60, 60, -60, 200));
  };

  const addFixed = (name, color, shape, move = still) =>
    fixed.push({ shape, name, color, move });

  // Parts are modelled at full size: scale them and give them their colour suffix.
  const tidyName = (name, color) =>
    name.split("(").join("").split(")").join("").split(" ").join("_") +
    "_" +
    Object.keys(COLORS).find((c) => COLORS[c] === color);

  // ================================================================ SCREW TEST
  // A block with four threaded holes, from tight to loose: 0.2, 0.3, 0.4 and 0.5 mm
  // clearance per side, marked with 1 to 4 notches. Print it and the test screw (lying on its
  // flat, as here) at the scale you will print the mixer in, check your nut setter bit on the
  // head, try the screw in each hole and set "screwFit" to the clearance that turns smoothly
  // without wobbling.
  if (screwTest) {
    const fits = [0.2, 0.3, 0.4, 0.5];
    const step = 2 * (SCREW.core + SCREW.wave) + real(5);
    const len = step * fits.length;
    let block = box(0, len, -12, 12, 0, 14);
    fits.forEach((f, i) => {
      const x = step * (i + 0.5);
      block = block.cut(threadRod(16, real(f), SCREW.core, SCREW).translate([x, 0, -1]));
      for (let j = 0; j <= i; j++) {
        const nx = x + (j - i / 2) * 3;
        block = block.cut(box(nx - 0.75, nx + 0.75, -13, -10.5, 11.5, 15));
      }
    });
    const testParts = [
      { name: "Screw test block", color: COLORS.any, shape: block },
      {
        name: "Test screw",
        color: COLORS.any,
        shape: screw({ grip: 2, thread: 14 })
          .rotate(90, [0, 0, 0], [0, 1, 0])
          .translate([len + 10 + HEAD_H, 0, FLAT]),
      },
    ];
    return testParts.map((p) => ({
      shape: k !== 1 ? p.shape.scale(k, [0, 0, 0]) : p.shape,
      name: tidyName(p.name, p.color),
      color: p.color,
    }));
  }

  // Flange for a bezel: outer face at z = 0 with a rounded edge, grip grooves round the rim.
  const knurledFlange = (radius, height) => {
    let flange = cyl(radius, height, [0, 0, 0]);
    if (softEdges) {
      flange = attempt(
        "bezel fillet",
        () => flange.clone().fillet(Math.min(1.8, 0.45 * height), (e) => e.inPlane("XY", 0)),
        () => flange
      );
    }
    const n = Math.round((2 * Math.PI * radius) / 4.5);
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n;
      flange = flange.cut(
        cyl(0.9, height + 2, [(radius + 0.35) * Math.cos(a), (radius + 0.35) * Math.sin(a), -1])
      );
    }
    return flange;
  };

  // ================================================================ STAND (teal)
  const baseCorner = 54;
  const edgeR = 10;
  const baseBlock = () =>
    drawRoundedRectangle(baseL, baseW, baseCorner)
      .sketchOnPlane("XY", rimH)
      .extrude(zBase - rimH);
  const column = () =>
    loftThrough([
      section(92, 100, 40, colX, zBase - 2),
      section(72, 86, 32, colX - 6, zBase + 14),
      section(60, 76, 26, colX - 10, zBase + 54),
      section(84, 92, 22, colX - 10, zHead),
    ]);
  const inBaseTop = (e) => e.inPlane("XY", zBase);
  let stand = softEdges
    ? attempt(
      "base + column fillet",
      () => baseBlock().fuse(column()).fillet(edgeR, inBaseTop),
      () =>
        attempt(
          "base fillet",
          () => baseBlock().fillet(edgeR, inBaseTop).fuse(column()),
          () => baseBlock().fuse(column())
        )
    )
    : baseBlock().fuse(column());

  // hinge knuckle: a tombstone standing on the back of the column top
  const knuckle = draw([hingeX - knuckleR, zHead - 2])
    .vLineTo(hingeZ)
    .threePointsArcTo([hingeX + knuckleR, hingeZ], [hingeX, hingeZ + knuckleR])
    .vLineTo(zHead - 2)
    .close();
  stand = stand.fuse(acrossY(knuckle, 2 * knuckleHalf));
  // threaded sockets for the two hinge screws
  // (the first 3 mm are plain, so the hinge load sits on the full shank, not on thread)
  [-1, 1].forEach((s) => {
    stand = stand
      .cut(cyl(SHANK + gap, 4.5, [hingeX, s * (knuckleHalf - 3.5), hingeZ], [0, s, 0]))
      .cut(tapHole(15, [hingeX, s * (knuckleHalf - 3), hingeZ], s < 0 ? "+Y" : "-Y"));
  });

  // ---------------------------------------------------------------- head lock
  // A spring lever stands in a shaft that runs from under the base to the column top.
  // Its foot is held in a socket (and kept in by the base rim); above a thin spring neck
  // it is stiff. The hook at its top catches a lip inside the head plate. The side button
  // pushes the lever sideways, about twice as far at the hook as at the button.
  const waistY = 38;
  const zSide = zBase + 58;
  const sideX = colX - 10;
  const leverT = 8; // lever thickness (its print height)
  const slot0 = sideX - leverT / 2 - gap - 0.15;
  const slot1 = sideX + leverT / 2 + gap + 0.15;
  const noseZ = zHead + 4 + 0.3 / k; // underside of the hook
  const pivot = [sideX, 14.5, 28.75]; // middle of the spring neck
  const pressTravel = 2.4;
  const bezelCore = 12.6; // core radius of the big thread that holds the bezel
  const capR = 9.5;
  stand = stand
    // lever shaft, foot socket, and the pocket for the foot flange under the base
    .cut(box(slot0, slot1, 6, 21, 21.5, zHead + 1))
    .cut(box(slot0, slot1, 11, 21, rimH + 3.5, 22))
    .cut(box(slot0, slot1, 5, 27, rimH - 0.5, rimH + 4))
    // button seat: pad, bezel thread, room for the button collar, stem hole into the shaft
    .fuse(cyl(17, 9, [sideX, waistY - 8, zSide], [0, 1, 0]))
    .cut(tapHole(8, [sideX, waistY + 1, zSide], "-Y", bezelCore))
    .cut(cyl(12, 6.5, [sideX, 26.5, zSide], [0, 1, 0]))
    .cut(cyl(stemR + gap + 0.15, 7, [sideX, 20.5, zSide], [0, 1, 0]));

  // threads for the four base plate screws
  const rimSpots = [
    [80, 45],
    [80, -45],
    [-80, 45],
    [-80, -45],
  ];
  rimSpots.forEach(([x, y]) => {
    stand = stand.cut(tapHole(15, [x, y, rimH], "+Z"));
  });
  // seat for the bowl
  stand = stand.cut(cyl(bowlFoot + gap + 0.3, bowlSeat + 1, [wheelX, 0, zBowl]));
  fixed.push({ shape: stand, name: "Stand", color: COLORS.teal, move: still });

  // ================================================================ BOWL (chrome)
  // Upright foot that drops into the seat, then a wall that leans out at 45 degrees at most,
  // so it prints upright without supports. Wide enough for the beaters to swing out of it.
  const zLean = zBase + 1; // the wall starts to lean just above the base
  const bowl = draw([0, zBowl])
    .hLineTo(bowlFoot)
    .vLineTo(zLean)
    .cubicBezierCurveTo([bowlRim, zRim], [bowlFoot + 18, zLean + 18], [bowlRim, zRim - 26])
    .hLineTo(bowlRim - bowlWall)
    .cubicBezierCurveTo(
      [bowlFoot - 1.4 * bowlWall, zLean],
      [bowlRim - bowlWall, zRim - 26],
      [bowlFoot - 1.4 * bowlWall + 18, zLean + 18]
    )
    .vLineTo(zBowl + bowlWall)
    .hLineTo(0)
    .close()
    .sketchOnPlane("XZ")
    .revolve()
    .translate([wheelX, 0, 0]);
  addFixed("Bowl", COLORS.chrome, bowl, away([150, 0, 45], 0.8, 0.86));

  let lever = acrossX(
    polygon([
      [5.3, rimH + 0.3],
      [26.7, rimH + 0.3],
      [26.7, rimH + 3.8],
      [21 - snug, rimH + 3.8],
      [21 - snug, 20],
      [16, 23.5],
      [16, 34],
      [17, 36],
      [17, noseZ],
      [20.5, noseZ],
      [20.5, noseZ + 1],
      [17.5, noseZ + 5.2], // sloped top: the closing head pushes the hook aside by itself
      [12, noseZ + 5.2],
      [12, 36],
      [13, 34],
      [13, 23.5],
      [11 + snug, 20],
      [11 + snug, rimH + 3.8],
      [5.3, rimH + 3.8],
    ]),
    leverT
  ).translateX(sideX);
  if (pressed) {
    const swing = (Math.atan(pressTravel / (zSide - pivot[2])) * 180) / Math.PI;
    lever = lever.rotate(swing, pivot, [1, 0, 0]);
  }
  fixed.push({
    shape: lever,
    name: "Lock lever",
    color: COLORS.any,
    move: away([0, 0, -175], 0, 0.06),
  });
  // Lock spring: a bowed strip in the shaft behind the lever. Its ends lean on the back wall
  // (the bottom one stands on the shaft floor), its middle on the lever's back, so it pushes
  // the lever back onto the catch however far the plastic neck has relaxed. It drops in from
  // the top of the column and the head plate keeps it in; swap it if it ever tires.
  const springT = Math.max(2, 1.6 / k); // bow thickness in its own plane
  const springZ0 = 21.5 + 0.3; // standing on the shaft floor
  const springZ1 = 98;
  const springZm = (springZ0 + springZ1) / 2;
  const wallY = 6 + 0.25; // the shaft's back wall is at y = 6
  const springPush = pressed ? (pressTravel * (springZm - pivot[2])) / (zSide - pivot[2]) : 0;
  const springMid = 12 - 0.05 - 1.5 * springPush; // the lever's back is at y = 12 (pressed: it also tilts)
  const lockSpring = acrossX(
    draw([wallY, springZ0])
      .threePointsArcTo([wallY, springZ1], [springMid, springZm])
      .lineTo([wallY, springZ1 - 7])
      .threePointsArcTo([wallY, springZ0 + 7], [springMid - springT, springZm])
      .close(),
    leverT
  ).translateX(sideX);
  fixed.push({
    shape: lockSpring,
    name: "Lock spring",
    color: COLORS.any,
    move: away([0, 0, 130], 0.06, 0.1), // drops in from the top once the lever is in
  });

  // The base plate is 8 mm thick for its screws, but only its bottom 2 mm shows: above that it
  // steps in, and a teal frame fills the step. The frame is clamped between the plate's step
  // and the stand, so from outside the stand looks like it sits on a thin yellow plate.
  const ledgeH = 2;
  const frameW = Math.max(3, 2.4 / k);
  const plateOutline = (inset) =>
    drawRoundedRectangle(baseL + 3 - 2 * inset, baseW + 3 - 2 * inset, baseCorner + 1.5 - inset);
  let rim = plateOutline(0)
    .sketchOnPlane("XY")
    .extrude(ledgeH)
    .fuse(plateOutline(frameW + gap).sketchOnPlane("XY", ledgeH - 0.5).extrude(rimH - ledgeH + 0.5));
  let frame = plateOutline(0)
    .cut(plateOutline(frameW))
    .sketchOnPlane("XY", ledgeH)
    .extrude(rimH - ledgeH);
  if (softEdges) {
    frame = attempt(
      "frame fillet",
      () => frame.clone().fillet(1.4, (e) => e.inPlane("XY", rimH)),
      () => frame
    );
  }
  fixed.push({
    shape: frame,
    name: "Base frame",
    color: COLORS.teal,
    move: away([0, 0, -110], 0.03, 0.08),
  });
  rimSpots.forEach(([x, y]) => {
    rim = rim
      .cut(cyl(CLEAR, rimH + 2, [x, y, -1]))
      .cut(cyl(COUNTERBORE, 7.5, [x, y, -1]));
  });
  fixed.push({
    shape: rim,
    name: "Base rim",
    color: COLORS.yellow,
    move: away([0, 0, -195], 0.05, 0.11),
  });
  rimSpots.forEach(([x, y], i) => {
    addFixed(
      "Base screw " + (i + 1),
      COLORS.yellow,
      screw({ grip: 1.5, thread: 14 }).translate([x, y, rimH - 1.5]),
      away([0, 0, -255], 0.1, 0.14)
    );
  });

  // lock button: cap, a collar the bezel traps, and the stem that pushes the lever
  const buttonFace = waistY + 9; // outer face of the cap at rest
  const lockButton = aim(
    polygon([
      [0, 0],
      [capR - 2, 0],
      [capR, 2],
      [capR, 14.7],
      [11.6, 14.7],
      [11.6, 17],
      [stemR, 17],
      [stemR, buttonFace - 17.3],
      [0, buttonFace - 17.3],
    ])
      .sketchOnPlane("XZ")
      .revolve(),
    "-Y"
  ).translate([sideX, buttonFace - (pressed ? pressTravel : 0), zSide]);
  fixed.push({
    shape: lockButton,
    name: "Lock button",
    color: COLORS.orange,
    move: away([0, 60, 0], 0.1, 0.15),
  });

  // bezel: flange plus a threaded sleeve; the button's cap slides through it
  const bezel = aim(
    knurledFlange(17, 3)
      .fuse(threadRod(7.5, 0, bezelCore).translateZ(2))
      .cut(cyl(capR + gap, 12, [0, 0, -1])),
    "-Y"
  ).translate([sideX, waistY + 4, zSide]);
  fixed.push({
    shape: bezel,
    name: "Button bezel",
    color: COLORS.chrome,
    move: away([0, 95, 0], 0.13, 0.19),
  });

  // hinge screws stay with the column: threaded into the knuckle, plain where the head turns.
  // Their heads sit well inside the plate, so nothing sticks out of the rounded corners.
  const hingeHeadY = knuckleHalf + 11; // inner face of the head
  const hingeScrew = () => screw({ grip: hingeHeadY - (knuckleHalf - 3), thread: 14 });
  addFixed(
    "Hinge screw (near)",
    COLORS.chrome,
    aim(hingeScrew(), "+Y").translate([hingeX, -hingeHeadY, hingeZ]),
    away([0, -70, 0], 0.92, 1)
  );
  addFixed(
    "Hinge screw (far)",
    COLORS.chrome,
    aim(hingeScrew(), "-Y").translate([hingeX, hingeHeadY, hingeZ]),
    away([0, 70, 0], 0.92, 1)
  );

  // ================================================================ HEAD (tilts)
  const headParts = [];
  // "turn" (optional): how to turn the part from its assembled position to print it
  const addHead = (name, color, shape, move = headLift, turn) =>
    headParts.push({ shape, name, color, move, turn });

  // ---------------------------------------------------------------- head plate (orange)
  const screwSpots = [
    [45, 51],
    [45, -51],
    [-35, 51],
    [-35, -51],
  ];
  const housingScrewY = 28;

  let plate = section(headL, headW, headR, headCx, zHead).extrude(plateT);
  if (softEdges) {
    plate = attempt(
      "plate chamfer", // a chamfer, not a fillet: this edge sits on the print bed
      () => plate.clone().chamfer(3, (e) => e.inPlane("XY", zHead)),
      () => plate
    );
  }
  // boss that the band slides over
  plate = plate.fuse(
    section(headL - 5, headW - 5, headR - 2.5, headCx, zBand - 0.5).extrude(bandH + 0.5)
  );
  // round the rear underside about the hinge axis so it can roll back
  const heel = draw([hingeX - plateT / 2 - 1, hingeZ - plateT / 2 - 1])
    .hLineTo(hingeX)
    .vLineTo(hingeZ)
    .hLineTo(hingeX - plateT / 2 - 1)
    .close()
    .cut(drawCircle(plateT / 2).translate(hingeX, hingeZ));
  plate = plate.cut(acrossY(heel, headW + 10));
  // pocket for the knuckle: room to swing from closed to maxTilt, then a flat stop
  const c0 = knuckleR + 0.5 / k;
  const t = (maxTilt * Math.PI) / 180;
  const pocket = draw([hingeX + c0, hingeZ])
    .lineTo([hingeX + c0, hingeZ - 20])
    .lineTo([hingeX - 20, hingeZ - 20])
    .lineTo([
      hingeX - 25 * Math.sin(t) - knuckleR * Math.cos(t),
      hingeZ - 25 * Math.cos(t) + knuckleR * Math.sin(t),
    ])
    .lineTo([hingeX - knuckleR * Math.cos(t), hingeZ + knuckleR * Math.sin(t)])
    .close()
    .fuse(drawCircle(c0).translate(hingeX, hingeZ));
  plate = plate.cut(acrossY(pocket, 2 * knuckleHalf + 0.8 / k));
  // hinge screw passages with counterbores for the heads
  [-1, 1].forEach((s) => {
    const dir = [0, s, 0];
    plate = plate
      .cut(cyl(CLEAR, 40, [hingeX, s * 29, hingeZ], dir))
      .cut(cyl(COUNTERBORE, 30, [hingeX, s * hingeHeadY, hingeZ], dir));
  });
  // head screws: clearance all the way up, head recessed in the underside
  screwSpots.forEach(([x, y]) => {
    plate = plate
      .cut(cyl(CLEAR, plateT + bandH + 2, [x, y, zHead - 1]))
      .cut(cyl(COUNTERBORE, 7.5, [x, y, zHead - 1]));
  });
  // bearings for the two pinion shafts, threads for the two housing screws
  [rearX, frontX].forEach((x) => {
    plate = plate.cut(cyl(PIN + gap, plateT + bandH + 2, [x, 0, zHead - 1]));
  });
  [-1, 1].forEach((s) => {
    plate = plate.cut(tapHole(13, [wheelX, s * housingScrewY, zHead], "+Z"));
  });
  // latch pocket: the lever's hook comes up into it and sits over the lip on its +Y side
  plate = plate
    .cut(box(sideX - 7.5, sideX + 5.5, 4, 17.4, zHead - 1, zHead + 11))
    .cut(box(sideX - 7.5, sideX + 5.5, 4, 21.5, zHead + 4, zHead + 11));
  addHead("Head plate", COLORS.orange, plate);

  screwSpots.forEach(([x, y], i) => {
    addHead(
      "Head screw " + (i + 1),
      COLORS.orange,
      screw({ grip: plateT + bandH - 6.5, thread: 14 }).translate([x, y, zHead + 6.5]),
      plus(headLift, away([0, 0, -75], 0.79, 0.86))
    );
  });

  // ---------------------------------------------------------------- band (chrome)
  addHead(
    "Band",
    COLORS.chrome,
    drawRoundedRectangle(headL + 2, headW + 2, headR + 1)
      .cut(drawRoundedRectangle(headL - 5 + 2 * gap, headW - 5 + 2 * gap, headR - 2.5 + gap))
      .translate(headCx, 0)
      .sketchOnPlane("XY", zBand + 0.15 / k)
      .extrude(bandH - 0.3 / k),
    plus(headLift, away([0, 0, 55], 0.42, 0.48))
  );

  // ---------------------------------------------------------------- shell (orange)
  // Side profile: upright front, rounded brow, short flat top, long sloping back.
  const brow0 = [xFront, hz(0.62)];
  const brow1 = [hx(0.53), zTop];
  const top1 = [hx(0.17), zTop];
  const back1 = [xBack, hz(0.47)];
  const kappa = 0.5523; // quarter-ellipse handle length
  const browC0 = [brow0[0], brow0[1] + kappa * (brow1[1] - brow0[1])];
  const browC1 = [brow1[0] + kappa * (brow0[0] - brow1[0]), brow1[1]];
  const profile = draw([xFront, zShell])
    .lineTo(brow0)
    .cubicBezierCurveTo(brow1, browC0, browC1)
    .lineTo(top1)
    .cubicBezierCurveTo(
      back1,
      [top1[0] - 0.45 * (top1[0] - back1[0]), zTop],
      [xBack, back1[1] + 0.45 * (zTop - back1[1])]
    )
    .lineTo([xBack, zShell])
    .close();
  let shell = acrossY(profile, headW);
  const onFlanks = (e) =>
    e
      .either([(f) => f.inPlane("XZ", headW / 2), (f) => f.inPlane("XZ", -headW / 2)])
      .not((f) => f.inPlane("XY", zShell));
  shell = attempt(
    "shell flank rounding",
    () => shell.clone().fillet(headR, onFlanks),
    () =>
      attempt(
        "shell flank rounding (small)",
        () => shell.clone().fillet(headR / 2, onFlanks),
        () => shell
      )
  );

  // handle opening: front edge upright, back edge bowed to follow the body
  // (drawn 13 mm undersize, then grown by 13 so every corner comes out round)
  const hA = [hx(-0.16), hz(0.77)];
  const hB = [hx(-0.16), hz(0.57)];
  const hC = [hx(-0.62), hz(0.6)];
  const handleOutline = (grow) =>
    draw(hB)
      .lineTo(hC)
      .threePointsArcTo(hA, [
        (hA[0] + hC[0]) / 2 - 0.6 * 7,
        (hA[1] + hC[1]) / 2 + 0.8 * 7,
      ])
      .close()
      .offset(13 + grow);
  shell = shell.cut(acrossY(handleOutline(0), headW + 40));
  // round over both edges of the handle opening: a cutter lofted through ever larger
  // copies of the outline, following a quarter circle out to the flank
  const roundOver = 5;
  const flare = (side) => {
    const steps = [[roundOver + 2.5, headW / 2 + 2.5]];
    for (let i = 0; i <= 6; i++) {
      const a = (i * Math.PI) / 12;
      steps.push([
        roundOver - roundOver * Math.sin(a) - 0.3, // ends just inside the hole, never on its wall
        headW / 2 - (roundOver - roundOver * Math.cos(a)),
      ]);
    }
    steps.push([-0.3, headW / 2 - roundOver - 3]);
    const sections = steps.map(([grow, y]) => handleOutline(grow).sketchOnPlane("XZ", -side * y));
    return sections[0].loftWith(sections.slice(1), { ruled: false });
  };

  // neck for the cap
  const neckX = hx(0.35);
  const neckR = 19.5;
  const zNeck = zTop + 13;
  shell = shell.fuse(cyl(neckR, 16, [neckX, 0, zTop - 3]));

  // four embossed ovals on each flank
  const ovalZ = hz(0.365);
  shell = attempt(
    "oval emboss",
    () =>
      [-0.45, -0.27, -0.09, 0.09].reduce(
        (body, f) =>
          body.fuse(
            acrossY(
              drawEllipse(13, 7.5)
                .cut(drawEllipse(10.5, 5))
                .rotate(90)
                .translate(hx(f), ovalZ),
              headW + 2.4
            )
          ),
        shell.clone()
      ),
    () => shell
  );

  // gear room: open underneath, pointed roof so it prints without supports
  const gearRoom = acrossX(
    polygon([
      [-36, zShell - 1],
      [36, zShell - 1],
      [36, dialZ + 15],
      [0, dialZ + 51],
      [-36, dialZ + 15],
    ]),
    74
  ).translateX(wheelX);
  shell = shell
    .cut(gearRoom)
    // dial shaft bearings: through the front wall, blind in the rear wall
    .cut(cyl(shaftR + gap, 16, [wheelX + 36, 0, dialZ], [1, 0, 0]))
    .cut(cyl(9 + gap + 0.2, 3.5, [xFront - 2.5, 0, dialZ], [1, 0, 0])) // the rod's collar turns in here
    .cut(cyl(shaftR + gap, 13, [wheelX - 49, 0, dialZ], [1, 0, 0]))
    // square hole for the dial pin, from the underside up past the rod
    .cut(box(pinX - pinS / 2 - gap, pinX + pinS / 2 + gap, grooveR, grooveR + pinS + 2 * gap, zShell - 1, pinTop + gap))
    // pull-out notch at the bottom of the pin hole
    .cut(box(pinX - pinS / 2 - gap, pinX + pinS / 2 + gap, pinHoleY1 - 0.5, pinHoleY1 + notchD, zShell - 1, zShell + notchH));

  // threads for the four head screws from below
  screwSpots.forEach(([x, y]) => {
    shell = shell.cut(tapHole(16, [x, y, zShell], "+Z"));
  });

  // ---------------------------------------------------------------- push buttons
  // Three push buttons: two on the brow, one on top. Each is a cap with a collar, a printed
  // coil spring under it, and a bezel that screws in over the cap and keeps it in. All three
  // springs are the same part. A broken spring or cap is swapped by unscrewing the bezel.
  // Built along +Z pointing INTO the shell from the surface point, so the bezel's thread
  // and the hole's thread match.
  const u = 0.5;
  const bez = (i) =>
    (1 - u) ** 3 * brow0[i] +
    3 * (1 - u) ** 2 * u * browC0[i] +
    3 * (1 - u) * u ** 2 * browC1[i] +
    u ** 3 * brow1[i];
  const browMid = [bez(0), bez(1)];
  const tanX = brow1[0] + browC1[0] - browC0[0] - brow0[0];
  const tanZ = brow1[1] + browC1[1] - browC0[1] - brow0[1];
  const tanLen = Math.hypot(tanX, tanZ);
  const nX = tanZ / tanLen; // outward normal of the brow
  const nZ = -tanX / tanLen;
  const browAngle = (Math.atan2(nX, nZ) * 180) / Math.PI;
  const buttonAt = (y, depth) => [browMid[0] - depth * nX, y, browMid[1] - depth * nZ];

  const springRi = 3.6;
  const springRo = 6.6;
  const springRing = 1.2;
  const springLen = 13; // free length = the room under the collar
  const springPitch = Math.max(4.2, 3 / k);
  const springWire = Math.max(1.6, 1.2 / k); // height of one coil
  const buttonStem = 3;
  // z = 0 is a small flat seat on the surface; the bezel flange stands proud of it, so the
  // knurled rim is easy to grip and screw in by hand
  const flangeH = 3.5;
  const browSeat = 1.9; // the curved brow drops 1.6 mm under a 13 mm flange: seat just below that
  const zSleeve = 7; // bottom of the bezel sleeve = top of the collar
  const zCollar = 9; // bottom of the collar = top of the spring
  const zFloor = zCollar + springLen;
  let springShape = null;
  const spring = () => {
    if (!springShape) {
      if (threads) {
        const a = (Math.min(170, (360 * springWire) / springPitch) * Math.PI) / 180;
        const ri = springRi;
        const ro = springRo;
        const sector = draw([ri, 0])
          .lineTo([ro, 0])
          .threePointsArcTo([ro * Math.cos(a), ro * Math.sin(a)], [ro * Math.cos(a / 2), ro * Math.sin(a / 2)])
          .lineTo([ri * Math.cos(a), ri * Math.sin(a)])
          .threePointsArcTo([ri, 0], [ri * Math.cos(a / 2), ri * Math.sin(a / 2)])
          .close();
        const coilH = springLen - 2 * springRing;
        const ring = drawCircle(ro).cut(drawCircle(ri)).sketchOnPlane("XY").extrude(springRing);
        springShape = sector
          .sketchOnPlane("XY", springRing)
          .extrude(coilH, { twistAngle: (360 * coilH) / springPitch })
          .fuse(ring)
          .fuse(ring.clone().translateZ(springLen - springRing));
      } else {
        springShape = cyl(springRo, springLen, [0, 0, 0]).cut(cyl(springRi, springLen + 2, [0, 0, -1]));
      }
    }
    return springShape.clone().translateZ(zCollar);
  };
  const pushButton = (capR, flangeR) => {
    const crest = capR + 4.2; // bezel thread
    const core = crest - THREAD.wave;
    const collarR = capR + 2; // still passes through the threaded hole
    const pocketR = capR + 2.6; // kept clearly inside the thread's root, so the cuts never graze it
    const top = Math.min(3, 0.4 * capR);
    const zCap = -(flangeH + 4); // the cap stands 4 mm above the bezel
    let cap = cyl(capR, zSleeve - zCap, [0, 0, zCap]);
    if (softEdges) {
      cap = attempt(
        "button dome",
        () => cap.clone().fillet(top, (e) => e.inPlane("XY", zCap)),
        () => cap
      );
    }
    return {
      // three separate cutters: fusing the twisted thread to the cylinders first is unreliable
      cutters: () => [
        cyl(flangeR + gap, 30, [0, 0, -30]),
        threadRod(zSleeve + 1.5, threadGap, core).translateZ(-1),
        cyl(pocketR, zFloor - zSleeve, [0, 0, zSleeve]),
      ],
      bezel: knurledFlange(flangeR, flangeH)
        .translateZ(-flangeH)
        .fuse(threadRod(zSleeve + 1, 0, core).translateZ(-1))
        .cut(cyl(capR + gap, 40, [0, 0, -20])),
      cap: cap
        .fuse(cyl(collarR, zCollar - zSleeve, [0, 0, zSleeve]))
        .fuse(cyl(buttonStem, 8, [0, 0, zCollar - 0.5])),
    };
  };
  const browButton = pushButton(6.5, 13);
  const topButton = pushButton(10, 16.5);
  const intoBrow = (shape, y) => aim(shape, browAngle + 180).translate(buttonAt(y, browSeat));
  const intoTop = (shape) => aim(shape, "-Z").translate([neckX, 0, zNeck]);
  [-16, 16].forEach((y) => {
    browButton.cutters().forEach((c) => {
      shell = shell.cut(intoBrow(c, y));
    });
  });
  topButton.cutters().forEach((c) => {
    shell = shell.cut(intoTop(c));
  });
  // the handle round-over is the last cut: the shell is finished around it
  if (softEdges) {
    shell = attempt(
      "handle round-over",
      () => shell.clone().cut(flare(1)).cut(flare(-1)),
      () => shell
    );
  }
  addHead("Head shell", COLORS.orange, shell, shellMove);

  const outBrow = (d, from, to) => plus(shellMove, away([d * nX, 0, d * nZ], from, to));
  const outTop = (d, from, to) => plus(shellMove, away([0, 0, d], from, to));
  [
    [-16, "near", COLORS.red],
    [16, "far", COLORS.teal],
  ].forEach(([y, side, color]) => {
    addHead("Brow spring (" + side + ")", COLORS.any, intoBrow(spring(), y), outBrow(40, 0.36, 0.39));
    addHead("Brow button (" + side + ")", color, intoBrow(browButton.cap.clone(), y), outBrow(58, 0.38, 0.41));
    addHead("Brow bezel (" + side + ")", COLORS.chrome, intoBrow(browButton.bezel.clone(), y), outBrow(82, 0.4, 0.44));
  });
  addHead("Top spring", COLORS.any, intoTop(spring()), outTop(40, 0.36, 0.39));
  addHead("Top button", COLORS.chrome, intoTop(topButton.cap), outTop(58, 0.38, 0.41));
  addHead("Top bezel", COLORS.orange, intoTop(topButton.bezel), outTop(82, 0.4, 0.44));

  // ================================================================ GEAR TRAIN
  // ---------------------------------------------------------------- dial: ring, trim, shaft
  const dialR = 28;
  const along = [1, 0, 0];
  const shaftBore = (from, length) =>
    aim(
      doubleD(shaftR + gap, shaftFlat + gap).sketchOnPlane("XY").extrude(length),
      "+X"
    ).translate([from, 0, dialZ]);
  let dialRing = cyl(dialR, 10, [xFront + 0.3, 0, dialZ], along)
    .cut(shaftBore(xFront - 1, 13))
    .cut(cyl(bossR + gap, 6, [xFront + 5.3, 0, dialZ], along)); // room for the plate's boss
  for (let i = 0; i < knurls; i++) {
    const a = (2 * Math.PI * i) / knurls;
    dialRing = dialRing.cut(
      cyl(1.7, 12, [xFront - 1, dialR * Math.cos(a), dialZ + dialR * Math.sin(a)], along)
    );
  }
  addHead("Dial ring", COLORS.teal, spun(dialRing), plus(shellMove, away([135, 0, 0], 0.28, 0.32)));
  addHead(
    "Dial trim",
    COLORS.chrome,
    spun(
      cyl(dialR - 2.5, 2, [xFront + 10.3, 0, dialZ], along).cut(
        cyl(bossR + gap, 5, [xFront + 9, 0, dialZ], along)
      )
    ),
    plus(shellMove, away([142, 0, 0], 0.3, 0.34))
  );

  // Dial rod and dial plate are separate prints. The rod has two flats along its whole
  // length and prints lying on one of them. From the front: a thread (cut back to the same
  // flats) that the plate screws onto, the keyed length that drives the ring, a collar that
  // turns in a recess in the shell front, then the long keyed shaft to the rear bearing.
  // Screwing the plate on clamps trim and ring against the collar.
  const shaftStart = xFront + 12.3; // back of the dial plate
  const shaftEnd = wheelX - 48.5;
  const laid = (shape) => aim(shape, "-X").translate([shaftStart, 0, dialZ]); // local z runs backwards from the plate
  const dialRod = laid(
    doubleD(shaftR, shaftFlat)
      .sketchOnPlane("XY", 7)
      .extrude(shaftStart - shaftEnd - 7)
      .fuse(
        threadRod(10.4, 0, dialCore)
          .translateZ(-2.9)
          .intersect(box(-shaftFlat, shaftFlat, -8, 8, -2.4, 7.5))
      )
      .fuse(doubleD(9, shaftFlat).sketchOnPlane("XY", 12).extrude(2.5))
      // ring groove for the dial pin
      .cut(
        cyl(shaftR + 1, pinS + 4 * gap, [0, 0, shaftStart - pinX - pinS / 2 - 2 * gap]).cut(
          cyl(grooveR, pinS + 4 * gap + 2, [0, 0, shaftStart - pinX - pinS / 2 - 2 * gap - 1])
        )
      )
  );
  addHead(
    "Dial pin",
    COLORS.any,
    box(pinX - pinS / 2, pinX + pinS / 2, grooveR + gap, grooveR + gap + pinS, zShell + real(0.2), pinTop).cut(
      box(pinX - pinS / 2 - 1, pinX + pinS / 2 + 1, grooveR + gap + pinS - nickD, grooveR + gap + pinS + 1, nickZ0, nickZ1)
    ), // with a nick facing the pull-out notch
    plus(shellMove, away([0, 0, -60], 0.34, 0.37)) // goes in from below once the rod is in
  );
  addHead("Dial rod", COLORS.any, spun(dialRod), plus(shellMove, away([112, 0, 0], 0.25, 0.3))); // fully out of the shell until the crown wheel is in
  const dialPlate = laid(
    cyl(dialR - 4.5, 5, [0, 0, -5])
      .cut(cyl(2.6, 2.2, [dialR - 11, 0, -6])) // pointer dimple
      .fuse(cyl(bossR, 7.6, [0, 0, -1]))
      .cut(threadRod(10.9, threadGap, dialCore).translateZ(-2.9))
  );
  addHead("Dial plate", COLORS.orange, spun(dialPlate), plus(shellMove, away([155, 0, 0], 0.32, 0.36)));

  // ---------------------------------------------------------------- crown wheel
  // Built along +Z from the end of its hub, then laid along the dial shaft.
  const hubEnd = wheelX - 36.7; // rear end of the hub, just clear of the rear wall
  const discT = beaterGap / 2 - DEDENDUM * gearM - (gearM * 10) / 2; // puts the pitch plane on the pinion
  const zRoot = wheelX - discT - hubEnd; // face the teeth stand on
  const toothH = (0.65 + DEDENDUM) * gearM; // a little shorter than the pinion's teeth: blunter tips
  let crown = polygon([
    [0, 0],
    [22, 0],
    [22, zRoot],
    [crownR + 3.5, zRoot],
    [crownR + 3.5, zRoot + discT],
    [0, zRoot + discT],
  ])
    .sketchOnPlane("XZ")
    .revolve();
  // Each tooth is a wedge, thicker towards the rim, so its pitch matches the pinion across
  // the whole face; it is also thinned a little extra so the pair runs freely.
  const toothSection = (radius) => {
    const mid = ((Math.PI * gearM) / 4 - lash / 2 - 0.125) * (radius / crownR);
    const rootHalf = mid + DEDENDUM * gearM * Math.tan(PRESSURE);
    const tipHalf = mid - 0.65 * gearM * Math.tan(PRESSURE);
    return polygon([
      [-rootHalf, zRoot + 0.4],
      [rootHalf, zRoot + 0.4],
      [rootHalf, zRoot],
      [tipHalf, zRoot - toothH],
      [-tipHalf, zRoot - toothH],
      [-rootHalf, zRoot],
    ]).sketchOnPlane("YZ", radius);
  };
  const crownTooth = () =>
    toothSection(crownR - 3).loftWith(toothSection(crownR + 3), { ruled: true });
  for (let i = 0; i < 24; i++) {
    crown = crown.fuse(crownTooth().rotate(15 * i, [0, 0, 0], [0, 0, 1]));
  }
  crown = crown
    .cut(doubleD(shaftR + gap, shaftFlat + gap).sketchOnPlane("XY", -1).extrude(zRoot + discT + 2));
  const onShaft = (shape) => spun(aim(shape, "+X").translate([hubEnd, 0, dialZ]));
  const wheelMove = plus(shellMove, away([0, 0, -90], 0.18, 0.25));
  addHead("Crown wheel", COLORS.any, onShaft(crown), wheelMove);
  addHead(
    "Shaft spacer",
    COLORS.any,
    spun(
      cyl(22, 36.4, [wheelX + 0.3, 0, dialZ], along).cut(
        cyl(shaftR + gap + 0.2, 40, [wheelX - 1, 0, dialZ], along)
      )
    ),
    wheelMove
  );
  // ---------------------------------------------------------------- pinion shafts
  // Pinion on top (it runs on the plate boss), plain shaft through the plate,
  // two-flat tip that keys into the beater gear below.
  const pinionShaft = (x) =>
    gearOutline(10, gearM, lash, Math.PI / 10)
      .sketchOnPlane("XY", zShell + 8)
      .extrude(10)
      .fuse(cyl(8, 8.2, [0, 0, zShell + 0.3]))
      .fuse(cyl(PIN, plateT + bandH + 1, [0, 0, zHead - 0.5]))
      .fuse(doubleD(tipR, tipFlat).sketchOnPlane("XY", zHead - 9).extrude(9.5))
      .translate([x, 0, 0]);
  const pinionMove = plus(headLift, away([0, 0, 60], 0.65, 0.72));
  addHead("Pinion shaft (rear)", COLORS.any, turned(pinionShaft(rearX), rearX, 1), pinionMove);
  addHead("Pinion shaft (front)", COLORS.any, turned(pinionShaft(frontX), frontX, -1), pinionMove);

  // ---------------------------------------------------------------- beaters (chrome)
  // Each beater is a gear and a whisk. The gear's fat neck runs in the housing floor and hangs
  // below it with a cross-shaped socket inside.
  // The whisk is two identical-looking flat blades, each one piece: an oval loop with a tip
  // pad at the bottom and a stem on top, printed lying flat, so every layer runs along the
  // loop and the stem. Blade A has a slot down the middle of its stem (a fork); blade B slides
  // down into it, turned 90 degrees, until the two tip pads lock in a half-lap joint. The
  // two stems then form a "+" that pushes up into the gear's socket and carries the turning;
  // shoulders on both blades stop it at the bottom of the neck. Nothing small or thin sticks out.
  // The front whisk is turned 45 degrees so the loops of the two whisks pass each other.
  const zHousing = zHead - 13;
  const drop = zHousing - zBase;
  const loopH = 0.52 * drop;
  const loopW = 0.9 * loopH;
  const zLoop = zBase + 0.08 * drop + loopH / 2;
  const loopA = loopH / 2; // half height of a loop
  const loopB = loopW / 2; // half width
  const band = Math.max(4, 3 / k); // width of a loop in its own plane
  const bandT = Math.max(7, 4.5 / k); // thickness of a blade (its height on the bed)
  const gearBottom = zHousing + 5.3;
  // the cross: two stems bandT thick, crossW wide
  const crossW = bandT + real(4.5);
  const sockL = crossW / 2 + gap; // socket half length and half width
  const sockT = bandT / 2 + gap;
  const neckRoot = Math.hypot(sockL, sockT) + real(2.5); // 2.5 mm of wall round the socket's corners
  const gearNeck = Math.max(9, neckRoot); // the neck that runs in the housing floor
  const zNeckBot = zHousing - real(7.5); // bottom of the neck
  const crossLen = real(7.5); // how far the cross reaches into the socket
  const zStemTop = zNeckBot + crossLen;
  const shoulderH = real(2.4); // the stop under the neck
  const shoulderW = Math.sqrt((neckRoot - gap) ** 2 - (bandT / 2 + gap) ** 2); // half width: inside the neck's outline
  const beaterGear = (x, phase) => {
    let gear = gearOutline(15, gearM, lash)
      .sketchOnPlane("XY", gearBottom)
      .extrude(zHead - 0.5 - gearBottom)
      .fuse(cyl(gearNeck, gearBottom + 0.5 - zNeckBot, [0, 0, zNeckBot]))
      .cut(doubleD(tipR + gap, tipFlat + gap).sketchOnPlane("XY", zHead - 9.5).extrude(10));
    // cross-shaped socket, open at the bottom of the neck
    [0, 90].forEach((a) => {
      gear = gear.cut(
        box(-sockL, sockL, -sockT, sockT, zNeckBot - 1, zStemTop + gap).rotate(phase + a, [0, 0, 0], [0, 0, 1])
      );
    });
    return gear.translate([x, 0, 0]);
  };

  // One blade's outline in its own plane (x across, y = height), before its slots.
  const gusW = real(3); // the stem flares out by this much where it meets the loop
  const padW = bandT / 2 + gap + real(2.5); // half width of the tip pad
  const padH = band + real(3); // the pad doubles the loop's bottom
  const zTipBot = zLoop - loopA;
  const zSplit = zTipBot + padH / 2; // the half-lap joint: A keeps below, B above
  const bladeOutline = () => {
    const ring = drawEllipse(loopA, loopB)
      .cut(drawEllipse(loopA - band, loopB - band))
      .rotate(90)
      .translate(0, zLoop);
    const rect = (x0, x1, y0, y1) =>
      drawRoundedRectangle(x1 - x0, y1 - y0).translate((x0 + x1) / 2, (y0 + y1) / 2);
    const gx = crossW / 2 + gusW;
    const gy0 = zLoop + loopA * Math.sqrt(1 - (gx / loopB) ** 2) - 0.4 * band; // inside the band
    const gusset = polygon([
      [-gx, gy0],
      [gx, gy0],
      [crossW / 2, zLoop + loopA + real(4)],
      [-crossW / 2, zLoop + loopA + real(4)],
    ]);
    return ring
      .fuse(rect(-padW, padW, zTipBot, zTipBot + padH))
      .fuse(rect(-crossW / 2, crossW / 2, zLoop + loopA - band / 2, zStemTop))
      .fuse(gusset)
      .fuse(rect(-shoulderW, shoulderW, zNeckBot - shoulderH, zNeckBot));
  };
  const slotHalf = bandT / 2 + gap; // the other blade slides in here
  const slotRect = (y0, y1) => drawRoundedRectangle(2 * slotHalf, y1 - y0).translate(0, (y0 + y1) / 2);
  // A: forked from the top down into the loop; its pad keeps only the lower half
  const bladeA = () =>
    bladeOutline()
      .cut(slotRect(zLoop + loopA - band - real(3), zStemTop + 1))
      .cut(slotRect(zSplit - gap / 2, zTipBot + padH + 1));
  // B: whole stem; its pad keeps only the upper half
  const bladeB = () => bladeOutline().cut(slotRect(zTipBot - 1, zSplit + gap / 2));
  const blade = (outline, angle) => acrossY(outline, bandT).rotate(angle, [0, 0, 0], [0, 0, 1]);
  const beaterMove = plus(headLift, away([0, 0, -40], 0.47, 0.55));
  // Exploded, the whisks wait off to the side and well down, where they are put together:
  // B drops into A. Then the whisk moves under its gear and goes straight up into the socket.
  const whiskMove = plus(headLift, plus(away([0, -60, 0], 0.62, 0.65), away([0, 0, -118], 0.65, 0.68)));
  const bladeLift = zStemTop - zTipBot + real(2); // B starts with its tip above A's top
  addHead("Beater gear (rear)", COLORS.chrome, turned(beaterGear(rearX, 0), rearX, 1), beaterMove);
  addHead("Beater gear (front)", COLORS.chrome, turned(beaterGear(frontX, 45), frontX, -1), beaterMove);
  [
    ["rear", rearX, 0, 1],
    ["front", frontX, 45, -1],
  ].forEach(([side, x, phase, sense]) => {
    const place = (shape) => turned(shape.translate([x, 0, 0]), x, sense);
    const flat = (angle) => (shape) =>
      shape.rotate(-angle, [0, 0, 0], [0, 0, 1]).rotate(90, [0, 0, 0], [1, 0, 0]);
    addHead("Whisk blade A (" + side + ")", COLORS.chrome, place(blade(bladeA(), phase)), whiskMove, flat(phase));
    addHead(
      "Whisk blade B (" + side + ")",
      COLORS.chrome,
      place(blade(bladeB(), phase + 90)),
      plus(whiskMove, away([0, 0, bladeLift], 0.55, 0.58)),
      flat(phase + 90)
    );
  });

  // ---------------------------------------------------------------- beater housing (teal, two halves)
  let housing = section(90, 82, 14, wheelX, zHousing).extrude(13);
  if (softEdges) {
    housing = attempt(
      "housing chamfer",
      () => housing.clone().chamfer(2.5, (e) => e.inPlane("XY", zHousing)),
      () => housing
    );
  }
  [rearX, frontX].forEach((x) => {
    housing = housing
      .cut(cyl(gearM * 7.5 + ADDENDUM * gearM + 0.9, 9, [x, 0, zHousing + 5]))
      .cut(cyl(gearNeck + gap, 7, [x, 0, zHousing - 1]));
  });
  [-1, 1].forEach((s) => {
    housing = housing
      .cut(cyl(CLEAR, 15, [wheelX, s * housingScrewY, zHousing - 1]))
      .cut(cyl(COUNTERBORE, 7.5, [wheelX, s * housingScrewY, zHousing - 1]));
  });
  const halfFar = housing.cut(box(wheelX - 50, wheelX + 50, -45, 0, zHousing - 2, zHead + 2));
  const halfNear = halfFar.clone().rotate(180, [wheelX, 0, 0], [0, 0, 1]);
  addHead("Housing half (far)", COLORS.teal, halfFar, plus(headLift, away([0, 60, 0], 0.54, 0.61)));
  addHead("Housing half (near)", COLORS.teal, halfNear, plus(headLift, away([0, -60, 0], 0.54, 0.61)));
  [-1, 1].forEach((s, i) => {
    addHead(
      "Housing screw " + (i + 1),
      COLORS.teal,
      screw({ grip: 6.5, thread: 12 }).translate([wheelX, s * housingScrewY, zHousing + 6.5]),
      plus(headLift, away([0, 0, -60], 0.6, 0.66))
    );
  });


  // ---------------------------------------------------------------- explode, tilt, scale
  const open = Math.max(0, Math.min(maxTilt, tilt));
  const finish = (p, tilts) => {
    let shape = p.shape;
    if (p.move.some((v) => v !== 0)) shape = shape.translate(p.move);
    if (tilts && open) shape = shape.rotate(-open, [hingeX, 0, hingeZ], [0, 1, 0]);
    if (k !== 1) shape = shape.scale(k, [0, 0, 0]);
    return { shape, base: p.name, color: p.color, turn: p.turn };
  };

  // Print orientation of every part, as a turn from its assembled position.
  const printTurn = (base) => {
    const is = (...names) => names.some((n) => base.startsWith(n));
    const about = (deg, axis) => (shape) => shape.rotate(deg, [0, 0, 0], axis);
    // screws onto their flat (+x side), rods and pins onto a side, discs face down
    if (is("Base screw", "Hinge screw", "Head screw", "Housing screw", "Lock lever", "Lock spring", "Dial plate", "Dial pin", "Crown wheel", "Shaft spacer", "Dial trim"))
      return about(90, [0, 1, 0]);
    if (is("Dial ring")) return about(-90, [0, 1, 0]); // the recess for the plate's boss faces up
    if (is("Lock button", "Button bezel")) return about(-90, [1, 0, 0]); // cap / flange down
    if (is("Pinion shaft", "Beater gear", "Top spring", "Top button", "Top bezel", "Head plate")) return about(180, [1, 0, 0]);
    if (is("Brow")) return about(180 - browAngle, [0, 1, 0]); // cap / flange down, spring on end
    return (shape) => shape; // stand, bowl, base, head parts, dial rod, housing: as built
  };
  // Rows on the floor, one colour after the other (a new row for each colour), in the
  // order of the part numbers, so each print plate is a run of consecutive numbers.
  const layOut = (list) => {
    const space = 8; // mm between parts
    const rowMax = 420;
    let x = 0;
    let y = 0;
    let rowDepth = 0;
    let lastColor = null;
    return list.map((p) => {
      let shape = (p.turn || printTurn(p.base))(p.shape);
      const [[x0, y0, z0], [x1, y1]] = shape.boundingBox.bounds;
      const newColor = lastColor !== null && p.color !== lastColor;
      if (newColor || (x > 0 && x + (x1 - x0) > rowMax)) {
        y -= rowDepth + (newColor ? 3 * space : space);
        x = 0;
        rowDepth = 0;
      }
      lastColor = p.color;
      shape = shape.translate([x - x0, y - y1, -z0]);
      x += x1 - x0 + space;
      rowDepth = Math.max(rowDepth, y1 - y0);
      return { ...p, shape };
    });
  };

  // Numbered names, the same colours one after the other:
  // "Whisk (rear)" in chrome becomes e.g. "27_Whisk_rear_chrome".
  const colourOrder = Object.values(COLORS);
  let parts = fixed
    .map((p) => finish(p, false))
    .concat(headParts.map((p) => finish(p, true)))
    .map((p, i) => ({ ...p, i }))
    .sort((a, b) => colourOrder.indexOf(a.color) - colourOrder.indexOf(b.color) || a.i - b.i);
  if (printLayout) parts = layOut(parts);
  parts = parts.map((p, n) => ({
    shape: p.shape,
    name: String(n + 1).padStart(2, "0") + "_" + tidyName(p.base, p.color),
    color: p.color,
  }));

  return parts;
};