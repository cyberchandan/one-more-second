export class GameEngine {
  constructor({
    screenWidth,
    screenHeight,
    onGameOver,
    onScoreUpdate,
    onTimeBonus,
    onCrash,
  }) {
    this.width = screenWidth;
    this.height = screenHeight;
    this.onGameOver = onGameOver;
    this.onScoreUpdate = onScoreUpdate;
    this.onTimeBonus = onTimeBonus;
    this.onCrash = onCrash;

    // Lane horizontal centers (3 lanes)
    const trackPadding = 24;
    const trackWidth = this.width - trackPadding * 2;
    this.laneWidth = trackWidth / 3;
    this.laneCenters = [
      trackPadding + this.laneWidth * 0.5,
      trackPadding + this.laneWidth * 1.5,
      trackPadding + this.laneWidth * 2.5,
    ];

    // Player position
    this.playerLane = 1; // 0: Left, 1: Center, 2: Right
    this.playerY = this.height * 0.68;
    this.playerRadius = 24;

    // Reset initial state
    this.reset();
  }

  reset() {
    this.isRunning = false;
    this.isPaused = false;
    this.isGameOver = false;

    // Timers & scores
    this.timeRemaining = 15.0; // starts at 15s
    this.survivalTime = 0.0;
    this.score = 0;
    this.combo = 1;
    this.fragmentsCollected = 0;
    this.timeEarned = 0;

    // Difficulty & progression
    this.speed = 360; // pixels per sec
    this.spawnTimer = 0;
    this.spawnInterval = 1.15; // sec between spawns
    this.difficultyTier = 1;

    // Active entities on track
    this.obstacles = [];
    this.collectibles = [];

    // Powers state
    this.freezeRemaining = 0; // seconds remaining for freeze power
    this.isStealing = false;

    // History ring buffer for Rewind power (stores ~3.5 seconds at 60fps)
    this.history = [];
    this.maxHistoryFrames = 210;

    this.lastFrameTime = null;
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
    // Rewind approximately 3 seconds (~180 frames)
    if (this.history.length > 30) {
      const rewindIndex = Math.max(0, this.history.length - 180);
      const pastState = this.history[rewindIndex];
      if (pastState) {
        this.playerLane = pastState.playerLane;
        this.timeRemaining = Math.max(5, pastState.timeRemaining + 1.5); // give slight recovery buffer
        this.obstacles = JSON.parse(JSON.stringify(pastState.obstacles));
        this.collectibles = JSON.parse(JSON.stringify(pastState.collectibles));
        this.history = this.history.slice(0, rewindIndex);
        return true;
      }
    }
    return false;
  }

  // --- Main Engine Update (runs at 60 FPS) ---
  update() {
    if (!this.isRunning || this.isPaused || this.isGameOver) {
      return this.getState();
    }

    const now = Date.now();
    const dt = Math.min(0.08, (now - (this.lastFrameTime || now)) / 1000);
    this.lastFrameTime = now;

    // Check freeze status
    let effectiveDt = dt;
    if (this.freezeRemaining > 0) {
      this.freezeRemaining = Math.max(0, this.freezeRemaining - dt);
      effectiveDt = 0; // entities don't move during freeze
    }

    // 1. Update Game Timers
    if (effectiveDt > 0) {
      this.timeRemaining -= dt;
      this.survivalTime += dt;
      this.score += Math.floor(dt * 15 * this.combo);
    }

    // Check timer expiration
    if (this.timeRemaining <= 0) {
      this.timeRemaining = 0;
      this.endGame('time_out');
      return this.getState();
    }

    // 2. Difficulty Progression (Every 20 seconds)
    const currentTier = Math.floor(this.survivalTime / 20) + 1;
    if (currentTier !== this.difficultyTier) {
      this.difficultyTier = currentTier;
      this.speed = Math.min(780, 360 + (this.difficultyTier - 1) * 45);
      this.spawnInterval = Math.max(0.68, 1.15 - (this.difficultyTier - 1) * 0.07);
    }

    // 3. Move Entities Down Track
    if (effectiveDt > 0) {
      const distance = this.speed * effectiveDt;

      // Update Obstacles
      for (let i = this.obstacles.length - 1; i >= 0; i--) {
        const obs = this.obstacles[i];
        obs.y += distance;

        // Passed off screen
        if (obs.y > this.height + 50) {
          this.obstacles.splice(i, 1);
          this.score += 20; // bonus for dodging
        }
      }

      // Update Collectibles
      for (let i = this.collectibles.length - 1; i >= 0; i--) {
        const item = this.collectibles[i];
        item.y += distance;

        // Passed off screen
        if (item.y > this.height + 50) {
          this.collectibles.splice(i, 1);
          // Dropped combo if missed fragment
          if (item.type === 'fragment') {
            this.combo = Math.max(1, this.combo - 1);
          }
        }
      }

      // 4. Spawn Spawner Logic
      this.spawnTimer += effectiveDt;
      if (this.spawnTimer >= this.spawnInterval) {
        this.spawnTimer = 0;
        this.spawnWave();
      }
    }

    // 5. Collision Checks
    this.checkCollisions();

    // 6. Record State History for Rewind power
    this.recordHistory();

    if (this.onScoreUpdate) {
      this.onScoreUpdate(this.score, this.combo);
    }

    return this.getState();
  }

  spawnWave() {
    const laneChoices = [0, 1, 2];
    const rand = Math.random();

    // In higher tiers, occasionally spawn 2 obstacles (leaving 1 escape lane)
    let obstacleLanes = [];
    if (this.difficultyTier >= 3 && Math.random() < 0.35) {
      // 2 obstacle lanes
      const safeLane = Math.floor(Math.random() * 3);
      obstacleLanes = laneChoices.filter((l) => l !== safeLane);
    } else {
      // 1 obstacle lane
      obstacleLanes = [Math.floor(Math.random() * 3)];
    }

    // Create obstacles
    obstacleLanes.forEach((lane) => {
      this.obstacles.push({
        id: `obs_${Date.now()}_${Math.random()}`,
        lane,
        x: this.laneCenters[lane],
        y: -60,
        width: this.laneWidth * 0.72,
        height: 38,
        color: '#D946EF',
      });
    });

    // Spawn Collectibles in an open lane
    const openLanes = laneChoices.filter((l) => !obstacleLanes.includes(l));
    if (openLanes.length > 0 && Math.random() < 0.85) {
      const collectLane = openLanes[Math.floor(Math.random() * openLanes.length)];
      
      // Determine collectible type (Fragment +1s, Steal Orb +5s, or Coin)
      let type = 'fragment';
      const cRand = Math.random();
      if (cRand < 0.12) {
        type = 'steal_orb';
      } else if (cRand < 0.28) {
        type = 'coin';
      }

      this.collectibles.push({
        id: `col_${Date.now()}_${Math.random()}`,
        lane: collectLane,
        x: this.laneCenters[collectLane],
        y: -100, // spawn slightly higher than obstacle
        radius: 18,
        type,
      });
    }
  }

  checkCollisions() {
    const playerX = this.laneCenters[this.playerLane];
    const playerY = this.playerY;
    const playerR = this.playerRadius;

    // Check Obstacle Collisions
    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
      if (obs.lane === this.playerLane) {
        // Vertical distance check between orb and barrier
        const dy = Math.abs(obs.y - playerY);
        if (dy < (obs.height / 2 + playerR * 0.8)) {
          // Crash collision!
          if (this.onCrash) this.onCrash();
          this.endGame('collision');
          return;
        }
      }
    }

    // Check Collectible Pickups
    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const item = this.collectibles[i];
      if (item.lane === this.playerLane) {
        const dy = Math.abs(item.y - playerY);
        if (dy < (item.radius + playerR)) {
          // Collected item!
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
      this.score += 50;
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
      });
    }
  }

  getState() {
    return {
      playerLane: this.playerLane,
      playerX: this.laneCenters[this.playerLane],
      playerY: this.playerY,
      timeRemaining: this.timeRemaining,
      survivalTime: this.survivalTime,
      score: this.score,
      combo: this.combo,
      fragments: this.fragmentsCollected,
      difficultyTier: this.difficultyTier,
      speed: this.speed,
      freezeRemaining: this.freezeRemaining,
      isFrozen: this.freezeRemaining > 0,
      obstacles: this.obstacles,
      collectibles: this.collectibles,
      laneCenters: this.laneCenters,
      laneWidth: this.laneWidth,
    };
  }
}
