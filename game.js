(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const titleOverlay = document.getElementById("title-overlay");
  const startBtn = document.getElementById("start-btn");
  const hud = document.getElementById("hud");

  const rpmValueEl = document.getElementById("rpm-value");
  const resonanceFillEl = document.getElementById("resonance-fill");
  const rotationFeedbackEl = document.getElementById("rotation-feedback");
  const tiltValueEl = document.getElementById("tilt-value");
  const stabilityFillEl = document.getElementById("stability-fill");
  const stabilityValueEl = document.getElementById("stability-value");
  const levelLabelEl = document.getElementById("level-label");
  const levelProgressFillEl = document.getElementById("level-progress-fill");
  const levelProgressValueEl = document.getElementById("level-progress-value");
  const gravityValueEl = document.getElementById("gravity-value");
  const nextShiftValueEl = document.getElementById("next-shift-value");
  const timerValueEl = document.getElementById("timer-value");
  const nodeStatusValueEl = document.getElementById("node-status-value");
  const levelCompleteOverlay = document.getElementById("level-complete-overlay");
  const levelCompleteTitleEl = document.getElementById("level-complete-title");
  const levelCompleteSubtitleEl = document.getElementById("level-complete-subtitle");
  const nextLevelBtn = document.getElementById("next-level-btn");
  const victoryOverlay = document.getElementById("victory-overlay");
  const victorySummaryEl = document.getElementById("victory-summary");
  const levelBreakdownEl = document.getElementById("level-breakdown");
  const replayBtn = document.getElementById("replay-btn");
  const levelSelBtns = document.querySelectorAll(".level-sel-btn");

  const btnLeft = document.getElementById("btn-left");
  const btnRight = document.getElementById("btn-right");
  const btnUp = document.getElementById("btn-up");
  const btnDown = document.getElementById("btn-down");
  const btnPulse = document.getElementById("btn-pulse");
  const btnRecovery = document.getElementById("btn-recovery");

  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  const gameState = {
    started: false,
    level: 1,
    levelComplete: false,
    levelProgress: 0,
    levelTimer: 45,
    totalScore: 0,
    totalTime: 0,
    levelStats: [],
    time: 0,
    resonance: 78,
    gyroscope: {
      outerAngle: 0,
      innerAngle: Math.PI * 0.25,
      outerVelocity: 0.014,
      innerVelocity: -0.022,
      tiltX: 0,
      tiltY: 0,
      pulseEnergy: 0,
      nodePhase: 0,
      alignmentDelta: 0,
      isAligned: false,
    },
    platform: {
      tiltAngle: 0,
      angularVelocity: 0,
      stability: 85,
      joltTimer: 3.5,
      joltWarning: 0,
      joltStrength: "MINOR",
      joltFlash: 0,
      shakeOffset: 0,
      lastJoltDir: 1,
      obstructedLeft: 0,
      obstructedRight: 0,
      recoveryCooldown: 0,
      nodeStabilities: [85, 85, 85, 85],
    },
    gravity: {
      directionIndex: 0, // 0: DOWN, 1: LEFT, 2: UP, 3: RIGHT (90° CW steps)
      angle: 0,
      visualAngle: 0,
      transitionFlash: 0,
      actionCount: 0,
      shiftsCompleted: 0,
      shiftEvery: 5,
      labels: ["DOWN ↓", "LEFT ←", "UP ↑", "RIGHT →"],
    },
    hazards: {
      drips: [],
      splashes: [],
      spawnTimer: 2.4,
      hitFlash: 0,
      avoidedCount: 0,
      patternIndex: 0,
      lanes: [0.25, 0.37, 0.5, 0.63, 0.75],
    },
    keys: {
      left: false,
      right: false,
      up: false,
      down: false,
      innerCCW: false,
      innerCW: false,
    },
    mouse: {
      dragging: false,
      targetRing: "outer", // "outer" | "inner"
      lastAngle: 0,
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

  // Lightweight Web Audio API sound effects
  let audioCtx = null;
  function playTone(freq, duration = 0.12, type = "sine", gainVal = 0.06) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (_) {
      // Ignore audio errors if blocked by browser autoplay policy
    }
  }

  function startLevel(lvl) {
    gameState.level = lvl;
    gameState.levelComplete = false;
    gameState.levelProgress = 0;
    gameState.levelTimer = 45;
    gameState.gravity.shiftsCompleted = 0;
    gameState.hazards.avoidedCount = 0;
    gameState.platform.joltTimer = 2.0;
    levelLabelEl.textContent = `LEVEL ${lvl} PROGRESS`;
    levelCompleteOverlay.classList.remove("active");
    victoryOverlay.classList.remove("active");
    triggerPulse();
  }

  replayBtn.addEventListener("click", () => {
    gameState.totalScore = 0;
    gameState.totalTime = 0;
    gameState.levelStats = [];
    startLevel(1);
  });

  levelSelBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const lvl = Number(btn.getAttribute("data-level")) || 1;
      startLevel(lvl);
    });
  });
  nextLevelBtn.addEventListener("click", () => {
    gameState.level = gameState.level >= 5 ? 1 : gameState.level + 1;
    gameState.levelComplete = false;
    gameState.levelProgress = 0;
    gameState.levelTimer = 45;
    gameState.gravity.shiftsCompleted = 0;
    gameState.hazards.avoidedCount = 0;
    gameState.platform.joltTimer = 2.0;
    levelLabelEl.textContent = `LEVEL ${gameState.level} PROGRESS`;
    levelCompleteOverlay.classList.remove("active");
    triggerPulse();
  });

  function registerPlayerAction() {
    if (!gameState.started || gameState.levelComplete) return;
    const g = gameState.gravity;
    g.actionCount += 1;
    if (g.actionCount >= g.shiftEvery) {
      g.actionCount = 0; // Reset action counter after each shift
      g.directionIndex = (g.directionIndex + 1) % 4;
      g.angle = g.directionIndex * (Math.PI / 2);
      g.shiftsCompleted += 1;
      g.transitionFlash = 1;
      // Small torque impulse on gravity shift
      gameState.platform.angularVelocity += 0.018;
    }
  }

  function triggerPulse() {
    gameState.gyroscope.pulseEnergy = 1;
    gameState.resonance = Math.min(100, gameState.resonance + 8);
    gameState.platform.angularVelocity *= 0.45;
    gameState.platform.tiltAngle *= 0.72;
    playTone(392, 0.14, "sine", 0.05);
    registerPlayerAction();
  }

  // Keyboard Controls
  window.addEventListener("keydown", (e) => {
    const isActionKey =
      e.code === "ArrowLeft" ||
      e.code === "KeyA" ||
      e.code === "ArrowRight" ||
      e.code === "KeyD" ||
      e.code === "ArrowUp" ||
      e.code === "KeyW" ||
      e.code === "ArrowDown" ||
      e.code === "KeyS" ||
      e.code === "KeyQ" ||
      e.code === "KeyE";
    if (!e.repeat && isActionKey) {
      registerPlayerAction();
    }

    if (e.code === "ArrowLeft" || e.code === "KeyA") gameState.keys.left = true;
    if (e.code === "ArrowRight" || e.code === "KeyD") gameState.keys.right = true;
    if (e.code === "ArrowUp" || e.code === "KeyW") gameState.keys.up = true;
    if (e.code === "ArrowDown" || e.code === "KeyS") gameState.keys.down = true;
    if (e.code === "KeyQ") gameState.keys.innerCCW = true;
    if (e.code === "KeyE") gameState.keys.innerCW = true;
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
    if (e.code === "KeyQ") gameState.keys.innerCCW = false;
    if (e.code === "KeyE") gameState.keys.innerCW = false;
  });

  // Mouse Interaction: Drag to rotate nearest gimbal ring, Wheel to nudge
  function getPointerAngle(clientX, clientY) {
    return Math.atan2(clientY - height * 0.5, clientX - width * 0.5);
  }

  canvas.addEventListener("mousedown", (e) => {
    if (!gameState.started) return;
    const dx = e.clientX - width * 0.5;
    const dy = e.clientY - height * 0.5;
    const dist = Math.hypot(dx, dy);
    const baseRadius = Math.min(width, height) * 0.26;

    gameState.mouse.dragging = true;
    gameState.mouse.targetRing = dist < baseRadius * 0.82 ? "inner" : "outer";
    gameState.mouse.lastAngle = getPointerAngle(e.clientX, e.clientY);
  });

  window.addEventListener("mousemove", (e) => {
    if (!gameState.mouse.dragging || !gameState.started) return;
    const currentAngle = getPointerAngle(e.clientX, e.clientY);
    let delta = currentAngle - gameState.mouse.lastAngle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;

    if (gameState.mouse.targetRing === "outer") {
      gameState.gyroscope.outerAngle += delta;
      gameState.gyroscope.outerVelocity = delta * 0.6;
    } else {
      gameState.gyroscope.innerAngle += delta;
      gameState.gyroscope.innerVelocity = delta * 0.6;
    }
    gameState.mouse.lastAngle = currentAngle;
  });

  window.addEventListener("mouseup", () => {
    if (gameState.mouse.dragging) {
      registerPlayerAction();
    }
    gameState.mouse.dragging = false;
  });

  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!gameState.started) return;
      e.preventDefault();
      const step = e.deltaY > 0 ? 0.012 : -0.012;
      gameState.gyroscope.outerVelocity += step;
    },
    { passive: false }
  );

  // On-screen Button Controls
  function bindHoldButton(btn, keyName) {
    const start = (e) => {
      e.preventDefault();
      if (!gameState.keys[keyName]) {
        registerPlayerAction();
      }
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

  function triggerEmergencyRecovery() {
    if (!gameState.started || gameState.levelComplete) return;
    const plat = gameState.platform;
    if (plat.recoveryCooldown > 0) return;
    plat.tiltAngle = 0;
    plat.angularVelocity = 0;
    plat.obstructedLeft = 0;
    plat.obstructedRight = 0;
    plat.recoveryCooldown = 10;
    gameState.gyroscope.pulseEnergy = 1;
  }

  btnRecovery.addEventListener("click", triggerEmergencyRecovery);

  window.addEventListener("keydown", (e) => {
    if (e.code === "KeyR" && gameState.started) {
      triggerEmergencyRecovery();
    }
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

    // Glowing fossilized amber veins in cavern walls (animated shimmer)
    ctx.save();
    const veinPulse = 0.75 + Math.sin(gameState.time * 1.8) * 0.25;
    for (const vein of amberVeins) {
      const x1 = vein.x1 * width;
      const y1 = vein.y1 * height;
      const x2 = vein.x2 * width;
      const y2 = vein.y2 * height;

      ctx.strokeStyle = `rgba(245, 158, 11, ${0.22 * veinPulse})`;
      ctx.lineWidth = vein.w * 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(251, 191, 36, ${0.55 * veinPulse})`;
      ctx.lineWidth = vein.w * 0.8;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();

    // Five interconnected cavern platform sections & multiple gyroscope stations
    const stationLedges = [
      { x: 0.14, y: 0.34, w: 95, elev: "HIGH-L" },
      { x: 0.86, y: 0.34, w: 95, elev: "HIGH-R" },
      { x: 0.12, y: 0.58, w: 105, elev: "MID-L" },
      { x: 0.88, y: 0.58, w: 105, elev: "MID-R" },
      { x: 0.5, y: 0.86, w: 130, elev: "CORE-BASE" },
    ];
    for (let i = 0; i < stationLedges.length; i++) {
      const ledge = stationLedges[i];
      const lx = ledge.x * width;
      const ly = ledge.y * height;

      // Energy conduit connecting ledge to central gyroscope station
      ctx.strokeStyle = `rgba(251, 191, 36, ${0.22 + gameState.gyroscope.pulseEnergy * 0.35})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(cx, cy);
      ctx.stroke();
      ctx.setLineDash([]);

      // Elevated cavern platform ledge
      ctx.fillStyle = "#1c0e06";
      ctx.strokeStyle = "rgba(217, 119, 6, 0.6)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(lx - ledge.w * 0.5, ly, ledge.w, 12, 4);
      ctx.fill();
      ctx.stroke();

      // Secondary mini gyroscope station on each ledge
      ctx.save();
      ctx.translate(lx, ly - 10);
      ctx.rotate(gameState.time * (i % 2 === 0 ? 1.4 : -1.4));
      ctx.strokeStyle = "rgba(251, 191, 36, 0.65)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#fef3c7";
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Incoming External Jolt Warning Indicator

    // Final Arena Objective banner (Level 5+)
    if (gameState.level >= 5 && gameState.started) {
      ctx.save();
      ctx.fillStyle = "rgba(254, 243, 199, 0.85)";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        "FINAL OBJECTIVE: SYNCHRONIZE ALL 5 CAVERN STATIONS & SURVIVE THE CORE",
        cx,
        height * 0.11
      );
      ctx.restore();
    }

    // Incoming External Jolt Warning Indicator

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

    // Incoming External Jolt Warning Indicator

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

  // Drawing: Two-Node / Three-Node Amber Resin Gyroscope
  function drawGyroscope() {
    const cx = width * 0.5 + gameState.platform.shakeOffset;
    const cy = height * 0.5 + gameState.platform.shakeOffset * 0.5;
    const baseRadius = Math.min(width, height) * 0.26;
    const gyro = gameState.gyroscope;

    ctx.save();
    ctx.translate(cx, cy);

    // Ambient core aura
    const auraRadius = baseRadius * (1.28 + gyro.pulseEnergy * 0.45);
    const aura = ctx.createRadialGradient(0, 0, baseRadius * 0.1, 0, 0, auraRadius);
    aura.addColorStop(0, `rgba(251, 191, 36, ${0.3 + gyro.pulseEnergy * 0.35})`);
    aura.addColorStop(0.55, "rgba(217, 119, 6, 0.12)");
    aura.addColorStop(1, "rgba(120, 53, 15, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, auraRadius, 0, Math.PI * 2);
    ctx.fill();

    // Fixed reference degree ticks around the outer perimeter
    drawReferenceDial(baseRadius * 1.12);

    // Gravity direction indicator arrow & transition shockwave
    drawGravityIndicator(baseRadius * 1.24, gameState.gravity.visualAngle, gameState.gravity.transitionFlash);

    // 1. Outer Gimbal Ring (with position indicator)
    drawGimbalRing(
      baseRadius,
      12,
      gyro.outerAngle,
      1,
      1,
      "#b45309",
      "#fbbf24",
      "OUTER"
    );

    // 2. Inner Gimbal Ring (tilted by player, with position indicator)
    const innerScaleY = Math.max(0.32, Math.cos(gyro.tiltY * 0.85));
    const innerScaleX = Math.max(0.32, Math.cos(gyro.tiltX * 0.65));
    drawGimbalRing(
      baseRadius * 0.68,
      9,
      gyro.innerAngle,
      innerScaleX,
      innerScaleY,
      "#92400e",
      "#fde68a",
      "INNER"
    );

    // 3. Two-Node Amber Resin Core Assembly
    drawTwoNodeAmberResin(baseRadius * 0.38, gyro);

    ctx.restore();
  }

  function drawGravityIndicator(radius, angle, transitionFlash) {
    ctx.save();
    if (transitionFlash > 0.02) {
      ctx.strokeStyle = `rgba(251, 191, 36, ${transitionFlash * 0.55})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, radius + (1 - transitionFlash) * 28, 0, Math.PI * 2);
      ctx.stroke();
    }
    // 0 rad = DOWN (Math.PI / 2 in canvas coords)
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = "rgba(251, 191, 36, 0.85)";
    ctx.beginPath();
    ctx.moveTo(radius + 12, 0);
    ctx.lineTo(radius - 2, -7);
    ctx.lineTo(radius - 2, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawReferenceDial(radius) {
    ctx.save();
    ctx.strokeStyle = "rgba(251, 191, 36, 0.18)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const isMajor = i % 6 === 0;
      const r1 = radius - (isMajor ? 7 : 4);
      const r2 = radius + (isMajor ? 7 : 3);
      ctx.strokeStyle = isMajor ? "rgba(251, 191, 36, 0.5)" : "rgba(251, 191, 36, 0.22)";
      ctx.lineWidth = isMajor ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawGravityIndicator(radius, angle, transitionFlash) {
    ctx.save();
    if (transitionFlash > 0.02) {
      ctx.strokeStyle = `rgba(251, 191, 36, ${transitionFlash * 0.55})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, radius + (1 - transitionFlash) * 28, 0, Math.PI * 2);
      ctx.stroke();
    }
    // 0 rad = DOWN (Math.PI / 2 in canvas coords)
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = "rgba(251, 191, 36, 0.85)";
    ctx.beginPath();
    ctx.moveTo(radius + 12, 0);
    ctx.lineTo(radius - 2, -7);
    ctx.lineTo(radius - 2, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawGimbalRing(radius, thickness, angle, scaleX, scaleY, darkColor, brightColor, label) {
    ctx.save();
    ctx.scale(scaleX, scaleY);
    ctx.rotate(angle);

    // Ring body
    ctx.strokeStyle = darkColor;
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Inner bevel highlight
    ctx.strokeStyle = brightColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius - thickness * 0.28, 0, Math.PI * 2);
    ctx.stroke();

    // Visual position indicator: glowing alignment chevron at 0 rad
    const indX = radius;
    ctx.fillStyle = "#fef3c7";
    ctx.shadowColor = "#fbbf24";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(indX + thickness * 0.9, 0);
    ctx.lineTo(indX - thickness * 0.4, -thickness * 0.55);
    ctx.lineTo(indX - thickness * 0.4, thickness * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;

    // Opposing counterweight node at PI rad
    ctx.fillStyle = brightColor;
    ctx.beginPath();
    ctx.arc(-radius, 0, thickness * 0.42, 0, Math.PI * 2);
    ctx.fill();

    // Ring position arc trail
    ctx.strokeStyle = "rgba(254, 243, 199, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius + thickness * 0.65, -0.35, 0.35);
    ctx.stroke();

    ctx.restore();
  }

  function drawGravityIndicator(radius, angle, transitionFlash) {
    ctx.save();
    if (transitionFlash > 0.02) {
      ctx.strokeStyle = `rgba(251, 191, 36, ${transitionFlash * 0.55})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, radius + (1 - transitionFlash) * 28, 0, Math.PI * 2);
      ctx.stroke();
    }
    // 0 rad = DOWN (Math.PI / 2 in canvas coords)
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = "rgba(251, 191, 36, 0.85)";
    ctx.beginPath();
    ctx.moveTo(radius + 12, 0);
    ctx.lineTo(radius - 2, -7);
    ctx.lineTo(radius - 2, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawTwoNodeAmberResin(spanRadius, gyro) {
    const nodeOffset = spanRadius * 0.68;
    const nodeRadius = spanRadius * (0.22 + gyro.pulseEnergy * 0.04);
    const nodeCount = 4;

    ctx.save();
    ctx.rotate(gyro.nodePhase);

    // Node connection indicators (4-node square + cross-brace network)
    const connColor =
      gameState.platform.stability >= 70
        ? "rgba(52, 211, 153, 0.75)"
        : gameState.platform.stability >= 45
          ? "rgba(251, 191, 36, 0.85)"
          : "rgba(248, 113, 113, 0.85)";

    ctx.strokeStyle = connColor;
    ctx.lineWidth = 3 + gyro.pulseEnergy * 2.5;
    ctx.beginPath();
    for (let i = 0; i < nodeCount; i++) {
      const a = (i * Math.PI * 2) / nodeCount;
      const nx = Math.cos(a) * nodeOffset;
      const ny = Math.sin(a) * nodeOffset;
      if (i === 0) ctx.moveTo(nx, ny);
      else ctx.lineTo(nx, ny);
    }
    ctx.closePath();
    ctx.stroke();

    // Draw 4 amber resin nodes spaced 90° apart
    for (let i = 0; i < nodeCount; i++) {
      const a = (i * Math.PI * 2) / nodeCount;
      const nx = Math.cos(a) * nodeOffset;
      const ny = Math.sin(a) * nodeOffset;

      // Spoke connection to center
      ctx.strokeStyle = "rgba(254, 243, 199, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(nx, ny);
      ctx.stroke();

      const nodeGrad = ctx.createRadialGradient(
        nx - nodeRadius * 0.25,
        ny - nodeRadius * 0.25,
        2,
        nx,
        ny,
        nodeRadius
      );
      nodeGrad.addColorStop(0, "#fef3c7");
      nodeGrad.addColorStop(0.4, "#fbbf24");
      nodeGrad.addColorStop(0.8, "#d97706");
      nodeGrad.addColorStop(1, "#78350f");

      ctx.fillStyle = nodeGrad;
      ctx.beginPath();
      ctx.arc(nx, ny, nodeRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(254, 243, 199, 0.75)";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Individual node status label
      const nStab = gameState.platform.nodeStabilities[i] ?? 85;
      ctx.fillStyle = nStab >= 70 ? "#34d399" : nStab >= 45 ? "#fbbf24" : "#f87171";
      ctx.font = "bold 9px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`N${i + 1}:${nStab}%`, nx, ny - nodeRadius - 5);

      // Tilting platform attached to each node
      const angleOffset = (i - 1.5) * 0.05 * Math.sin(gameState.time * 0.6);
      const isObstructed =
        (i === 0 && gameState.platform.obstructedRight > 0) ||
        (i === 2 && gameState.platform.obstructedLeft > 0);
      ctx.save();
      ctx.translate(nx, ny);
      drawNodePlatform(0, nodeRadius, gameState.platform, angleOffset, isObstructed);
      ctx.restore();
    }

    // Incoming External Jolt Warning Indicator

    ctx.restore();
  }

  function drawGravityIndicator(radius, angle, transitionFlash) {
    ctx.save();
    if (transitionFlash > 0.02) {
      ctx.strokeStyle = `rgba(251, 191, 36, ${transitionFlash * 0.55})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, radius + (1 - transitionFlash) * 28, 0, Math.PI * 2);
      ctx.stroke();
    }
    // 0 rad = DOWN (Math.PI / 2 in canvas coords)
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = "rgba(251, 191, 36, 0.85)";
    ctx.beginPath();
    ctx.moveTo(radius + 12, 0);
    ctx.lineTo(radius - 2, -7);
    ctx.lineTo(radius - 2, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawNodePlatform(nx, nodeRadius, platform, angleOffset = 0, isObstructed = false) {
    const platWidth = nodeRadius * 2.5;
    const platHeight = 8;
    const offsetY = nodeRadius + 14;

    ctx.save();
    ctx.translate(nx, offsetY);
    ctx.rotate(platform.tiltAngle + angleOffset);

    // Suspension strut
    ctx.strokeStyle = "rgba(251, 191, 36, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(0, 0);
    ctx.stroke();

    // Platform deck
    const stabilityColor = isObstructed
      ? "#f87171"
      : platform.stability >= 70
        ? "#34d399"
        : platform.stability >= 40
          ? "#fbbf24"
          : "#f87171";

    ctx.fillStyle = isObstructed ? "#451a03" : "#2b1608";
    ctx.strokeStyle = stabilityColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-platWidth * 0.5, 0, platWidth, platHeight, 4);
    ctx.fill();
    ctx.stroke();

    // Hardened resin obstruction crust
    if (isObstructed) {
      ctx.fillStyle = "rgba(217, 119, 6, 0.85)";
      ctx.beginPath();
      ctx.roundRect(-platWidth * 0.42, -5, platWidth * 0.84, 7, 3);
      ctx.fill();

      ctx.fillStyle = "#fef3c7";
      ctx.font = "bold 9px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("BLOCKED", 0, -9);
    }

    // Level indicator bubble on platform
    const bubbleX = Math.max(-platWidth * 0.35, Math.min(platWidth * 0.35, platform.tiltAngle * 24));
    ctx.fillStyle = stabilityColor;
    ctx.beginPath();
    ctx.arc(bubbleX, platHeight * 0.5, 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawGravityIndicator(radius, angle, transitionFlash) {
    ctx.save();
    if (transitionFlash > 0.02) {
      ctx.strokeStyle = `rgba(251, 191, 36, ${transitionFlash * 0.55})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, radius + (1 - transitionFlash) * 28, 0, Math.PI * 2);
      ctx.stroke();
    }
    // 0 rad = DOWN (Math.PI / 2 in canvas coords)
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = "rgba(251, 191, 36, 0.85)";
    ctx.beginPath();
    ctx.moveTo(radius + 12, 0);
    ctx.lineTo(radius - 2, -7);
    ctx.lineTo(radius - 2, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function update(dt) {
    gameState.time += dt;
    const gyro = gameState.gyroscope;

    // Player controls affect gyroscope spin & tilt (prevent using blocked sections)
    if (gameState.started) {
      if (gameState.keys.left && gameState.platform.obstructedLeft <= 0) gyro.outerVelocity -= 0.0016;
      if (gameState.keys.right && gameState.platform.obstructedRight <= 0) gyro.outerVelocity += 0.0016;
      if (gameState.keys.innerCCW) gyro.innerVelocity -= 0.002;
      if (gameState.keys.innerCW) gyro.innerVelocity += 0.002;
      if (gameState.keys.up) gyro.tiltY = Math.max(-1.1, gyro.tiltY - 0.03);
      if (gameState.keys.down) gyro.tiltY = Math.min(1.1, gyro.tiltY + 0.03);
    }

    // Clamp & damp velocities
    gyro.outerVelocity = Math.max(-0.08, Math.min(0.08, gyro.outerVelocity));
    gyro.innerVelocity = Math.max(-0.1, Math.min(0.1, gyro.innerVelocity));

    if (!gameState.keys.left && !gameState.keys.right && !gameState.mouse.dragging) {
      gyro.outerVelocity *= 0.992;
      if (Math.abs(gyro.outerVelocity) < 0.008) {
        gyro.outerVelocity += (0.008 - gyro.outerVelocity) * 0.02;
      }
    }
    if (!gameState.keys.innerCCW && !gameState.keys.innerCW && !gameState.mouse.dragging) {
      gyro.innerVelocity *= 0.99;
    }

    gyro.tiltX = Math.sin(gameState.time * 0.7) * 0.45;
    gyro.outerAngle = (gyro.outerAngle + gyro.outerVelocity) % (Math.PI * 2);
    gyro.innerAngle = (gyro.innerAngle + gyro.innerVelocity) % (Math.PI * 2);
    gyro.nodePhase = (gyro.nodePhase + gyro.outerVelocity * 0.65) % (Math.PI * 2);

    // Alignment state between outer & inner rings
    const rawDiff = Math.abs(gyro.outerAngle - gyro.innerAngle) % (Math.PI * 2);
    gyro.alignmentDelta = Math.min(rawDiff, Math.PI * 2 - rawDiff);
    gyro.isAligned = gyro.alignmentDelta < 0.2;

    // Decay pulse energy
    gyro.pulseEnergy *= 0.92;

    // Platform balance calculations & external jolt simulation
    const plat = gameState.platform;
    if (gameState.started && !gameState.levelComplete) {
      // External Jolt System: warning -> randomized strength -> platform reaction
      if (plat.joltWarning > 0) {
        plat.joltWarning -= dt;
        if (plat.joltWarning <= 0) {
          const strengthMap = { MINOR: 0.022, MODERATE: 0.038, SEVERE: 0.058 };
          const levelScale = gameState.level >= 5 ? 1.35 : 1;
          const impulse = (strengthMap[plat.joltStrength] || 0.025) * levelScale;
          plat.angularVelocity += plat.lastJoltDir * impulse;
          plat.joltFlash = 1;
          plat.shakeOffset = plat.lastJoltDir * 7 * levelScale;
        }
      } else {
        plat.joltTimer -= dt;
        if (plat.joltTimer <= 0) {
          plat.joltTimer = (gameState.level === 1 ? 2.4 : 1.6) + Math.random() * 1.6;
          plat.lastJoltDir = Math.random() < 0.5 ? -1 : 1;
          const roll = Math.random();
          plat.joltStrength = roll < 0.4 ? "MINOR" : roll < 0.8 ? "MODERATE" : "SEVERE";
          plat.joltWarning = 0.85;
        }
      }
      plat.joltFlash *= 0.9;
      plat.shakeOffset *= -0.78;

      // Smoothly animate gravity transition (faster in Level 4+)
      const grav = gameState.gravity;
      let angleDiff = grav.angle - grav.visualAngle;
      if (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      const interpSpeed = gameState.level >= 4 ? 0.28 : 0.14;
      grav.visualAngle = (grav.visualAngle + angleDiff * interpSpeed + Math.PI * 2) % (Math.PI * 2);
      grav.transitionFlash *= 0.9;

      // Decay emergency recovery cooldown
      plat.recoveryCooldown = Math.max(0, plat.recoveryCooldown - dt);

      // Gravity vector: DOWN=(0,1), LEFT=(-1,0), UP=(0,-1), RIGHT=(1,0)
      const gx = -Math.sin(grav.visualAngle);
      const gy = Math.cos(grav.visualAngle);

      // Decay platform obstruction timers & reduce movement when resin hardens
      plat.obstructedLeft = Math.max(0, plat.obstructedLeft - dt);
      plat.obstructedRight = Math.max(0, plat.obstructedRight - dt);
      const isAnyObstructed = plat.obstructedLeft > 0 || plat.obstructedRight > 0;
      const movementFactor = isAnyObstructed ? 0.35 : 1;

      // Advanced gyroscopic precession calculation
      const precessionTorque = (gyro.outerVelocity - gyro.innerVelocity) * Math.sin(gyro.tiltY) * 0.08;

      // Player ring counter-torque (both outer & inner rings) & gimbal tilt adapt to gravity
      const ringControl = (gyro.outerVelocity * 0.35 + gyro.innerVelocity * 0.22) * movementFactor;
      const counterTorque = (-ringControl - gyro.tiltY * 0.012) * (gy >= 0 ? 1 : -1);
      const gravityPull = gx * (gameState.level === 1 ? 0.008 : 0.012);
      const restoringForce = -plat.tiltAngle * (0.045 + Math.abs(gy) * 0.01);

      plat.angularVelocity += restoringForce + counterTorque + gravityPull + precessionTorque;
      plat.angularVelocity = Math.max(-0.12, Math.min(0.12, plat.angularVelocity * 0.94));
      plat.tiltAngle = Math.max(-0.75, Math.min(0.75, plat.tiltAngle + plat.angularVelocity));

      // Guard against NaN/Infinity physics errors
      if (!Number.isFinite(plat.angularVelocity)) plat.angularVelocity = 0;
      if (!Number.isFinite(plat.tiltAngle)) plat.tiltAngle = 0;

      // Network stability calculation across all 4 nodes + coordinated ring bonus
      const baseError = Math.min(1, Math.abs(plat.tiltAngle) / 0.65);
      const coordBonus = gyro.isAligned ? 0.08 : 0;
      const joltPenalty = plat.joltFlash * 0.08;
      let sum = 0;
      for (let i = 0; i < 4; i++) {
        const obs =
          (i === 0 && plat.obstructedRight > 0) || (i === 2 && plat.obstructedLeft > 0) ? 0.16 : 0;
        const nodeErr = Math.max(0, Math.min(1, baseError + obs + joltPenalty - coordBonus));
        plat.nodeStabilities[i] = Math.round((1 - nodeErr) * 100);
        sum += plat.nodeStabilities[i];
      }
      plat.stability = Math.max(0, Math.min(100, Math.round(sum / 4)));

      // Stabilization challenge progress & precision control reward
      const requiredThreshold = gameState.level >= 5 ? 80 : 75;
      if (plat.stability >= 92) {
        gameState.levelProgress = Math.min(100, gameState.levelProgress + dt * 30);
        gameState.resonance = Math.min(100, gameState.resonance + dt * 6);
      } else if (plat.stability >= requiredThreshold) {
        gameState.levelProgress = Math.min(100, gameState.levelProgress + dt * 18);
      } else {
        gameState.levelProgress = Math.max(0, gameState.levelProgress - dt * 8);
      }

      // Timed challenge for Level 3+
      if (gameState.level >= 3) {
        gameState.levelTimer = Math.max(0, gameState.levelTimer - dt);
        if (gameState.levelTimer <= 0 && gameState.levelProgress < 100) {
          gameState.levelTimer = 45;
          gameState.levelProgress = 0;
        }
      }

      const level1Done = gameState.level === 1 && gameState.levelProgress >= 100;
      const level2Done =
        gameState.level === 2 &&
        gameState.levelProgress >= 100 &&
        gameState.gravity.shiftsCompleted >= 1;
      const level3Done =
        gameState.level === 3 &&
        gameState.levelProgress >= 100 &&
        gameState.levelTimer > 0;
      const allNodesStable = plat.nodeStabilities.every((s) => s >= 70);
      const level4Done =
        gameState.level === 4 &&
        gameState.levelProgress >= 100 &&
        gameState.levelTimer > 0 &&
        allNodesStable;
      const routesClear = plat.obstructedLeft <= 0 && plat.obstructedRight <= 0;
      const level5Done =
        gameState.level >= 5 &&
        gameState.levelProgress >= 100 &&
        gameState.levelTimer > 0 &&
        allNodesStable &&
        routesClear;

      if (level1Done || level2Done || level3Done || level4Done || level5Done) {
        gameState.levelComplete = true;
        gyro.pulseEnergy = 1.6;
        grav.transitionFlash = 1;
        playTone(523.25, 0.25, "triangle", 0.08);

        const rank = gameState.resonance >= 85 ? "S" : gameState.resonance >= 65 ? "A" : "B";
        const levelScore = Math.round(gameState.resonance * 10 + gameState.hazards.avoidedCount * 50);
        gameState.totalScore += levelScore;
        gameState.levelStats.push({
          level: gameState.level,
          rank,
          score: levelScore,
          avoided: gameState.hazards.avoidedCount,
        });

        if (gameState.level >= 5) {
          victorySummaryEl.textContent = `Total Score: ${gameState.totalScore} | Total Time: ${Math.round(gameState.totalTime)}s`;
          levelBreakdownEl.innerHTML = gameState.levelStats
            .map(
              (st) =>
                `<div>Level ${st.level}: Rank <strong>${st.rank}</strong> &bull; Score ${st.score} &bull; Avoided ${st.avoided}</div>`
            )
            .join("");
          victoryOverlay.classList.add("active");
        } else {
          levelCompleteTitleEl.textContent = `LEVEL ${gameState.level} COMPLETE`;
          if (gameState.level === 1) {
            levelCompleteSubtitleEl.textContent =
              "Both amber resin platforms stabilized! Harmonic resonance locked.";
          } else if (gameState.level === 2) {
            levelCompleteSubtitleEl.textContent =
              "Gravity-shifted stabilization mastered! Cavern core unlocked.";
          } else {
            levelCompleteSubtitleEl.textContent = `Rank ${rank} | Score: ${levelScore} | Hazards Avoided: ${gameState.hazards.avoidedCount}`;
          }
          nextLevelBtn.textContent = `UNLOCK LEVEL ${gameState.level + 1}`;
          levelCompleteOverlay.classList.add("active");
        }
      }

      // Resin hazard spawning, falling animation & collision detection
      const haz = gameState.hazards;
      haz.hitFlash *= 0.88;
      haz.spawnTimer -= dt;
      if (haz.spawnTimer <= 0) {
        haz.spawnTimer =
          (gameState.level >= 4 ? 0.95 : gameState.level >= 3 ? 1.5 : 2.3) + Math.random() * 1.1;
        const spawnCount = gameState.level >= 5 ? 2 : 1;
        for (let c = 0; c < spawnCount; c++) {
          const usePattern = Math.random() < 0.55;
          const laneIndex = usePattern
            ? (haz.patternIndex + c * 2) % haz.lanes.length
            : Math.floor(Math.random() * haz.lanes.length);
          if (usePattern && c === 0) haz.patternIndex += 1;

          const spawnX = width * haz.lanes[laneIndex];
          haz.drips.push({ x: spawnX, y: 40, vy: 60, telegraph: 0.75, maxTelegraph: 0.75 });
        }
      }

      const cx = width * 0.5;
      const cy = height * 0.5;
      const hitRadius = Math.min(width, height) * 0.22;

      for (let i = haz.drips.length - 1; i >= 0; i--) {
        const d = haz.drips[i];
        if (d.telegraph > 0) {
          d.telegraph -= dt;
          continue;
        }
        d.vy += 190 * dt;
        d.y += d.vy * dt;

        // Collision with left/right platforms
        const dist = Math.hypot(d.x - cx, d.y - cy);
        if (dist < hitRadius) {
          const hitLeft = d.x < cx;
          if (hitLeft) {
            plat.obstructedLeft = 3.5;
          } else {
            plat.obstructedRight = 3.5;
          }
          plat.angularVelocity += (hitLeft ? -1 : 1) * 0.045;
          gameState.resonance = Math.max(0, gameState.resonance - 10);
          haz.hitFlash = 1;
          playTone(130, 0.18, "sawtooth", 0.06);

          // Spawn collision splash particles
          for (let s = 0; s < 8; s++) {
            const a = (s / 8) * Math.PI * 2;
            haz.splashes.push({
              x: d.x,
              y: d.y,
              vx: Math.cos(a) * (40 + Math.random() * 60),
              vy: Math.sin(a) * (40 + Math.random() * 60),
              life: 1,
            });
          }

          haz.drips.splice(i, 1);
          continue;
        }

        if (d.y > height + 20) {
          // Reward successful hazard avoidance
          haz.avoidedCount += 1;
          gameState.resonance = Math.min(100, gameState.resonance + 3);
          gameState.levelProgress = Math.min(100, gameState.levelProgress + 4);
          haz.drips.splice(i, 1);
        }
      }

      // Update collision splash particles
      for (let i = haz.splashes.length - 1; i >= 0; i--) {
        const sp = haz.splashes[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt * 2.2;
        if (sp.life <= 0) haz.splashes.splice(i, 1);
      }
    }

    // Update HUD values & rotation feedback
    if (gameState.started) {
      const rpm = Math.round(Math.abs(gyro.outerVelocity) * 6000);
      rpmValueEl.textContent = rpm;
      resonanceFillEl.style.width = `${Math.round(gameState.resonance)}%`;
      tiltValueEl.innerHTML = `${Math.round((gyro.tiltY * 180) / Math.PI)}&deg;`;

      const outerDir =
        Math.abs(gyro.outerVelocity) < 0.002 ? "IDLE" : gyro.outerVelocity > 0 ? "CW ↻" : "CCW ↺";
      const innerDir =
        Math.abs(gyro.innerVelocity) < 0.002 ? "IDLE" : gyro.innerVelocity > 0 ? "CW ↻" : "CCW ↺";
      rotationFeedbackEl.textContent = `OUT ${outerDir} | IN ${innerDir}`;

      stabilityFillEl.style.width = `${plat.stability}%`;
      const statusLabel =
        plat.stability >= 90
          ? "ACCURATE ★"
          : plat.stability >= 70
            ? "STABLE"
            : plat.stability >= 45
              ? "UNSTEADY"
              : "⚠ BALANCE WARNING";
      stabilityValueEl.textContent = `${plat.stability}% ${statusLabel}`;

      const pct = Math.round(gameState.levelProgress);
      levelProgressFillEl.style.width = `${pct}%`;
      levelProgressValueEl.textContent = `${pct}%`;

      const g = gameState.gravity;
      const nextIndex = (g.directionIndex + 1) % 4;
      const remaining = g.shiftEvery - g.actionCount;
      gravityValueEl.textContent = g.labels[g.directionIndex];
      nextShiftValueEl.textContent = `${g.labels[nextIndex]} in ${remaining}`;
      timerValueEl.textContent = gameState.level >= 3 ? `${Math.ceil(gameState.levelTimer)}s` : "--";
      nodeStatusValueEl.textContent = plat.nodeStabilities
        .map((s, idx) => `N${idx + 1}:${s}`)
        .join(" ");
      btnRecovery.textContent =
        plat.recoveryCooldown > 0
          ? `RECOVERY (${Math.ceil(plat.recoveryCooldown)}s)`
          : "RECOVERY (READY)";
    }
  }

  let lastTime = performance.now();
  // Drawing: Hardening Resin Drips & Hazard Warnings
  function drawResinHazards() {
    for (const d of gameState.hazards.drips) {
      ctx.save();
      if (d.telegraph > 0) {
        // Hazard timing indicator: shrinking countdown ring at stalactite lane
        const ratio = d.telegraph / (d.maxTelegraph || 0.75);
        ctx.strokeStyle = `rgba(248, 113, 113, ${0.45 + Math.sin(gameState.time * 18) * 0.35})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(d.x, 38, 8 + ratio * 14, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "#f87171";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("⚠", d.x, 42);
      } else {
        // Teardrop hardening resin drip sprite
        ctx.translate(d.x, d.y);
        const grad = ctx.createLinearGradient(0, -14, 0, 10);
        grad.addColorStop(0, "#78350f");
        grad.addColorStop(0.55, "#d97706");
        grad.addColorStop(1, "#fef3c7");
        ctx.fillStyle = grad;

        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.quadraticCurveTo(9, 0, 0, 10);
        ctx.quadraticCurveTo(-9, 0, 0, -14);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = "rgba(254, 243, 199, 0.7)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Incoming External Jolt Warning Indicator

    if (gameState.hazards.hitFlash > 0.02) {
      ctx.fillStyle = `rgba(248, 113, 113, ${gameState.hazards.hitFlash * 0.22})`;
      ctx.fillRect(0, 0, width, height);
    }

    // Critical Stability Warning Indicator
    if (plat.stability < 35 && gameState.started) {
      const critPulse = 0.5 + Math.sin(gameState.time * 24) * 0.5;
      ctx.save();
      ctx.fillStyle = `rgba(248, 113, 113, ${critPulse})`;
      ctx.font = "bold 16px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("⚠ CRITICAL STABILITY — REPOSITION RINGS!", width * 0.5, height * 0.21);
      ctx.restore();
    }

    // Incoming External Jolt Warning Indicator
    const plat = gameState.platform;
    if (plat.joltWarning > 0) {
      const pulse = 0.55 + Math.sin(gameState.time * 22) * 0.45;
      ctx.save();
      ctx.fillStyle = `rgba(251, 191, 36, ${pulse})`;
      ctx.font = "bold 14px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        `⚡ INCOMING ${plat.joltStrength} JOLT ${plat.lastJoltDir < 0 ? "←" : "→"}`,
        width * 0.5,
        height * 0.16
      );
      ctx.restore();
    }

    // Incoming External Jolt Warning Indicator

    // Draw collision splash particles
    for (const sp of gameState.hazards.splashes) {
      ctx.fillStyle = `rgba(251, 191, 36, ${sp.life})`;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 3.2 * sp.life, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function loop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    update(dt);
    drawCavernBackground();
    drawGyroscope();
    drawResinHazards();

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})();
