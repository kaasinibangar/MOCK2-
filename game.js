const canvas = document.getElementById("garden");
const ctx = canvas.getContext("2d");
const statusText = document.getElementById("status-text");
const levelBadge = document.getElementById("level-badge");
const levelBtn = document.getElementById("level-btn");
const resetBtn = document.getElementById("reset-btn");

const W = canvas.width;
const H = canvas.height;
let currentLevel = 1;

// Level 1: Beginner Mode gear layout inside the bonsai garden
const driveGear = {
  x: 185,
  y: 300,
  radius: 44,
  teeth: 12,
  angle: 0,
  speed: 0.025,
  color: "#b8863b",
  rim: "#8a6124"
};

const targetGear = {
  x: 645,
  y: 300,
  radius: 44,
  teeth: 12,
  angle: 0,
  speed: 0,
  color: "#4e7c59",
  rim: "#34573d"
};

// Pegs where the player can place or remove intermediate gears
const pegs = [
  { x: 273, y: 300, radius: 44, teeth: 12, hasGear: false, angle: 0, speed: 0 },
  { x: 361, y: 300, radius: 44, teeth: 12, hasGear: false, angle: 0, speed: 0 },
  { x: 449, y: 300, radius: 44, teeth: 12, hasGear: false, angle: 0, speed: 0 },
  { x: 537, y: 300, radius: 44, teeth: 12, hasGear: false, angle: 0, speed: 0 }
];

// Decorative pebbles in the garden tray
const pebbles = [
  { x: 115, y: 458, rx: 14, ry: 8, color: "#8c857b" },
  { x: 140, y: 466, rx: 9, ry: 6, color: "#a39b8f" },
  { x: 690, y: 460, rx: 16, ry: 9, color: "#7d766d" },
  { x: 722, y: 468, rx: 10, ry: 6, color: "#9c9488" },
  { x: 245, y: 472, rx: 11, ry: 6, color: "#8a8278" }
];

let solved = false;

// Shutter switch to control the rotation gear
const shutterSwitch = {
  x: 235,
  y: 430,
  width: 28,
  height: 30,
  active: true
};

// Rotation gear between the left and right garden platforms
const platformGear = {
  x: 420,
  y: 388,
  radius: 34,
  teeth: 10,
  angle: 0,
  speed: 0.03,
  frozenUntil: 0
};

// Switch on the right platform to freeze the platform rotation gear
const platformSwitch = {
  x: 655,
  y: 388,
  active: false
};

// Finish point on the right garden platform
const finishPoint = {
  x: 740,
  y: 388,
  reached: false
};

// Level 2 rotating gears in different positions
const level2Gears = [
  { x: 270, y: 315, radius: 30, teeth: 10, angle: 0, speed: 0.028, color: "#b8863b", rim: "#8a6124", active: true },
  { x: 540, y: 330, radius: 34, teeth: 12, angle: 0, speed: -0.022, color: "#6b8e78", rim: "#466350", active: true }
];

// Two shutter switches in Level 2 to control each gear separately
const level2Switches = [
  { x: 175, y: 395, active: true, gearIndex: 0 },
  { x: 355, y: 295, active: true, gearIndex: 1 }
];

function freezePlatformGear() {
  platformGear.frozenUntil = performance.now() + 3000;
  platformSwitch.active = true;
}

// Human-like 2D gardener character
const player = {
  x: 115,
  y: 430,
  vx: 0,
  vy: 0,
  maxSpeed: 3.6,
  accel: 0.45,
  friction: 0.82,
  jumpForce: -9.5,
  gravity: 0.45,
  onGround: true,
  facing: 1,
  walkPhase: 0
};

const keys = { left: false, right: false, jump: false };

function updateGearChain() {
  // Reset all speeds
  if (currentLevel === 2) {
    for (const sw of level2Switches) {
      if (Math.abs(mx - sw.x) <= 22 && my >= sw.y - 42 && my <= sw.y + 4) {
        sw.active = !sw.active;
        level2Gears[sw.gearIndex].active = sw.active;
        return;
      }
    }
    return;
  }

  // Check if player clicked either switch in Level 1
  if (
    Math.abs(mx - shutterSwitch.x) <= 22 &&
    my >= shutterSwitch.y - 42 &&
    my <= shutterSwitch.y + 4
  ) {
    shutterSwitch.active = !shutterSwitch.active;
    function switchLevel(lvl) {
  currentLevel = lvl;
  player.x = 115;
  player.y = 430;
  player.vx = 0;
  player.vy = 0;
  finishPoint.reached = false;

  if (currentLevel === 2) {
    levelBadge.textContent = "Level 2 \u00b7 Split Path";
    levelBtn.textContent = "Level 1";
    finishPoint.y = 375;
    statusText.textContent = "Choose the right platform path to reach the lantern!";
  } else {
    levelBadge.textContent = "Level 1 \u00b7 Beginner";
    levelBtn.textContent = "Level 2";
    finishPoint.y = 388;
    updateGearChain();
  }
}

levelBtn.addEventListener("click", () => {
  switchLevel(currentLevel === 1 ? 2 : 1);
});

updateGearChain();
    return;
  }

  if (
    Math.abs(mx - platformSwitch.x) <= 22 &&
    my >= platformSwitch.y - 42 &&
    my <= platformSwitch.y + 4
  ) {
    freezePlatformGear();
    return;
  }

  for (const peg of pegs) {
    peg.speed = 0;
  }
  targetGear.speed = 0;
  solved = false;

  // Propagate rotation from driveGear through consecutive placed gears
  let prevSpeed = shutterSwitch.active ? driveGear.speed : 0;
  let connected = true;

  for (let i = 0; i < pegs.length; i++) {
    if (!pegs[i].hasGear) {
      connected = false;
      break;
    }
    pegs[i].speed = -prevSpeed;
    prevSpeed = pegs[i].speed;
  }

  if (connected && shutterSwitch.active) {
    targetGear.speed = -prevSpeed;
    solved = true;
    statusText.textContent = "Garden in harmony! Level 1 complete.";
  } else if (connected && !shutterSwitch.active) {
    statusText.textContent = "Shutter switch is OFF. Flip it to spin the gears.";
  } else {
    const placedCount = pegs.filter((p) => p.hasGear).length;
    statusText.textContent = `Gears placed: ${placedCount} / ${pegs.length}`;
  }
}

function drawLevel2Backdrop() {
  // Soft twilight blossom sky
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#e9edf5");
  sky.addColorStop(1, "#f4e6e8");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Moon
  ctx.beginPath();
  ctx.arc(160, 95, 34, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 244, 214, 0.75)";
  ctx.fill();

  // Distant hills
  ctx.fillStyle = "rgba(122, 138, 158, 0.22)";
  ctx.beginPath();
  ctx.moveTo(0, 385);
  ctx.quadraticCurveTo(260, 305, 500, 365);
  ctx.quadraticCurveTo(690, 410, W, 330);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  // Split platform paths in Level 2: upper path (correct) & lower path (dead end)
  const platforms = [
    { x: 75, y: 395, w: 145, color: "#7b8a8b", leg: "#5b6869" },
    { x: 320, y: 295, w: 150, color: "#8c7a6b", leg: "#695a4e" },
    { x: 320, y: 385, w: 130, color: "#9c6b6b", leg: "#734d4d" },
    { x: 610, y: 375, w: 155, color: "#6b8e78", leg: "#4d6957" }
  ];

  for (const p of platforms) {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, 16, 6);
    ctx.fill();
    ctx.fillStyle = p.leg;
    ctx.fillRect(p.x + 18, p.y + 16, 14, 430 - p.y - 16);
    ctx.fillRect(p.x + p.w - 32, p.y + 16, 14, 430 - p.y - 16);
  }

  // Dead-end stone marker on the lower split path
  ctx.fillStyle = "#5c534d";
  ctx.beginPath();
  ctx.roundRect(425, 365, 22, 20, 5);
  ctx.fill();

  // Garden table & tray
  ctx.fillStyle = "#54433a";
  ctx.fillRect(0, 440, W, 100);
  ctx.fillStyle = "#3f312a";
  ctx.fillRect(0, 440, W, 8);

  ctx.fillStyle = "#cfd6d2";
  ctx.beginPath();
  ctx.roundRect(65, 430, W - 130, 56, 10);
  ctx.fill();
  ctx.strokeStyle = "#7a8580";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Companion bonsai trees on platforms
  drawMiniBonsai(145, 395, "#8a5a6e", 0.72);
  drawMiniBonsai(395, 295, "#4a6b7c", 0.65);
}

function drawGardenBackdrop() {
  if (currentLevel === 2) {
    drawLevel2Backdrop();
    return;
  }
  // Warm paper sky
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#f7f3e8");
  sky.addColorStop(1, "#eae2d0");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Soft sun
  ctx.beginPath();
  ctx.arc(690, 95, 38, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(222, 138, 92, 0.28)";
  ctx.fill();

  // Distant mist hills
  ctx.fillStyle = "rgba(148, 166, 142, 0.28)";
  ctx.beginPath();
  ctx.moveTo(0, 390);
  ctx.quadraticCurveTo(210, 310, 440, 370);
  ctx.quadraticCurveTo(640, 420, W, 340);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  // Garden platforms (tiered wooden & stone stands)
  ctx.fillStyle = "#b59d84";
  ctx.beginPath();
  ctx.roundRect(75, 392, 130, 16, 6);
  ctx.fill();
  ctx.fillStyle = "#8f7962";
  ctx.fillRect(95, 408, 14, 24);
  ctx.fillRect(170, 408, 14, 24);

  ctx.fillStyle = "#a3b18a";
  ctx.beginPath();
  ctx.roundRect(635, 388, 135, 16, 6);
  ctx.fill();
  ctx.fillStyle = "#7a8a63";
  ctx.fillRect(655, 404, 14, 28);
  ctx.fillRect(735, 404, 14, 28);

  // Wooden garden table
  ctx.fillStyle = "#6f4e37";
  ctx.fillRect(0, 440, W, 100);
  ctx.fillStyle = "#593d2b";
  ctx.fillRect(0, 440, W, 8);

  // Miniature garden tray (sand & moss)
  ctx.fillStyle = "#d9cdb8";
  ctx.beginPath();
  ctx.roundRect(65, 430, W - 130, 56, 10);
  ctx.fill();
  ctx.strokeStyle = "#8a7964";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Raked sand lines
  ctx.strokeStyle = "rgba(138, 121, 100, 0.35)";
  ctx.lineWidth = 1.5;
  for (let y = 442; y <= 474; y += 8) {
    ctx.beginPath();
    ctx.moveTo(85, y);
    ctx.lineTo(W - 85, y);
    ctx.stroke();
  }

  // Moss patches
  ctx.fillStyle = "#6b8e4e";
  ctx.beginPath();
  ctx.ellipse(180, 442, 55, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(640, 442, 60, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pebbles
  for (const p of pebbles) {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBonsaiTree() {
  // Ceramic pot
  ctx.fillStyle = "#4a5d6e";
  ctx.beginPath();
  ctx.moveTo(350, 430);
  ctx.lineTo(490, 430);
  ctx.lineTo(474, 462);
  ctx.lineTo(366, 462);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#374654";
  ctx.fillRect(344, 424, 152, 9);

  // Trunk
  ctx.strokeStyle = "#5c4033";
  ctx.lineCap = "round";
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(420, 424);
  ctx.bezierCurveTo(410, 350, 370, 300, 395, 220);
  ctx.stroke();

  // Branches
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(392, 275);
  ctx.quadraticCurveTo(340, 240, 300, 215);
  ctx.stroke();

  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(394, 240);
  ctx.quadraticCurveTo(455, 200, 515, 185);
  ctx.stroke();

  // Foliage pads
  const pads = [
    { x: 295, y: 205, rx: 58, ry: 26, color: "#4d7847" },
    { x: 395, y: 175, rx: 74, ry: 32, color: "#588751" },
    { x: 520, y: 178, rx: 60, ry: 26, color: "#476e42" },
    { x: 400, y: 155, rx: 52, ry: 22, color: "#689a5f" }
  ];

  for (const pad of pads) {
    ctx.fillStyle = pad.color;
    ctx.beginPath();
    ctx.ellipse(pad.x, pad.y, pad.rx, pad.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Companion green bonsai trees on the garden platforms
  drawMiniBonsai(140, 392, "#c46d53", 0.72);
  drawMiniBonsai(702, 388, "#5a7d8c", 0.78);

  // Small leaves scattered on the garden
  const leaves = [
    { x: 255, y: 185, rot: -0.4, color: "#76a868" },
    { x: 470, y: 150, rot: 0.5, color: "#82b573" },
    { x: 565, y: 205, rot: -0.2, color: "#6a995d" },
    { x: 215, y: 438, rot: 0.3, color: "#7eb06f" },
    { x: 590, y: 444, rot: -0.5, color: "#6d9c5f" }
  ];

  for (const leaf of leaves) {
    ctx.save();
    ctx.translate(leaf.x, leaf.y);
    ctx.rotate(leaf.rot);
    ctx.fillStyle = leaf.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawMiniBonsai(x, y, potColor, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Small pot
  ctx.fillStyle = potColor;
  ctx.beginPath();
  ctx.moveTo(-36, 0);
  ctx.lineTo(36, 0);
  ctx.lineTo(28, 22);
  ctx.lineTo(-28, 22);
  ctx.closePath();
  ctx.fill();

  // Curved trunk
  ctx.strokeStyle = "#614436";
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-14, -45, 8, -82);
  ctx.stroke();

  // Green foliage clusters
  const clusters = [
    { cx: -22, cy: -62, rx: 28, ry: 15, c: "#5d8f52" },
    { cx: 14, cy: -88, rx: 34, ry: 17, c: "#6ba15e" },
    { cx: 26, cy: -58, rx: 24, ry: 13, c: "#4e7a45" }
  ];
  for (const cl of clusters) {
    ctx.fillStyle = cl.c;
    ctx.beginPath();
    ctx.ellipse(cl.cx, cl.cy, cl.rx, cl.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawGear(x, y, radius, teeth, angle, fill, rim) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  const outerR = radius + 7;
  const innerR = radius - 3;

  // Gear teeth
  ctx.fillStyle = rim;
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a1 = (i / teeth) * Math.PI * 2;
    const a2 = ((i + 0.35) / teeth) * Math.PI * 2;
    const a3 = ((i + 0.5) / teeth) * Math.PI * 2;
    const a4 = ((i + 0.85) / teeth) * Math.PI * 2;

    if (i === 0) {
      ctx.moveTo(Math.cos(a1) * innerR, Math.sin(a1) * innerR);
    } else {
      ctx.lineTo(Math.cos(a1) * innerR, Math.sin(a1) * innerR);
    }
    ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    ctx.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
    ctx.lineTo(Math.cos(a4) * innerR, Math.sin(a4) * innerR);
  }
  ctx.closePath();
  ctx.fill();

  // Gear body
  ctx.beginPath();
  ctx.arc(0, 0, radius - 2, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = rim;
  ctx.stroke();

  // Spokes
  ctx.strokeStyle = rim;
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * (radius - 10), Math.sin(a) * (radius - 10));
    ctx.stroke();
  }

  // Center axle
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fillStyle = "#3a2e25";
  ctx.fill();

  ctx.restore();
}

function drawPeg(peg) {
  ctx.save();
  ctx.translate(peg.x, peg.y);

  // Subtle dashed guide ring
  ctx.beginPath();
  ctx.setLineDash([5, 5]);
  ctx.arc(0, 0, peg.radius, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(92, 64, 51, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.setLineDash([]);

  // Wooden peg
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fillStyle = "#7b5a44";
  ctx.fill();
  ctx.strokeStyle = "#4d3627";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();
}

function drawPlayer(t) {
  // Smooth horizontal acceleration & friction
  if (keys.left) {
    player.vx -= player.accel;
    player.facing = -1;
  } else if (keys.right) {
    player.vx += player.accel;
    player.facing = 1;
  } else {
    player.vx *= player.friction;
    if (Math.abs(player.vx) < 0.08) player.vx = 0;
  }

  player.vx = Math.max(-player.maxSpeed, Math.min(player.maxSpeed, player.vx));
  player.x = Math.max(80, Math.min(W - 80, player.x + player.vx));

  // Jump & gravity
  if (keys.jump && player.onGround) {
    player.vy = player.jumpForce;
    player.onGround = false;
  }

  player.vy += player.gravity;
  const prevY = player.y;
  player.y += player.vy;

  // Platform & ground landing (includes frozen gear as a safe boarding bridge)
  player.onGround = false;
  const isGearFrozen = t < platformGear.frozenUntil;
  const surfaces =
    currentLevel === 2
      ? [
          { x1: 75, x2: 220, y: 395 },
          { x1: 320, x2: 470, y: 295 },
          { x1: 320, x2: 450, y: 385 },
          { x1: 610, x2: 765, y: 375 }
        ]
      : [
          { x1: 75, x2: 205, y: 392 },
          { x1: 635, x2: 770, y: 388 }
        ];

  if (isGearFrozen) {
    surfaces.push({
      x1: platformGear.x - platformGear.radius,
      x2: platformGear.x + platformGear.radius,
      y: platformGear.y - platformGear.radius
    });
  }

  for (const s of surfaces) {
    if (player.vy >= 0 && player.x >= s.x1 && player.x <= s.x2 && prevY <= s.y && player.y >= s.y) {
      player.y = s.y;
      player.vy = 0;
      player.onGround = true;
      break;
    }
  }

  if (player.y >= 430) {
    player.y = 430;
    player.vy = 0;
    player.onGround = true;
  }

  // Check if player took the lower dead-end path in Level 2
  if (currentLevel === 2 && !finishPoint.reached && player.x > 395 && player.x < 455 && player.y === 385) {
    statusText.textContent = "Dead end! Jump back and take the upper path.";
  }

  // Check if player reached the finish point
  const targetFinishY = currentLevel === 2 ? 375 : finishPoint.y;
  if (!finishPoint.reached &&
      Math.abs(player.x - finishPoint.x) < 26 &&
      Math.abs(player.y - targetFinishY) < 30) {
    finishPoint.reached = true;
    statusText.textContent = `Level ${currentLevel} Complete! You crossed the garden safely.`;
  }

  if (Math.abs(player.vx) > 0.2 && player.onGround) {
    player.walkPhase += 0.2;
  } else {
    player.walkPhase = 0;
  }

  const bob = !player.onGround
    ? 0
    : Math.abs(player.vx) > 0.2
      ? Math.abs(Math.sin(player.walkPhase)) * 3
      : Math.sin(t * 0.004) * 1.2;
  const legSwing = !player.onGround ? 4 : Math.abs(player.vx) > 0.2 ? Math.sin(player.walkPhase) * 6 : 0;

  ctx.save();
  ctx.translate(player.x, player.y - bob);
  ctx.scale(player.facing, 1);

  // Soft ground shadow
  ctx.fillStyle = "rgba(44, 38, 31, 0.18)";
  ctx.beginPath();
  ctx.ellipse(0, bob, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.strokeStyle = "#3a3532";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-4, -18);
  ctx.lineTo(-5 - legSwing, -2);
  ctx.moveTo(4, -18);
  ctx.lineTo(5 + legSwing, -2);
  ctx.stroke();

  // Boots
  ctx.fillStyle = "#4a3325";
  ctx.fillRect(-8 - legSwing, -4, 7, 4);
  ctx.fillRect(2 + legSwing, -4, 7, 4);

  // Tunic / torso
  ctx.fillStyle = "#4f7a5a";
  ctx.beginPath();
  ctx.roundRect(-10, -44, 20, 27, 5);
  ctx.fill();

  // Waist sash
  ctx.fillStyle = "#c99a49";
  ctx.fillRect(-10, -26, 20, 4);

  // Arm
  ctx.strokeStyle = "#e8c39e";
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(2, -38);
  ctx.lineTo(10 - legSwing * 0.5, -24);
  ctx.stroke();

  // Head
  ctx.fillStyle = "#f0cba8";
  ctx.beginPath();
  ctx.arc(0, -54, 10, 0, Math.PI * 2);
  ctx.fill();

  // Eye
  ctx.fillStyle = "#2c261f";
  ctx.beginPath();
  ctx.arc(4, -55, 1.6, 0, Math.PI * 2);
  ctx.fill();

  // Straw garden hat
  ctx.fillStyle = "#d9b775";
  ctx.beginPath();
  ctx.ellipse(0, -61, 16, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -62, 8, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = "#9e7c3e";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore();
}

function drawSwitch(sw, label) {
  const { x, y, active } = sw;
  const nearPlayer = Math.abs(player.x - x) < 42 && Math.abs(player.y - y) < 45;

  ctx.save();
  ctx.translate(x, y);

  // Wooden base
  ctx.fillStyle = "#5c4033";
  ctx.beginPath();
  ctx.roundRect(-14, -8, 28, 8, 3);
  ctx.fill();

  // Switch housing
  ctx.fillStyle = active ? "#4e7c59" : "#8c4a3e";
  ctx.beginPath();
  ctx.roundRect(-10, -24, 20, 16, 4);
  ctx.fill();
  ctx.strokeStyle = "#3a2e25";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Lever arm
  ctx.save();
  ctx.translate(0, -16);
  ctx.rotate(active ? 0.45 : -0.45);
  ctx.strokeStyle = "#d9b775";
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -16);
  ctx.stroke();

  ctx.fillStyle = "#c99a49";
  ctx.beginPath();
  ctx.arc(0, -17, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Prompt when player is nearby
  if (nearPlayer) {
    ctx.fillStyle = "rgba(44, 38, 31, 0.85)";
    ctx.beginPath();
    ctx.roundRect(-24, -52, 48, 18, 5);
    ctx.fill();
    ctx.fillStyle = "#faf6ee";
    ctx.font = "600 11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, 0, -39);
  }

  ctx.restore();
}

function drawFinishPoint() {
  const { x, y, reached } = finishPoint;

  ctx.save();
  ctx.translate(x, y);

  // Stone lantern pedestal
  ctx.fillStyle = "#7d766d";
  ctx.fillRect(-10, -8, 20, 8);
  ctx.fillRect(-4, -26, 8, 18);

  // Lantern box
  ctx.fillStyle = reached ? "#f5c563" : "#d9cdb8";
  ctx.fillRect(-9, -38, 18, 12);
  ctx.strokeStyle = "#5c554d";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-9, -38, 18, 12);

  // Lantern roof
  ctx.fillStyle = "#5c554d";
  ctx.beginPath();
  ctx.moveTo(-14, -38);
  ctx.lineTo(0, -48);
  ctx.lineTo(14, -38);
  ctx.closePath();
  ctx.fill();

  if (reached) {
    ctx.fillStyle = "rgba(245, 197, 99, 0.35)";
    ctx.beginPath();
    ctx.arc(0, -32, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function render(time = 0) {
  drawGardenBackdrop();

  if (currentLevel === 1) {
    drawBonsaiTree();

    // Draw drive & target gears
    if (shutterSwitch.active) {
      driveGear.angle += driveGear.speed;
    }
    drawGear(
      driveGear.x,
      driveGear.y,
      driveGear.radius,
      driveGear.teeth,
      driveGear.angle,
      driveGear.color,
      driveGear.rim
    );

    targetGear.angle += targetGear.speed;
    drawGear(
      targetGear.x,
      targetGear.y,
      targetGear.radius,
      targetGear.teeth,
      targetGear.angle,
      targetGear.color,
      targetGear.rim
    );

    // Draw pegs and placed gears
    for (const peg of pegs) {
      if (peg.hasGear) {
        peg.angle += peg.speed;
        drawGear(peg.x, peg.y, peg.radius, peg.teeth, peg.angle, "#c99a49", "#8a6124");
      } else {
        drawPeg(peg);
      }
    }

    // Platform rotation gear between the garden platforms (freezes briefly when switch is activated)
    const isFrozen = time < platformGear.frozenUntil;
    if (!isFrozen) {
      platformGear.angle += platformGear.speed;
      platformSwitch.active = false;
    }

    drawGear(
      platformGear.x,
      platformGear.y,
      platformGear.radius,
      platformGear.teeth,
      platformGear.angle,
      isFrozen ? "#8ab4c9" : "#7a9e7e",
      isFrozen ? "#4e748a" : "#47664b"
    );

    if (isFrozen) {
      const secs = Math.ceil((platformGear.frozenUntil - time) / 1000);
      ctx.fillStyle = "rgba(44, 38, 31, 0.8)";
      ctx.beginPath();
      ctx.roundRect(platformGear.x - 28, platformGear.y - 58, 56, 18, 5);
      ctx.fill();
      ctx.fillStyle = "#e6f4fa";
      ctx.font = "600 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`Frozen ${secs}s`, platformGear.x, platformGear.y - 45);
    }

    drawSwitch(shutterSwitch, "[E] Flip");
    drawSwitch(platformSwitch, "[E] Freeze");
    drawFinishPoint();
  } else {
    for (const g of level2Gears) {
      if (g.active) {
        g.angle += g.speed;
      }
      drawGear(g.x, g.y, g.radius, g.teeth, g.angle, g.color, g.rim);
    }
    for (const sw of level2Switches) {
      drawSwitch(sw, "[E] Flip");
    }
    finishPoint.y = 375;
    drawFinishPoint();
  }

  drawPlayer(time);

  requestAnimationFrame(render);
}

canvas.addEventListener("click", (e) => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = W / rect.width;
  const scaleY = H / rect.height;
  const mx = (e.clientX - rect.left) * scaleX;
  const my = (e.clientY - rect.top) * scaleY;

  if (currentLevel === 2) {
    for (const sw of level2Switches) {
      if (Math.abs(mx - sw.x) <= 22 && my >= sw.y - 42 && my <= sw.y + 4) {
        sw.active = !sw.active;
        level2Gears[sw.gearIndex].active = sw.active;
        return;
      }
    }
    return;
  }

  // Check if player clicked either switch in Level 1
  if (
    Math.abs(mx - shutterSwitch.x) <= 22 &&
    my >= shutterSwitch.y - 42 &&
    my <= shutterSwitch.y + 4
  ) {
    shutterSwitch.active = !shutterSwitch.active;
    function switchLevel(lvl) {
  currentLevel = lvl;
  player.x = 115;
  player.y = 430;
  player.vx = 0;
  player.vy = 0;
  finishPoint.reached = false;

  if (currentLevel === 2) {
    levelBadge.textContent = "Level 2 \u00b7 Split Path";
    levelBtn.textContent = "Level 1";
    finishPoint.y = 375;
    statusText.textContent = "Choose the right platform path to reach the lantern!";
  } else {
    levelBadge.textContent = "Level 1 \u00b7 Beginner";
    levelBtn.textContent = "Level 2";
    finishPoint.y = 388;
    updateGearChain();
  }
}

levelBtn.addEventListener("click", () => {
  switchLevel(currentLevel === 1 ? 2 : 1);
});

updateGearChain();
    return;
  }

  if (
    Math.abs(mx - platformSwitch.x) <= 22 &&
    my >= platformSwitch.y - 42 &&
    my <= platformSwitch.y + 4
  ) {
    freezePlatformGear();
    return;
  }

  for (const peg of pegs) {
    const dist = Math.hypot(mx - peg.x, my - peg.y);
    if (dist <= peg.radius) {
      peg.hasGear = !peg.hasGear;
      updateGearChain();
      break;
    }
  }
});

window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = true;
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = true;
  if (e.key === "ArrowUp" || e.key === "w" || e.key === "W" || e.key === " ") {
    e.preventDefault();
    keys.jump = true;
  }
  if (e.key === "e" || e.key === "E" || e.key === "Enter") {
    if (currentLevel === 2) {
      for (const sw of level2Switches) {
        if (Math.abs(player.x - sw.x) < 42 && Math.abs(player.y - sw.y) < 45) {
          sw.active = !sw.active;
          level2Gears[sw.gearIndex].active = sw.active;
          break;
        }
      }
    } else if (Math.abs(player.x - shutterSwitch.x) < 42 && Math.abs(player.y - shutterSwitch.y) < 45) {
      shutterSwitch.active = !shutterSwitch.active;
      updateGearChain();
    } else if (Math.abs(player.x - platformSwitch.x) < 42 && Math.abs(player.y - platformSwitch.y) < 45) {
      freezePlatformGear();
    }
  }
});

window.addEventListener("keyup", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = false;
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = false;
  if (e.key === "ArrowUp" || e.key === "w" || e.key === "W" || e.key === " ") keys.jump = false;
});

function switchLevel(lvl) {
  currentLevel = lvl;
  player.x = 115;
  player.y = 430;
  player.vx = 0;
  player.vy = 0;
  finishPoint.reached = false;

  if (currentLevel === 2) {
    levelBadge.textContent = "Level 2 \u00b7 Split Path";
    levelBtn.textContent = "Level 1";
    finishPoint.y = 375;
    statusText.textContent = "Choose the right platform path to reach the lantern!";
  } else {
    levelBadge.textContent = "Level 1 \u00b7 Beginner";
    levelBtn.textContent = "Level 2";
    finishPoint.y = 388;
    updateGearChain();
  }
}

levelBtn.addEventListener("click", () => {
  switchLevel(currentLevel === 1 ? 2 : 1);
});

updateGearChain();
      break;
    }
  }
});

resetBtn.addEventListener("click", () => {
  if (currentLevel === 2) {
    for (const sw of level2Switches) {
      if (Math.abs(mx - sw.x) <= 22 && my >= sw.y - 42 && my <= sw.y + 4) {
        sw.active = !sw.active;
        level2Gears[sw.gearIndex].active = sw.active;
        return;
      }
    }
    return;
  }

  // Check if player clicked either switch in Level 1
  if (
    Math.abs(mx - shutterSwitch.x) <= 22 &&
    my >= shutterSwitch.y - 42 &&
    my <= shutterSwitch.y + 4
  ) {
    shutterSwitch.active = !shutterSwitch.active;
    function switchLevel(lvl) {
  currentLevel = lvl;
  player.x = 115;
  player.y = 430;
  player.vx = 0;
  player.vy = 0;
  finishPoint.reached = false;

  if (currentLevel === 2) {
    levelBadge.textContent = "Level 2 \u00b7 Split Path";
    levelBtn.textContent = "Level 1";
    finishPoint.y = 375;
    statusText.textContent = "Choose the right platform path to reach the lantern!";
  } else {
    levelBadge.textContent = "Level 1 \u00b7 Beginner";
    levelBtn.textContent = "Level 2";
    finishPoint.y = 388;
    updateGearChain();
  }
}

levelBtn.addEventListener("click", () => {
  switchLevel(currentLevel === 1 ? 2 : 1);
});

updateGearChain();
    return;
  }

  if (
    Math.abs(mx - platformSwitch.x) <= 22 &&
    my >= platformSwitch.y - 42 &&
    my <= platformSwitch.y + 4
  ) {
    freezePlatformGear();
    return;
  }

  for (const peg of pegs) {
    peg.hasGear = false;
    peg.angle = 0;
  }
  targetGear.angle = 0;
  window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = true;
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = true;
  if (e.key === "ArrowUp" || e.key === "w" || e.key === "W" || e.key === " ") {
    e.preventDefault();
    keys.jump = true;
  }
  if (e.key === "e" || e.key === "E" || e.key === "Enter") {
    if (Math.abs(player.x - shutterSwitch.x) < 42 && Math.abs(player.y - shutterSwitch.y) < 45) {
      shutterSwitch.active = !shutterSwitch.active;
      function switchLevel(lvl) {
  currentLevel = lvl;
  player.x = 115;
  player.y = 430;
  player.vx = 0;
  player.vy = 0;
  finishPoint.reached = false;

  if (currentLevel === 2) {
    levelBadge.textContent = "Level 2 \u00b7 Split Path";
    levelBtn.textContent = "Level 1";
    finishPoint.y = 375;
    statusText.textContent = "Choose the right platform path to reach the lantern!";
  } else {
    levelBadge.textContent = "Level 1 \u00b7 Beginner";
    levelBtn.textContent = "Level 2";
    finishPoint.y = 388;
    updateGearChain();
  }
}

levelBtn.addEventListener("click", () => {
  switchLevel(currentLevel === 1 ? 2 : 1);
});

updateGearChain();
    } else if (Math.abs(player.x - platformSwitch.x) < 42 && Math.abs(player.y - platformSwitch.y) < 45) {
      freezePlatformGear();
    }
  }
});

window.addEventListener("keyup", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = false;
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = false;
  if (e.key === "ArrowUp" || e.key === "w" || e.key === "W" || e.key === " ") keys.jump = false;
});

function switchLevel(lvl) {
  currentLevel = lvl;
  player.x = 115;
  player.y = 430;
  player.vx = 0;
  player.vy = 0;
  finishPoint.reached = false;

  if (currentLevel === 2) {
    levelBadge.textContent = "Level 2 \u00b7 Split Path";
    levelBtn.textContent = "Level 1";
    finishPoint.y = 375;
    statusText.textContent = "Choose the right platform path to reach the lantern!";
  } else {
    levelBadge.textContent = "Level 1 \u00b7 Beginner";
    levelBtn.textContent = "Level 2";
    finishPoint.y = 388;
    updateGearChain();
  }
}

levelBtn.addEventListener("click", () => {
  switchLevel(currentLevel === 1 ? 2 : 1);
});

updateGearChain();
});

window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = true;
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = true;
  if (e.key === "ArrowUp" || e.key === "w" || e.key === "W" || e.key === " ") {
    e.preventDefault();
    keys.jump = true;
  }
  if (e.key === "e" || e.key === "E" || e.key === "Enter") {
    if (Math.abs(player.x - shutterSwitch.x) < 42 && Math.abs(player.y - shutterSwitch.y) < 45) {
      shutterSwitch.active = !shutterSwitch.active;
      function switchLevel(lvl) {
  currentLevel = lvl;
  player.x = 115;
  player.y = 430;
  player.vx = 0;
  player.vy = 0;
  finishPoint.reached = false;

  if (currentLevel === 2) {
    levelBadge.textContent = "Level 2 \u00b7 Split Path";
    levelBtn.textContent = "Level 1";
    finishPoint.y = 375;
    statusText.textContent = "Choose the right platform path to reach the lantern!";
  } else {
    levelBadge.textContent = "Level 1 \u00b7 Beginner";
    levelBtn.textContent = "Level 2";
    finishPoint.y = 388;
    updateGearChain();
  }
}

levelBtn.addEventListener("click", () => {
  switchLevel(currentLevel === 1 ? 2 : 1);
});

updateGearChain();
    } else if (Math.abs(player.x - platformSwitch.x) < 42 && Math.abs(player.y - platformSwitch.y) < 45) {
      freezePlatformGear();
    }
  }
});

window.addEventListener("keyup", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = false;
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = false;
  if (e.key === "ArrowUp" || e.key === "w" || e.key === "W" || e.key === " ") keys.jump = false;
});

function switchLevel(lvl) {
  currentLevel = lvl;
  player.x = 115;
  player.y = 430;
  player.vx = 0;
  player.vy = 0;
  finishPoint.reached = false;

  if (currentLevel === 2) {
    levelBadge.textContent = "Level 2 \u00b7 Split Path";
    levelBtn.textContent = "Level 1";
    finishPoint.y = 375;
    statusText.textContent = "Choose the right platform path to reach the lantern!";
  } else {
    levelBadge.textContent = "Level 1 \u00b7 Beginner";
    levelBtn.textContent = "Level 2";
    finishPoint.y = 388;
    updateGearChain();
  }
}

levelBtn.addEventListener("click", () => {
  switchLevel(currentLevel === 1 ? 2 : 1);
});

updateGearChain();
render();
