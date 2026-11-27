export class GameEngine {
  constructor({
    screenWidth,
    screenHeight,
    onGameOver,
    onScoreUpdate,
    onTimeBonus,
    onCoinCollected,
    onCrash,
  }) {
    this.width = screenWidth;
    this.height = screenHeight;
    this.onGameOver = onGameOver;
    this.onScoreUpdate = onScoreUpdate;
    this.onTimeBonus = onTimeBonus;
    this.onCoinCollected = onCoinCollected;
    this.onCrash = onCrash;

    // Track perspective bounds (matching track polygon in UI)
    this.yHorizon = this.height * 0.14;
    this.yBottom = this.height * 0.94;
    this.playerProgressY = 0.72; // Player sits at 72% down the track
    this.playerY = this.yHorizon + this.playerProgressY * (this.yBottom - this.yHorizon);

    // Player lane (0: Left, 1: Center, 2: Right)
    this.playerLane = 1;

    // Reset initial state
    this.reset();
  }

  // Calculate true 3D perspective (x, y, scale) for any lane & progressY (0 to 1)
  getPerspective(lane, progressY) {
    const t = Math.max(0, Math.min(1.2, progressY));
    const y = this.yHorizon + t * (this.yBottom - this.yHorizon);

    // Receding track bounds matching SVG track
    const leftEdge = this.width * (0.30 + t * (0.06 - 0.30));
    const rightEdge = this.width * (0.70 + t * (0.94 - 0.70));
    const trackWidth = rightEdge - leftEdge;
    const laneWidth = trackWidth / 3;

    // Center of lane (clamped safely)
    const clampedLane = Math.max(0, Math.min(2, lane));
    const x = leftEdge + laneWidth * (clampedLane + 0.5);

    // Scale from 0.42 at horizon to 1.0 at player (0.72) and 1.25 past player
    const scale = 0.42 + t * 0.72;

    return { x, y, scale, laneWidth };
  }

  getPlayerX() {
    return this.getPerspective(this.playerLane, this.playerProgressY).x;
  }

  reset() {
    this.isRunning = false;
    this.isPaused = false;
    this.isGameOver = false;

    // Timers & scores
    this.timeRemaining = 15.0; // starts with 15 seconds
    this.survivalTime = 0.0;
    this.score = 0;
    this.combo = 1;
    this.fragmentsCollected = 0;
    this.coinsCollected = 0;
    this.timeEarned = 0;

    // Progression & continuous wave spacing
    this.speed = 0.28; // comfortable arcade drop speed (28% of track per second)
    this.difficultyTier = 1;
    this.waveSpacing = 0.22; // distance in progressY between wave rows
    this.progressSinceLastWave = 0;
    this.waveCounter = 0;

    // Active entities
    this.obstacles = [];
    this.collectibles = [];

    // Powers
    this.freezeRemaining = 0;

    // History ring buffer for Rewind power
    this.history = [];
    this.maxHistoryFrames = 210;

    this.lastFrameTime = null;

    // Pre-populate waves exactly matching reference image
    this.prepopulateWaves();
  }

  // Pre-spawn 3 waves across the track at startup matching screenshot media_1795799339760_042ed5cb.png
  prepopulateWaves() {
    // Wave 1 (closest, at progressY: 0.54):
    // Left: Purple Block. Center: Green "+1s" Orb. Right: Purple Block.
    this.obstacles.push({
      id: 'init_obs_left',
      lane: 0,
      progressY: 0.54,
      type: 'purple_block',
    });
    this.collectibles.push({
      id: 'init_orb_center',
      lane: 1,
      progressY: 0.54,
      type: 'green_orb', // +1s
    });
    this.obstacles.push({
      id: 'init_obs_right',
      lane: 2,
      progressY: 0.54,
      type: 'purple_block',
    });

    // Wave 2 (mid distance, at progressY: 0.34):
    // Center: Blue Diamond Crystal. Right: Blue Diamond Crystal.
    this.collectibles.push({
      id: 'init_cryst_center',
      lane: 1,
      progressY: 0.34,
      type: 'blue_crystal',
    });
    this.collectibles.push({
      id: 'init_cryst_right',
      lane: 2,
      progressY: 0.34,
      type: 'blue_crystal',
    });

    // Wave 3 (upper track, at progressY: 0.14):
    // Left: Purple Block. Center: Green "+1s" Orb. Right: Coin.
    this.obstacles.push({
      id: 'init_obs_far_left',
      lane: 0,
      progressY: 0.14,
      type: 'purple_block',
    });
    this.collectibles.push({
      id: 'init_orb_far_center',
      lane: 1,
      progressY: 0.14,
      type: 'green_orb',
    });
    this.collectibles.push({
      id: 'init_coin_far_right',
      lane: 2,
      progressY: 0.14,
      type: 'coin',
    });

    this.progressSinceLastWave = 0.14;
  }

  // Spawn a wave row ensuring fair patterns and visible loot
  spawnWaveRow(progressY) {
    this.waveCounter += 1;
    const rowId = `w_${this.waveCounter}_${Date.now().toString(36)}`;

    // Pattern selection:
    // 65% chance: 1 Purple 3D Block in random lane, other 2 lanes have Green Orb and Blue Crystal
    // 35% chance: 2 Purple 3D Blocks with 1 open lane containing a Green Orb or Blue Crystal
    const isDoubleObstacle = Math.random() < 0.35 && this.waveCounter > 3;

    if (isDoubleObstacle) {
      // 1 safe lane
      const safeLane = Math.floor(Math.random() * 3);
      const blockedLanes = [0, 1, 2].filter((l) => l !== safeLane);

      blockedLanes.forEach((lane) => {
        this.obstacles.push({
          id: `obs_${rowId}_${lane}`,
          lane,
          progressY,
          type: 'purple_block',
        });
      });

      // Safe lane has Green "+1s" Orb
      this.collectibles.push({
        id: `orb_${rowId}_${safeLane}`,
        lane: safeLane,
        progressY,
        type: 'green_orb',
      });
    } else {
      // 1 obstacle lane
      const obstacleLane = Math.floor(Math.random() * 3);
      this.obstacles.push({
        id: `obs_${rowId}_${obstacleLane}`,
        lane: obstacleLane,
        progressY,
        type: 'purple_block',
      });

      // Other 2 lanes:
      const openLanes = [0, 1, 2].filter((l) => l !== obstacleLane);

      // Lane A: Green "+1s" Energy Orb
      this.collectibles.push({
        id: `orb_${rowId}_${openLanes[0]}`,
        lane: openLanes[0],
        progressY,
        type: 'green_orb',
      });

      // Lane B: Blue Diamond Crystal (or coin)
      const typeB = Math.random() < 0.65 ? 'blue_crystal' : 'coin';
      this.collectibles.push({
        id: `cryst_${rowId}_${openLanes[1]}`,
        lane: openLanes[1],
        progressY,
        type: typeB,
      });
    }
  }

  start() {
    this.isRunning = true;
    this.isPaused = false;
    this.isGameOver = false;
    this.lastFrameTime = Date.now();
  }

  pause() {
    this.isPaused = true;
  }

  resume() {
    this.isPaused = false;
    this.lastFrameTime = Date.now();
  }

  moveLeft() {
    if (this.playerLane > 0) {
      this.playerLane -= 1;
      return true;
    }
    return false;
  }

  moveRight() {
    if (this.playerLane < 2) {
      this.playerLane += 1;
      return true;
    }
    return false;
  }

  setLane(lane) {
    if (lane >= 0 && lane <= 2) {
      this.playerLane = lane;
    }
  }

  // --- Powers ---
  triggerFreeze() {
    this.freezeRemaining = 2.0; // 2 seconds freeze
  }

  triggerSteal() {
    const bonus = 5.0;
    this.timeRemaining += bonus;
    this.timeEarned += bonus;
    this.score += 50 * this.combo;
    if (this.onTimeBonus) this.onTimeBonus(bonus);
  }

  triggerRewind() {
    if (this.history.length > 20) {
      const rewindIndex = Math.max(0, this.history.length - 150);
      const pastState = this.history[rewindIndex];
      if (pastState) {
        this.playerLane = pastState.playerLane;
        this.timeRemaining = Math.max(5, pastState.timeRemaining + 1.5);
        this.obstacles = JSON.parse(JSON.stringify(pastState.obstacles));
        this.collectibles = JSON.parse(JSON.stringify(pastState.collectibles));
        this.history = this.history.slice(0, rewindIndex);
        return true;
      }
    }
    return false;
  }

  // --- Main Update Loop ---
  update() {
    if (!this.isRunning || this.isPaused || this.isGameOver) {
      return this.getState();
    }

    const now = Date.now();
    const dt = Math.min(0.08, (now - (this.lastFrameTime || now)) / 1000);
    this.lastFrameTime = now;

    // Check freeze
    let effectiveDt = dt;
    if (this.freezeRemaining > 0) {
      this.freezeRemaining = Math.max(0, this.freezeRemaining - dt);
      effectiveDt = 0;
    }

    // 1. Timers & Survival
    if (effectiveDt > 0) {
      this.timeRemaining -= dt;
      this.survivalTime += dt;
      this.score += Math.floor(dt * 15 * this.combo);
    }

    // Time expired
    if (this.timeRemaining <= 0) {
      this.timeRemaining = 0;
      this.endGame('time_out');
      return this.getState();
    }

    // 2. Progression & Speed curve (Every 20 seconds)
    const currentTier = Math.floor(this.survivalTime / 20) + 1;
    if (currentTier !== this.difficultyTier) {
      this.difficultyTier = currentTier;
      this.speed = Math.min(0.55, 0.28 + (this.difficultyTier - 1) * 0.03);
      this.waveSpacing = Math.max(0.18, 0.22 - (this.difficultyTier - 1) * 0.008);
    }

    // 3. Move Entities Down Track
    if (effectiveDt > 0) {
      const progressDelta = this.speed * effectiveDt;

      // Obstacles
      for (let i = this.obstacles.length - 1; i >= 0; i--) {
        const obs = this.obstacles[i];
        obs.progressY += progressDelta;

        if (obs.progressY > 1.05) {
          this.obstacles.splice(i, 1);
          this.score += 25; // bonus for dodging
        }
      }

      // Collectibles
      for (let i = this.collectibles.length - 1; i >= 0; i--) {
        const item = this.collectibles[i];
        item.progressY += progressDelta;

        if (item.progressY > 1.05) {
          this.collectibles.splice(i, 1);
          if (item.type === 'green_orb') {
            this.combo = Math.max(1, this.combo - 1);
          }
        }
      }

      // Continuous Wave Spawner: advance distance and spawn next row
      this.progressSinceLastWave += progressDelta;
      if (this.progressSinceLastWave >= this.waveSpacing) {
        this.progressSinceLastWave = 0;
        this.spawnWaveRow(0.02);
      }
    }

    // 4. Collision & Pickup Checks
    this.checkCollisions();

    // 5. Record history for Rewind
    this.recordHistory();

    return this.getState();
  }

  checkCollisions() {
    const playerProgress = this.playerProgressY;

    // Check Obstacles (Neon Purple 3D Barriers)
    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
      if (obs.lane === this.playerLane) {
        if (obs.progressY >= playerProgress - 0.05 && obs.progressY <= playerProgress + 0.06) {
          if (this.onCrash) this.onCrash();
          this.endGame('collision');
          return;
        }
      }
    }

    // Check Collectibles (Green Orbs, Blue Crystals & Coins)
    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const item = this.collectibles[i];
      if (item.lane === this.playerLane) {
        if (item.progressY >= playerProgress - 0.08 && item.progressY <= playerProgress + 0.08) {
          this.collectItem(item);
          this.collectibles.splice(i, 1);
        }
      }
    }
  }

  collectItem(item) {
    if (item.type === 'green_orb') {
      const bonus = 1.0;
      this.timeRemaining += bonus;
      this.timeEarned += bonus;
      this.fragmentsCollected += 1;
      this.combo = Math.min(8, this.combo + 1);
      this.score += 50 * this.combo;
      if (this.onTimeBonus) this.onTimeBonus(bonus);
    } else if (item.type === 'blue_crystal') {
      const bonus = 0.5;
      this.timeRemaining += bonus;
      this.timeEarned += bonus;
      this.fragmentsCollected += 1;
      this.score += 75 * this.combo;
      if (this.onTimeBonus) this.onTimeBonus(bonus);
    } else if (item.type === 'steal_orb') {
      const bonus = 5.0;
      this.timeRemaining += bonus;
      this.timeEarned += bonus;
      this.score += 150 * this.combo;
      if (this.onTimeBonus) this.onTimeBonus(bonus);
    } else if (item.type === 'coin') {
      this.coinsCollected += 1;
      this.score += 30;
      if (this.onCoinCollected) this.onCoinCollected();
    }

    if (this.onScoreUpdate) {
      this.onScoreUpdate(this.score, this.combo);
    }
  }

  recordHistory() {
    this.history.push({
      playerLane: this.playerLane,
      timeRemaining: this.timeRemaining,
      obstacles: this.obstacles.map((o) => ({ ...o })),
      collectibles: this.collectibles.map((c) => ({ ...c })),
    });

    if (this.history.length > this.maxHistoryFrames) {
      this.history.shift();
    }
  }

  endGame(reason) {
    this.isRunning = false;
    this.isGameOver = true;
    if (this.onGameOver) {
      this.onGameOver({
        reason,
        score: this.score,
        survivalTime: Math.floor(this.survivalTime),
        timeEarned: Math.floor(this.timeEarned),
        fragments: this.fragmentsCollected,
        coinsCollected: this.coinsCollected,
      });
    }
  }

  getState() {
    const playerPos = this.getPerspective(this.playerLane, this.playerProgressY);

    // Calculate perspective for all obstacles (Neon Purple 3D Blocks)
    const projectedObstacles = this.obstacles.map((obs) => {
      const p = this.getPerspective(obs.lane, obs.progressY);
      return {
        ...obs,
        x: p.x,
        y: p.y,
        scale: p.scale,
        width: Math.round(p.laneWidth * 0.88),
        height: Math.round(Math.max(22, 34 * p.scale)),
      };
    });

    // Calculate perspective for all collectibles
    const projectedCollectibles = this.collectibles.map((item) => {
      const p = this.getPerspective(item.lane, item.progressY);
      const isOrb = item.type === 'green_orb';
      return {
        ...item,
        x: p.x,
        y: p.y,
        scale: p.scale,
        baseSize: Math.round(Math.max(isOrb ? 30 : 26, (isOrb ? 46 : 40) * p.scale)),
      };
    });

    // Check if player is currently in danger (purple obstacle approaching in player's lane)
    const isApproachingDanger = this.obstacles.some(
      (obs) => obs.lane === this.playerLane && obs.progressY >= 0.38 && obs.progressY <= 0.68
    );

    return {
      playerLane: this.playerLane,
      playerX: playerPos.x,
      playerY: playerPos.y,
      timeRemaining: this.timeRemaining,
      survivalTime: this.survivalTime,
      score: this.score,
      combo: this.combo,
      fragments: this.fragmentsCollected,
      coins: this.coinsCollected,
      difficultyTier: this.difficultyTier,
      speed: this.speed,
      freezeRemaining: this.freezeRemaining,
      isFrozen: this.freezeRemaining > 0,
      isApproachingDanger,
      obstacles: projectedObstacles,
      collectibles: projectedCollectibles,
    };
  }
}
