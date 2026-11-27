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

    // Track perspective bounds
    this.yHorizon = this.height * 0.12;
    this.yBottom = this.height;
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
    
    // Track bounds at progress t
    const leftEdge = this.width * (0.30 + t * (0.06 - 0.30));
    const rightEdge = this.width * (0.70 + t * (0.94 - 0.70));
    const trackWidth = rightEdge - leftEdge;
    const laneWidth = trackWidth / 3;

    // Center of the requested lane
    const x = leftEdge + laneWidth * (lane + 0.5);
    const scale = 0.32 + t * 0.68;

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

    // Progression & speed (progress per second down track)
    this.speed = 0.38; // progresses 38% of track per second
    this.spawnTimer = 0;
    this.spawnInterval = 0.85; // seconds between wave spawns
    this.difficultyTier = 1;

    // Active entities
    this.obstacles = [];
    this.collectibles = [];

    // Powers
    this.freezeRemaining = 0;

    // History ring buffer for Rewind power
    this.history = [];
    this.maxHistoryFrames = 210;

    this.lastFrameTime = null;

    // Pre-populate track with initial coins & fragments so track is never empty
    this.prepopulateTrack();
  }

  prepopulateTrack() {
    // Initial friendly wave of +1s fragment and coins
    this.collectibles.push({
      id: 'init_frag_1',
      lane: 1,
      progressY: 0.32,
      type: 'fragment',
    });
    this.collectibles.push({
      id: 'init_coin_1',
      lane: 0,
      progressY: 0.46,
      type: 'coin',
    });
    this.collectibles.push({
      id: 'init_frag_2',
      lane: 2,
      progressY: 0.58,
      type: 'fragment',
    });
    this.collectibles.push({
      id: 'init_coin_2',
      lane: 1,
      progressY: 0.18,
      type: 'coin',
    });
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

    // 1. Timers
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

    // 2. Progression (Every 20 seconds)
    const currentTier = Math.floor(this.survivalTime / 20) + 1;
    if (currentTier !== this.difficultyTier) {
      this.difficultyTier = currentTier;
      this.speed = Math.min(0.75, 0.38 + (this.difficultyTier - 1) * 0.05);
      this.spawnInterval = Math.max(0.60, 0.85 - (this.difficultyTier - 1) * 0.04);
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
          this.score += 20; // bonus for dodging
        }
      }

      // Collectibles
      for (let i = this.collectibles.length - 1; i >= 0; i--) {
        const item = this.collectibles[i];
        item.progressY += progressDelta;

        if (item.progressY > 1.05) {
          this.collectibles.splice(i, 1);
          if (item.type === 'fragment') {
            this.combo = Math.max(1, this.combo - 1);
          }
        }
      }

      // 4. Wave Spawner
      this.spawnTimer += effectiveDt;
      if (this.spawnTimer >= this.spawnInterval) {
        this.spawnTimer = 0;
        this.spawnWave();
      }
    }

    // 5. Collision & Pickup Checks
    this.checkCollisions();

    // 6. Record history for Rewind
    this.recordHistory();

    return this.getState();
  }

  spawnWave() {
    const laneChoices = [0, 1, 2];

    // Determine obstacle lanes (1 obstacle, or 2 at higher tiers)
    let obstacleLanes = [];
    if (this.difficultyTier >= 3 && Math.random() < 0.35) {
      const safeLane = Math.floor(Math.random() * 3);
      obstacleLanes = laneChoices.filter((l) => l !== safeLane);
    } else if (Math.random() < 0.70) {
      obstacleLanes = [Math.floor(Math.random() * 3)];
    }

    // Spawn obstacles at horizon (progressY = 0)
    obstacleLanes.forEach((lane) => {
      this.obstacles.push({
        id: `obs_${Date.now()}_${Math.random()}`,
        lane,
        progressY: 0,
      });
    });

    // Spawn Collectibles in open lanes
    const openLanes = laneChoices.filter((l) => !obstacleLanes.includes(l));
    if (openLanes.length > 0) {
      const collectLane = openLanes[Math.floor(Math.random() * openLanes.length)];
      
      const rand = Math.random();
      let type = 'fragment';
      if (rand < 0.40) {
        type = 'coin'; // 40% chance gold coin
      } else if (rand < 0.50) {
        type = 'steal_orb'; // 10% chance steal orb
      } else {
        type = 'fragment'; // 50% chance +1s fragment
      }

      this.collectibles.push({
        id: `col_${Date.now()}_${Math.random()}`,
        lane: collectLane,
        progressY: -0.05,
        type,
      });

      // Bonus coin on secondary open lane
      const otherOpen = openLanes.filter((l) => l !== collectLane);
      if (otherOpen.length > 0 && Math.random() < 0.60) {
        this.collectibles.push({
          id: `coin_${Date.now()}_${Math.random()}`,
          lane: otherOpen[0],
          progressY: -0.08,
          type: 'coin',
        });
      }
    }
  }

  checkCollisions() {
    const playerProgress = this.playerProgressY;
    const hitThreshold = 0.05; // ~5% progress window

    // Check Obstacles
    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
      if (obs.lane === this.playerLane) {
        if (Math.abs(obs.progressY - playerProgress) < hitThreshold) {
          if (this.onCrash) this.onCrash();
          this.endGame('collision');
          return;
        }
      }
    }

    // Check Collectibles
    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const item = this.collectibles[i];
      if (item.lane === this.playerLane) {
        if (Math.abs(item.progressY - playerProgress) < hitThreshold) {
          this.collectItem(item);
          this.collectibles.splice(i, 1);
        }
      }
    }
  }

  collectItem(item) {
    if (item.type === 'fragment') {
      const bonus = 1.0;
      this.timeRemaining += bonus;
      this.timeEarned += bonus;
      this.fragmentsCollected += 1;
      this.combo = Math.min(8, this.combo + 1);
      this.score += 25 * this.combo;
      if (this.onTimeBonus) this.onTimeBonus(bonus);
    } else if (item.type === 'steal_orb') {
      const bonus = 5.0;
      this.timeRemaining += bonus;
      this.timeEarned += bonus;
      this.score += 100 * this.combo;
      if (this.onTimeBonus) this.onTimeBonus(bonus);
    } else if (item.type === 'coin') {
      this.coinsCollected += 1;
      this.score += 50;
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

    // Calculate perspective for all obstacles
    const projectedObstacles = this.obstacles.map((obs) => {
      const p = this.getPerspective(obs.lane, obs.progressY);
      return {
        ...obs,
        x: p.x,
        y: p.y,
        scale: p.scale,
        width: p.laneWidth * 0.78,
        height: 28 * p.scale,
      };
    });

    // Calculate perspective for all collectibles
    const projectedCollectibles = this.collectibles.map((item) => {
      const p = this.getPerspective(item.lane, item.progressY);
      return {
        ...item,
        x: p.x,
        y: p.y,
        scale: p.scale,
        radius: 18 * p.scale,
      };
    });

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
      obstacles: projectedObstacles,
      collectibles: projectedCollectibles,
    };
  }
}
