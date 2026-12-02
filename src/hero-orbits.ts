const SIZE = 480;
const TURN = Math.PI * 2;
const CAMERA_DISTANCE = 1120;

type Orbit = {
  radius: number;
  inclination: number;
  tilt: number;
  centerY: number;
  period: number;
  startAngle: number;
  trailLength: number;
  trailColor: string;
  signalSize: number;
};

type Layers = {
  rear: CanvasRenderingContext2D;
  front: CanvasRenderingContext2D;
};

function createTrack(orbit: Orbit) {
  const planeHeight = Math.cos(orbit.inclination);
  const planeDepth = Math.sin(orbit.inclination);
  const cosTilt = Math.cos(orbit.tilt);
  const sinTilt = Math.sin(orbit.tilt);

  function project(angle: number, radius = orbit.radius) {
    const x = radius * Math.cos(angle);
    const y = radius * Math.sin(angle);
    const depth = y * planeDepth;
    const scale = CAMERA_DISTANCE / (CAMERA_DISTANCE - depth);
    return {
      x: SIZE / 2 + (x * cosTilt - y * planeHeight * sinTilt) * scale,
      y: orbit.centerY + (x * sinTilt + y * planeHeight * cosTilt) * scale,
      scale,
      front: depth >= 0,
    };
  }

  function trace(start: number) {
    const path = new Path2D();
    const first = project(start);
    path.moveTo(first.x, first.y);
    for (let step = 1; step <= 72; step++) {
      const point = project(start + Math.PI * step / 72);
      path.lineTo(point.x, point.y);
    }
    return path;
  }

  function makeBand(start: number, rail: Path2D) {
    const band = new Path2D(rail);
    for (let step = 72; step >= 0; step--) {
      const inner = project(start + Math.PI * step / 72, orbit.radius - 4.2);
      band.lineTo(inner.x, inner.y);
    }
    band.closePath();
    return band;
  }

  return { ...orbit, project, makeBand, frontRail: trace(0), rearRail: trace(Math.PI) };
}

function createSignal(ctx: CanvasRenderingContext2D, amber: boolean) {
  const size = 64;
  const sprite = ctx.canvas.ownerDocument.createElement("canvas");
  sprite.width = sprite.height = size;
  const paint = sprite.getContext("2d");
  if (!paint) return sprite;

  paint.translate(size / 2, size / 2);
  const halo = paint.createRadialGradient(0, 0, 5, 0, 0, 31);
  halo.addColorStop(0, amber ? "#ff7926b9" : "#aa836645");
  halo.addColorStop(1, amber ? "#ff873100" : "#aa836600");
  paint.fillStyle = halo;
  paint.fillRect(-32, -32, size, size);

  if (!amber) paint.rotate(Math.PI / 4);
  const metal = paint.createLinearGradient(-9, -8, 9, 11);
  metal.addColorStop(0, amber ? "#fff7dc" : "#f9f4e7");
  metal.addColorStop(0.32, amber ? "#ffc478" : "#c9c4b7");
  metal.addColorStop(0.58, amber ? "#b75319" : "#555451");
  metal.addColorStop(1, amber ? "#67361b" : "#252625");

  paint.beginPath();
  if (amber) paint.arc(0, 0, 10, 0, TURN);
  else paint.roundRect(-13, -13, 26, 26, 3);
  paint.fillStyle = metal;
  paint.fill();

  paint.beginPath();
  if (amber) paint.arc(-2.5, -3.5, 3.6, 0, TURN);
  else paint.roundRect(-9, -9, 18, 18, 2);
  paint.fillStyle = amber ? "#fff6de" : "#343432";
  paint.fill();
  if (!amber) {
    paint.fillStyle = "#eca574";
    paint.fillRect(-4, -1, 8, 2);
  }
  return sprite;
}

function drawTrail(layers: Layers, track: ReturnType<typeof createTrack>, angle: number) {
  const trail = Math.sign(track.period) * track.trailLength;
  const steps = 18;
  let previous = track.project(angle - trail);
  for (let i = 1; i <= steps; i++) {
    const progress = i / steps;
    const point = track.project(angle - trail * (1 - progress));
    const paint = point.front ? layers.front : layers.rear;
    paint.strokeStyle = track.trailColor;
    paint.globalAlpha = progress ** 2 * Math.min(1, 0.83 + (point.scale - 1) * 1.2);
    paint.lineWidth = (0.55 + progress * 1.75) * point.scale;
    paint.beginPath();
    paint.moveTo(previous.x, previous.y);
    paint.lineTo(point.x, point.y);
    paint.stroke();
    paint.globalAlpha = 1;
    previous = point;
  }
}

function createScene(layers: Layers) {
  const primary = createTrack({
    radius: 205, inclination: 1.05, tilt: -0.54, centerY: 244,
    period: 18, startAngle: -0.07, trailLength: 0.66, trailColor: "#dc652e", signalSize: 36,
  });
  const secondary = createTrack({
    radius: 174, inclination: 0.95, tilt: 0.44, centerY: 220,
    period: -26, startAngle: 2.84, trailLength: 0.38, trailColor: "#817969", signalSize: 32,
  });
  const tracks = [
    { path: primary, sprite: createSignal(layers.front, true) },
    { path: secondary, sprite: createSignal(layers.front, false) },
  ];
  const gateAngle = 0.27;
  const gate = primary.project(gateAngle);
  const frontBand = primary.makeBand(0, primary.frontRail);
  const rearBand = primary.makeBand(Math.PI, primary.rearRail);
  const nearRail = layers.front.createLinearGradient(60, 350, 425, 135);
  nearRail.addColorStop(0, "#9a7255");
  nearRail.addColorStop(0.23, "#c79a70");
  nearRail.addColorStop(0.43, "#fae6c6");
  nearRail.addColorStop(0.55, "#efcd9f");
  nearRail.addColorStop(0.78, "#a3744f");
  nearRail.addColorStop(1, "#e3c5a0");

  return (elapsed: number) => {
    const { rear, front } = layers;
    rear.clearRect(0, 0, SIZE, SIZE);
    front.clearRect(0, 0, SIZE, SIZE);

    // The calibrated node lights as the amber signal crosses it.
    const sinceCrossing = (primary.startAngle + elapsed / primary.period * TURN - gateAngle + TURN) % TURN;
    front.beginPath();
    front.arc(gate.x, gate.y, 6.4, 0, TURN);
    front.fillStyle = "#f7eee4";
    front.fill();
    front.strokeStyle = "#bc8d71aa";
    front.stroke();
    if (sinceCrossing < 0.64) {
      const wave = sinceCrossing / 0.64;
      front.beginPath();
      front.arc(gate.x, gate.y, 8 + wave * 23, 0, TURN);
      front.strokeStyle = "#f07036";
      front.globalAlpha = (1 - wave) ** 2 * 0.57;
      front.stroke();
      front.globalAlpha = 1;
    }

    for (const { path, sprite } of tracks) {
      rear.save();
      front.save();
      if (path === primary) {
        rear.fillStyle = "#c1a78a99";
        rear.fill(rearBand);
        front.fillStyle = nearRail;
        front.fill(frontBand);
      } else {
        // Turn the orbital plane and its traveler together around the core.
        const tilt = Math.sin(elapsed * TURN / 38) * 0.14;
        for (const context of [rear, front]) {
          context.translate(SIZE / 2, path.centerY);
          context.rotate(tilt);
          context.translate(-SIZE / 2, -path.centerY);
        }
      }
      rear.strokeStyle = "#81776c55";
      rear.lineWidth = 0.85;
      rear.stroke(path.rearRail);
      front.strokeStyle = path === primary ? "#886b5166" : "#746e6770";
      front.lineWidth = 0.85;
      front.stroke(path.frontRail);
      const angle = path.startAngle + elapsed / path.period * TURN;
      drawTrail(layers, path, angle);
      const point = path.project(angle);
      const paint = point.front ? front : rear;
      const size = path.signalSize * point.scale;
      paint.drawImage(sprite, point.x - size / 2, point.y - size / 2, size, size);
      rear.restore();
      front.restore();
    }
  };
}

export function mountHeroOrbits(
  artwork: HTMLElement,
  rearCanvas: HTMLCanvasElement,
  frontCanvas: HTMLCanvasElement,
) {
  const rear = rearCanvas.getContext("2d");
  const front = frontCanvas.getContext("2d");
  if (!rear || !front) return;

  const layers = { rear, front };
  let draw: ReturnType<typeof createScene> | undefined;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let inView = typeof IntersectionObserver === "undefined";
  let paused = false;
  let frame = 0;
  let previousFrame: number | undefined;
  let elapsed = 0;
  let resolution = 0;

  function resize() {
    const next = Math.min(1000, Math.round(artwork.clientWidth * Math.min(devicePixelRatio, 2)));
    if (!next || next === resolution) return;
    resolution = next;
    for (const context of [layers.rear, layers.front]) {
      context.canvas.width = context.canvas.height = resolution;
      const scale = resolution / SIZE;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.lineCap = "round";
    }
    draw ??= createScene(layers);
    draw(elapsed);
  }

  function tick(now: number) {
    if (previousFrame !== undefined) elapsed += Math.min((now - previousFrame) / 1000, 0.05);
    previousFrame = now;
    draw?.(elapsed);
    frame = requestAnimationFrame(tick);
  }

  function updatePlayback() {
    const playing = inView && !paused && !motion.matches && !document.hidden;
    artwork.toggleAttribute("data-in-view", inView);
    artwork.toggleAttribute("data-motion-running", playing);
    if (playing) {
      if (!frame) frame = requestAnimationFrame(tick);
    } else if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      previousFrame = undefined;
    }
  }

  const sizes = new ResizeObserver(resize);
  const visibility = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    updatePlayback();
  });
  sizes.observe(artwork);
  visibility?.observe(artwork);
  document.addEventListener("visibilitychange", updatePlayback);
  motion.addEventListener("change", updatePlayback);
  resize();
  updatePlayback();

  return {
    setPaused(value: boolean) {
      paused = value;
      updatePlayback();
    },
    destroy() {
      sizes.disconnect();
      visibility?.disconnect();
      document.removeEventListener("visibilitychange", updatePlayback);
      motion.removeEventListener("change", updatePlayback);
      cancelAnimationFrame(frame);
    },
  };
}
