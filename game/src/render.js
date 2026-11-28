// Everything is drawn with canvas shapes — no image files at all.
import { VIEW_W, VIEW_H, GROUND_Y, GATE_DISTANCE, START_HEARTS } from './config.js';
import { farmerPressure } from './world.js';

// The escape crosses four stages, each a quarter of the 3,000 m run.
// Draw-only: the stage is read off the distance already travelled, so
// gameplay, physics and scoring never change — only the scenery the
// turkey runs through (barn -> farmyard -> kitchen edge -> woods).
const STAGES = [
  { name: 'THE BARN', skyTop: '#ffe3a3', skyMid: '#f7b267', skyLow: '#f4845f', hill: '#d97b4f', dirt: '#8a5a33', dirtTop: '#a06a3a' },
  { name: 'THE FARMYARD', skyTop: '#ffd98a', skyMid: '#f49e4c', skyLow: '#e86a3f', hill: '#c96a3f', dirt: '#85552f', dirtTop: '#9a6536' },
  { name: 'THE KITCHEN EDGE', skyTop: '#c97b8a', skyMid: '#e07a5f', skyLow: '#c94f30', hill: '#9a4a3a', dirt: '#4a3a3a', dirtTop: '#5c4a44' },
  { name: 'THE FREEDOM WOODS', skyTop: '#a8d8a8', skyMid: '#f2c879', skyLow: '#e8915a', hill: '#5a8a4a', dirt: '#5a7a3a', dirtTop: '#6f9a4a' },
];

function stageOf(world) {
  const frac = Math.min(1, world.distance / GATE_DISTANCE);
  return Math.min(3, Math.floor(frac * 4));
}

function sky(ctx, world) {
  const stage = STAGES[stageOf(world)];
  const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  grad.addColorStop(0, stage.skyTop);
  grad.addColorStop(0.55, stage.skyMid);
  grad.addColorStop(1, stage.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);

  // the sun sinks as the run wears on: high at the barn, low in the woods
  const sunY = 120 + stageOf(world) * 60;
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(1080, sunY, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,243,196,0.35)';
  ctx.beginPath();
  ctx.arc(1080, sunY, 92, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,250,240,0.85)';
  for (const cloud of world.clouds) {
    ctx.beginPath();
    ctx.ellipse(cloud.x, cloud.y, 62 * cloud.s, 20 * cloud.s, 0, 0, Math.PI * 2);
    ctx.ellipse(cloud.x + 42 * cloud.s, cloud.y + 4, 44 * cloud.s, 15 * cloud.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = STAGES[stageOf(world)].hill;
  for (const hill of world.hills) {
    ctx.beginPath();
    ctx.ellipse(hill.x + hill.w / 2, GROUND_Y + 6, hill.w / 2, hill.h, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
}

function barn(ctx, x) {
  ctx.fillStyle = '#a63d40';
  ctx.fillRect(x, GROUND_Y - 150, 190, 150);
  ctx.fillStyle = '#7c2d30';
  ctx.beginPath();
  ctx.moveTo(x - 14, GROUND_Y - 150);
  ctx.lineTo(x + 95, GROUND_Y - 218);
  ctx.lineTo(x + 204, GROUND_Y - 150);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d2124';
  ctx.fillRect(x + 66, GROUND_Y - 96, 58, 96);
  ctx.strokeStyle = '#e8d8c3';
  ctx.lineWidth = 4;
  ctx.strokeRect(x + 66, GROUND_Y - 96, 58, 96);
  ctx.beginPath();
  ctx.moveTo(x + 66, GROUND_Y - 96);
  ctx.lineTo(x + 124, GROUND_Y);
  ctx.moveTo(x + 124, GROUND_Y - 96);
  ctx.lineTo(x + 66, GROUND_Y);
  ctx.stroke();
  ctx.fillStyle = '#f2e3c6';
  ctx.fillRect(x + 76, GROUND_Y - 178, 38, 34);
}

function ground(ctx, world) {
  const stage = stageOf(world);
  const palette = STAGES[stage];
  ctx.fillStyle = palette.dirt;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = palette.dirtTop;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 14);

  if (stage === 2) {
    // kitchen edge: checkerboard tiles underfoot, no fence in here
    const tile = 64;
    const off = -(world.camera % (tile * 2));
    for (let x = off; x < VIEW_W + tile; x += tile) {
      const even = Math.round((x - off) / tile) % 2 === 0;
      ctx.fillStyle = even ? 'rgba(240,230,220,0.5)' : 'rgba(40,30,30,0.45)';
      ctx.fillRect(x, GROUND_Y + 18, tile, 30);
      ctx.fillStyle = even ? 'rgba(40,30,30,0.45)' : 'rgba(240,230,220,0.5)';
      ctx.fillRect(x, GROUND_Y + 48, tile, 30);
    }
  } else if (stage === 3) {
    // freedom woods: grass tufts instead of a fence
    ctx.strokeStyle = '#4a7c2f';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const tuftStep = 110;
    const tuftOff = -(world.camera % tuftStep);
    for (let x = tuftOff; x < VIEW_W + tuftStep; x += tuftStep) {
      ctx.beginPath();
      ctx.moveTo(x + 20, GROUND_Y + 4);
      ctx.lineTo(x + 14, GROUND_Y - 16);
      ctx.moveTo(x + 28, GROUND_Y + 4);
      ctx.lineTo(x + 28, GROUND_Y - 20);
      ctx.moveTo(x + 36, GROUND_Y + 4);
      ctx.lineTo(x + 42, GROUND_Y - 14);
      ctx.stroke();
    }
  } else {
    // barn and farmyard: fence posts whipping past
    ctx.fillStyle = '#6e4525';
    const spacing = 150;
    const offset = -(world.camera % spacing);
    for (let x = offset; x < VIEW_W + spacing; x += spacing) {
      ctx.fillRect(x, GROUND_Y - 64, 10, 64);
    }
    ctx.fillRect(0, GROUND_Y - 52, VIEW_W, 7);
    ctx.fillRect(0, GROUND_Y - 26, VIEW_W, 7);
  }
  // pebbles
  ctx.fillStyle = 'rgba(60,36,18,0.5)';
  const step = 90;
  const off2 = -(world.camera % step);
  for (let x = off2; x < VIEW_W + step; x += step) {
    ctx.beginPath();
    ctx.ellipse(x + 30, GROUND_Y + 44 + ((x * 7) % 60), 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // fallen leaves
  ctx.fillStyle = '#e07a3f';
  const leafStep = 210;
  const off3 = -(world.camera % leafStep);
  for (let x = off3; x < VIEW_W + leafStep; x += leafStep) {
    ctx.beginPath();
    ctx.ellipse(x + 80, GROUND_Y + 96, 14, 6, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawOven(ctx, sx) {
  const y = GROUND_Y - 96;
  ctx.fillStyle = '#3d3d46';
  ctx.fillRect(sx, y, 120, 96);
  ctx.fillStyle = '#2b2b33';
  ctx.fillRect(sx, y, 120, 16);
  // glowing door
  const glow = ctx.createLinearGradient(0, y + 30, 0, y + 86);
  glow.addColorStop(0, '#ffb347');
  glow.addColorStop(1, '#e64f1e');
  ctx.fillStyle = glow;
  ctx.fillRect(sx + 18, y + 30, 84, 52);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(sx + 26, y + 52, 68, 10);
  // knobs + handle
  ctx.fillStyle = '#c9c9d4';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(sx + 26 + i * 34, y + 8, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillRect(sx + 14, y + 20, 92, 6);
  // heat shimmer lines
  ctx.strokeStyle = 'rgba(255,180,90,0.7)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(sx + 30 + i * 30, y - 6);
    ctx.quadraticCurveTo(sx + 22 + i * 30, y - 22, sx + 32 + i * 30, y - 36);
    ctx.stroke();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('OVEN', sx + 60, y + 76);
}

function drawKnife(ctx, sx, t) {
  const y = GROUND_Y - 96 + Math.sin(t * 9) * 4;
  ctx.save();
  ctx.translate(sx + 55, y + 15);
  ctx.rotate(-0.12);
  // blade
  ctx.fillStyle = '#e8ecf2';
  ctx.beginPath();
  ctx.moveTo(-55, 8);
  ctx.lineTo(18, 10);
  ctx.quadraticCurveTo(40, 6, 52, -6);
  ctx.lineTo(18, -10);
  ctx.lineTo(-55, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b9c2cf';
  ctx.fillRect(-55, 2, 73, 4);
  // handle
  ctx.fillStyle = '#5d3a1a';
  ctx.fillRect(-96, -7, 42, 14);
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(-96, -7, 42, 5);
  ctx.restore();
  ctx.fillStyle = 'rgba(38,16,4,0.85)';
  ctx.beginPath();
  ctx.roundRect(sx - 32, y - 40, 174, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CARVING KNIFE', sx + 55, y - 19);
}

function drawCorn(ctx, x, y) {
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.ellipse(x, y, 11, 20, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e0a81c';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x - 8 + i * 4, y - 14);
    ctx.lineTo(x - 6 + i * 4, y + 16);
    ctx.stroke();
  }
  ctx.fillStyle = '#6aa84f';
  ctx.beginPath();
  ctx.moveTo(x - 12, y + 10);
  ctx.quadraticCurveTo(x - 24, y + 26, x - 6, y + 28);
  ctx.quadraticCurveTo(x - 2, y + 16, x - 4, y + 8);
  ctx.closePath();
  ctx.fill();
}

function drawPumpkin(ctx, x, y) {
  ctx.fillStyle = '#e87c1e';
  ctx.beginPath();
  ctx.ellipse(x, y, 24, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c2610f';
  ctx.lineWidth = 2;
  for (const dx of [-12, 0, 12]) {
    ctx.beginPath();
    ctx.ellipse(x + dx, y, 7, 17, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#4a7c2f';
  ctx.fillRect(x - 3, y - 26, 7, 10);
}

function drawHayBale(ctx, x) {
  ctx.fillStyle = '#e8c872';
  ctx.beginPath();
  ctx.arc(x, GROUND_Y - 26, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c9a24d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, GROUND_Y - 26, 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, GROUND_Y - 26, 7, 0, Math.PI * 2);
  ctx.stroke();
}

// Farmyard stage: a scarecrow watching the escape go by.
function drawScarecrow(ctx, x) {
  ctx.strokeStyle = '#6e4525';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, GROUND_Y);
  ctx.lineTo(x, GROUND_Y - 130);
  ctx.moveTo(x - 44, GROUND_Y - 104);
  ctx.lineTo(x + 44, GROUND_Y - 104);
  ctx.stroke();
  ctx.fillStyle = '#7a8a4a';
  ctx.fillRect(x - 30, GROUND_Y - 122, 60, 52);
  ctx.fillStyle = '#e8c872';
  ctx.beginPath();
  ctx.arc(x, GROUND_Y - 140, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, GROUND_Y - 150, 28, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 13, GROUND_Y - 168, 26, 18);
}

// Kitchen-edge stage: pots and pans hanging from a rail overhead.
function drawKitchenRail(ctx, world) {
  ctx.fillStyle = '#3a2a2a';
  ctx.fillRect(0, 196, VIEW_W, 8);
  const step = 240;
  const off = -(world.camera % step);
  for (let x = off; x < VIEW_W + step; x += step) {
    const px = x + 90;
    ctx.strokeStyle = '#3a2a2a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(px, 204);
    ctx.lineTo(px, 232);
    ctx.stroke();
    ctx.fillStyle = '#8a8f9a';
    ctx.beginPath();
    ctx.ellipse(px, 252, 30, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6a6f7a';
    ctx.fillRect(px - 34, 240, 8, 8);
    ctx.fillRect(px + 26, 240, 8, 8);
  }
}

// Freedom-woods stage: pine silhouettes the turkey is escaping into.
function drawPine(ctx, x, h) {
  ctx.fillStyle = '#3a5a2f';
  ctx.fillRect(x - 6, GROUND_Y - 30, 12, 30);
  ctx.fillStyle = '#4a7c3a';
  for (let i = 0; i < 3; i++) {
    const w = 84 - i * 20;
    const y = GROUND_Y - 30 - i * (h / 3.4);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x + w / 2, y);
    ctx.lineTo(x, y - h / 2.6);
    ctx.closePath();
    ctx.fill();
  }
}

function drawGate(ctx, sx) {
  ctx.fillStyle = '#4a7c2f';
  ctx.fillRect(sx, GROUND_Y - 190, 16, 190);
  ctx.fillRect(sx + 150, GROUND_Y - 190, 16, 190);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(sx - 8, GROUND_Y - 222, 182, 40);
  ctx.fillStyle = '#7c3f00';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FREEDOM!', sx + 83, GROUND_Y - 194);
  // checkered finish line on the ground
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#222' : '#fff';
    ctx.fillRect(sx + 16 + i * 22, GROUND_Y + 2, 22, 12);
  }
}

function drawTurkey(ctx, world, t) {
  const tk = world.turkey;
  const blink = world.invuln > 0 && Math.floor(t * 14) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.35;
  const cx = 300;
  const cy = tk.y;
  // Draw-only hero scale: the bird fills the frame so it reads at a
  // glance in a shrunk screenshot; physics boxes in world.js unchanged.
  ctx.translate(cx, cy);
  ctx.scale(1.9, 1.9);
  ctx.translate(-cx, -cy);
  const duck = tk.ducking && tk.onGround;
  const bob = tk.onGround && !duck ? Math.abs(Math.sin(tk.runPhase)) * 5 : 0;

  // tail feathers, fanned like a proper Thanksgiving bird
  const featherColors = ['#b5522d', '#d97b4f', '#8a4b2a', '#e09a5a', '#a63d2d'];
  for (let i = 0; i < 5; i++) {
    const angle = -0.9 + i * 0.42 + (duck ? 0.5 : 0);
    ctx.save();
    ctx.translate(cx - 28, cy - (duck ? 34 : 52) - bob);
    ctx.rotate(angle);
    ctx.fillStyle = featherColors[i];
    ctx.beginPath();
    ctx.ellipse(0, -34, 11, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2e3c6';
    ctx.beginPath();
    ctx.ellipse(0, -62, 8, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // body
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath();
  ctx.ellipse(cx, cy - (duck ? 30 : 44) - bob, duck ? 44 : 38, duck ? 24 : 34, duck ? 0.15 : -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a87444';
  ctx.beginPath();
  ctx.ellipse(cx + 6, cy - (duck ? 28 : 40) - bob, 26, duck ? 16 : 22, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // legs
  ctx.strokeStyle = '#e0a81c';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const legSwing = tk.onGround ? Math.sin(tk.runPhase) * 16 : 8;
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy - 16 - bob);
  ctx.lineTo(cx - 8 + legSwing, cy - 2);
  ctx.moveTo(cx + 14, cy - 16 - bob);
  ctx.lineTo(cx + 14 - legSwing, cy - 2);
  ctx.stroke();

  // head + beak + wattle
  const hx = cx + (duck ? 40 : 34);
  const hy = cy - (duck ? 44 : 82) - bob;
  ctx.fillStyle = '#c96f4a';
  ctx.beginPath();
  ctx.arc(hx, hy, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb703';
  ctx.beginPath();
  ctx.moveTo(hx + 12, hy - 3);
  ctx.lineTo(hx + 30, hy + 2);
  ctx.lineTo(hx + 12, hy + 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d90429';
  ctx.beginPath();
  ctx.ellipse(hx + 8, hy + 14, 5, 10, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // wide, determined eye
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(hx + 4, hy - 4, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(hx + 6, hy - 4, 3, 0, Math.PI * 2);
  ctx.fill();
  // panic sweat when the farmer is about to grab a tail feather
  if (farmerPressure(world) > 0.8) {
    ctx.fillStyle = '#7ec8e3';
    for (const [dx, dy] of [[-16, -22], [2, -30], [18, -20]]) {
      ctx.beginPath();
      ctx.ellipse(hx + dx, hy + dy, 3.4, 6, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawFarmer(ctx, world, t) {
  const pressure = farmerPressure(world);
  const x = 60 + pressure * 150;
  const y = GROUND_Y;
  const run = Math.sin(t * 11) * 10;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.45, 1.45); // draw-only: a bigger pursuer reads as a chase
  // legs in overalls
  ctx.strokeStyle = '#35507a';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -62);
  ctx.lineTo(-6 + run, -4);
  ctx.moveTo(6, -62);
  ctx.lineTo(12 - run, -4);
  ctx.stroke();
  // boots
  ctx.strokeStyle = '#3a2a18';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-6 + run, -4);
  ctx.lineTo(4 + run, -4);
  ctx.moveTo(12 - run, -4);
  ctx.lineTo(22 - run, -4);
  ctx.stroke();
  // torso: plaid shirt + overalls bib
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(-18, -128, 42, 70);
  ctx.fillStyle = '#35507a';
  ctx.fillRect(-14, -104, 34, 44);
  // arms reaching forward
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(16, -116);
  ctx.lineTo(52, -96 + run * 0.4);
  ctx.moveTo(14, -108);
  ctx.lineTo(46, -78 - run * 0.4);
  ctx.stroke();
  // hands
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath();
  ctx.arc(54, -96 + run * 0.4, 7, 0, Math.PI * 2);
  ctx.arc(48, -78 - run * 0.4, 7, 0, Math.PI * 2);
  ctx.fill();
  // head + straw hat
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath();
  ctx.arc(4, -144, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c872';
  ctx.beginPath();
  ctx.ellipse(4, -156, 30, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-12, -174, 32, 20);
  // determined face
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(12, -146, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(6, -132);
  ctx.lineTo(18, -134);
  ctx.stroke();
  ctx.restore();
  if (pressure > 0.55) {
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(60,25,5,0.85)';
    ctx.strokeText("HE'S RIGHT BEHIND YOU!", 640, 216);
    ctx.fillStyle = '#ff5a3c';
    ctx.fillText("HE'S RIGHT BEHIND YOU!", 640, 216);
  }
  if (pressure > 0.8) {
    // spotted! — a comic starburst over the farmer's hat
    const bx = x + 30;
    const by = y - 300;
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const rad = i % 2 ? 44 : 66;
      const px2 = bx + Math.cos(ang) * rad * 1.5;
      const py2 = by + Math.sin(ang) * rad * 0.62;
      if (i === 0) ctx.moveTo(px2, py2);
      else ctx.lineTo(px2, py2);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#c0392b';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SPOTTED!', bx, by + 9);
  }
}

function heart(ctx, x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.7, 1.7);
  ctx.fillStyle = filled ? '#e63946' : 'rgba(90,40,30,0.35)';
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.bezierCurveTo(-16, -4, -8, -16, 0, -6);
  ctx.bezierCurveTo(8, -16, 16, -4, 0, 12);
  ctx.fill();
  ctx.restore();
}

// One lit instrument plate: small amber caption over a big bold value,
// so score and distance survive being shrunk into a contact sheet.
function plate(ctx, x, y, w, caption, value) {
  ctx.fillStyle = 'rgba(38,16,4,0.82)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 104, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb703';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(caption, x + 18, y + 30);
  ctx.fillStyle = '#fff7e6';
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.fillText(value, x + 18, y + 82);
}

function hud(ctx, world, muted) {
  plate(ctx, 16, 14, 300, 'SCORE', String(Math.floor(world.score)));
  plate(ctx, 332, 14, 470, 'DISTANCE TO FREEDOM', Math.floor(world.distance) + ' m');
  ctx.fillStyle = '#ffe3a3';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('OF ' + GATE_DISTANCE + ' m', 332 + 470 - 118, 14 + 82);
  // lives plate: three big hearts under a caption
  ctx.fillStyle = 'rgba(38,16,4,0.82)';
  ctx.beginPath();
  ctx.roundRect(818, 14, 230, 104, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffb703';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('LIVES', 836, 44);
  for (let i = 0; i < START_HEARTS; i++) {
    heart(ctx, 858 + i * 62, 84, i < world.hearts);
  }
  // thick progress track to the freedom gate, with a gate flag at the end
  const p = Math.min(1, world.distance / GATE_DISTANCE);
  ctx.fillStyle = 'rgba(38,16,4,0.82)';
  ctx.beginPath();
  ctx.roundRect(16, 130, 786, 34, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,247,230,0.25)';
  ctx.fillRect(28, 139, 700, 16);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(28, 139, 700 * p, 16);
  ctx.fillStyle = '#8ae08a';
  ctx.fillRect(736, 136, 5, 22);
  ctx.beginPath();
  ctx.moveTo(741, 136);
  ctx.lineTo(760, 141);
  ctx.lineTo(741, 147);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff7e6';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(Math.round(p * 100) + '%', 764, 153);

  // stage pill: which leg of the escape this is, readable in the sheet
  const stageIdx = stageOf(world);
  const stageLabel = 'STAGE ' + (stageIdx + 1) + ' · ' + STAGES[stageIdx].name;
  ctx.font = 'bold 17px system-ui, sans-serif';
  const pillW = ctx.measureText(stageLabel).width + 36;
  ctx.fillStyle = 'rgba(38,16,4,0.82)';
  ctx.beginPath();
  ctx.roundRect(16, 176, pillW, 36, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffd23f';
  ctx.textAlign = 'left';
  ctx.fillText(stageLabel, 34, 200);

  if (world.eventTimer > 0 && world.lastEvent) {
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(60,25,5,0.85)';
    ctx.strokeText(world.lastEvent, 640, 216);
    ctx.fillStyle = '#fff3c4';
    ctx.fillText(world.lastEvent, 640, 216);
  }
  ctx.fillStyle = 'rgba(255,247,230,0.8)';
  ctx.font = '16px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(muted ? 'M: sound off' : 'M: sound on', VIEW_W - 20, 34);
  ctx.fillText('P: pause', VIEW_W - 20, 56);
}

function bigText(ctx, text, y, size, color, cx) {
  const mid = cx === undefined ? VIEW_W / 2 : cx;
  ctx.font = 'bold ' + size + 'px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(60,25,5,0.85)';
  ctx.strokeText(text, mid, y);
  ctx.fillStyle = color;
  ctx.fillText(text, mid, y);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(45,20,8,0.78)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.stroke();
}

export function render(ctx, state, t) {
  const world = state.world;
  const stage = stageOf(world);
  sky(ctx, world);
  // the barn belongs to the opening stage; later stages have their own props
  if (stage === 0) barn(ctx, 1010 - (world.camera % 2600) * 0.35);
  if (stage === 2) drawKitchenRail(ctx, world);
  if (stage === 3) {
    const pineStep = 330;
    const pineOff = -(world.camera % pineStep);
    for (let x = pineOff; x < VIEW_W + pineStep; x += pineStep) {
      drawPine(ctx, x + 120, 190 + ((x * 3) % 60));
    }
  }
  ground(ctx, world);
  if (stage === 1) {
    const crowStep = 900;
    const crowOff = -(world.camera % crowStep);
    for (let x = crowOff; x < VIEW_W + crowStep; x += crowStep) {
      drawScarecrow(ctx, x + 640);
    }
  }
  // hay bales rolling by in the mid-ground (farm stages only)
  if (stage <= 1) {
    const baleStep = 640;
    const baleOff = -(world.camera % baleStep);
    for (let x = baleOff; x < VIEW_W + baleStep; x += baleStep) {
      drawHayBale(ctx, x + 300);
    }
  }

  for (const treat of world.treats) {
    const sx = treat.x - world.camera;
    if (sx < -60 || sx > VIEW_W + 60) continue;
    const bobY = treat.y + Math.sin(t * 4 + treat.x) * 4;
    if (treat.kind === 'corn') drawCorn(ctx, sx, bobY);
    else drawPumpkin(ctx, sx, bobY);
  }
  for (const hazard of world.hazards) {
    const sx = hazard.x - world.camera;
    if (sx < -180 || sx > VIEW_W + 180) continue;
    if (hazard.kind === 'oven') drawOven(ctx, sx);
    else drawKnife(ctx, sx, t);
  }
  const gateX = GATE_DISTANCE * 14 - world.camera;
  if (gateX > -260 && gateX < VIEW_W + 260) drawGate(ctx, gateX);

  drawFarmer(ctx, world, t);
  drawTurkey(ctx, world, t);

  if (world.flash > 0) {
    ctx.fillStyle = 'rgba(230,57,70,' + (world.flash * 0.35) + ')';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  if (state.screen === 'play' || state.screen === 'pause') {
    hud(ctx, world, state.muted);
  }
  if (state.screen === 'pause') {
    panel(ctx, VIEW_W / 2 - 220, 260, 440, 150);
    bigText(ctx, 'PAUSED', 330, 44, '#fff7e6');
    ctx.fillStyle = '#ffe3a3';
    ctx.font = '20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Press P or Esc to keep running', VIEW_W / 2, 372);
  }
  if (state.screen === 'title') {
    bigText(ctx, 'TURKEY RUN', 170, 92, '#fff7e6');
    bigText(ctx, 'The Great Escape', 228, 40, '#ffd23f');
    panel(ctx, VIEW_W / 2 - 400, 270, 800, 252);
    ctx.fillStyle = '#fff7e6';
    ctx.font = '23px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Thanksgiving is coming — and you are the main course!', VIEW_W / 2, 318);
    ctx.fillText('Outrun the farmer. Dodge the oven. Duck the carving knife.', VIEW_W / 2, 352);
    ctx.fillText('Reach the FREEDOM gate 3,000 m away.', VIEW_W / 2, 386);
    ctx.fillText('Three hits and dinner is served.', VIEW_W / 2, 418);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 23px system-ui, sans-serif';
    ctx.fillText('UP / W / SPACE / Click — jump    DOWN / S / low click — duck', VIEW_W / 2, 458);
    ctx.fillText('Press ENTER or click to start gobbling', VIEW_W / 2, 492);
    if (state.best > 0) {
      ctx.fillStyle = '#ffe3a3';
      ctx.font = '20px system-ui, sans-serif';
      ctx.fillText('Best score: ' + state.best, VIEW_W / 2, 556);
    }
  }
  if (state.screen === 'end') {
    const won = state.result === 'escaped';
    // Panel sits right of centre so the escaped turkey stays in frame.
    const px = VIEW_W / 2 - 120;
    panel(ctx, px, 190, 640, 310);
    bigText(ctx, won ? 'ESCAPED!' : 'CAUGHT!', 282, 72, won ? '#8ae08a' : '#ff8a7a', px + 320);
    ctx.fillStyle = '#fff7e6';
    ctx.font = '26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      won ? 'No gravy for you — you made it to freedom!' : 'The farmer wins. Dinner is at six.',
      px + 320, 330,
    );
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText('Score: ' + Math.floor(world.score), px + 320, 386);
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillText('Distance: ' + Math.floor(world.distance) + ' m', px + 320, 424);
    if (state.newBest) {
      ctx.fillStyle = '#ffd23f';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.fillText('NEW BEST SCORE!', px + 320, 460);
    }
    ctx.fillStyle = '#ffe3a3';
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('Press ENTER or R to run again', px + 320, 492);
  }
}
