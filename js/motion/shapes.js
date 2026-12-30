/* Shapes of the things that drift through the air. Each is drawn around the origin, radius 1. */

function drawDisc(context) {
  context.beginPath();
  context.arc(0, 0, 1, 0, Math.PI * 2);
  context.fill();
}

function drawCrystal(context) {
  context.lineWidth = 0.17;
  context.lineCap = 'round';
  context.beginPath();
  for (let arm = 0; arm < 6; arm += 1) {
    context.rotate(Math.PI / 3);
    context.moveTo(0, 0);
    context.lineTo(0, -1);
    context.moveTo(-0.28, -0.88);
    context.lineTo(0, -0.6);
    context.lineTo(0.28, -0.88);
  }
  context.stroke();
}

function drawLeaf(context) {
  context.beginPath();
  context.moveTo(0, -1);
  context.bezierCurveTo(0.8, -0.5, 0.7, 0.4, 0, 0.8);
  context.bezierCurveTo(-0.7, 0.4, -0.8, -0.5, 0, -1);
  context.fill();
  context.lineWidth = 0.13;
  context.beginPath();
  context.moveTo(0, 0.7);
  context.lineTo(0.1, 1.25);
  context.stroke();
}

function drawPetal(context) {
  context.beginPath();
  context.moveTo(0, 1);
  context.bezierCurveTo(-0.95, 0.35, -0.7, -0.8, -0.12, -0.9);
  context.lineTo(0, -0.68);
  context.lineTo(0.12, -0.9);
  context.bezierCurveTo(0.7, -0.8, 0.95, 0.35, 0, 1);
  context.fill();
}

function drawEgg(context) {
  context.beginPath();
  context.moveTo(0, -1);
  context.bezierCurveTo(0.6, -1, 0.85, -0.05, 0.75, 0.35);
  context.bezierCurveTo(0.6, 1, -0.6, 1, -0.75, 0.35);
  context.bezierCurveTo(-0.85, -0.05, -0.6, -1, 0, -1);
  context.fill();
  context.strokeStyle = '#ffffff';
  context.lineWidth = 0.16;
  context.beginPath();
  context.moveTo(-0.7, 0.05);
  context.lineTo(-0.35, 0.25);
  context.lineTo(0, 0.05);
  context.lineTo(0.35, 0.25);
  context.lineTo(0.7, 0.05);
  context.stroke();
}

function drawHeart(context) {
  context.beginPath();
  context.moveTo(0, 0.95);
  context.bezierCurveTo(-1.5, -0.1, -0.85, -1.15, 0, -0.45);
  context.bezierCurveTo(0.85, -1.15, 1.5, -0.1, 0, 0.95);
  context.fill();
}

/** `beat` goes from -1 to 1 while the wings move down and up. */
function drawBat(context, beat) {
  const tip = -0.15 - beat * 0.45;
  context.beginPath();
  context.moveTo(0, 0.32);
  for (const side of [1, -1]) {
    const x = (value) => value * side;
    if (side === -1) context.moveTo(0, 0.32);
    context.quadraticCurveTo(x(0.25), 0.05, x(0.5), 0.25);
    context.quadraticCurveTo(x(0.7), 0, x(1), tip + 0.2);
    context.quadraticCurveTo(x(0.75), tip - 0.15, x(0.18), -0.12);
    context.lineTo(x(0.13), -0.4);
    context.lineTo(0, -0.24);
  }
  context.fill();
}

function drawStar(context) {
  context.beginPath();
  for (let point = 0; point < 8; point += 1) {
    const radius = point % 2 ? 0.26 : 1;
    const angle = (point * Math.PI) / 4;
    context.lineTo(Math.sin(angle) * radius, -Math.cos(angle) * radius);
  }
  context.closePath();
  context.fill();
}

function drawBubble(context) {
  context.lineWidth = 0.22;
  context.beginPath();
  context.arc(0, 0, 0.88, 0, Math.PI * 2);
  context.stroke();
  context.beginPath();
  context.arc(-0.35, -0.35, 0.2, 0, Math.PI * 2);
  context.fill();
}

/** A bird from afar. `beat` goes from -1 to 1 while the wings move down and up. */
function drawBird(context, beat) {
  const tip = -0.3 - beat * 0.55;
  context.lineWidth = 0.2;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.beginPath();
  context.moveTo(-1, tip);
  context.quadraticCurveTo(-0.5, tip * 0.6 - 0.4, 0, 0);
  context.quadraticCurveTo(0.5, tip * 0.6 - 0.4, 1, tip);
  context.stroke();
}
