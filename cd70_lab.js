/* ===================================================================
   Honda CD 70 Motorcycle Physics & Energy Lab Engine
   Engine Cycles, 4-Speed Gearbox, Destruction Mechanics, Fuel & Thermal Flow
   =================================================================== */

class CD70Lab {
  constructor() {
    // Machine Specifications (Atlas Honda CD 70)
    this.dryWeightKg = 82.0;
    this.riderWeightKg = 70.0;
    this.tankCapacityL = 8.5; // including 1.0L reserve
    this.fuelLevelL = 5.0;    // start with 5.0 Liters in tank

    // Engine Specs
    this.displacementCc = 72.0;
    this.compressionRatio = 9.3;
    this.maxHorsepower = 5.1; // HP @ 7500 RPM
    this.maxTorqueNm = 5.0;   // Nm @ 5500 RPM
    this.idleRpm = 1400;
    this.redlineRpm = 8500;

    // Transmission & Gear Specific Speed Limits
    // Ratio = Primary (4.058) * Gear * Final (2.571)
    this.gearRatios = {
      0: 0,       // Neutral
      1: 34.13,   // 1st Gear
      2: 20.21,   // 2nd Gear
      3: 14.08,   // 3rd Gear
      4: 10.88    // 4th Gear
    };

    // Realistic gear speed limits based on physical gear ratio & redline
    this.gearLimits = {
      0: { name: "Neutral", maxSpeedKmh: 0, nominalMaxKmh: 0 },
      1: { name: "1st Gear", maxSpeedKmh: 28, nominalMaxKmh: 25 },
      2: { name: "2nd Gear", maxSpeedKmh: 48, nominalMaxKmh: 45 },
      3: { name: "3rd Gear", maxSpeedKmh: 68, nominalMaxKmh: 65 },
      4: { name: "4th Gear", maxSpeedKmh: 88, nominalMaxKmh: 85 }
    };
    this.currentGear = 0; // Start in Neutral (N)

    // Dynamic Controls & State (Directional Kinematics)
    this.throttle = 0.0;  // 0%
    this.frontBrakeForce = 0; // Front drum brake N (0 to 350)
    this.rearBrakeForce = 0;  // Rear drum brake N (0 to 350)
    this.brakeForce = 0;      // Combined
    this.slopeDeg = 0;    // incline in degrees (-10 to +15)
    this.velocityMs = 0.0; // signed velocity (positive = forward, negative = reverse roll)
    this.speedKmh = 0.0;  // km/h
    this.accelerationMs2 = 0.0; // m/s²
    this.netForceN = 0.0;       // Newtons
    this.engineRpm = 0;
    this.tripDistanceKm = 0;
    this.totalFuelConsumedMl = 0;

    // --- Ambient Weather & Air-Cooling Environment ---
    this.ambientTempC = 30.0; // °C

    // --- 4T Engine Oil Lubrication System (20W-40 / 0.7 L) ---
    this.oilHealth = 100.0;    // 100% down to 0%
    this.oilTempC = 30.0;      // starts at ambient
    this.oilViscosityCst = 145.0; // cSt

    // --- Road Surface & Friction ---
    this.roadSurfaces = {
      dry: { name: "Dry Asphalt", mu: 0.85, rollMu: 0.018, color: "#1e293b", stripeColor: "rgba(255, 255, 255, 0.4)", icon: "☀️" },
      wet: { name: "Wet Tarmac / Rain", mu: 0.42, rollMu: 0.022, color: "#09121f", stripeColor: "rgba(186, 230, 253, 0.45)", icon: "🌧️" },
      gravel: { name: "Loose Gravel", mu: 0.30, rollMu: 0.040, color: "#28201a", stripeColor: "rgba(214, 211, 209, 0.35)", icon: "🪨" },
      ice: { name: "Black Ice", mu: 0.12, rollMu: 0.010, color: "#0c2838", stripeColor: "rgba(224, 242, 254, 0.7)", icon: "❄️" }
    };
    this.currentSurfaceKey = "dry";

    // --- Road Speed Breakers & Suspension Physics ---
    this.bumpType = "none"; // "none", "standard" (8cm), "severe" (14cm)
    this.bumpSpacingM = 65.0; // bump appears every 65 meters
    this.suspensionSetting = "stock"; // "soft", "stock", "stiff"
    this.suspensionZ = 0.0;   // vertical displacement (meters)
    this.suspensionVz = 0.0;  // vertical velocity (m/s)
    this.pitchRad = 0.0;      // chassis pitch
    this.verticalG = 1.0;

    // --- Multi-Plate Wet Clutch System ---
    this.clutchEngagement = 100; // 0% (pulled / free) to 100% (released / locked)
    this.isClutchPulled = false;
    this.clutchHealth = 100.0;   // 100% down to 0% (burnt out)
    this.clutchTempC = 30.0;     // °C
    this.clutchSlipPowerKw = 0.0;

    // --- Drum Brakes (Shoe Wear & Thermal Fade) ---
    this.brakeShoeHealth = 100.0; // 100% down to 0% (metal on metal)
    this.brakeDrumTempC = 30.0;   // °C
    this.isBrakeFaded = false;
    this.isMetalOnMetalBrake = false;
    this.frontNormalForce = 0.0;
    this.rearNormalForce = 0.0;
    this.isFrontLocked = false;
    this.isRearLocked = false;

    // --- Rider Slip & Crash State ---
    this.isRiderSliding = false;

    // --- Traction & Skidding Dynamics ---
    this.isSkidding = false;
    this.skidType = "NONE";       // "BRAKE_LOCKUP", "COMPRESSION_SKID", "BURNOUT_SPIN", "FRONT_WASHOUT"
    this.tireSkidParticles = [];
    this.skidMarks = [];

    // --- Engine Ignition / Power State (Default OFF on reload) ---
    this.isEngineOn = false;

    // --- Engine Stress, Thermal & Destruction System ---
    this.engineStress = 0.0;     // 0% to 100%
    this.engineTempC = 30.0;     // Starts at ambient temp
    this.isDestroyed = false;
    this.destructionCause = "";
    this.destructionDetails = {};
    this.smokeParticles = [];
    this.explosionParticles = [];

    // 4-Stroke Engine State (0 to 720 degrees crank angle)
    this.crankAngle = 0; // 0-180 Intake, 180-360 Compression, 360-540 Power, 540-720 Exhaust

    // Canvases
    this.engineCanvas = document.getElementById("cd70EngineCanvas");
    this.engineCtx = this.engineCanvas ? this.engineCanvas.getContext("2d") : null;

    this.roadCanvas = document.getElementById("cd70RoadCanvas");
    this.roadCtx = this.roadCanvas ? this.roadCanvas.getContext("2d") : null;

    this.animationFrameId = null;

    this.init();
  }

  init() {
    this.setupIgnitionSwitch();
    this.setupGearButtons();
    this.setupClutchControls();
    this.setupOilControls();
    this.setupWeatherControls();
    this.setupSurfaceButtons();
    this.setupBumpControls();
    this.setupSuspensionControls();
    this.setupBrakeControls();
    this.setupSliders();
    this.setupThrottleKnob();
    this.setupFuelButtons();
    this.setupModalRestartButton();
    this.setupCrashRecovery();

    this.updateUI();
    this.startSimulationLoop();
  }

  checkCanvasSizes() {
    let changed = false;

    if (this.engineCanvas && this.engineCanvas.parentElement) {
      const rect = this.engineCanvas.parentElement.getBoundingClientRect();
      if (rect.width > 20) {
        const tw = Math.floor(rect.width);
        const th = Math.floor(rect.height || 340);
        if (this.engineCanvas.width !== tw || this.engineCanvas.height !== th) {
          this.engineCanvas.width = tw;
          this.engineCanvas.height = th;
          changed = true;
        }
      }
    }

    if (this.roadCanvas && this.roadCanvas.parentElement) {
      const rect = this.roadCanvas.parentElement.getBoundingClientRect();
      if (rect.width > 20) {
        const tw = Math.floor(rect.width);
        const th = Math.floor(rect.height || 340);
        if (this.roadCanvas.width !== tw || this.roadCanvas.height !== th) {
          this.roadCanvas.width = tw;
          this.roadCanvas.height = th;
          changed = true;
        }
      }
    }

    return (this.engineCanvas && this.engineCanvas.width > 20) || (this.roadCanvas && this.roadCanvas.width > 20);
  }

  resizeCanvas() {
    this.checkCanvasSizes();
  }

  setupIgnitionSwitch() {
    const switchBtn = document.getElementById("cd70IgnitionSwitch");
    if (!switchBtn) return;
    switchBtn.addEventListener("click", () => {
      if (this.isDestroyed) return;
      this.toggleIgnition();
    });
  }

  toggleIgnition(forceState) {
    if (this.isDestroyed) return;

    if (forceState !== undefined) {
      this.isEngineOn = forceState;
    } else {
      this.isEngineOn = !this.isEngineOn;
    }

    if (!this.isEngineOn) {
      // Cutting ignition turns throttle to 0
      this.throttle = 0.0;
    } else {
      // Starting ignition kicks engine over to idle
      if (this.fuelLevelL > 0.005) {
        this.engineRpm = Math.max(this.engineRpm, this.idleRpm);
      }
    }

    this.updateUI();
  }

  setupGearButtons() {
    document.querySelectorAll(".cd70-gear-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        if (this.isDestroyed) return;
        const newGear = parseInt(btn.dataset.gear, 10);
        this.shiftGear(newGear);
      });
    });
  }

  shiftGear(newGear) {
    if (this.isDestroyed) return;

    // Check for Downshift "Money Shift" Mechanical Over-rev!
    // Downshift over-rev only occurs when clutch is engaged (not pulled)
    if (newGear > 0 && newGear < this.currentGear && Math.abs(this.speedKmh) > 15 && this.clutchEngagement > 25 && this.clutchHealth > 10) {
      const wheelCircumference = 1.82;
      const targetRatio = this.gearRatios[newGear];
      const forcedRpm = (Math.abs(this.speedKmh) / 3.6 / wheelCircumference) * 60 * targetRatio;

      // If mechanically forced beyond 11,500 RPM, instant catastrophic explosion!
      if (forcedRpm > 11500) {
        this.currentGear = newGear;
        this.engineRpm = Math.round(forcedRpm);
        this.destroyEngine("MONEY_SHIFT", {
          rpm: Math.round(forcedRpm),
          speed: this.speedKmh.toFixed(1),
          gear: `${newGear}${newGear === 1 ? "st" : newGear === 2 ? "nd" : "rd"} Gear`,
          temp: Math.round(this.engineTempC)
        });
        return;
      } else if (forcedRpm > 8500) {
        // High downshift shock stress
        this.engineStress = Math.min(95, this.engineStress + 45);
      }
    }

    this.currentGear = newGear;
    document.querySelectorAll(".cd70-gear-btn").forEach(b => {
      b.classList.toggle("active", parseInt(b.dataset.gear, 10) === newGear);
    });
    this.updateUI();
  }

  setupClutchControls() {
    const toggleBtn = document.getElementById("cd70ClutchToggleBtn");
    const slider = document.getElementById("cd70ClutchSlider");
    const replaceBtn = document.getElementById("cd70ReplaceClutchBtn");

    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        if (this.isDestroyed) return;
        this.isClutchPulled = !this.isClutchPulled;
        this.clutchEngagement = this.isClutchPulled ? 0 : 100;
        if (slider) slider.value = this.clutchEngagement;
        this.updateUI();
      });
    }

    if (slider) {
      slider.addEventListener("input", (e) => {
        if (this.isDestroyed) return;
        this.clutchEngagement = parseFloat(e.target.value);
        this.isClutchPulled = this.clutchEngagement < 20;
        this.updateUI();
      });
    }

    if (replaceBtn) {
      replaceBtn.addEventListener("click", () => {
        this.clutchHealth = 100.0;
        this.clutchTempC = 45.0;
        this.updateUI();
      });
    }
  }

  setupSurfaceButtons() {
    document.querySelectorAll(".cd70-surface-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const surfaceKey = btn.dataset.surface;
        if (this.roadSurfaces[surfaceKey]) {
          this.currentSurfaceKey = surfaceKey;
          document.querySelectorAll(".cd70-surface-btn").forEach(b => {
            b.classList.toggle("active", b.dataset.surface === surfaceKey);
          });
          this.updateUI();
        }
      });
    });
  }

  setupOilControls() {
    const replaceOilBtn = document.getElementById("cd70ReplaceOilBtn");
    if (replaceOilBtn) {
      replaceOilBtn.addEventListener("click", () => {
        this.oilHealth = 100.0;
        this.oilTempC = this.ambientTempC;
        this.oilViscosityCst = 145.0;
        this.updateUI();
      });
    }
  }

  setupWeatherControls() {
    const ambSlider = document.getElementById("cd70AmbientTempSlider");
    if (ambSlider) {
      ambSlider.addEventListener("input", (e) => {
        this.ambientTempC = parseFloat(e.target.value);
        this.updateUI();
      });
    }

    document.querySelectorAll(".cd70-weather-preset").forEach(btn => {
      btn.addEventListener("click", () => {
        const t = parseFloat(btn.dataset.temp);
        this.ambientTempC = t;
        if (ambSlider) ambSlider.value = t;
        document.querySelectorAll(".cd70-weather-preset").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        this.updateUI();
      });
    });
  }

  setupBumpControls() {
    document.querySelectorAll(".cd70-bump-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const b = btn.dataset.bump;
        this.bumpType = b;
        document.querySelectorAll(".cd70-bump-btn").forEach(x => x.classList.remove("active"));
        btn.classList.add("active");
        this.updateUI();
      });
    });
  }

  setupSuspensionControls() {
    document.querySelectorAll(".cd70-susp-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const s = btn.dataset.susp;
        this.suspensionSetting = s;
        document.querySelectorAll(".cd70-susp-btn").forEach(x => x.classList.remove("active"));
        btn.classList.add("active");
        this.updateUI();
      });
    });
  }

  setupCrashRecovery() {
    const recoverBtn = document.getElementById("cd70RecoverBikeBtn");
    if (recoverBtn) {
      recoverBtn.addEventListener("click", () => {
        this.isRiderSliding = false;
        this.velocityMs = 0;
        this.speedKmh = 0;
        this.frontBrakeForce = 0;
        this.rearBrakeForce = 0;
        this.brakeForce = 0;
        const fb = document.getElementById("cd70FrontBrakeSlider");
        if (fb) fb.value = 0;
        const rb = document.getElementById("cd70RearBrakeSlider");
        if (rb) rb.value = 0;
        this.updateUI();
      });
    }
  }

  setupBrakeControls() {
    const replaceBrakesBtn = document.getElementById("cd70ReplaceBrakesBtn");
    if (replaceBrakesBtn) {
      replaceBrakesBtn.addEventListener("click", () => {
        this.brakeShoeHealth = 100.0;
        this.brakeDrumTempC = this.ambientTempC;
        this.isBrakeFaded = false;
        this.isMetalOnMetalBrake = false;
        this.updateUI();
      });
    }

    const frontSlider = document.getElementById("cd70FrontBrakeSlider");
    if (frontSlider) {
      frontSlider.addEventListener("input", (e) => {
        this.frontBrakeForce = parseFloat(e.target.value);
        this.brakeForce = this.frontBrakeForce + this.rearBrakeForce;
        this.updateUI();
      });
    }

    const rearSlider = document.getElementById("cd70RearBrakeSlider");
    if (rearSlider) {
      rearSlider.addEventListener("input", (e) => {
        this.rearBrakeForce = parseFloat(e.target.value);
        this.brakeForce = this.frontBrakeForce + this.rearBrakeForce;
        this.updateUI();
      });
    }
  }

  spawnSkidEffects(absSpeedMs, surface) {
    const rearWheelX = -35;

    // Lay down rubber skid marks on the road
    if (Math.random() < 0.75) {
      const markColor = surface.mu < 0.15 ? "rgba(224, 242, 254, 0.6)" : "rgba(10, 10, 15, 0.85)";
      this.skidMarks.push({
        x: rearWheelX,
        y: 0,
        length: Math.max(8, absSpeedMs * 1.6),
        alpha: surface.mu < 0.2 ? 0.45 : 0.85,
        color: markColor
      });
      if (this.skidMarks.length > 60) this.skidMarks.shift();
    }

    // Spawn tire smoke, water spray or brake sparks
    for (let i = 0; i < 2; i++) {
      let pColor = "rgba(203, 213, 225, 0.6)"; // tire smoke
      let isSpark = false;

      if (this.isMetalOnMetalBrake) {
        pColor = Math.random() > 0.5 ? "#f97316" : "#fef08a";
        isSpark = true;
      } else if (this.currentSurfaceKey === "wet") {
        pColor = "rgba(186, 230, 253, 0.75)"; // water spray
      } else if (this.currentSurfaceKey === "ice") {
        pColor = "rgba(240, 249, 255, 0.8)"; // ice dust
      } else if (this.currentSurfaceKey === "gravel") {
        pColor = "rgba(168, 162, 158, 0.7)"; // dust
      }

      this.tireSkidParticles.push({
        x: rearWheelX + (Math.random() - 0.5) * 8,
        y: (Math.random() - 0.5) * 4,
        vx: -this.velocityMs * 0.35 + (Math.random() - 0.5) * 3,
        vy: -Math.random() * 3 - (isSpark ? 2.5 : 0.6),
        size: isSpark ? 2 + Math.random() * 2 : 4 + Math.random() * 6,
        alpha: 0.85,
        color: pColor,
        isSpark: isSpark
      });
    }
  }

  setupSliders() {
    const riderSlider = document.getElementById("cd70RiderWeightSlider");
    if (riderSlider) {
      riderSlider.addEventListener("input", (e) => {
        this.riderWeightKg = parseFloat(e.target.value);
        const val = document.getElementById("cd70RiderWeightVal");
        if (val) val.textContent = `${this.riderWeightKg} kg`;
        this.updateUI();
      });
    }

    const slopeSlider = document.getElementById("cd70SlopeSlider");
    if (slopeSlider) {
      slopeSlider.addEventListener("input", (e) => {
        this.slopeDeg = parseFloat(e.target.value);
        const val = document.getElementById("cd70SlopeVal");
        if (val) {
          const slopeRad = (this.slopeDeg * Math.PI) / 180;
          const grade = Math.tan(slopeRad) * 100;
          const icon = this.slopeDeg > 0 ? "⛰️" : this.slopeDeg < 0 ? "⛷️" : "🛣️";
          val.textContent = `${this.slopeDeg > 0 ? "+" : ""}${this.slopeDeg}° (${grade.toFixed(1)}% ${icon})`;
        }
        this.updateUI();
      });
    }
  }

  setupThrottleKnob() {
    const knob = document.getElementById("cd70ThrottleKnobWrapper");
    if (!knob) return;

    let isDragging = false;
    let startY = 0;

    const onStart = (y) => {
      if (this.isDestroyed || !this.isEngineOn) return;
      isDragging = true;
      startY = y;
      document.body.style.userSelect = "none";
    };

    const onMove = (y) => {
      if (!isDragging || this.isDestroyed || !this.isEngineOn) return;
      const dy = startY - y;
      startY = y;

      const newThrot = Math.max(0, Math.min(1.0, this.throttle + dy * 0.008));
      this.throttle = parseFloat(newThrot.toFixed(3));
      this.updateUI();
    };

    const onEnd = () => {
      isDragging = false;
      document.body.style.userSelect = "";
    };

    knob.addEventListener("mousedown", (e) => onStart(e.clientY));
    window.addEventListener("mousemove", (e) => onMove(e.clientY));
    window.addEventListener("mouseup", onEnd);

    knob.addEventListener("touchstart", (e) => {
      if (e.touches.length > 0) onStart(e.touches[0].clientY);
    }, { passive: true });
    window.addEventListener("touchmove", (e) => {
      if (e.touches.length > 0) onMove(e.touches[0].clientY);
    }, { passive: true });
    window.addEventListener("touchend", onEnd);

    knob.addEventListener("wheel", (e) => {
      e.preventDefault();
      if (this.isDestroyed || !this.isEngineOn) return;
      const delta = e.deltaY < 0 ? 0.05 : -0.05;
      this.throttle = Math.max(0, Math.min(1.0, parseFloat((this.throttle + delta).toFixed(3))));
      this.updateUI();
    }, { passive: false });

    // Quick horizontal throttle slider
    const throtSlider = document.getElementById("cd70ThrottleSlider");
    if (throtSlider) {
      throtSlider.addEventListener("input", (e) => {
        if (this.isDestroyed || !this.isEngineOn) {
          throtSlider.value = 0;
          this.throttle = 0;
          return;
        }
        this.throttle = parseFloat(e.target.value) / 100;
        this.updateUI();
      });
    }
  }

  setupFuelButtons() {
    const add1LBtn = document.getElementById("cd70Add1L");
    if (add1LBtn) {
      add1LBtn.addEventListener("click", () => {
        this.fuelLevelL = Math.min(this.tankCapacityL, this.fuelLevelL + 1.0);
        this.updateUI();
      });
    }

    const fillTankBtn = document.getElementById("cd70FillTank");
    if (fillTankBtn) {
      fillTankBtn.addEventListener("click", () => {
        this.fuelLevelL = this.tankCapacityL;
        this.updateUI();
      });
    }
  }

  setupModalRestartButton() {
    const restartBtn = document.getElementById("cd70RestartEngineBtn");
    if (restartBtn) {
      restartBtn.addEventListener("click", () => {
        this.rebuildEngine();
      });
    }
  }

  destroyEngine(causeType, stats) {
    this.isDestroyed = true;
    this.isEngineOn = false;
    this.engineStress = 100.0;
    this.destructionCause = causeType;
    this.destructionStats = stats || {
      rpm: Math.round(this.engineRpm),
      speed: this.speedKmh.toFixed(1),
      gear: this.gearLimits[this.currentGear].name,
      temp: Math.round(this.engineTempC)
    };

    // Spawn massive explosion particles
    for (let i = 0; i < 40; i++) {
      this.explosionParticles.push({
        x: (Math.random() - 0.5) * 40,
        y: (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * 12,
        vy: (Math.random() - 0.5) * 12 - 4,
        size: 5 + Math.random() * 10,
        alpha: 1.0,
        color: Math.random() > 0.4 ? "#f97316" : "#ef4444"
      });
    }

    this.showDestructionModal();
  }

  showDestructionModal() {
    const modalOverlay = document.getElementById("cd70DestroyedModalOverlay");
    if (!modalOverlay) return;

    modalOverlay.style.display = "flex";

    // Set stats
    const stats = this.destructionStats;
    const rpmEl = document.getElementById("failStatRpm");
    if (rpmEl) rpmEl.textContent = `${stats.rpm} RPM`;

    const speedEl = document.getElementById("failStatSpeed");
    if (speedEl) speedEl.textContent = `${stats.speed} km/h`;

    const gearEl = document.getElementById("failStatGear");
    if (gearEl) gearEl.textContent = stats.gear;

    const tempEl = document.getElementById("failStatTemp");
    if (tempEl) tempEl.textContent = `${stats.temp} °C`;

    // Dynamic Mechanical Diagnosis Text
    const diagTitle = document.getElementById("failDiagTitle");
    const diagDesc = document.getElementById("failDiagDesc");

    if (this.destructionCause === "MONEY_SHIFT") {
      if (diagTitle) diagTitle.innerHTML = "<span>💥</span> CATASTROPHIC DOWN-SHIFT OVER-REV ('Money Shift')";
      if (diagDesc) {
        diagDesc.innerHTML = `
          <strong>Mechanical Cause:</strong> While traveling at high speed (<strong>${stats.speed} km/h</strong>), you shifted down into <strong>${stats.gear}</strong>.
          Because the rear tire was locked to the transmission, the physical gear ratio mechanically forced the single-cylinder crankshaft to an impossible <strong>${stats.rpm} RPM</strong> (well past its 8,500 RPM design limit)!
          <br><br>
          <strong>Physics of the Failure:</strong> At over 11,000 RPM, the valve springs could not retract the valves fast enough (valve float). The piston slammed into the open intake valve at supersonic speeds, shattering the piston crown, snapping the forged connecting rod in half, and punching a hole through the crankcase!
        `;
      }
    } else if (this.destructionCause === "OIL_STARVATION") {
      if (diagTitle) diagTitle.innerHTML = "<span>🛢️</span> LUBRICATION BREAKDOWN & CYLINDER SEIZURE";
      if (diagDesc) {
        diagDesc.innerHTML = `
          <strong>Mechanical Cause:</strong> 4T Engine Oil completely degraded (0% Life) or boiled past critical limits, collapsing the hydrodynamic oil wedge.
          <br><br>
          <strong>Physics of the Failure:</strong> 4-stroke motorcycle oil requires adequate viscosity (10 to 16 cSt) to prevent metal-to-metal rubbing. Under severe thermal abuse, polymer chains sheared into burned carbon sludge. Without hydrodynamic lubrication, the piston rings scuffed directly against the bare cylinder sleeve, creating intense friction heat that welded the piston solid and snapped the connecting rod!
        `;
      }
    } else if (this.destructionCause === "THERMAL_SEIZURE") {
      if (diagTitle) diagTitle.innerHTML = "<span>🔥</span> THERMAL PISTON SEIZURE (Air-Cooling Failure)";
      if (diagDesc) {
        diagDesc.innerHTML = `
          <strong>Mechanical Cause:</strong> Cylinder temperature exceeded <strong>${stats.temp}°C</strong> under sustained throttle with inadequate forward airspeed to cool the engine fins.
          <br><br>
          <strong>Physics of the Failure:</strong> The Honda CD 70 relies purely on air flowing across its aluminum cylinder cooling fins. Operating at high RPM while stationary or moving too slowly caused heat generation from combustion to vastly exceed convective dissipation. The aluminum piston thermally expanded faster than the cast-iron cylinder sleeve, stripping the oil lubrication film and welding the piston solidly to the cylinder bore!
        `;
      }
    } else {
      if (diagTitle) diagTitle.innerHTML = "<span>💥</span> VALVE FLOAT & CONNECTING ROD TENSION RUPTURE";
      if (diagDesc) {
        diagDesc.innerHTML = `
          <strong>Mechanical Cause:</strong> You sustained extreme operational RPM (<strong>${stats.rpm} RPM</strong>) in <strong>${stats.gear}</strong> beyond the engine's 8,500 RPM design redline.
          <br><br>
          <strong>Physics of the Failure:</strong> Inertial tensile forces on the piston and connecting rod scale with the square of crankshaft angular velocity ($F_{inertia} \\propto m \\cdot r \\cdot \\omega^2$). At ${stats.rpm} RPM, the alternating tensile load exceeded the yield strength of the steel connecting rod, snapping the rod pin, floating the valves into the piston crown, and blowing out the cylinder head!
        `;
      }
    }
  }

  rebuildEngine() {
    this.isDestroyed = false;
    this.isEngineOn = false; // Start engine OFF on fresh build
    this.engineStress = 0.0;
    this.engineTempC = this.ambientTempC;
    this.oilTempC = this.ambientTempC;
    this.oilHealth = 100.0;
    this.oilViscosityCst = 145.0;
    this.velocityMs = 0.0;
    this.speedKmh = 0.0;
    this.accelerationMs2 = 0.0;
    this.netForceN = 0.0;
    this.engineRpm = 0;
    this.currentGear = 0; // Neutral
    this.throttle = 0.0;
    this.clutchHealth = 100.0;
    this.clutchTempC = this.ambientTempC;
    this.clutchEngagement = 100;
    this.isClutchPulled = false;
    this.brakeShoeHealth = 100.0;
    this.brakeDrumTempC = this.ambientTempC;
    this.isBrakeFaded = false;
    this.isMetalOnMetalBrake = false;
    this.frontBrakeForce = 0;
    this.rearBrakeForce = 0;
    this.brakeForce = 0;
    this.isFrontLocked = false;
    this.isRearLocked = false;
    this.isRiderSliding = false;
    this.isSkidding = false;
    this.skidType = "NONE";
    this.smokeParticles = [];
    this.explosionParticles = [];
    this.tireSkidParticles = [];
    this.skidMarks = [];

    // Hide Modal
    const modalOverlay = document.getElementById("cd70DestroyedModalOverlay");
    if (modalOverlay) modalOverlay.style.display = "none";

    // Reset gear buttons to N
    document.querySelectorAll(".cd70-gear-btn").forEach(b => {
      b.classList.toggle("active", parseInt(b.dataset.gear, 10) === 0);
    });

    // Remove shaking class
    const engineWrap = this.engineCanvas ? this.engineCanvas.parentElement : null;
    if (engineWrap) engineWrap.classList.remove("engine-shaking");

    this.updateUI();
  }

  stepPhysics(dt) {
    const totalMass = this.dryWeightKg + this.riderWeightKg;
    const g = 9.81;
    const wheelCircumference = 1.82; // meters (17-inch tire)
    const hasFuel = this.fuelLevelL > 0.005;

    // Surface friction parameters
    const surface = this.roadSurfaces[this.currentSurfaceKey] || this.roadSurfaces.dry;
    const muSurface = surface.mu;
    const muRoll = surface.rollMu;
    const slopeRad = (this.slopeDeg * Math.PI) / 180;
    const normalForce = totalMass * g * Math.cos(slopeRad);

    if (this.isDestroyed) {
      // Rapid coast down to full stop
      const oldSpeed = this.velocityMs;
      this.velocityMs = Math.sign(this.velocityMs) * Math.max(0, Math.abs(this.velocityMs) - 5 * dt);
      this.speedKmh = this.velocityMs * 3.6;
      this.accelerationMs2 = (this.velocityMs - oldSpeed) / (dt || 0.001);
      this.netForceN = this.accelerationMs2 * totalMass;
      this.engineRpm = 0;
      this.throttle = 0;
      return;
    }

    // --- RIDER CRASH / SLIP STATE HANDLING ---
    if (this.isRiderSliding) {
      this.throttle = 0;
      const crashFrictionN = 0.65 * normalForce;
      const curSign = Math.sign(this.velocityMs) || 1;
      const oldV = this.velocityMs;
      const newV = curSign * Math.max(0, Math.abs(this.velocityMs) - (crashFrictionN / totalMass) * dt);
      this.velocityMs = newV;
      this.speedKmh = this.velocityMs * 3.6;
      this.accelerationMs2 = (newV - oldV) / (dt || 0.001);
      this.netForceN = this.accelerationMs2 * totalMass;
      this.engineRpm = Math.max(0, this.engineRpm - 2500 * dt);
      if (Math.abs(this.velocityMs) > 0.4) {
        this.spawnSkidEffects(Math.abs(this.velocityMs), surface);
      }
      return;
    }

    // --- ROAD SPEED BREAKER PROFILE & SUSPENSION RESPONSE ---
    let yRoad = 0;
    let dyRoad = 0;
    if (this.bumpType !== "none") {
      const bumpH = this.bumpType === "severe" ? 0.14 : 0.08;
      const bumpLen = 1.2;
      const distM = Math.abs(this.tripDistanceKm * 1000);
      const cycleM = distM % this.bumpSpacingM;
      if (cycleM < bumpLen) {
        const thetaB = (Math.PI * cycleM) / bumpLen;
        yRoad = bumpH * Math.sin(thetaB) * Math.sin(thetaB);
        const vFwd = Math.abs(this.velocityMs);
        dyRoad = bumpH * (Math.PI * vFwd / bumpLen) * Math.sin(2 * thetaB);
      }
    }

    // Suspension Spring & Damper parameters
    let kSusp = 25000;
    let cSusp = 1400;
    if (this.suspensionSetting === "soft") {
      kSusp = 18000;
      cSusp = 950;
    } else if (this.suspensionSetting === "stiff") {
      kSusp = 38000;
      cSusp = 2200;
    }

    const relZ = yRoad - this.suspensionZ;
    const relVz = dyRoad - this.suspensionVz;
    const fSusp = kSusp * relZ + cSusp * relVz;
    const accZ = fSusp / totalMass;
    this.suspensionVz += accZ * dt;
    this.suspensionZ += this.suspensionVz * dt;
    this.suspensionZ = Math.max(-0.08, Math.min(0.18, this.suspensionZ));
    this.verticalG = Math.max(0.1, 1.0 + accZ / g);
    this.pitchRad = - (this.accelerationMs2 / g) * 0.04 + (this.suspensionVz * 0.035);

    // Dynamic Longitudinal Weight Transfer (Front vs Rear Normal Force)
    const decelMs2 = Math.max(0, -this.accelerationMs2);
    const weightShiftN = (totalMass * decelMs2 * 0.55) / 1.20;
    const gFactor = Math.max(0.1, Math.min(2.0, this.verticalG));
    const baseFrontN = 0.45 * normalForce * gFactor;
    const baseRearN = 0.55 * normalForce * gFactor;

    this.frontNormalForce = Math.min(normalForce * gFactor, baseFrontN + weightShiftN);
    this.rearNormalForce = Math.max(0, baseRearN - weightShiftN);

    const maxTractionFrontN = muSurface * this.frontNormalForce;
    const maxTractionRearN = muSurface * this.rearNormalForce;
    const maxTractionN = maxTractionFrontN + maxTractionRearN;

    // 1. Multi-Plate Wet Clutch Engagement Factor
    const clutchFraction = this.clutchEngagement / 100.0;
    const clutchHealthFrac = this.clutchHealth / 100.0;
    const effectiveClutch = clutchFraction * clutchHealthFrac;

    const currentRatio = this.gearRatios[this.currentGear];
    const gearConfig = this.gearLimits[this.currentGear];
    const wheelRadius = wheelCircumference / (2 * Math.PI);
    const absSpeedMs = Math.abs(this.velocityMs);
    const wheelRpm = (absSpeedMs / wheelCircumference) * 60;
    const connectedRpm = (this.currentGear > 0) ? (wheelRpm * currentRatio) : 0;

    // 2. Engine RPM Dynamics with Clutch
    if (!this.isEngineOn) {
      if (this.currentGear === 0 || effectiveClutch < 0.1 || absSpeedMs < 0.08) {
        this.engineRpm = Math.max(0, this.engineRpm - 3500 * dt);
      } else {
        this.engineRpm = connectedRpm;
      }
    } else {
      const freeRevTargetRpm = hasFuel ? this.idleRpm + this.throttle * (9500 - this.idleRpm) : 0;
      if (this.currentGear === 0 || effectiveClutch < 0.1) {
        this.engineRpm += (freeRevTargetRpm - this.engineRpm) * 0.22;
      } else {
        const lockedRpm = Math.max(this.idleRpm, connectedRpm);
        const targetRpm = (1 - effectiveClutch) * freeRevTargetRpm + effectiveClutch * lockedRpm;
        this.engineRpm += (targetRpm - this.engineRpm) * 0.25;
      }
    }

    // 3. Engine Torque & Delivered Thrust Force
    const rpmFrac = Math.max(0, (this.engineRpm - 1000) / 7500);
    const peakTorqueFactor = Math.sin(Math.min(Math.PI, rpmFrac * Math.PI));
    let engineTorque = (this.isEngineOn && hasFuel) ? (3.5 + peakTorqueFactor * 1.5) * this.throttle : 0;

    // Torque cut when approaching physical redline
    if (this.engineRpm > 8500) {
      const dropOff = Math.max(0.2, 1.0 - (this.engineRpm - 8500) / 1500);
      engineTorque *= dropOff;
    }

    // Cold oil friction drag on torque
    if (this.oilViscosityCst > 35) {
      const coldOilDragNm = ((this.oilViscosityCst - 35) / 150.0) * 0.65;
      engineTorque = Math.max(0, engineTorque - coldOilDragNm);
    }

    // Clutch Slipping Power, Heat & Plate Wear
    this.clutchSlipPowerKw = 0.0;
    if (this.currentGear > 0 && effectiveClutch > 0.05 && effectiveClutch < 0.98) {
      const deltaRpm = Math.abs(this.engineRpm - connectedRpm);
      if (deltaRpm > 80) {
        const slipTorque = engineTorque * effectiveClutch;
        this.clutchSlipPowerKw = (2 * Math.PI * (deltaRpm / 60) * slipTorque) / 1000;
        this.clutchTempC += (this.clutchSlipPowerKw * 16.0 - 0.20 * (this.clutchTempC - this.ambientTempC)) * dt;
        const thermalWearMult = this.clutchTempC > 150 ? 2.5 : 1.0;
        const wearRate = this.clutchSlipPowerKw * 0.35 * thermalWearMult;
        this.clutchHealth = Math.max(0, this.clutchHealth - wearRate * dt);
      }
    } else {
      this.clutchTempC = Math.max(this.ambientTempC, this.clutchTempC - 0.35 * (this.clutchTempC - this.ambientTempC) * dt);
    }

    // Wheel driving force transmitted via clutch
    const drivetrainEfficiency = 0.88;
    let drivingForce = 0;
    if (this.isEngineOn && this.currentGear > 0 && hasFuel && this.clutchHealth > 0) {
      drivingForce = (engineTorque * currentRatio * drivetrainEfficiency / wheelRadius) * effectiveClutch;
    }

    // 4. Engine Compression Braking & Static Holding Capacity
    let engineBraking = 0;
    const engineHoldingCapacityN = (this.currentGear > 0 && !this.isEngineOn)
      ? (115.0 * (currentRatio / 10.0) * effectiveClutch)
      : 0;

    if (this.currentGear > 0 && effectiveClutch > 0.1) {
      if (!this.isEngineOn) {
        // Continuous smooth dynamic compression drag (scales smoothly to 0 at stop, no 0.4 m/s cliff)
        const speedRamp = Math.min(1.0, absSpeedMs / 0.15);
        engineBraking = (95.0 * (currentRatio / 10.0)) * effectiveClutch * speedRamp;
      } else if (this.throttle < 0.06 && this.engineRpm > 2000) {
        const rpmFactor = Math.min(1.0, (this.engineRpm - 2000) / 1500);
        engineBraking = (18.0 * (currentRatio / 10.0)) * effectiveClutch * rpmFactor;
      }
    }

    // 5. Independent Drum Brakes (Front & Rear), Wear, Thermal Fade & Skid
    const shoeFactor = this.brakeShoeHealth > 0 ? 1.0 : 0.25;
    this.isMetalOnMetalBrake = this.brakeShoeHealth <= 0 && (this.frontBrakeForce > 10 || this.rearBrakeForce > 10);

    let fadeFactor = 1.0;
    if (this.brakeDrumTempC > 160) {
      fadeFactor = Math.max(0.30, 1.0 - (this.brakeDrumTempC - 160) / 140.0);
      this.isBrakeFaded = true;
    } else {
      this.isBrakeFaded = false;
    }

    const demandFrontN = this.frontBrakeForce * shoeFactor * fadeFactor;
    const demandRearN = this.rearBrakeForce * shoeFactor * fadeFactor;

    // Check Front Brake Lockup & Washout Skid
    this.isFrontLocked = false;
    let actualFrontBrakeN = demandFrontN;
    if (demandFrontN > maxTractionFrontN && maxTractionFrontN > 5) {
      this.isFrontLocked = true;
      actualFrontBrakeN = 0.70 * maxTractionFrontN;
      if (muSurface < 0.50 && absSpeedMs > 2.0) {
        this.isRiderSliding = true;
        this.isSkidding = true;
        this.skidType = "FRONT_WASHOUT";
        this.spawnSkidEffects(absSpeedMs, surface);
      }
    }

    // Check Rear Brake Lockup & Engine Compression Fishtail
    this.isRearLocked = false;
    let actualRearBrakeN = demandRearN;
    let actualEngineBraking = engineBraking;
    const rearDecelDemand = demandRearN + engineBraking;

    if (rearDecelDemand > maxTractionRearN && maxTractionRearN > 5) {
      this.isRearLocked = true;
      const kineticRear = 0.70 * maxTractionRearN;
      const ratioBrake = demandRearN / (rearDecelDemand || 1);
      actualRearBrakeN = kineticRear * ratioBrake;
      actualEngineBraking = kineticRear * (1 - ratioBrake);
      this.isSkidding = true;
      this.skidType = engineBraking > demandRearN ? "COMPRESSION_SKID" : "BRAKE_LOCKUP";
      if (absSpeedMs > 0.8) {
        this.spawnSkidEffects(absSpeedMs, surface);
      }
    } else if (this.isFrontLocked) {
      this.isSkidding = true;
      this.skidType = "BRAKE_LOCKUP";
      if (absSpeedMs > 0.8) {
        this.spawnSkidEffects(absSpeedMs, surface);
      }
    } else if (drivingForce > maxTractionRearN) {
      this.isSkidding = true;
      this.skidType = "BURNOUT_SPIN";
      drivingForce = 0.72 * maxTractionRearN;
      if (absSpeedMs > 0.4) {
        this.spawnSkidEffects(absSpeedMs, surface);
      }
    } else {
      this.isSkidding = false;
      this.skidType = "NONE";
    }

    const actualBrakeN = actualFrontBrakeN + actualRearBrakeN;
    const brakeWorkKw = (actualBrakeN * absSpeedMs) / 1000;
    const airspeedFactor = 1.0 + Math.pow(absSpeedMs * 3.6 / 30, 0.65);
    this.brakeDrumTempC += (brakeWorkKw * 13.0 - 0.08 * airspeedFactor * (this.brakeDrumTempC - this.ambientTempC)) * dt;
    this.brakeDrumTempC = Math.max(this.ambientTempC, this.brakeDrumTempC);

    if (actualBrakeN > 5 && absSpeedMs > 0.2) {
      const tempWearMult = this.brakeDrumTempC > 160 ? 3.5 : 1.0;
      const shoeWearRate = (brakeWorkKw / 50.0) * tempWearMult;
      this.brakeShoeHealth = Math.max(0, this.brakeShoeHealth - shoeWearRate * dt);
    }

    // 7. Gravity Slope Pull, Rolling Resistance & Net Forces
    const slopeForce = totalMass * g * Math.sin(slopeRad);
    const gravityPushForward = -slopeForce;
    const rollingResistMag = muRoll * normalForce;
    const dragMag = 0.5 * 1.225 * 0.36 * absSpeedMs * absSpeedMs;
    const totalBrakingAvailable = actualBrakeN + actualEngineBraking;

    let netForce = 0;
    if (absSpeedMs < 0.08) {
      // --- AT REST (STATIC THRESHOLD CHECK) ---
      const driveTendency = drivingForce + gravityPushForward;
      const maxStaticHold = actualBrakeN + engineHoldingCapacityN + rollingResistMag;

      if (Math.abs(driveTendency) <= maxStaticHold) {
        this.velocityMs = 0;
        this.speedKmh = 0;
        this.accelerationMs2 = 0;
        this.netForceN = 0;
        if (!this.isEngineOn) {
          this.engineRpm = 0;
        }
      } else {
        netForce = driveTendency - Math.sign(driveTendency) * maxStaticHold;
        const accel = netForce / totalMass;
        this.velocityMs += accel * dt;
        this.speedKmh = this.velocityMs * 3.6;
        this.accelerationMs2 = accel;
        this.netForceN = netForce;
      }
    } else {
      // --- IN MOTION (FORWARD OR REVERSE ROLL) ---
      const totalDecelCapacity = totalBrakingAvailable + engineHoldingCapacityN + rollingResistMag;
      if (this.velocityMs > 0) {
        netForce = drivingForce + gravityPushForward - dragMag - rollingResistMag - totalBrakingAvailable;
        const accel = netForce / totalMass;
        const nextV = this.velocityMs + accel * dt;
        if (nextV <= 0 && totalDecelCapacity >= Math.abs(gravityPushForward)) {
          this.velocityMs = 0;
          this.speedKmh = 0;
          this.accelerationMs2 = 0;
          this.netForceN = 0;
          if (!this.isEngineOn) this.engineRpm = 0;
        } else {
          this.velocityMs = nextV;
          this.speedKmh = this.velocityMs * 3.6;
          this.accelerationMs2 = accel;
          this.netForceN = netForce;
        }
      } else {
        netForce = drivingForce + gravityPushForward + dragMag + rollingResistMag + totalBrakingAvailable;
        const accel = netForce / totalMass;
        const nextV = this.velocityMs + accel * dt;
        if (nextV >= 0 && totalDecelCapacity >= Math.abs(gravityPushForward)) {
          this.velocityMs = 0;
          this.speedKmh = 0;
          this.accelerationMs2 = 0;
          this.netForceN = 0;
          if (!this.isEngineOn) this.engineRpm = 0;
        } else {
          this.velocityMs = nextV;
          this.speedKmh = this.velocityMs * 3.6;
          this.accelerationMs2 = accel;
          this.netForceN = netForce;
        }
      }
    }

    // Enforce gear top speed limits
    if (this.currentGear > 0 && drivingForce > 10 && this.velocityMs > 0) {
      const gearMaxSpeedKmh = gearConfig.maxSpeedKmh;
      if (this.speedKmh > gearMaxSpeedKmh && this.slopeDeg >= 0) {
        this.speedKmh = gearMaxSpeedKmh;
        this.velocityMs = gearMaxSpeedKmh / 3.6;
      }
    }

    this.tripDistanceKm += (this.velocityMs * dt) / 1000;

    // 8. Fuel & Energy Calculations
    const mechanicalPowerKw = (2 * Math.PI * (this.engineRpm / 60) * engineTorque) / 1000;
    const thermalEfficiency = 0.23;
    const chemicalPowerKw = (this.isEngineOn && hasFuel && (this.engineRpm > 500)) 
      ? Math.max(0.5, mechanicalPowerKw / thermalEfficiency)
      : 0;

    const fuelFlowLps = chemicalPowerKw / 34200;
    const fuelConsumedL = fuelFlowLps * dt;

    if (hasFuel) {
      this.fuelLevelL = Math.max(0, this.fuelLevelL - fuelConsumedL);
      this.totalFuelConsumedMl += fuelConsumedL * 1000;
    }

    const fuelPerHourL = fuelFlowLps * 3600;
    this.instantFuelEconomyKmL = (fuelPerHourL > 0.05 && Math.abs(this.speedKmh) > 2)
      ? Math.min(95, Math.abs(this.speedKmh) / fuelPerHourL)
      : 0;

    this.powerMechanicalKw = mechanicalPowerKw;
    this.powerExhaustKw = chemicalPowerKw * 0.35;
    this.powerCoolingFinsKw = chemicalPowerKw * 0.30;
    this.powerFrictionKw = chemicalPowerKw * 0.12;
    this.powerTotalChemKw = chemicalPowerKw;

    // 9. --- 4T ENGINE OIL LUBRICATION & VISCOSITY (20W-40) ---
    const clampedOilT = Math.max(10, this.oilTempC);
    const oilVisc = Math.max(3.8, Math.min(220, 14.5 * Math.pow(100 / clampedOilT, 2.4)));
    this.oilViscosityCst = parseFloat(oilVisc.toFixed(1));

    if (this.isEngineOn) {
      const oilHeatInflow = 0.07 * (this.engineTempC - this.oilTempC);
      const oilCoolingOutflow = 0.03 * (this.oilTempC - this.ambientTempC);
      this.oilTempC += (oilHeatInflow - oilCoolingOutflow) * dt;
    } else {
      this.oilTempC += (this.ambientTempC - this.oilTempC) * 0.035 * dt;
    }
    this.oilTempC = Math.max(this.ambientTempC, this.oilTempC);

    if (this.oilTempC > 135) {
      const thermalShearRate = Math.pow((this.oilTempC - 135) / 25.0, 1.5) * 0.20;
      this.oilHealth = Math.max(0, this.oilHealth - thermalShearRate * dt);
    }

    // 10. --- REALISTIC AIR-COOLED THERMODYNAMICS & COOL-DOWN (NEWTON'S LAW) ---
    const airspeedKmh = Math.max(0, Math.abs(this.speedKmh));
    const finAirflowFactor = 1.0 + Math.pow(airspeedKmh / 20.0, 0.65) * 2.8;

    if (this.isEngineOn) {
      // COMBUSTION ACTIVE: Thermal generation load
      const normalizedRpm = this.engineRpm / this.redlineRpm;
      let thermalLoad = (this.throttle * 0.65) + (normalizedRpm * 0.40);
      if (this.engineRpm > this.redlineRpm) {
        const overRevFrac = (this.engineRpm - this.redlineRpm) / 1000;
        thermalLoad += Math.pow(overRevFrac, 1.8) * 1.2;
      }
      if (this.oilHealth <= 0) {
        thermalLoad += 1.35; // Severe friction from unlubricated cylinder!
      }

      const targetEquilibriumTemp = this.ambientTempC + (thermalLoad * 310.0) / (1.0 + 0.38 * (finAirflowFactor - 1.0));
      const thermalInertiaRate = 0.18;
      this.engineTempC += (targetEquilibriumTemp - this.engineTempC) * thermalInertiaRate * dt;
      this.engineTempC = Math.max(this.ambientTempC, this.engineTempC);
    } else {
      // COMBUSTION OFF: Pure Newton's Law of Cooling toward ambient temperature!
      // High thermal mass of engine block cools gradually; rushing airspeed accelerates cooling!
      const coolingRate = 0.025 * (1.0 + 0.45 * (finAirflowFactor - 1.0));
      this.engineTempC += (this.ambientTempC - this.engineTempC) * coolingRate * dt;
      this.engineTempC = Math.max(this.ambientTempC, this.engineTempC);
    }

    // 11. --- STRESS ACCUMULATION & OIL STARVATION SEIZURE ---
    if (this.engineRpm > this.redlineRpm) {
      const overRevExcess = (this.engineRpm - this.redlineRpm) / 1000;
      this.engineStress += (0.6 + overRevExcess * 1.8) * 14.0 * dt;
    } else if (this.engineRpm <= 7800 && this.engineTempC <= 145 && this.oilHealth > 20) {
      this.engineStress = Math.max(0, this.engineStress - 6.0 * dt);
    }

    if (this.engineTempC > 185) {
      const heatStrain = (this.engineTempC - 185) / 30.0;
      this.engineStress += heatStrain * 15.0 * dt;
    }

    if (this.oilHealth <= 0 && this.isEngineOn && this.engineRpm > 500) {
      this.engineStress += 28.0 * dt;
    }

    this.engineStress = Math.max(0, Math.min(100, this.engineStress));

    // Check Destruction Threshold
    if (this.engineStress >= 100.0) {
      if (this.oilHealth <= 0) {
        this.destroyEngine("OIL_STARVATION", {
          rpm: Math.round(this.engineRpm),
          speed: this.speedKmh.toFixed(1),
          gear: gearConfig.name,
          temp: Math.round(this.engineTempC)
        });
      } else if (this.engineTempC >= 195) {
        this.destroyEngine("THERMAL_SEIZURE", {
          rpm: Math.round(this.engineRpm),
          speed: this.speedKmh.toFixed(1),
          gear: gearConfig.name,
          temp: Math.round(this.engineTempC)
        });
      } else if (this.engineRpm >= this.redlineRpm) {
        this.destroyEngine("REDLINE_FAILURE", {
          rpm: Math.round(this.engineRpm),
          speed: this.speedKmh.toFixed(1),
          gear: gearConfig.name,
          temp: Math.round(this.engineTempC)
        });
      } else {
        this.destroyEngine("THERMAL_SEIZURE", {
          rpm: Math.round(this.engineRpm),
          speed: this.speedKmh.toFixed(1),
          gear: gearConfig.name,
          temp: Math.round(this.engineTempC)
        });
      }
      return;
    }

    // Crank angle advance
    if (this.engineRpm > 10) {
      const rotationsPerSec = this.engineRpm / 60;
      this.crankAngle = (this.crankAngle + rotationsPerSec * 360 * dt) % 720;
    }

    // Spawn smoke particles if stressed
    if (this.engineStress > 45) {
      const smokeChance = (this.engineStress - 45) / 55;
      if (Math.random() < smokeChance * 0.6) {
        this.smokeParticles.push({
          x: 0,
          y: -20,
          vx: (Math.random() - 0.5) * 2,
          vy: -Math.random() * 3 - 1,
          size: 4 + Math.random() * 6,
          alpha: 0.8,
          isFire: this.engineStress > 80 && Math.random() > 0.5
        });
      }
    }

    // Update smoke particles
    for (let i = this.smokeParticles.length - 1; i >= 0; i--) {
      const p = this.smokeParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.size += 0.3;
      p.alpha -= dt * 0.9;
      if (p.alpha <= 0) {
        this.smokeParticles.splice(i, 1);
      }
    }
  }

  updateUI() {
    // 0. Ignition / Kill Switch Status
    const switchBtn = document.getElementById("cd70IgnitionSwitch");
    const ledEl = document.getElementById("cd70IgnitionLed");
    const statusTextEl = document.getElementById("cd70IgnitionStatusText");

    if (switchBtn) {
      if (this.isDestroyed) {
        switchBtn.className = "ignition-toggle-btn engine-off";
        switchBtn.disabled = true;
      } else {
        switchBtn.disabled = false;
        switchBtn.className = `ignition-toggle-btn ${this.isEngineOn ? "engine-on" : "engine-off"}`;
      }
    }

    if (ledEl) {
      if (this.isDestroyed) {
        ledEl.style.background = "#ef4444";
        ledEl.style.boxShadow = "0 0 10px #ef4444";
      } else if (this.isEngineOn) {
        ledEl.style.background = "#10b981";
        ledEl.style.boxShadow = "0 0 8px #10b981";
      } else {
        ledEl.style.background = "#64748b";
        ledEl.style.boxShadow = "none";
      }
    }

    if (statusTextEl) {
      if (this.isDestroyed) {
        statusTextEl.textContent = "Status: DESTROYED (Ignition Circuit Tripped)";
        statusTextEl.style.color = "#ef4444";
      } else if (this.isEngineOn) {
        if (this.engineRpm < 500) {
          statusTextEl.textContent = "Status: ON (Starting / Stall)";
          statusTextEl.style.color = "#f59e0b";
        } else if (this.engineRpm <= 1600 && this.throttle < 0.05) {
          statusTextEl.textContent = "Status: ON (Idling @ 1,400 RPM)";
          statusTextEl.style.color = "#10b981";
        } else {
          statusTextEl.textContent = `Status: RUNNING (${Math.round(this.engineRpm)} RPM)`;
          statusTextEl.style.color = "#38bdf8";
        }
      } else {
        statusTextEl.textContent = "Status: OFF (Engine Cut / Coasting)";
        statusTextEl.style.color = "#94a3b8";
      }
    }

    // 1. Throttle Knob & Readout
    const dial = document.getElementById("cd70ThrottleDial");
    if (dial) {
      const angle = -135 + this.throttle * 270;
      dial.style.transform = `rotate(${angle}deg)`;
    }

    const throtVal = document.getElementById("cd70ThrottleVal");
    if (throtVal) throtVal.textContent = `${Math.round(this.throttle * 100)}%`;

    const throtSlider = document.getElementById("cd70ThrottleSlider");
    if (throtSlider && document.activeElement !== throtSlider) {
      throtSlider.value = Math.round(this.throttle * 100);
    }

    // 2. Speed & RPM Meters
    const speedEl = document.getElementById("cd70SpeedometerDisplay");
    if (speedEl) {
      if (this.velocityMs < -0.1) {
        speedEl.textContent = `-${Math.abs(this.speedKmh).toFixed(1)}`;
        speedEl.style.color = "#c084fc"; // purple reverse indicator
      } else {
        speedEl.textContent = Math.abs(this.speedKmh).toFixed(1);
        speedEl.style.color = "#38bdf8";
      }
    }

    const rpmEl = document.getElementById("cd70TachometerDisplay");
    if (rpmEl) {
      rpmEl.textContent = Math.round(this.engineRpm);
      rpmEl.style.color = this.engineRpm > this.redlineRpm ? "#ef4444" : "#f59e0b";
    }

    const tripEl = document.getElementById("cd70TripDistDisplay");
    if (tripEl) tripEl.textContent = `${this.tripDistanceKm.toFixed(2)} km`;

    // Dock Mini Ticker (when dock is minimized)
    const miniSpd = document.getElementById("dockMiniSpeed");
    if (miniSpd) miniSpd.textContent = `${Math.abs(this.speedKmh).toFixed(1)} km/h`;
    const miniRpm = document.getElementById("dockMiniRpm");
    if (miniRpm) miniRpm.textContent = `${Math.round(this.engineRpm)} RPM`;
    const miniGear = document.getElementById("dockMiniGear");
    if (miniGear) miniGear.textContent = this.currentGear === 0 ? "N" : `Gear ${this.currentGear}`;
    const miniTemp = document.getElementById("dockMiniTemp");
    if (miniTemp) miniTemp.textContent = `${Math.round(this.engineTempC)}°C`;

    // 3. Fuel Tank & Consumption
    const fuelEl = document.getElementById("cd70FuelLevelDisplay");
    if (fuelEl) fuelEl.textContent = `${this.fuelLevelL.toFixed(2)} / 8.5 L`;

    const fuelPct = Math.round((this.fuelLevelL / this.tankCapacityL) * 100);
    const fuelBar = document.getElementById("cd70FuelTankBar");
    if (fuelBar) fuelBar.style.width = `${fuelPct}%`;

    const econEl = document.getElementById("cd70InstantMileageDisplay");
    if (econEl) {
      econEl.textContent = this.instantFuelEconomyKmL > 0 ? `${this.instantFuelEconomyKmL.toFixed(1)} km/L` : "-- km/L";
    }

    const rangeKm = this.instantFuelEconomyKmL > 0 ? (this.fuelLevelL * this.instantFuelEconomyKmL).toFixed(0) : (this.fuelLevelL * 55).toFixed(0);
    const rangeEl = document.getElementById("cd70RangeDisplay");
    if (rangeEl) rangeEl.textContent = `~${rangeKm} km Range`;

    const fuelMlEl = document.getElementById("cd70ConsumedMlDisplay");
    if (fuelMlEl) fuelMlEl.textContent = `${Math.round(this.totalFuelConsumedMl)} mL`;

    // 4. Energy Breakdown Bar
    const totalP = Math.max(0.1, this.powerTotalChemKw || 0.1);
    const pWork = (this.powerMechanicalKw || 0) / totalP * 100;
    const pExhaust = (this.powerExhaustKw || 0) / totalP * 100;
    const pCooling = (this.powerCoolingFinsKw || 0) / totalP * 100;
    const pFriction = (this.powerFrictionKw || 0) / totalP * 100;

    const segWork = document.getElementById("segWork");
    if (segWork) segWork.style.width = `${Math.max(5, pWork)}%`;

    const segExhaust = document.getElementById("segExhaust");
    if (segExhaust) segExhaust.style.width = `${Math.max(5, pExhaust)}%`;

    const segCooling = document.getElementById("segCooling");
    if (segCooling) segCooling.style.width = `${Math.max(5, pCooling)}%`;

    const segFriction = document.getElementById("segFriction");
    if (segFriction) segFriction.style.width = `${Math.max(5, pFriction)}%`;

    const kwWorkEl = document.getElementById("kwWorkVal");
    if (kwWorkEl) kwWorkEl.textContent = `${(this.powerMechanicalKw || 0).toFixed(2)} kW (${((this.powerMechanicalKw || 0) * 1.341).toFixed(1)} HP)`;

    const kwExhaustEl = document.getElementById("kwExhaustVal");
    if (kwExhaustEl) kwExhaustEl.textContent = `${(this.powerExhaustKw || 0).toFixed(2)} kW`;

    const kwCoolingEl = document.getElementById("kwCoolingVal");
    if (kwCoolingEl) kwCoolingEl.textContent = `${(this.powerCoolingFinsKw || 0).toFixed(2)} kW`;

    const kwFrictionEl = document.getElementById("kwFrictionVal");
    if (kwFrictionEl) kwFrictionEl.textContent = `${(this.powerFrictionKw || 0).toFixed(2)} kW`;

    // 5. 4-Stroke Cycle Stage Badge
    const strokeStage = this.getStrokeStage();
    const strokeBadge = document.getElementById("cd70StrokeBadge");
    if (strokeBadge) {
      strokeBadge.className = `stroke-badge stroke-${strokeStage.name.toLowerCase()}`;
      strokeBadge.innerHTML = strokeStage.name === "OFF" ? `${strokeStage.icon} ${strokeStage.name}` : `${strokeStage.icon} ${strokeStage.name} STROKE`;
    }

    // 6. --- VISIBLE ENGINE DAMAGE & STRESS THRESHOLDS ---
    const stressMeter = document.getElementById("cd70StressMeterBar");
    if (stressMeter) {
      stressMeter.style.width = `${this.engineStress.toFixed(1)}%`;
      stressMeter.classList.toggle("critical-pulse", this.engineStress > 75);
    }

    const stressValEl = document.getElementById("cd70StressPercentVal");
    if (stressValEl) stressValEl.textContent = `${Math.round(this.engineStress)}%`;

    const tempValEl = document.getElementById("cd70EngineTempDisplay");
    if (tempValEl) tempValEl.textContent = `${Math.round(this.engineTempC)} °C`;

    const dangerTag = document.getElementById("cd70DangerTag");
    if (dangerTag) {
      if (this.engineStress < 50) {
        dangerTag.className = "danger-tag danger-normal";
        dangerTag.textContent = "🟢 Normal";
      } else if (this.engineStress < 75) {
        dangerTag.className = "danger-tag danger-warning";
        dangerTag.textContent = "🟡 High Stress";
      } else {
        dangerTag.className = "danger-tag danger-critical";
        dangerTag.textContent = "🔴 DANGER: IMMINENT EXPLOSION!";
      }
    }

    // Canvas shaking class when in critical stress
    const engineWrap = this.engineCanvas ? this.engineCanvas.parentElement : null;
    if (engineWrap) {
      engineWrap.classList.toggle("engine-shaking", this.engineStress > 75 && !this.isDestroyed);
    }

    // Gear limit hint
    const gearLimitEl = document.getElementById("cd70GearLimitDisplay");
    if (gearLimitEl) {
      const g = this.gearLimits[this.currentGear];
      gearLimitEl.textContent = g.maxSpeedKmh > 0 ? `Max: ${g.nominalMaxKmh} km/h` : "Neutral";
    }

    // Slope Badge in Road Simulation Header (outside the canvas box)
    const slopeBadge = document.getElementById("cd70RoadSlopeBadge");
    if (slopeBadge) {
      const slopeRad = (this.slopeDeg * Math.PI) / 180;
      const slopePct = (Math.tan(slopeRad) * 100).toFixed(1);
      const slopeType = this.slopeDeg > 0 ? "Hill Climb" : this.slopeDeg < 0 ? "Downhill" : "Level Road";
      slopeBadge.textContent = `Slope: ${(this.slopeDeg >= 0 ? '+' : '')}${this.slopeDeg}\u00b0 (${slopeType}, ${slopePct}%)`;
    }

    // Slope Details under the Slope Slider (outside the canvas box)
    const slopeDetail = document.getElementById("cd70SlopeDetailText");
    if (slopeDetail) {
      const totalMass = this.dryWeightKg + this.riderWeightKg;
      const slopeRad = (this.slopeDeg * Math.PI) / 180;
      const slopePct = (Math.tan(slopeRad) * 100).toFixed(1);
      const slopeForce = Math.round(totalMass * 9.81 * Math.sin(slopeRad));
      const slopeType = this.slopeDeg > 0 ? "Hill Climb" : this.slopeDeg < 0 ? "Downhill" : "Level Road";
      slopeDetail.textContent = `${slopeType} \u2022 Grade: ${(slopePct >= 0 ? '+' : '')}${slopePct}% \u2022 Gravity Force: ${slopeForce > 0 ? '-' : '+'}${Math.abs(slopeForce)} N`;
    }

    // Clutch UI updates
    const clutchToggleBtn = document.getElementById("cd70ClutchToggleBtn");
    if (clutchToggleBtn) {
      if (this.clutchEngagement <= 10) {
        clutchToggleBtn.className = "clutch-toggle-btn pulled";
        clutchToggleBtn.textContent = "✊ Lever: PULLED (Free)";
      } else if (this.clutchEngagement >= 90) {
        clutchToggleBtn.className = "clutch-toggle-btn";
        clutchToggleBtn.textContent = "✊ Lever: RELEASED (Locked)";
      } else {
        clutchToggleBtn.className = "clutch-toggle-btn pulled";
        clutchToggleBtn.textContent = `✊ Friction Zone (${Math.round(this.clutchEngagement)}%)`;
      }
    }

    const clutchSlider = document.getElementById("cd70ClutchSlider");
    if (clutchSlider && document.activeElement !== clutchSlider) {
      clutchSlider.value = Math.round(this.clutchEngagement);
    }

    const clutchEngageVal = document.getElementById("cd70ClutchEngageVal");
    if (clutchEngageVal) {
      clutchEngageVal.textContent = `${Math.round(this.clutchEngagement)}% ${this.clutchEngagement >= 95 ? "(Locked)" : this.clutchEngagement <= 5 ? "(Free)" : "(Slipping)"}`;
    }

    const clutchHint = document.getElementById("cd70ClutchStatusHint");
    if (clutchHint) {
      if (this.clutchHealth <= 0) {
        clutchHint.textContent = "❌ CLUTCH BURNED OUT! Cannot transmit power. Click 'New Clutch'!";
        clutchHint.style.color = "#ef4444";
      } else if (this.clutchSlipPowerKw > 0.1) {
        clutchHint.textContent = `⚠️ Slipping Clutch: ${(this.clutchSlipPowerKw || 0).toFixed(2)} kW Friction Loss! Burning Plates!`;
        clutchHint.style.color = "#f59e0b";
      } else if (this.clutchEngagement >= 95) {
        clutchHint.textContent = "100% Engaged \u2022 Full Engine Drive Torque Transmitted";
        clutchHint.style.color = "var(--text-dim)";
      } else {
        clutchHint.textContent = "Clutch Disengaged \u2022 Engine Free-Revs Without Driving Wheels";
        clutchHint.style.color = "#38bdf8";
      }
    }

    const clutchHealthVal = document.getElementById("cd70ClutchHealthVal");
    if (clutchHealthVal) {
      clutchHealthVal.textContent = `${Math.round(this.clutchHealth)}%`;
      clutchHealthVal.style.color = this.clutchHealth > 50 ? "#10b981" : this.clutchHealth > 20 ? "#f59e0b" : "#ef4444";
    }

    const clutchTempDisplay = document.getElementById("cd70ClutchTempDisplay");
    if (clutchTempDisplay) {
      clutchTempDisplay.textContent = `${Math.round(this.clutchTempC)}\u00b0C`;
      clutchTempDisplay.style.color = this.clutchTempC > 150 ? "#ef4444" : this.clutchTempC > 100 ? "#f59e0b" : "var(--text-muted)";
    }

    const clutchBar = document.getElementById("cd70ClutchHealthBar");
    if (clutchBar) {
      clutchBar.style.width = `${this.clutchHealth.toFixed(1)}%`;
      clutchBar.className = `wear-bar-fill ${this.clutchHealth > 50 ? "wear-healthy" : this.clutchHealth > 20 ? "wear-warning" : "wear-critical"}`;
    }

    // Road Surface UI updates
    const surface = this.roadSurfaces[this.currentSurfaceKey] || this.roadSurfaces.dry;
    const surfaceMuVal = document.getElementById("cd70SurfaceMuVal");
    if (surfaceMuVal) {
      surfaceMuVal.textContent = `\u03bc = ${surface.mu.toFixed(2)} (${surface.name})`;
    }

    // Brake Shoes & Drum UI updates
    const brakeShoeVal = document.getElementById("cd70BrakeShoeVal");
    if (brakeShoeVal) {
      brakeShoeVal.textContent = `${Math.round(this.brakeShoeHealth)}%`;
      brakeShoeVal.style.color = this.brakeShoeHealth > 50 ? "#10b981" : this.brakeShoeHealth > 20 ? "#f59e0b" : "#ef4444";
    }

    const brakeDrumTemp = document.getElementById("cd70BrakeDrumTemp");
    if (brakeDrumTemp) {
      brakeDrumTemp.textContent = `${Math.round(this.brakeDrumTempC)}\u00b0C`;
      brakeDrumTemp.style.color = this.brakeDrumTempC > 160 ? "#ef4444" : this.brakeDrumTempC > 90 ? "#f59e0b" : "var(--text-muted)";
    }

    const brakeBar = document.getElementById("cd70BrakeShoeBar");
    if (brakeBar) {
      brakeBar.style.width = `${this.brakeShoeHealth.toFixed(1)}%`;
      brakeBar.className = `wear-bar-fill ${this.brakeShoeHealth > 50 ? "wear-healthy" : this.brakeShoeHealth > 20 ? "wear-warning" : "wear-critical"}`;
    }

    const brakeStatusHint = document.getElementById("cd70BrakeStatusHint");
    if (brakeStatusHint) {
      if (this.brakeShoeHealth <= 0) {
        brakeStatusHint.textContent = "❌ SHOES WORN TO METAL! Bare steel grinding on drum. 25% Bite!";
        brakeStatusHint.style.color = "#ef4444";
      } else if (this.isBrakeFaded) {
        brakeStatusHint.textContent = `⚠️ BRAKE FADE! Overheated drum (${Math.round(this.brakeDrumTempC)}\u00b0C) - Stopping power reduced!`;
        brakeStatusHint.style.color = "#f59e0b";
      } else {
        brakeStatusHint.textContent = "Normal Friction Bite \u2022 No Thermal Fade";
        brakeStatusHint.style.color = "var(--text-dim)";
      }
    }

    // Traction & Skid Badge updates
    const tractionBadge = document.getElementById("cd70TractionBadge");
    if (tractionBadge) {
      if (this.isSkidding) {
        tractionBadge.className = "skid-alert-badge";
        tractionBadge.textContent = this.skidType === "FRONT_WASHOUT"
          ? "💥 FRONT WASHOUT SKID!"
          : (this.skidType === "COMPRESSION_SKID" 
              ? "⚠️ COMPRESSION SKID!" 
              : (this.skidType === "BURNOUT_SPIN" ? "💨 WHEEL SPIN!" : "⚠️ WHEEL LOCKUP SKID!"));
      } else {
        tractionBadge.className = "";
        tractionBadge.style.color = "#10b981";
        tractionBadge.textContent = `🟢 Grip: 100% (${surface.icon})`;
      }
    }

    // --- 4T ENGINE OIL UI UPDATES ---
    const oilViscEl = document.getElementById("cd70OilViscosityVal");
    if (oilViscEl) {
      const v = this.oilViscosityCst;
      const statusStr = v > 60 ? "Cold Thick" : (v < 8 ? "Sheared Thin" : "Optimal Wedge");
      oilViscEl.textContent = `${v.toFixed(1)} cSt (${statusStr})`;
      oilViscEl.style.color = v < 6 ? "#ef4444" : (v > 60 ? "#38bdf8" : "#10b981");
    }

    const oilHealthEl = document.getElementById("cd70OilHealthVal");
    if (oilHealthEl) {
      oilHealthEl.textContent = `${Math.round(this.oilHealth)}%`;
      oilHealthEl.style.color = this.oilHealth > 50 ? "#10b981" : (this.oilHealth > 20 ? "#f59e0b" : "#ef4444");
    }

    const oilTempEl = document.getElementById("cd70OilTempDisplay");
    if (oilTempEl) {
      oilTempEl.textContent = `${Math.round(this.oilTempC)}\u00b0C`;
      oilTempEl.style.color = this.oilTempC > 140 ? "#ef4444" : (this.oilTempC > 115 ? "#f59e0b" : "var(--text-muted)");
    }

    const oilBar = document.getElementById("cd70OilHealthBar");
    if (oilBar) {
      oilBar.style.width = `${this.oilHealth.toFixed(1)}%`;
      oilBar.className = `wear-bar-fill ${this.oilHealth > 50 ? "wear-healthy" : (this.oilHealth > 20 ? "wear-warning" : "wear-critical")}`;
    }

    const oilHint = document.getElementById("cd70OilStatusHint");
    if (oilHint) {
      if (this.oilHealth <= 0) {
        oilHint.textContent = "❌ OIL BURNT SLUDGE! Lubrication film collapsed: severe seizure risk!";
        oilHint.style.color = "#ef4444";
      } else if (this.oilTempC > 140) {
        oilHint.textContent = `⚠️ Oil Overheating (${Math.round(this.oilTempC)}\u00b0C): High thermal polymer shear!`;
        oilHint.style.color = "#f59e0b";
      } else if (this.oilViscosityCst > 60) {
        oilHint.textContent = `Cold viscous drag: ${this.oilViscosityCst.toFixed(0)} cSt (warms up as engine runs)`;
        oilHint.style.color = "#38bdf8";
      } else {
        oilHint.textContent = `Ideal hydrodynamic lubrication: ${this.oilViscosityCst.toFixed(1)} cSt protection film`;
        oilHint.style.color = "var(--text-dim)";
      }
    }

    const oilLifeHud = document.getElementById("cd70OilLifeHud");
    if (oilLifeHud) {
      oilLifeHud.textContent = `${Math.round(this.oilHealth)}% Life`;
      oilLifeHud.style.color = this.oilHealth > 50 ? "#10b981" : "#ef4444";
    }

    const oilViscHud = document.getElementById("cd70OilViscosityHud");
    if (oilViscHud) {
      oilViscHud.textContent = `${this.oilViscosityCst.toFixed(1)} cSt`;
    }

    const oilTempHud = document.getElementById("cd70OilTempHud");
    if (oilTempHud) {
      const tag = this.oilTempC < 45 ? "Cold" : (this.oilTempC > 130 ? "Hot" : "Normal");
      oilTempHud.textContent = `Oil: ${Math.round(this.oilTempC)}\u00b0C (${tag})`;
    }

    // --- AMBIENT WEATHER & AIR-COOLING UI UPDATES ---
    const ambValEl = document.getElementById("cd70AmbientTempVal");
    if (ambValEl) {
      const t = Math.round(this.ambientTempC);
      const icon = t <= 10 ? "❄️ Winter" : (t <= 26 ? "🌤️ Mild" : (t <= 38 ? "☀️ Summer" : "🏜️ Heatwave"));
      ambValEl.textContent = `${t}\u00b0C (${icon})`;
    }

    const coolHintEl = document.getElementById("cd70AirCoolingStatusHint");
    if (coolHintEl) {
      const v = Math.abs(this.speedKmh);
      if (v < 3) {
        coolHintEl.textContent = "Airflow Fin Cooling: Natural Convection (Stationary - Low Heat Loss)";
        coolHintEl.style.color = "#f59e0b";
      } else {
        const factor = (1.0 + Math.pow(v / 20.0, 0.65) * 2.8).toFixed(1);
        coolHintEl.textContent = `Forced Convection: ${v.toFixed(0)} km/h Ram-Air (${factor}x Fin Heat Dissipation)`;
        coolHintEl.style.color = "#38bdf8";
      }
    }

    // --- SPEED BREAKERS & SUSPENSION UI UPDATES ---
    const bumpValEl = document.getElementById("cd70BumpVal");
    if (bumpValEl) {
      bumpValEl.textContent = this.bumpType === "none" ? "OFF (Flat Road)" : (this.bumpType === "standard" ? "8 cm City Breaker" : "14 cm Speed Hump");
    }

    const suspValEl = document.getElementById("cd70SuspensionVal");
    if (suspValEl) {
      suspValEl.textContent = this.suspensionSetting === "soft" ? "Soft (Comfort)" : (this.suspensionSetting === "stiff" ? "Stiff (Sport)" : "Stock CD 70");
    }

    // --- DUAL INDEPENDENT BRAKES UI UPDATES ---
    const fbVal = document.getElementById("cd70FrontBrakeVal");
    if (fbVal) fbVal.textContent = `${Math.round(this.frontBrakeForce)} N`;

    const rbVal = document.getElementById("cd70RearBrakeVal");
    if (rbVal) rbVal.textContent = `${Math.round(this.rearBrakeForce)} N`;

    const fbBox = document.getElementById("cd70FrontBrakeBox");
    if (fbBox) {
      fbBox.classList.toggle("active-brake", this.frontBrakeForce > 15);
      fbBox.classList.toggle("locked-wheel", this.isFrontLocked);
    }

    const rbBox = document.getElementById("cd70RearBrakeBox");
    if (rbBox) {
      rbBox.classList.toggle("active-brake", this.rearBrakeForce > 15);
      rbBox.classList.toggle("locked-wheel", this.isRearLocked);
    }

    const fbHint = document.getElementById("cd70FrontBrakeHint");
    if (fbHint) {
      fbHint.textContent = this.isFrontLocked ? "⚠️ FRONT LOCKED (Washout Risk!)" : `Tire Grip: ${Math.round(this.frontNormalForce * surface.mu)} N`;
      fbHint.style.color = this.isFrontLocked ? "#ef4444" : "var(--text-dim)";
    }

    const rbHint = document.getElementById("cd70RearBrakeHint");
    if (rbHint) {
      rbHint.textContent = this.isRearLocked ? "⚠️ REAR LOCKED (Fishtail Skid!)" : `Tire Grip: ${Math.round(this.rearNormalForce * surface.mu)} N`;
      rbHint.style.color = this.isRearLocked ? "#ef4444" : "var(--text-dim)";
    }

    const wtBadge = document.getElementById("cd70WeightTransferBadge");
    if (wtBadge) {
      const tot = (this.frontNormalForce + this.rearNormalForce) || 1;
      const fPct = Math.round((this.frontNormalForce / tot) * 100);
      const rPct = 100 - fPct;
      wtBadge.textContent = `Load: ${fPct}% F / ${rPct}% R`;
    }

    // --- RIDER CRASH BANNER ---
    const crashBanner = document.getElementById("cd70RiderCrashBanner");
    if (crashBanner) {
      crashBanner.style.display = this.isRiderSliding ? "flex" : "none";
    }

    // --- ENGINE ON VS OFF LIVE COMPARISON MATRIX ---
    const cmpState = document.getElementById("cmpPowertrainState");
    if (cmpState) {
      cmpState.textContent = this.isEngineOn ? "Current State: Engine RUNNING" : "Current State: Engine OFF (Cut/Parked)";
      cmpState.style.color = this.isEngineOn ? "#34d399" : "#94a3b8";
    }

    const cmpDrive = document.getElementById("cmpDrivePower");
    if (cmpDrive) {
      if (this.isEngineOn && this.currentGear > 0 && this.clutchHealth > 0) {
        cmpDrive.textContent = `${(this.powerMechanicalKw || 0).toFixed(2)} kW (${((this.powerMechanicalKw || 0) * 1.341).toFixed(1)} HP) Active`;
        cmpDrive.className = "compare-val-on";
      } else {
        cmpDrive.textContent = "0.0 kW (Zero Propulsion)";
        cmpDrive.className = "compare-val-off";
      }
    }

    const cmpThrot = document.getElementById("cmpThrottle");
    if (cmpThrot) {
      if (this.isEngineOn) {
        cmpThrot.textContent = `Active (${Math.round(this.throttle * 100)}% Throttle)`;
        cmpThrot.className = "compare-val-on";
      } else {
        cmpThrot.textContent = "Disabled (Ignition Cut)";
        cmpThrot.className = "compare-val-off";
      }
    }

    const cmpComp = document.getElementById("cmpCompression");
    if (cmpComp) {
      if (!this.isEngineOn && this.currentGear > 0 && Math.abs(this.velocityMs) > 0.5) {
        cmpComp.textContent = `~42 N Drag (${this.currentGear}st Gear Compression)`;
        cmpComp.className = "compare-val-on";
      } else if (this.isEngineOn && this.throttle < 0.05 && this.engineRpm > 2200) {
        cmpComp.textContent = "~16 N Drag (Overrun Vacuum)";
        cmpComp.className = "compare-val-on";
      } else {
        cmpComp.textContent = "None (Neutral / Coast)";
        cmpComp.className = "compare-val-off";
      }
    }

    const cmpFuel = document.getElementById("cmpFuelFlow");
    if (cmpFuel) {
      if (this.isEngineOn && this.engineRpm > 500) {
        const flowMls = ((this.powerTotalChemKw || 0) / 34200) * 1000;
        cmpFuel.textContent = `${flowMls.toFixed(2)} mL/s Active Burn`;
        cmpFuel.className = "compare-val-on";
      } else {
        cmpFuel.textContent = "0.00 mL/s (Zero Fuel Used)";
        cmpFuel.className = "compare-val-off";
      }
    }

    const cmpTherm = document.getElementById("cmpThermals");
    if (cmpTherm) {
      if (this.isEngineOn) {
        cmpTherm.textContent = `Combustion Heating @ ${Math.round(this.engineTempC)}\u00b0C`;
        cmpTherm.className = "compare-val-on";
      } else {
        cmpTherm.textContent = `Cooling toward ${Math.round(this.ambientTempC)}\u00b0C (Now: ${Math.round(this.engineTempC)}\u00b0C)`;
        cmpTherm.className = "compare-val-off";
      }
    }

    const cmpElec = document.getElementById("cmpElectrical");
    if (cmpElec) {
      if (this.isEngineOn) {
        cmpElec.textContent = "Alternator Active (Spark & 6V Headlight ON)";
        cmpElec.className = "compare-val-on";
      } else {
        cmpElec.textContent = "Circuit Grounded (Spark Cut & Headlight OFF)";
        cmpElec.className = "compare-val-off";
      }
    }
  }

  getStrokeStage() {
    if (!this.isEngineOn || this.isDestroyed) {
      return { name: "OFF", icon: "🛑", desc: "Ignition OFF: Spark cut, fuel injection cut, combustion chamber inactive." };
    }
    const angle = this.crankAngle;
    if (angle < 180) {
      return { name: "INTAKE", icon: "💨", desc: "Piston moves DOWN, Intake valve opens, fresh air-fuel mix sucked into cylinder." };
    } else if (angle < 360) {
      return { name: "COMPRESSION", icon: "🗜️", desc: "Piston moves UP, both valves closed, mix compressed at 9.3:1 ratio!" };
    } else if (angle < 540) {
      return { name: "POWER", icon: "💥", desc: "Spark plug FIRES! Expanding combustion pushes piston down with high torque." };
    } else {
      return { name: "EXHAUST", icon: "♨️", desc: "Piston moves UP, Exhaust valve opens, hot burnt gases expelled through muffler." };
    }
  }

  startSimulationLoop() {
    let lastTime = performance.now();

    const loop = (currentTime) => {
      const dtMs = currentTime - lastTime;
      lastTime = currentTime;

      const dt = Math.min(0.1, dtMs / 1000);

      this.stepPhysics(dt);
      this.updateUI();

      this.renderEngine();
      this.renderRoad();

      this.animationFrameId = requestAnimationFrame(loop);
    };

    this.animationFrameId = requestAnimationFrame(loop);
  }

  // --- RENDER CANVAS 1: 4-STROKE ENGINE CYLINDER ---
  renderEngine() {
    if (!this.engineCtx || !this.engineCanvas || this.engineCanvas.width <= 20) return;
    const ctx = this.engineCtx;
    const w = this.engineCanvas.width;
    const h = this.engineCanvas.height;

    ctx.clearRect(0, 0, w, h);

    // Dynamic scaling so the full stroke, con-rod, crankshaft pin, and 4T oil sump ALWAYS fit completely
    const designW = 240;
    const designH = 285;
    const scale = Math.min(1.0, Math.min(w / designW, (h - 16) / designH));
    const cx = 0; // centered in scaled frame
    const topY = 24;
    const cylW = 86;
    const cylH = 120;
    const crankR = 22; // crank throw
    const rodLen = 64;
    const crankY = topY + cylH + 42; // crank center

    ctx.save();
    // Center horizontally and vertically
    ctx.translate(w / 2, Math.max(8, (h - designH * scale) / 2));
    ctx.scale(scale, scale);

    // Red warning background glow if overheating
    if (this.engineStress > 60 && !this.isDestroyed) {
      const heatAlpha = (this.engineStress - 60) / 40 * 0.35;
      ctx.fillStyle = `rgba(239, 68, 68, ${heatAlpha})`;
      ctx.fillRect(-w / 2 / scale, -20, w / scale, h / scale);
    }

    // Cylinder Block & Cooling Fins
    ctx.fillStyle = this.engineStress > 75 ? "#451a1a" : "#1e293b";
    ctx.fillRect(cx - cylW / 2 - 22, topY, cylW + 44, cylH);

    // Cooling fins
    ctx.strokeStyle = this.engineStress > 80 ? "#ef4444" : "#475569";
    ctx.lineWidth = 3;
    for (let finY = topY + 12; finY < topY + cylH - 8; finY += 13) {
      ctx.beginPath();
      ctx.moveTo(cx - cylW / 2 - 28, finY);
      ctx.lineTo(cx - cylW / 2, finY);
      ctx.moveTo(cx + cylW / 2, finY);
      ctx.lineTo(cx + cylW / 2 + 28, finY);
      ctx.stroke();
    }

    // Cylinder Bore Interior
    ctx.fillStyle = "#090d16";
    ctx.fillRect(cx - cylW / 2, topY, cylW, cylH);
    ctx.strokeStyle = this.engineStress > 75 ? "#ef4444" : "#38bdf8";
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - cylW / 2, topY, cylW, cylH);

    // Crack in cylinder wall if destroyed
    if (this.isDestroyed) {
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - cylW / 2, topY + 30);
      ctx.lineTo(cx - cylW / 2 + 15, topY + 52);
      ctx.lineTo(cx - cylW / 2 + 8, topY + 78);
      ctx.stroke();
    }

    // Crank calculations
    const rad = (this.crankAngle * Math.PI) / 180;
    const crankPinX = cx + Math.sin(rad) * crankR;
    const crankPinY = crankY - Math.cos(rad) * crankR;

    const dx = crankPinX - cx;
    const pistonPinY = crankPinY - Math.sqrt(Math.max(1, rodLen * rodLen - dx * dx));
    const pistonH = 30;
    const pistonY = pistonPinY - pistonH / 2;

    const strokeStage = this.getStrokeStage();

    // Chamber Gas Glow / Fireball
    if (!this.isDestroyed && this.isEngineOn) {
      const chamberH = Math.max(12, pistonY - topY);
      let chamberColor = "transparent";

      if (strokeStage.name === "POWER") {
        const fireGrad = ctx.createLinearGradient(0, topY, 0, pistonY);
        fireGrad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
        fireGrad.addColorStop(0.3, "rgba(249, 115, 22, 0.85)");
        fireGrad.addColorStop(1, "rgba(239, 68, 68, 0.3)");
        chamberColor = fireGrad;
      } else if (strokeStage.name === "INTAKE") {
        chamberColor = "rgba(56, 189, 248, 0.22)"; // cool blue air-fuel mist
      } else if (strokeStage.name === "COMPRESSION") {
        chamberColor = "rgba(245, 158, 11, 0.25)"; // warming compressed gas
      } else if (strokeStage.name === "EXHAUST") {
        chamberColor = "rgba(100, 116, 139, 0.35)"; // hot grey-orange exhaust fumes
      }

      ctx.fillStyle = chamberColor;
      ctx.fillRect(cx - cylW / 2 + 2, topY + 2, cylW - 4, chamberH);
    }

    // Intake & Exhaust Valves
    const leftValveOpen = !this.isDestroyed && strokeStage.name === "INTAKE";
    const rightValveOpen = !this.isDestroyed && strokeStage.name === "EXHAUST";

    ctx.fillStyle = leftValveOpen ? "#38bdf8" : "#94a3b8";
    ctx.fillRect(cx - 26, topY - (leftValveOpen ? 0 : 7), 14, 5);

    ctx.fillStyle = rightValveOpen ? "#f97316" : "#94a3b8";
    ctx.fillRect(cx + 12, topY - (rightValveOpen ? 0 : 7), 14, 5);

    // Spark plug
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(cx - 3.5, topY - 10, 7, 10);
    if (!this.isDestroyed && strokeStage.name === "POWER" && (this.crankAngle > 360 && this.crankAngle < 400)) {
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(cx, topY + 3, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Connecting Rod
    if (this.isDestroyed) {
      // Broken jagged rod
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, pistonPinY);
      ctx.lineTo(cx + 6, pistonPinY + 24);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(crankPinX, crankPinY);
      ctx.lineTo(crankPinX - 10, crankPinY - 24);
      ctx.stroke();
    } else {
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(cx, pistonPinY);
      ctx.lineTo(crankPinX, crankPinY);
      ctx.stroke();
    }

    // Piston Body
    ctx.fillStyle = this.isDestroyed ? "#7f1d1d" : "#94a3b8";
    ctx.strokeStyle = this.isDestroyed ? "#ef4444" : "#e2e8f0";
    ctx.lineWidth = 2;
    ctx.fillRect(cx - cylW / 2 + 3, pistonY, cylW - 6, pistonH);
    ctx.strokeRect(cx - cylW / 2 + 3, pistonY, cylW - 6, pistonH);

    // Piston pin
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(cx, pistonPinY, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Crankshaft Circle / Counterweight
    ctx.fillStyle = "#334155";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, crankY, crankR + 8, 0, Math.PI * 2);
    ctx.stroke();

    // Crank Pin (Connecting Rod Journal - Rotating "Pedal")
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(crankPinX, crankPinY, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1;
    ctx.stroke();

    // 4T Engine Oil Sump at crankcase bottom
    const sumpY = crankY + crankR + 10;
    const sumpH = 17;
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(cx - 38, sumpY, 76, sumpH);
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - 38, sumpY, 76, sumpH);

    // Dynamic oil fluid color based on health & temp
    let oilColor = "rgba(245, 158, 11, 0.85)"; // Healthy amber
    if (this.oilHealth <= 0) {
      oilColor = "rgba(15, 23, 42, 0.95)"; // Burned black sludge
    } else if (this.oilHealth < 40 || this.oilTempC > 140) {
      oilColor = "rgba(120, 53, 15, 0.9)"; // Dark oxidized
    }
    ctx.fillStyle = oilColor;
    ctx.fillRect(cx - 36, sumpY + 2.5, 72, sumpH - 4.5);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 8px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`OIL: ${this.oilViscosityCst} cSt | ${Math.round(this.oilTempC)}°C`, cx, sumpY + 11.5);

    // Convective Air-Cooling Fins Streamlines
    const streamColorIn = "#38bdf8"; // Cool air entering
    const streamColorOut = this.engineTempC > 120 ? "#ef4444" : (this.engineTempC > 80 ? "#f59e0b" : "#94a3b8"); // Heat dissipated
    ctx.font = "bold 8px monospace";

    // Inflow cold ambient air arrow on right
    ctx.fillStyle = streamColorIn;
    ctx.fillText(`Air In (${Math.round(this.ambientTempC)}°C) ➔`, cx + cylW / 2 + 4, topY + 38);

    // Outflow warm convective heat on left
    ctx.fillStyle = streamColorOut;
    ctx.fillText(`➔ Heat Out (${Math.round(this.engineTempC)}°C)`, cx - cylW / 2 - 58, topY + 38);

    // Render Stress Smoke & Sparks inside Canvas
    this.smokeParticles.forEach(p => {
      ctx.fillStyle = p.isFire ? `rgba(249, 115, 22, ${p.alpha})` : `rgba(148, 163, 184, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(cx + p.x, topY + p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });

    // Caption below sump
    ctx.fillStyle = this.isDestroyed ? "#ef4444" : "#94a3b8";
    ctx.font = "bold 8.5px monospace";
    ctx.textAlign = "center";
    ctx.fillText(
      this.isDestroyed 
        ? "💥 ENGINE DESTROYED - REBUILD REQUIRED" 
        : (!this.isEngineOn 
            ? `🛑 IGNITION OFF • CYLINDER TEMP: ${Math.round(this.engineTempC)}°C` 
            : `72cc 4-STROKE OHC • CYLINDER TEMP: ${Math.round(this.engineTempC)}°C`), 
      cx, 
      sumpY + sumpH + 14
    );

    ctx.restore();
  }
  // --- RENDER CANVAS 2: MOTORCYCLE ROAD SIMULATION WITH TILTED SLOPE & VECTORS ---
  renderRoad() {
    if (!this.roadCtx || !this.roadCanvas || this.roadCanvas.width <= 20) return;
    const ctx = this.roadCtx;
    const w = this.roadCanvas.width;
    const h = this.roadCanvas.height;

    ctx.clearRect(0, 0, w, h);

    const totalMass = this.dryWeightKg + this.riderWeightKg;
    const slopeRad = (this.slopeDeg * Math.PI) / 180;
    const pivotX = Math.round(w * 0.38);
    const pivotY = Math.round(h * 0.70);

    // Dynamic Road Surface Line equation:
    // When slopeDeg > 0 (uphill), road climbs up towards the right (y decreases as x increases).
    // y(x) = pivotY - (x - pivotX) * tan(slopeRad)
    const tanSlope = Math.tan(slopeRad);
    const yLeft = pivotY + pivotX * tanSlope;
    const yRight = pivotY - (w - pivotX) * tanSlope;

    // 1. Draw Sky Background with Elevation-Sensitive Gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.7);
    skyGrad.addColorStop(0, "#060913");
    skyGrad.addColorStop(1, "#111d33");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Distant mountain backdrop that shifts with slope
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
    ctx.beginPath();
    ctx.moveTo(0, h * 0.55);
    ctx.lineTo(w * 0.25, h * 0.45 - this.slopeDeg * 2.2);
    ctx.lineTo(w * 0.55, h * 0.52 - this.slopeDeg * 3.2);
    ctx.lineTo(w * 0.85, h * 0.40 - this.slopeDeg * 4.2);
    ctx.lineTo(w, h * 0.50 - this.slopeDeg * 3.0);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Mid-ground hill silhouette
    ctx.fillStyle = "rgba(30, 41, 59, 0.88)";
    ctx.beginPath();
    ctx.moveTo(0, h * 0.62);
    ctx.lineTo(w * 0.35, h * 0.56 - this.slopeDeg * 1.8);
    ctx.lineTo(w * 0.70, h * 0.51 - this.slopeDeg * 2.6);
    ctx.lineTo(w, h * 0.58 - this.slopeDeg * 2.0);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 2. Draw Tilted Earth & Embankment beneath the Road
    const surface = this.roadSurfaces[this.currentSurfaceKey] || this.roadSurfaces.dry;
    const groundGrad = ctx.createLinearGradient(0, Math.min(yLeft, yRight), 0, h);
    groundGrad.addColorStop(0, surface.color); // Surface road color
    groundGrad.addColorStop(0.12, "#151e2e"); // Sub-base
    groundGrad.addColorStop(0.5, "#0b0f19");  // Deep bedrock
    groundGrad.addColorStop(1, "#04060a");

    ctx.fillStyle = groundGrad;
    ctx.beginPath();
    ctx.moveTo(0, yLeft);
    ctx.lineTo(w, yRight);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Shoulder grass / dirt strip along the road edge
    ctx.strokeStyle = this.slopeDeg > 0 ? "#15803d" : "#ca8a04";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, yLeft + 2);
    ctx.lineTo(w, yRight + 2);
    ctx.stroke();

    // Road surface curb
    ctx.strokeStyle = surface.mu > 0.6 ? "#38bdf8" : (surface.mu > 0.25 ? "#0284c7" : "#e0f2fe");
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, yLeft);
    ctx.lineTo(w, yRight);
    ctx.stroke();

    // Guardrail posts along incline for steep slopes
    if (Math.abs(this.slopeDeg) >= 5) {
      ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = 2;
      for (let px = 20; px < w; px += 60) {
        const py = pivotY - (px - pivotX) * tanSlope;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px, py - 14);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, yLeft - 12);
      ctx.lineTo(w, yRight - 12);
      ctx.stroke();
    }

    // 3. TRANSFORM CONTEXT TO THE TILTED ROAD FRAME FOR MOTORCYCLE, STRIPES & VECTORS
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(-slopeRad);

    // In this local coordinate space:
    // Road surface is at Y = 0.
    // Wheels touch at Y = 0.
    // Road stripes are at Y = 16.

    // Surface special effects: wet water sheen or ice frost highlights
    if (this.currentSurfaceKey === "wet") {
      ctx.fillStyle = "rgba(186, 230, 253, 0.08)";
      ctx.fillRect(-w, 0, w * 2.5, 30);
    } else if (this.currentSurfaceKey === "ice") {
      ctx.fillStyle = "rgba(224, 242, 254, 0.15)";
      ctx.fillRect(-w, 0, w * 2.5, 30);
    }

    // Scrolling Road Centerline Stripes (supports rolling forward and reverse!)
    const stripeOffset = ((this.tripDistanceKm * 1000 * 20) % 50 + 50) % 50;
    ctx.strokeStyle = surface.stripeColor;
    ctx.lineWidth = 3;
    ctx.setLineDash([20, 20]);
    ctx.lineDashOffset = -stripeOffset;
    ctx.beginPath();
    ctx.moveTo(-w, 16);
    ctx.lineTo(w * 1.6, 16);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;

    // Render Road Speed Breakers (if active)
    if (this.bumpType !== "none") {
      const bumpH = this.bumpType === "severe" ? 14 : 9;
      const bumpW = 34;
      const spacingM = this.bumpSpacingM;
      const distM = ((this.tripDistanceKm * 1000) % spacingM + spacingM) % spacingM;
      for (let offset = -1; offset <= 2; offset++) {
        const bumpRoadX = (offset * spacingM) - distM;
        const bumpScreenX = bumpRoadX * 25;
        if (bumpScreenX >= -w * 1.2 && bumpScreenX <= w * 1.5) {
          ctx.save();
          ctx.fillStyle = "#eab308";
          ctx.strokeStyle = "#ca8a04";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(bumpScreenX - bumpW / 2, 0);
          ctx.quadraticCurveTo(bumpScreenX, -bumpH, bumpScreenX + bumpW / 2, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = "#000000";
          ctx.lineWidth = 2.5;
          for (let bx = -bumpW / 2 + 5; bx < bumpW / 2; bx += 8) {
            ctx.beginPath();
            ctx.moveTo(bumpScreenX + bx - 3, 0);
            ctx.lineTo(bumpScreenX + bx + 3, -bumpH * 0.75);
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    }

    // Render Forced Convection Airflow Streamlines rushing past cylinder
    if (Math.abs(this.speedKmh) > 5) {
      const t = performance.now() * 0.004;
      ctx.save();
      ctx.strokeStyle = "rgba(186, 230, 253, 0.35)";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) {
        const streamY = -55 + (i * 12) - 18;
        const speedMult = Math.abs(this.speedKmh) / 40.0;
        const streamX = ((w + 100 - (t * 120 * speedMult + i * 110)) % (w + 140)) - 70;
        ctx.beginPath();
        ctx.moveTo(streamX + 50, streamY);
        ctx.lineTo(streamX, streamY);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Render persistent rubber/ice skid marks on tarmac
    for (let i = this.skidMarks.length - 1; i >= 0; i--) {
      const mark = this.skidMarks[i];
      ctx.strokeStyle = mark.color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(mark.x, 0);
      ctx.lineTo(mark.x - mark.length, 0);
      ctx.stroke();

      // Skid marks scroll with the road motion
      mark.x -= this.velocityMs * 25 * 0.016;
      mark.alpha -= 0.002;
      if (mark.x < -w || mark.alpha <= 0) {
        this.skidMarks.splice(i, 1);
      }
    }

    // Update & render tire skid particles (smoke, water spray, brake sparks)
    for (let i = this.tireSkidParticles.length - 1; i >= 0; i--) {
      const p = this.tireSkidParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.size += p.isSpark ? 0.05 : 0.25;
      p.alpha -= 0.035;
      if (p.alpha <= 0) {
        this.tireSkidParticles.splice(i, 1);
        continue;
      }
      ctx.fillStyle = p.isSpark ? p.color : (p.color.replace(")", `, ${p.alpha})`));
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Skid marks if destroyed
    if (this.isDestroyed) {
      ctx.strokeStyle = "rgba(0, 0, 0, 0.85)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-100, 0);
      ctx.lineTo(-5, 0);
      ctx.stroke();

      // Smoke clouds over wreckage
      ctx.fillStyle = "rgba(100, 116, 139, 0.55)";
      ctx.beginPath();
      ctx.arc(0, -20, 28, 0, Math.PI * 2);
      ctx.arc(-25, -35, 38, 0, Math.PI * 2);
      ctx.arc(20, -30, 24, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw Honda CD 70 Bike (placed so wheel bottoms touch Y = 0)
    this.drawCD70Bike(ctx, 0, 0);

    // --- DRAW DYNAMIC VECTOR ARROWS OVER THE BIKE ---
    if (!this.isDestroyed) {
      const absSpeedMs = Math.abs(this.velocityMs);
      const absSpeedKmh = Math.abs(this.speedKmh);

      // 1. VELOCITY VECTOR (GREEN FORWARD OR PURPLE ROLLING REVERSE)
      if (this.velocityMs > 0.15) {
        const vLen = Math.min(130, (absSpeedKmh / 85) * 115);
        this.drawArrow(
          ctx,
          10, -112,
          10 + vLen, -112,
          "#10b981",
          `v = +${absSpeedKmh.toFixed(1)} km/h (${absSpeedMs.toFixed(1)} m/s)`
        );
      } else if (this.velocityMs < -0.15) {
        const vLen = Math.min(110, (absSpeedKmh / 35) * 90);
        this.drawArrow(
          ctx,
          10, -112,
          10 - vLen, -112,
          "#c084fc",
          `v = -${absSpeedKmh.toFixed(1)} km/h (Rolling Reverse ⏪)`
        );
      } else {
        // Stationary badge
        ctx.fillStyle = "#10b981";
        ctx.beginPath();
        ctx.arc(10, -112, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = "bold 9.5px monospace";
        ctx.fillText("v = 0.0 km/h (Stationary)", 20, -108);
      }

      // 2. ACCELERATION VECTOR (AMBER/GOLD if accelerating, RED if decelerating/braking)
      if (this.accelerationMs2 > 0.08) {
        const aLen = Math.min(95, this.accelerationMs2 * 25);
        this.drawArrow(
          ctx,
          10, -135,
          10 + aLen, -135,
          "#f59e0b",
          `a = +${this.accelerationMs2.toFixed(2)} m/s² (Thrust)`
        );
      } else if (this.accelerationMs2 < -0.08) {
        const aLen = Math.max(-95, this.accelerationMs2 * 25);
        this.drawArrow(
          ctx,
          10, -135,
          10 + aLen, -135,
          "#ef4444",
          `a = ${this.accelerationMs2.toFixed(2)} m/s² (Decel)`
        );
      } else {
        ctx.fillStyle = "#94a3b8";
        ctx.beginPath();
        ctx.arc(10, -135, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = "bold 9.5px monospace";
        const staticLabel = absSpeedMs < 0.05 ? "a = 0.00 m/s² (Static Hold)" : "a ≈ 0.00 m/s² (Equilibrium)";
        ctx.fillText(staticLabel, 20, -131);
      }

      // 3. GRAVITY SLOPE FORCE VECTOR (PURPLE)
      if (Math.abs(this.slopeDeg) >= 1) {
        const slopeForce = totalMass * 9.81 * Math.sin(slopeRad);
        // If uphill (slopeDeg > 0), gravity opposes motion (points downhill/left)
        // If downhill (slopeDeg < 0), gravity assists motion (points downhill/right)
        const gLen = -Math.sign(this.slopeDeg) * Math.min(70, (Math.abs(slopeForce) / 350) * 65);
        this.drawArrow(
          ctx,
          0, -35,
          gLen, -35,
          "#c084fc",
          `F_slope = ${slopeForce > 0 ? '-' : '+'}${Math.round(Math.abs(slopeForce))} N`
        );
      }

      // 4. AERODYNAMIC DRAG VECTOR (ORANGE)
      if (absSpeedMs > 3.0) {
        const dragForce = 0.5 * 1.225 * 0.36 * absSpeedMs * absSpeedMs;
        const dragLen = Math.min(50, (dragForce / 150) * 45);
        this.drawArrow(
          ctx,
          35, -75,
          35 - (this.velocityMs > 0 ? dragLen : -dragLen), -75,
          "#fb923c",
          `Drag: ${Math.round(dragForce)} N`
        );
      }

      // 5. SKID / TRACTION LOSS BANNER OVER THE MOTORCYCLE
      if (this.isSkidding) {
        ctx.save();
        ctx.font = "bold 11px system-ui";
        const skidText = this.skidType === "COMPRESSION_SKID" 
          ? "⚠️ REAR COMPRESSION LOCKUP SKID!" 
          : (this.skidType === "BURNOUT_SPIN" ? "💨 WHEEL TRACTION SPIN!" : "⚠️ BRAKE WHEEL LOCKUP SKID!");
        const tw = ctx.measureText(skidText).width;
        ctx.fillStyle = "rgba(220, 38, 38, 0.9)";
        ctx.beginPath();
        ctx.roundRect(10 - tw / 2 - 8, -165, tw + 16, 22, 6);
        ctx.fill();
        ctx.strokeStyle = "#fca5a5";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.fillText(skidText, 10 - tw / 2, -150);
        ctx.restore();
      }
    }

    // Explosion blast particles in local frame
    for (let p of this.explosionParticles) {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 35, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore(); // Exit rotated local road coordinate frame

  }

  drawCD70Bike(ctx, x, y) {
    ctx.save();

    // Dynamic suspension vertical travel & chassis pitch
    // Wheel bottom touches road at Y = 0 when suspensionZ = 0!
    const suspY = - this.suspensionZ * 100;
    ctx.translate(x, y + suspY);
    ctx.rotate(this.pitchRad);

    // If rider is sliding on road (crashed): rotate bike onto its side!
    if (this.isRiderSliding) {
      ctx.rotate(Math.PI / 4.5);
      ctx.translate(10, 14);
    }

    const wheelRadius = 18;
    const wheelCircumference = 1.82;
    const wheelRot = ((this.tripDistanceKm * 1000) / wheelCircumference) * Math.PI * 2;

    const isRearLocked = this.isRearLocked || (this.isSkidding && (this.skidType === "BRAKE_LOCKUP" || this.skidType === "COMPRESSION_SKID"));
    const isFrontLocked = this.isFrontLocked || (this.isSkidding && (this.skidType === "FRONT_WASHOUT" || (this.skidType === "BRAKE_LOCKUP" && this.frontBrakeForce > 120)));

    const draw17InchWheel = (wx, wy, isLocked) => {
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(isLocked ? 0 : wheelRot);

      // Black rubber tire
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, wheelRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Chrome rim
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, wheelRadius - 2, 0, Math.PI * 2);
      ctx.stroke();

      // Wire spokes
      ctx.strokeStyle = "rgba(203, 213, 225, 0.6)";
      ctx.lineWidth = 1;
      for (let s = 0; s < 8; s++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(s * Math.PI / 4) * (wheelRadius - 2), Math.sin(s * Math.PI / 4) * (wheelRadius - 2));
        ctx.stroke();
      }

      // Drum hub
      ctx.fillStyle = isLocked ? "#ef4444" : "#64748b";
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    // Wheel bottom touches road surface at Y = 0:
    // Since radius is 18, wheel center is at Y = -18!
    const wheelCenterY = -18;
    const rearWheelX = -35;
    const frontWheelX = 45;

    // 1. Wheels (Firmly on the road surface line)
    draw17InchWheel(rearWheelX, wheelCenterY, isRearLocked);
    draw17InchWheel(frontWheelX, wheelCenterY, isFrontLocked);

    // 2. Tubular Backbone Steel Frame
    ctx.strokeStyle = "#0284c7";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(rearWheelX, wheelCenterY);
    ctx.lineTo(-10, -35);
    ctx.lineTo(10, -45);
    ctx.lineTo(frontWheelX - 10, -65);
    ctx.lineTo(frontWheelX, wheelCenterY);
    ctx.stroke();

    // 3. Engine Block (72cc Horizontal cylinder)
    ctx.fillStyle = this.engineStress > 75 ? "#7f1d1d" : "#94a3b8";
    ctx.strokeStyle = this.engineStress > 75 ? "#ef4444" : "#475569";
    ctx.lineWidth = 1.5;
    ctx.fillRect(-12, -44, 26, 18);
    ctx.strokeRect(-12, -44, 26, 18);

    // 4. Chrome Exhaust Pipe
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(10, -34);
    ctx.quadraticCurveTo(-5, -18, rearWheelX - 15, -24);
    ctx.stroke();

    // Exhaust Smoke puffs
    if (!this.isDestroyed && this.isEngineOn && this.speedKmh > 1 && this.engineRpm > 1000) {
      ctx.fillStyle = this.engineStress > 70 ? "rgba(30, 41, 59, 0.7)" : "rgba(148, 163, 184, 0.4)";
      ctx.beginPath();
      ctx.arc(rearWheelX - 25 - Math.random() * 10, -24 + (Math.random() - 0.5) * 6, 4 + Math.random() * 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Classic Red CD 70 Fuel Tank
    ctx.fillStyle = "#dc2626";
    ctx.strokeStyle = "#b91c1c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-15, -50);
    ctx.lineTo(18, -58);
    ctx.lineTo(24, -52);
    ctx.lineTo(-10, -44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tank yellow/gold stripe
    ctx.strokeStyle = "#fef08a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-10, -48);
    ctx.lineTo(18, -54);
    ctx.stroke();

    // 6. Long Dual Seat
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.roundRect(-38, -54, 32, 9, 3);
    ctx.fill();

    // 7. Handlebars & Headlight
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(frontWheelX - 10, -65);
    ctx.lineTo(frontWheelX - 14, -80);
    ctx.stroke();

    // Headlight bulb and forward cone beam
    const isHeadlightLit = this.isEngineOn && !this.isDestroyed;
    if (isHeadlightLit) {
      // Lit bulb
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(frontWheelX - 2, -65, 5, 0, Math.PI * 2);
      ctx.fill();

      // Forward light projection cone onto road
      const beamGrad = ctx.createLinearGradient(frontWheelX, -65, frontWheelX + 110, -40);
      beamGrad.addColorStop(0, "rgba(254, 240, 138, 0.45)");
      beamGrad.addColorStop(0.6, "rgba(254, 240, 138, 0.12)");
      beamGrad.addColorStop(1, "rgba(254, 240, 138, 0)");
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(frontWheelX + 2, -65);
      ctx.lineTo(frontWheelX + 110, -78);
      ctx.lineTo(frontWheelX + 125, -18);
      ctx.closePath();
      ctx.fill();
    } else {
      // Dim unlit bulb
      ctx.fillStyle = "#64748b";
      ctx.beginPath();
      ctx.arc(frontWheelX - 2, -65, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 8. Commuter Rider Figure
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-24, -54);
    ctx.lineTo(-14, -82);
    ctx.lineTo(frontWheelX - 14, -78);
    ctx.stroke();

    // Helmet
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(-10, -90, 8, 0, Math.PI * 2);
    ctx.fill();

    // Rider Legs & Footpegs
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-24, -54);
    ctx.lineTo(-14, -36);
    ctx.lineTo(-2, -34);
    ctx.stroke();

    ctx.restore();
  }

    drawArrow(ctx, fromx, fromy, tox, toy, color, label) {
    const headlen = 7;
    const dx = tox - fromx;
    const dy = toy - fromy;
    const angle = Math.atan2(dy, dx);
    const len = Math.hypot(dx, dy);
    if (len < 2) return;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.5;

    ctx.beginPath();
    ctx.moveTo(fromx, fromy);
    ctx.lineTo(tox, toy);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(tox, toy);
    ctx.lineTo(tox - headlen * Math.cos(angle - Math.PI / 6), toy - headlen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(tox - headlen * Math.cos(angle + Math.PI / 6), toy - headlen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();

    if (label) {
      ctx.font = "bold 9.5px monospace";
      const textW = ctx.measureText(label).width;
      const lx = dx >= 0 ? tox + 6 : tox - textW - 6;
      const ly = toy - 3;

      ctx.fillStyle = "rgba(10, 15, 25, 0.82)";
      ctx.fillRect(lx - 3, ly - 9, textW + 6, 12);

      ctx.fillStyle = color;
      ctx.fillText(label, lx, ly);
    }
    ctx.restore();
  }
}

// Export / global instantiation
window.CD70Lab = CD70Lab;
