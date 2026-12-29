(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const titleOverlay = document.getElementById("title-overlay");
  const startBtn = document.getElementById("start-btn");
  const hud = document.getElementById("hud");

  const rpmValueEl = document.getElementById("rpm-value");
  const resonanceFillEl = document.getElementById("resonance-fill");
  const tiltValueEl = document.getElementById("tilt-value");

  const btnLeft = document.getElementById("btn-left");
  const btnRight = document.getElementById("btn-right");
  const btnUp = document.getElementById("btn-up");
  const btnDown = document.getElementById("btn-down");
  const btnPulse = document.getElementById("btn-pulse");

  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  const gameState = {
    started: false,
    time: 0,
    outerAngle: 0,
    middleAngle: 0,
    innerAngle: 0,
    spinVelocity: 0.015,
    tiltX: 0,
    tiltY: 0,
    resonance: 78,
    pulseEnergy: 0,
    keys: {
      left: false,
      right: false,
      up: false,
      down: false,
    },
  };

  // Pre-generated cavern elements
  const dustMotes = Array.from({ length: 55 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 1 + Math.random() * 2.4,
    speedY: 0.00015 + Math.random() * 0.00035,
    drift: (Math.random() - 0.5) * 0.0002,
    alpha: 0.25 + Math.random() * 0.55,
  }));

  const amberVeins = [
    { x1: 0.08, y1: 0.0, x2: 0.22, y2: 0.42, w: 3 },
    { x1: 0.22, y1: 0.42, x2: 0.14, y2: 0.78, w: 2 },
    { x1: 0.92, y1: 0.05, x2: 0.76, y2: 0.48, w: 3.5 },
    { x1: 0.76, y1: 0.48, x2: 0.86, y2: 0.88, w: 2 },
    { x1: 0.35, y1: 0.95, x2: 0.48, y2: 0.75, w: 2 },
  ];

  const fossils = [
    { x: 0.15, y: 0.28, size: 28, rot: -0.4 },
    { x: 0.84, y: 0.32, size: 34, rot: 0.5 },
    { x: 0.2, y: 0.76, size: 24, rot: 0.2 },
    { x: 0.8, y: 0.74, size: 30, rot: -0.3 },
  ];

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener("resize", resize);
  resize();

  // Start Game
  startBtn.addEventListener("click", () => {
    gameState.started = true;
    titleOverlay.classList.remove("active");
    hud.classList.remove("hidden");
    triggerPulse();
  });

  function triggerPulse() {
    gameState.pulseEnergy = 1;
    gameState.resonance = Math.min(100, gameState.resonance + 8);
  }

  // Keyboard Controls
  window.addEventListener("keydown", (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") gameState.keys.left = true;
    if (e.code === "ArrowRight" || e.code === "KeyD") gameState.keys.right = true;
    if (e.code === "ArrowUp" || e.code === "KeyW") gameState.keys.up = true;
    if (e.code === "ArrowDown" || e.code === "KeyS") gameState.keys.down = true;
    if (e.code === "Space" && gameState.started) {
      e.preventDefault();
      triggerPulse();
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") gameState.keys.left = false;
    if (e.code === "ArrowRight" || e.code === "KeyD") gameState.keys.right = false;
    if (e.code === "ArrowUp" || e.code === "KeyW") gameState.keys.up = false;
    if (e.code === "ArrowDown" || e.code === "KeyS") gameState.keys.down = false;
  });

  // On-screen Button Controls
  function bindHoldButton(btn, keyName) {
    const start = (e) => {
      e.preventDefault();
      gameState.keys[keyName] = true;
      btn.classList.add("pressed");
    };
    const end = () => {
      gameState.keys[keyName] = false;
      btn.classList.remove("pressed");
    };
    btn.addEventListener("mousedown", start);
    btn.addEventListener("touchstart", start, { passive: false });
    window.addEventListener("mouseup", end);
    window.addEventListener("touchend", end);
  }

  bindHoldButton(btnLeft, "left");
  bindHoldButton(btnRight, "right");
  bindHoldButton(btnUp, "up");
  bindHoldButton(btnDown, "down");

  btnPulse.addEventListener("click", () => {
    if (gameState.started) triggerPulse();
  });

  // Drawing: Fossilized Amber Cavern Background
  function drawCavernBackground() {
    const cx = width * 0.5;
    const cy = height * 0.5;

    // Deep cavern radial glow
    const bgGrad = ctx.createRadialGradient(
      cx,
      cy,
      Math.min(width, height) * 0.05,
      cx,
      cy,
      Math.max(width, height) * 0.78
    );
    bgGrad.addColorStop(0, "#3b1c08");
    bgGrad.addColorStop(0.45, "#1b0d05");
    bgGrad.addColorStop(1, "#090503");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Glowing fossilized amber veins in cavern walls
    ctx.save();
    for (const vein of amberVeins) {
      const x1 = vein.x1 * width;
      const y1 = vein.y1 * height;
      const x2 = vein.x2 * width;
      const y2 = vein.y2 * height;

      ctx.strokeStyle = "rgba(245, 158, 11, 0.22)";
      ctx.lineWidth = vein.w * 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(251, 191, 36, 0.55)";
      ctx.lineWidth = vein.w * 0.8;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();

    // Fossilized amber inclusions (crystallized pods)
    for (const f of fossils) {
      const fx = f.x * width;
      const fy = f.y * height;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(f.rot);

      const podGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, f.size);
      podGrad.addColorStop(0, "rgba(251, 191, 36, 0.45)");
      podGrad.addColorStop(0.65, "rgba(180, 83, 9, 0.22)");
      podGrad.addColorStop(1, "rgba(120, 53, 15, 0)");
      ctx.fillStyle = podGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, f.size, f.size * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tiny fossilized spiral/insect silhouette
      ctx.strokeStyle = "rgba(28, 15, 5, 0.65)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, f.size * 0.28, 0, Math.PI * 1.5);
      ctx.stroke();
      ctx.restore();
    }

    // Cavern stalactites (top) & stalagmites (bottom)
    ctx.fillStyle = "#0e0704";
    const spikes = 14;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let i = 0; i <= spikes; i++) {
      const px = (i / spikes) * width;
      const py = i % 2 === 0 ? 18 : 55 + Math.sin(i * 1.9) * 28;
      ctx.lineTo(px, py);
    }
    ctx.lineTo(width, 0);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let i = 0; i <= spikes; i++) {
      const px = (i / spikes) * width;
      const py = height - (i % 2 === 0 ? 20 : 58 + Math.cos(i * 2.1) * 26);
      ctx.lineTo(px, py);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Floating amber dust motes
    for (const m of dustMotes) {
      m.y -= m.speedY;
      m.x += m.drift;
      if (m.y < -0.02) m.y = 1.02;
      if (m.x < -0.02) m.x = 1.02;
      if (m.x > 1.02) m.x = -0.02;

      ctx.fillStyle = `rgba(251, 191, 36, ${m.alpha})`;
      ctx.beginPath();
      ctx.arc(m.x * width, m.y * height, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Drawing: Main Gyroscope Structure
  function drawGyroscope() {
    const cx = width * 0.5;
    const cy = height * 0.5;
    const baseRadius = Math.min(width, height) * 0.25;

    ctx.save();
    ctx.translate(cx, cy);

    // Ambient core aura
    const auraRadius = baseRadius * (1.25 + gameState.pulseEnergy * 0.45);
    const aura = ctx.createRadialGradient(0, 0, baseRadius * 0.1, 0, 0, auraRadius);
    aura.addColorStop(0, `rgba(251, 191, 36, ${0.32 + gameState.pulseEnergy * 0.35})`);
    aura.addColorStop(0.55, "rgba(217, 119, 6, 0.12)");
    aura.addColorStop(1, "rgba(120, 53, 15, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, auraRadius, 0, Math.PI * 2);
    ctx.fill();

    // 1. Outer Gimbal Ring
    drawGimbalRing(baseRadius, 12, gameState.outerAngle, 1, 1, "#d97706", "#fbbf24");

    // 2. Middle Gimbal Ring (tilted by player)
    const midScaleY = Math.max(0.28, Math.cos(gameState.tiltY * 0.8));
    drawGimbalRing(baseRadius * 0.76, 9, gameState.middleAngle, 1, midScaleY, "#b45309", "#f59e0b");

    // 3. Inner Gimbal Ring (cross-tilted)
    const innerScaleX = Math.max(0.28, Math.cos(gameState.tiltX * 0.8));
    drawGimbalRing(baseRadius * 0.52, 7, gameState.innerAngle, innerScaleX, 1, "#92400e", "#fde68a");

    // 4. Central Amber Core
    const coreRadius = baseRadius * (0.2 + gameState.pulseEnergy * 0.05);
    const coreGrad = ctx.createRadialGradient(-coreRadius * 0.25, -coreRadius * 0.25, 2, 0, 0, coreRadius);
    coreGrad.addColorStop(0, "#fef3c7");
    coreGrad.addColorStop(0.45, "#fbbf24");
    coreGrad.addColorStop(1, "#b45309");

    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, coreRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(254, 243, 199, 0.7)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }

  function drawGimbalRing(radius, thickness, angle, scaleX, scaleY, darkColor, brightColor) {
    ctx.save();
    ctx.scale(scaleX, scaleY);
    ctx.rotate(angle);

    // Ring body
    ctx.strokeStyle = darkColor;
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Inner highlight
    ctx.strokeStyle = brightColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius - thickness * 0.25, 0, Math.PI * 2);
    ctx.stroke();

    // Gimbal pivot nodes (4 cardinal points)
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const nx = Math.cos(a) * radius;
      const ny = Math.sin(a) * radius;
      ctx.fillStyle = brightColor;
      ctx.beginPath();
      ctx.arc(nx, ny, thickness * 0.48, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function update(dt) {
    gameState.time += dt;

    // Player controls affect gyroscope spin & tilt
    if (gameState.started) {
      if (gameState.keys.left) gameState.spinVelocity -= 0.0012;
      if (gameState.keys.right) gameState.spinVelocity += 0.0012;
      if (gameState.keys.up) gameState.tiltY = Math.max(-1.1, gameState.tiltY - 0.03);
      if (gameState.keys.down) gameState.tiltY = Math.min(1.1, gameState.tiltY + 0.03);
    }

    // Clamp spin velocity & apply gentle damping
    gameState.spinVelocity = Math.max(-0.08, Math.min(0.08, gameState.spinVelocity));
    if (!gameState.keys.left && !gameState.keys.right) {
      gameState.spinVelocity *= 0.992;
      if (Math.abs(gameState.spinVelocity) < 0.012) {
        gameState.spinVelocity += (0.012 - gameState.spinVelocity) * 0.02;
      }
    }

    gameState.tiltX = Math.sin(gameState.time * 0.7) * 0.45;
    gameState.outerAngle += gameState.spinVelocity;
    gameState.middleAngle -= gameState.spinVelocity * 1.45;
    gameState.innerAngle += gameState.spinVelocity * 2.1;

    // Decay pulse energy
    gameState.pulseEnergy *= 0.92;

    // Update HUD values
    if (gameState.started) {
      const rpm = Math.round(Math.abs(gameState.spinVelocity) * 6000);
      rpmValueEl.textContent = rpm;
      resonanceFillEl.style.width = `${Math.round(gameState.resonance)}%`;
      tiltValueEl.innerHTML = `${Math.round((gameState.tiltY * 180) / Math.PI)}&deg;`;
    }
  }

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    update(dt);
    drawCavernBackground();
    drawGyroscope();

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})();
