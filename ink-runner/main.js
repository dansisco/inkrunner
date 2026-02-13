/* global Phaser */

const WORLD_WIDTH = 5200;
const WORLD_HEIGHT = 1200;

const GROUND_Y = 920;
const PLATFORM_HALF_HEIGHT = 16;
const RUN_SPEED = 320;
const DASH_MULT = 1.5;
const DASH_SPEED = RUN_SPEED * DASH_MULT;
const PLAYER_TRACK_LOG_MS = 350;
const UPDRAFT_LIFT_PLAYER = 34;
const UPDRAFT_MAX_RISE_PLAYER = -760;
const UPDRAFT_LIFT_FLYER = 10;
const UPDRAFT_MAX_RISE_FLYER = -180;
const UPDRAFT_ANIM_SPEED = 1.8;
const ATTACK_BUFFER_MS = 100;
const ATTACK_ACTIVE_MS = 190;
const ATTACK_COOLDOWN_MS = 90;
const ATTACK_REACH_X = 48;
const ATTACK_REACH_Y = 8;
const ATTACK_LUNGE_X = 130;
const ATTACK_HITSTOP_MS = 60;
const CRACKED_PLATFORM_BREAK_MS = 500;
const CRACKED_PLATFORM_BREAK_FRAME_ONE_AT = 0.2;
const CRACKED_PLATFORM_BREAK_FRAME_TWO_AT = 0.55;
const GROUND_ENEMY_STYLE = 'trex';
const DARKNESS_ALPHA = 1;
const DARK_LEVEL_MIN = 6;
const SPOTLIGHT_SCALE = 1.21;
const LIGHTROOT_AURA_SCALE = 1.7;
const LEVEL_SEVEN_LIGHTROOTS = 5;
const BOSS_MAX_HP = 5;
const BOSS_PLAYER_ARMOR_MAX = 3;
const BOSS_HIT_INVULN_MS = 260;
const BOSS_ATTACK_INTERVAL_MIN = 600;
const BOSS_ATTACK_INTERVAL_MAX = 1050;
const BOSS_FIREBALL_SPEED_MIN = 340;
const BOSS_FIREBALL_SPEED_MAX = 450;
const BOSS_FIREBALL_ANGLE_MIN = -155;
const BOSS_FIREBALL_ANGLE_MAX = -122;
const BOSS_SHOCKWAVE_SPEED = 430;
const BACKGROUND_MUSIC_SRC_DEFAULT = "audio/Drift Away (Instrumental).mp4";
const BACKGROUND_MUSIC_SRC_BOSS_AND_CAVE = 'audio/Demons in the Machines.mp4';
const BACKGROUND_MUSIC_VOLUME = 0.45;
const BOSS_MUSIC_START_SECONDS = 15;
const BOSS_MUSIC_FADE_IN_MS = 1400;

const config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: 1280,
  height: 720,
  backgroundColor: '#000000',
  transparent: true,
  audio: {
    disableWebAudio: true,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 1200 },
      debug: false,
    },
  },
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: {
    preload,
    create,
    update,
  },
};

const game = new Phaser.Game(config);

let player;
let cursors;
let wasd;
let keyJump;
let keyDash;
let keyPunch;
let keyFirework;
let keyNextLevel;
let keyPrevLevel;
let keyLevelThree;
let keyLevelFour;
let keyLevelFive;
let keyLevelSix;
let keyLevelSeven;
let keyDarknessToggle;
let platforms;
let spikes;
let enemies;
let flyingEnemies;
let blocks;
let finishes;
let crackedPlatforms;
let lightroots;
let hudText;
let dashText;
let punchHitbox;
let slashEffect;
let levelBannerText;
let levelSkipText;
let levelThreeSkipText;
let levelFourSkipText;
let levelFiveSkipText;
let levelSixSkipText;
let levelSevenSkipText;
let prevLevelSkipText;
let updraftVisuals;
let updraftZones = [];
let darknessOverlay;
let spotlightBrush;
let boss;
let bossLegHitbox;
let bossBodyHitbox;
let bossExitHole;
let bossProjectiles;
let bossShockwaves;
let bossHealth = BOSS_MAX_HP;
let bossNextAttackAt = 0;
let bossAttackPatternIndex = 0;
let bossDamageInvulnUntil = 0;
let bossHealthMeterBack;
let bossHealthMeterFill;
let playerHealthMeterBack;
let playerHealthMeterFill;
let bossArena = null;
let playerArmor = 1;
let isBossDefeated = false;
let isBossExitTriggered = false;

let lastFacing = 1;
let isDashing = false;
let dashReadyAt = 0;
let dashEndAt = 0;
let isInvulnerable = false;
let respawnPoint = { x: 160, y: GROUND_Y - 120 };
let attackUntil = 0;
let deathZone;
let currentLevel = 1;
let isLevelTransitioning = false;
let nextPlayerTrackLogAt = 0;
let queuedAttackUntil = 0;
let attackCooldownUntil = 0;
let isAttacking = false;
let hasAttackConnected = false;
let isHitstopping = false;
let isGameComplete = false;
let isDarknessEnabled = true;
let activatedLightroots = 0;
let backgroundMusic;
let hasBackgroundMusicStarted = false;
let currentBackgroundMusicSrc = '';
let backgroundMusicFadeAnimationId = 0;

function preload() {
  createTextures(this);
}

function create() {
  const { width, height } = this.scale;

  this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  updatePaperBackground(0, 0);

  platforms = this.physics.add.staticGroup();
  spikes = this.physics.add.staticGroup();
  blocks = this.physics.add.staticGroup();
  enemies = this.physics.add.group({ collideWorldBounds: true });
  flyingEnemies = this.physics.add.group({ collideWorldBounds: true, allowGravity: false });
  finishes = this.physics.add.staticGroup();
  crackedPlatforms = this.physics.add.staticGroup();
  lightroots = this.physics.add.staticGroup();
  updraftVisuals = this.add.group();

  player = this.physics.add.sprite(respawnPoint.x, respawnPoint.y, 'player_idle');
  player.setScale(1.2);
  player.setCollideWorldBounds(true);
  player.setDragX(900);
  player.setMaxVelocity(RUN_SPEED, 900);
  player.body.setSize(34, 91).setOffset(22, -2);

  this.physics.add.collider(player, platforms);
  this.physics.add.collider(player, blocks);
  this.physics.add.collider(player, crackedPlatforms, handleCrackedPlatformContact, null, this);
  this.physics.add.collider(enemies, platforms);
  this.physics.add.collider(enemies, blocks);
  this.physics.add.collider(enemies, crackedPlatforms);
  this.physics.add.overlap(player, spikes, () => handlePlayerHit(this));
  this.physics.add.overlap(player, enemies, (p, e) => {
    if (punchHitbox.active) {
      e.disableBody(true, true);
    } else {
      handlePlayerHit(this);
    }
  });
  this.physics.add.overlap(player, flyingEnemies, (p, e) => {
    if (punchHitbox.active) {
      e.disableBody(true, true);
    } else {
      handlePlayerHit(this);
    }
  });

  punchHitbox = this.physics.add.sprite(-1000, -1000, 'punch');
  punchHitbox.setActive(false);
  punchHitbox.setVisible(false);
  punchHitbox.setAlpha(0);
  punchHitbox.body.allowGravity = false;
  punchHitbox.body.setSize(54, 38);

  slashEffect = this.add.sprite(-1000, -1000, 'slash');
  slashEffect.setVisible(false);
  slashEffect.setAlpha(0);

  this.physics.add.overlap(punchHitbox, enemies, (hit, enemy) => {
    if (!punchHitbox.active || !enemy.active) return;
    enemy.disableBody(true, true);
    handleAttackConnect(this);
  });
  this.physics.add.overlap(punchHitbox, flyingEnemies, (hit, enemy) => {
    if (!punchHitbox.active || !enemy.active) return;
    enemy.disableBody(true, true);
    handleAttackConnect(this);
  });
  this.physics.add.overlap(player, lightroots, (_, lightroot) => {
    activateLightroot(this, lightroot);
  });
  this.physics.add.overlap(player, finishes, () => reachFinish(this));

  deathZone = this.add.zone(WORLD_WIDTH / 2, WORLD_HEIGHT - 10, WORLD_WIDTH, 40);
  this.physics.add.existing(deathZone, true);
  this.physics.add.overlap(player, deathZone, () => handlePlayerHit(this));

  cursors = this.input.keyboard.createCursorKeys();
  wasd = this.input.keyboard.addKeys('W,A,S,D');
  keyJump = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  keyDash = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
  keyPunch = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F);
  keyFirework = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.P);
  keyNextLevel = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Z);
  keyPrevLevel = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.M);
  keyLevelThree = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.X);
  keyLevelFour = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.C);
  keyLevelFive = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.V);
  keyLevelSix = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.B);
  keyLevelSeven = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.N);
  keyDarknessToggle = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.K);

  this.cameras.main.startFollow(player, true, 0.1, 0.1);

  hudText = this.add.text(24, 20, '', {
    fontFamily: 'Patrick Hand',
    fontSize: '22px',
    color: '#1c1b19',
  }).setScrollFactor(0).setDepth(70);

  dashText = this.add.text(24, 50, '', {
    fontFamily: 'Patrick Hand',
    fontSize: '20px',
    color: '#1c1b19',
  }).setScrollFactor(0).setDepth(70);

  levelSkipText = this.add.text(this.scale.width - 250, 20, 'Skip to Level 2 (Z)', {
    fontFamily: 'Patrick Hand',
    fontSize: '20px',
    color: '#1c1b19',
    backgroundColor: '#f6f2e8',
    padding: { x: 10, y: 4 },
  })
    .setScrollFactor(0)
    .setDepth(20)
    .setInteractive({ useHandCursor: true });
  levelSkipText.on('pointerdown', () => {
    if (currentLevel === 1 && !isLevelTransitioning) {
      loadLevel(this, 2, true);
    }
  });

  levelThreeSkipText = this.add.text(this.scale.width - 250, 50, 'Skip to Level 3 (X)', {
    fontFamily: 'Patrick Hand',
    fontSize: '20px',
    color: '#1c1b19',
    backgroundColor: '#f6f2e8',
    padding: { x: 10, y: 4 },
  })
    .setScrollFactor(0)
    .setDepth(20)
    .setInteractive({ useHandCursor: true });
  levelThreeSkipText.on('pointerdown', () => {
    if (currentLevel < 3 && !isLevelTransitioning) {
      loadLevel(this, 3, true);
    }
  });

  levelFourSkipText = this.add.text(this.scale.width - 250, 80, 'Skip to Level 4 (C)', {
    fontFamily: 'Patrick Hand',
    fontSize: '20px',
    color: '#1c1b19',
    backgroundColor: '#f6f2e8',
    padding: { x: 10, y: 4 },
  })
    .setScrollFactor(0)
    .setDepth(20)
    .setInteractive({ useHandCursor: true });
  levelFourSkipText.on('pointerdown', () => {
    if (currentLevel < 4 && !isLevelTransitioning) {
      loadLevel(this, 4, true);
    }
  });

  levelFiveSkipText = this.add.text(this.scale.width - 250, 110, 'Skip to Boss (V)', {
    fontFamily: 'Patrick Hand',
    fontSize: '20px',
    color: '#1c1b19',
    backgroundColor: '#f6f2e8',
    padding: { x: 10, y: 4 },
  })
    .setScrollFactor(0)
    .setDepth(20)
    .setInteractive({ useHandCursor: true });
  levelFiveSkipText.on('pointerdown', () => {
    if (currentLevel < 5 && !isLevelTransitioning) {
      loadLevel(this, 5, true);
    }
  });

  levelSixSkipText = this.add.text(this.scale.width - 250, 140, 'Skip to Level 6 (B)', {
    fontFamily: 'Patrick Hand',
    fontSize: '20px',
    color: '#1c1b19',
    backgroundColor: '#f6f2e8',
    padding: { x: 10, y: 4 },
  })
    .setScrollFactor(0)
    .setDepth(20)
    .setInteractive({ useHandCursor: true });
  levelSixSkipText.on('pointerdown', () => {
    if (currentLevel < 6 && !isLevelTransitioning) {
      loadLevel(this, 6, true);
    }
  });

  levelSevenSkipText = this.add.text(this.scale.width - 250, 170, 'Skip to Level 7 (N)', {
    fontFamily: 'Patrick Hand',
    fontSize: '20px',
    color: '#1c1b19',
    backgroundColor: '#f6f2e8',
    padding: { x: 10, y: 4 },
  })
    .setScrollFactor(0)
    .setDepth(20)
    .setInteractive({ useHandCursor: true });
  levelSevenSkipText.on('pointerdown', () => {
    if (currentLevel < 7 && !isLevelTransitioning) {
      loadLevel(this, 7, true);
    }
  });

  prevLevelSkipText = this.add.text(this.scale.width - 250, 200, 'Back one level (M)', {
    fontFamily: 'Patrick Hand',
    fontSize: '20px',
    color: '#1c1b19',
    backgroundColor: '#f6f2e8',
    padding: { x: 10, y: 4 },
  })
    .setScrollFactor(0)
    .setDepth(20)
    .setInteractive({ useHandCursor: true });
  prevLevelSkipText.on('pointerdown', () => {
    if (currentLevel > 1 && !isLevelTransitioning) {
      loadLevel(this, currentLevel - 1, true);
    }
  });

  darknessOverlay = this.add.renderTexture(0, 0, width, height)
    .setOrigin(0, 0)
    .setScrollFactor(0)
    .setDepth(60)
    .setVisible(false);
  spotlightBrush = this.add.image(-1000, -1000, 'spotlight').setVisible(false).setScrollFactor(0);

  bossProjectiles = this.physics.add.group({ collideWorldBounds: false });
  bossShockwaves = this.physics.add.group({ allowGravity: false, collideWorldBounds: false });

  this.scale.on('resize', (gameSize) => {
    if (levelSkipText) {
      levelSkipText.setX(gameSize.width - 250);
    }
    if (levelThreeSkipText) {
      levelThreeSkipText.setX(gameSize.width - 250);
    }
    if (levelFourSkipText) {
      levelFourSkipText.setX(gameSize.width - 250);
    }
    if (levelFiveSkipText) {
      levelFiveSkipText.setX(gameSize.width - 250);
    }
    if (levelSixSkipText) {
      levelSixSkipText.setX(gameSize.width - 250);
    }
    if (levelSevenSkipText) {
      levelSevenSkipText.setX(gameSize.width - 250);
    }
    if (prevLevelSkipText) {
      prevLevelSkipText.setX(gameSize.width - 250);
    }
    if (darknessOverlay) {
      darknessOverlay.resize(gameSize.width, gameSize.height);
    }
    if (bossHealthMeterBack) {
      bossHealthMeterBack.setPosition(gameSize.width - 232, 20);
    }
    if (bossHealthMeterFill) {
      bossHealthMeterFill.setPosition(gameSize.width - 228, 24);
    }
    if (playerHealthMeterBack) {
      playerHealthMeterBack.setPosition(20, 20);
    }
    if (playerHealthMeterFill) {
      playerHealthMeterFill.setPosition(24, 24);
    }
  });

  loadLevel(this, 1, true);
  updateHud();
  initBackgroundMusic(this);
}

function initBackgroundMusic(scene) {
  if (backgroundMusic) return;

  backgroundMusic = new Audio();
  backgroundMusic.loop = false;
  backgroundMusic.preload = 'auto';
  backgroundMusic.volume = BACKGROUND_MUSIC_VOLUME;
  backgroundMusic.setAttribute('playsinline', '');
  backgroundMusic.addEventListener('ended', () => {
    if (!hasBackgroundMusicStarted || !backgroundMusic) return;
    seekBackgroundMusicToTrackStart(currentBackgroundMusicSrc);
    const loopPlayPromise = backgroundMusic.play();
    if (loopPlayPromise && typeof loopPlayPromise.catch === 'function') {
      loopPlayPromise.catch(() => {
        // Will retry on next user interaction.
      });
    }
  });
  syncBackgroundMusicForLevel(currentLevel);

  const tryStartMusic = () => {
    if (!backgroundMusic || hasBackgroundMusicStarted) return;
    if (scene && scene.sound && scene.sound.context && scene.sound.context.state === 'suspended') {
      const resumePromise = scene.sound.context.resume();
      if (resumePromise && typeof resumePromise.catch === 'function') {
        resumePromise.catch(() => {
          // Some browsers may still require a different user gesture.
        });
      }
    }
    const shouldFadeIn = shouldFadeInBackgroundMusic(currentBackgroundMusicSrc);
    seekBackgroundMusicToTrackStart(currentBackgroundMusicSrc);
    backgroundMusic.volume = shouldFadeIn ? 0 : BACKGROUND_MUSIC_VOLUME;
    const playPromise = backgroundMusic.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise.then(() => {
        hasBackgroundMusicStarted = true;
        if (shouldFadeIn) {
          startBackgroundMusicFadeIn(BOSS_MUSIC_FADE_IN_MS);
        }
        removeMusicStartListeners();
      }).catch(() => {
        // Browser blocked autoplay; wait for user interaction listeners.
      });
      return;
    }

    hasBackgroundMusicStarted = true;
    if (shouldFadeIn) {
      startBackgroundMusicFadeIn(BOSS_MUSIC_FADE_IN_MS);
    }
    removeMusicStartListeners();
  };

  const removeMusicStartListeners = () => {
    window.removeEventListener('pointerdown', tryStartMusic);
    window.removeEventListener('keydown', tryStartMusic);
    window.removeEventListener('click', tryStartMusic);
    window.removeEventListener('touchstart', tryStartMusic);
    window.removeEventListener('mousedown', tryStartMusic);
  };

  window.addEventListener('pointerdown', tryStartMusic);
  window.addEventListener('keydown', tryStartMusic);
  window.addEventListener('click', tryStartMusic);
  window.addEventListener('touchstart', tryStartMusic);
  window.addEventListener('mousedown', tryStartMusic);
  tryStartMusic();
}

function getBackgroundMusicSrcForLevel(levelNumber) {
  return levelNumber >= 5 ? BACKGROUND_MUSIC_SRC_BOSS_AND_CAVE : BACKGROUND_MUSIC_SRC_DEFAULT;
}

function getBackgroundMusicStartSeconds(trackSrc) {
  return trackSrc === BACKGROUND_MUSIC_SRC_BOSS_AND_CAVE ? BOSS_MUSIC_START_SECONDS : 0;
}

function shouldFadeInBackgroundMusic(trackSrc) {
  return trackSrc === BACKGROUND_MUSIC_SRC_BOSS_AND_CAVE;
}

function stopBackgroundMusicFade() {
  if (!backgroundMusicFadeAnimationId) return;
  cancelAnimationFrame(backgroundMusicFadeAnimationId);
  backgroundMusicFadeAnimationId = 0;
}

function startBackgroundMusicFadeIn(durationMs) {
  if (!backgroundMusic) return;
  stopBackgroundMusicFade();
  if (!durationMs || durationMs <= 0) {
    backgroundMusic.volume = BACKGROUND_MUSIC_VOLUME;
    return;
  }

  const startTime = performance.now();
  backgroundMusic.volume = 0;
  const tick = (now) => {
    if (!backgroundMusic) {
      backgroundMusicFadeAnimationId = 0;
      return;
    }
    const progress = Math.min(1, (now - startTime) / durationMs);
    backgroundMusic.volume = BACKGROUND_MUSIC_VOLUME * progress;
    if (progress >= 1) {
      backgroundMusicFadeAnimationId = 0;
      return;
    }
    backgroundMusicFadeAnimationId = requestAnimationFrame(tick);
  };
  backgroundMusicFadeAnimationId = requestAnimationFrame(tick);
}

function seekBackgroundMusicToTrackStart(trackSrc) {
  if (!backgroundMusic) return;
  const desiredStart = getBackgroundMusicStartSeconds(trackSrc);
  const applySeek = () => {
    if (!backgroundMusic) return;
    const duration = backgroundMusic.duration;
    const maxStart = Number.isFinite(duration) && duration > 0
      ? Math.max(0, duration - 0.05)
      : desiredStart;
    const target = Math.min(desiredStart, maxStart);
    if (Math.abs(backgroundMusic.currentTime - target) < 0.04) return;
    try {
      backgroundMusic.currentTime = target;
    } catch {
      // Some browsers may reject seeks before enough media is buffered.
    }
  };

  applySeek();
  if (backgroundMusic.readyState < 1) {
    backgroundMusic.addEventListener('loadedmetadata', applySeek, { once: true });
  }
}

function syncBackgroundMusicForLevel(levelNumber) {
  const nextSrc = getBackgroundMusicSrcForLevel(levelNumber);
  const sameTrackSelected = currentBackgroundMusicSrc === nextSrc;
  currentBackgroundMusicSrc = nextSrc;

  if (!backgroundMusic) return;
  const hasAssignedSource = Boolean(backgroundMusic.getAttribute('src'));
  if (sameTrackSelected && hasAssignedSource) return;

  stopBackgroundMusicFade();
  backgroundMusic.src = buildAssetUrl(nextSrc);
  backgroundMusic.load();
  seekBackgroundMusicToTrackStart(nextSrc);

  if (!hasBackgroundMusicStarted) return;
  const shouldFadeIn = shouldFadeInBackgroundMusic(nextSrc);
  backgroundMusic.volume = shouldFadeIn ? 0 : BACKGROUND_MUSIC_VOLUME;
  const playPromise = backgroundMusic.play();
  if (playPromise && typeof playPromise.catch === 'function') {
    playPromise.then(() => {
      if (shouldFadeIn) {
        startBackgroundMusicFadeIn(BOSS_MUSIC_FADE_IN_MS);
      }
    }).catch(() => {
      // If playback fails unexpectedly, next user interaction will retry.
    });
  } else if (shouldFadeIn) {
    startBackgroundMusicFadeIn(BOSS_MUSIC_FADE_IN_MS);
  }
}

function buildAssetUrl(path) {
  if (!path) return '';
  const parts = path.split('/').map((part) => encodeURIComponent(part));
  return parts.join('/');
}

function update(time) {
  const scene = this;
  const cam = scene.cameras.main;
  updatePaperBackground(cam.scrollX, cam.scrollY);

  handleMovement(scene, time);
  updateAttackState(scene, time);
  updateEnemies(time);
  updateFlyingEnemies(time);
  updateCrackedPlatforms(time);
  updatePlayerAnimation(time);
  updateDashUI(time);
  animateUpdraftVisuals(time);
  applyUpdraftForces();
  updateBossEncounter(scene, time);
  updateDarknessOverlay(scene);
  logPlayerTracker(time);

  if (Phaser.Input.Keyboard.JustDown(keyNextLevel) && currentLevel === 1 && !isLevelTransitioning) {
    loadLevel(scene, 2, true);
  }
  if (Phaser.Input.Keyboard.JustDown(keyPrevLevel) && currentLevel > 1 && !isLevelTransitioning) {
    loadLevel(scene, currentLevel - 1, true);
  }
  if (Phaser.Input.Keyboard.JustDown(keyLevelThree) && currentLevel < 3 && !isLevelTransitioning) {
    loadLevel(scene, 3, true);
  }
  if (Phaser.Input.Keyboard.JustDown(keyLevelFour) && currentLevel < 4 && !isLevelTransitioning) {
    loadLevel(scene, 4, true);
  }
  if (Phaser.Input.Keyboard.JustDown(keyLevelFive) && currentLevel < 5 && !isLevelTransitioning) {
    loadLevel(scene, 5, true);
  }
  if (Phaser.Input.Keyboard.JustDown(keyLevelSix) && currentLevel < 6 && !isLevelTransitioning) {
    loadLevel(scene, 6, true);
  }
  if (Phaser.Input.Keyboard.JustDown(keyLevelSeven) && currentLevel < 7 && !isLevelTransitioning) {
    loadLevel(scene, 7, true);
  }
  if (Phaser.Input.Keyboard.JustDown(keyDarknessToggle)) {
    isDarknessEnabled = !isDarknessEnabled;
    console.log(`[dev] darkness ${isDarknessEnabled ? 'enabled' : 'disabled'}`);
  }

  if (Phaser.Input.Keyboard.JustDown(keyFirework)) {
    spawnFireworks(scene);
  }
}

function createTextures(scene) {
  const grid = scene.add.graphics();
  grid.fillStyle(0xf6f2e8, 1);
  grid.fillRect(0, 0, 64, 64);
  grid.lineStyle(1, 0xb8c6e6, 1);
  for (let i = 8; i < 64; i += 8) {
    grid.beginPath();
    grid.moveTo(i, 0);
    grid.lineTo(i, 64);
    grid.strokePath();
    grid.beginPath();
    grid.moveTo(0, i);
    grid.lineTo(64, i);
    grid.strokePath();
  }
  grid.generateTexture('grid', 64, 64);
  grid.destroy();

  const platform = scene.add.graphics();
  const platW = 200;
  const platH = 32;

  // Ink-pen style platform: no fill, only sketchy strokes.
  platform.lineStyle(3, 0x1c1b19, 1);
  drawWobblySegment(platform, 0, 3, platW, 3, 12, 2.2, true);
  drawWobblySegment(platform, 0, platH - 3, platW, platH - 3, 12, 2.2, true);
  drawWobblySegment(platform, 1, 3, 1, platH - 3, 5, 1.4, false);
  drawWobblySegment(platform, platW - 1, 3, platW - 1, platH - 3, 5, 1.4, false);

  platform.lineStyle(2, 0x1c1b19, 0.65);
  drawWobblySegment(platform, 0, 6, platW, 6, 11, 1.8, true);
  drawWobblySegment(platform, 0, platH - 6, platW, platH - 6, 11, 1.8, true);
  platform.generateTexture('platform', 200, 32);
  platform.destroy();

  const spike = scene.add.graphics();
  spike.lineStyle(3, 0x1c1b19, 1);
  // Ink-pen spike: hand-drawn triangular outline with double-pass lines.
  drawWobblySegment(spike, 0, 30, 24, 2, 5, 1.2, false);
  drawWobblySegment(spike, 24, 2, 48, 30, 5, 1.2, false);
  drawWobblySegment(spike, 0, 30, 48, 30, 7, 1.0, true);
  spike.lineStyle(2, 0x1c1b19, 0.6);
  drawWobblySegment(spike, 3, 29, 24, 5, 5, 1.0, false);
  drawWobblySegment(spike, 24, 5, 45, 29, 5, 1.0, false);
  drawWobblySegment(spike, 5, 27, 43, 27, 6, 0.8, true);
  spike.generateTexture('spike', 48, 32);
  spike.destroy();

  const rock = scene.add.graphics();
  rock.lineStyle(3, 0x1c1b19, 1);
  const rockPoints = [
    { x: 8, y: 64 },
    { x: 12, y: 20 },
    { x: 34, y: 8 },
    { x: 60, y: 14 },
    { x: 84, y: 10 },
    { x: 92, y: 30 },
    { x: 88, y: 64 },
  ];
  for (let i = 0; i < rockPoints.length; i += 1) {
    const next = (i + 1) % rockPoints.length;
    drawWobblySegment(
      rock,
      rockPoints[i].x,
      rockPoints[i].y,
      rockPoints[next].x,
      rockPoints[next].y,
      4,
      1.2,
      false
    );
  }
  rock.lineStyle(2, 0x1c1b19, 0.6);
  drawWobblySegment(rock, 26, 24, 40, 40, 4, 0.8, false);
  drawWobblySegment(rock, 62, 22, 54, 44, 4, 0.8, false);
  drawWobblySegment(rock, 34, 52, 70, 52, 4, 0.8, true);
  rock.generateTexture('rock', 96, 68);
  rock.destroy();

  const cracked = scene.add.graphics();
  const crackedW = 200;
  const crackedH = 32;
  cracked.lineStyle(3, 0x1c1b19, 1);
  drawWobblySegment(cracked, 0, 3, crackedW, 3, 12, 2.2, true);
  drawWobblySegment(cracked, 0, crackedH - 3, crackedW, crackedH - 3, 12, 2.2, true);
  drawWobblySegment(cracked, 1, 3, 1, crackedH - 3, 5, 1.4, false);
  drawWobblySegment(cracked, crackedW - 1, 3, crackedW - 1, crackedH - 3, 5, 1.4, false);
  cracked.lineStyle(2, 0x1c1b19, 0.75);
  drawWobblySegment(cracked, 44, 6, 66, 22, 4, 1.2, false);
  drawWobblySegment(cracked, 66, 22, 58, 28, 3, 1.0, true);
  drawWobblySegment(cracked, 94, 6, 108, 18, 3, 1.0, false);
  drawWobblySegment(cracked, 108, 18, 122, 10, 3, 1.0, true);
  drawWobblySegment(cracked, 140, 8, 126, 22, 4, 1.2, false);
  drawWobblySegment(cracked, 126, 22, 148, 28, 4, 1.2, true);
  cracked.generateTexture('cracked_platform', crackedW, crackedH);
  cracked.destroy();

  // Break frame 1: initial center split, tips start to point upward.
  const crackedBreak1 = scene.add.graphics();
  crackedBreak1.lineStyle(3, 0x1c1b19, 1);
  drawWobblySegment(crackedBreak1, 0, 3, 88, 7, 6, 2.0, true);
  drawWobblySegment(crackedBreak1, 0, crackedH - 3, 84, crackedH - 2, 6, 2.0, true);
  drawWobblySegment(crackedBreak1, 1, 3, 1, crackedH - 3, 4, 1.3, false);
  drawWobblySegment(crackedBreak1, 84, crackedH - 2, 98, 9, 4, 1.4, false);
  drawWobblySegment(crackedBreak1, 102, 9, 116, crackedH - 2, 4, 1.4, false);
  drawWobblySegment(crackedBreak1, 116, crackedH - 2, crackedW, crackedH - 3, 6, 2.0, true);
  drawWobblySegment(crackedBreak1, 112, 7, crackedW, 3, 6, 2.0, true);
  drawWobblySegment(crackedBreak1, crackedW - 1, 3, crackedW - 1, crackedH - 3, 4, 1.3, false);
  crackedBreak1.lineStyle(2, 0xd8483e, 0.85);
  drawWobblySegment(crackedBreak1, 98, 9, 100, 23, 3, 0.8, false);
  drawWobblySegment(crackedBreak1, 102, 9, 100, 23, 3, 0.8, false);
  crackedBreak1.generateTexture('cracked_platform_break_1', crackedW, crackedH);
  crackedBreak1.destroy();

  // Break frame 2: dramatic V snap, center opens wider.
  const crackedBreak2 = scene.add.graphics();
  crackedBreak2.lineStyle(3, 0x1c1b19, 1);
  drawWobblySegment(crackedBreak2, 0, 2, 82, 10, 6, 2.2, true);
  drawWobblySegment(crackedBreak2, 0, crackedH - 3, 78, crackedH - 1, 6, 2.2, true);
  drawWobblySegment(crackedBreak2, 1, 3, 1, crackedH - 3, 4, 1.3, false);
  drawWobblySegment(crackedBreak2, 78, crackedH - 1, 98, 6, 4, 1.5, false);
  drawWobblySegment(crackedBreak2, 102, 6, 122, crackedH - 1, 4, 1.5, false);
  drawWobblySegment(crackedBreak2, 122, crackedH - 1, crackedW, crackedH - 3, 6, 2.2, true);
  drawWobblySegment(crackedBreak2, 118, 10, crackedW, 2, 6, 2.2, true);
  drawWobblySegment(crackedBreak2, crackedW - 1, 3, crackedW - 1, crackedH - 3, 4, 1.3, false);
  crackedBreak2.lineStyle(2, 0xd8483e, 0.95);
  drawWobblySegment(crackedBreak2, 96, 7, 100, 26, 4, 0.9, false);
  drawWobblySegment(crackedBreak2, 104, 7, 100, 26, 4, 0.9, false);
  crackedBreak2.generateTexture('cracked_platform_break_2', crackedW, crackedH);
  crackedBreak2.destroy();

  createPlayerTexture(scene, 'player_idle', 0, 0, -90);
  createPlayerTexture(scene, 'player_walk1', 10, 0, -90);
  createPlayerTexture(scene, 'player_walk2', -10, 0, -90);
  createPlayerTexture(scene, 'player_attack', 0, 12, -70);

  createLegacyGroundEnemyTexture(scene, 'enemy_legacy_walk1', -4, -3);
  createLegacyGroundEnemyTexture(scene, 'enemy_legacy_walk2', 4, 3);
  createTrexEnemyTexture(scene, 'enemy_trex_walk1', -5, -2);
  createTrexEnemyTexture(scene, 'enemy_trex_walk2', 5, 2);

  const ink = 0x1c1b19;

  const flyerGfx = scene.add.graphics();
  flyerGfx.lineStyle(4, ink, 1);

  // Simple pterodactyl-like flying creature silhouette.
  drawWobblySegment(flyerGfx, 10, 38, 38, 22, 5, 1.2, true);
  drawWobblySegment(flyerGfx, 38, 22, 50, 28, 3, 0.9, false);
  drawWobblySegment(flyerGfx, 50, 28, 56, 38, 3, 0.9, false);
  drawWobblySegment(flyerGfx, 56, 38, 38, 44, 4, 1.0, true);
  drawWobblySegment(flyerGfx, 38, 44, 10, 38, 5, 1.2, true);

  // Wings: long, sketchy arcs.
  flyerGfx.lineStyle(4, ink, 1);
  drawWobblySegment(flyerGfx, 30, 34, 4, 16, 5, 1.4, true);
  drawWobblySegment(flyerGfx, 4, 16, 24, 40, 5, 1.4, false);
  drawWobblySegment(flyerGfx, 34, 34, 76, 14, 6, 1.6, true);
  drawWobblySegment(flyerGfx, 76, 14, 50, 42, 6, 1.6, false);

  // Pointed beak / pterodactyl face.
  flyerGfx.lineStyle(3, ink, 1);
  drawWobblySegment(flyerGfx, 50, 26, 68, 18, 3, 0.8, true);
  drawWobblySegment(flyerGfx, 68, 18, 62, 30, 3, 0.8, false);
  drawWobblySegment(flyerGfx, 62, 30, 50, 26, 3, 0.8, true);
  drawWobblyCircle(flyerGfx, 52, 24, 2.4, 8, 0.5);
  flyerGfx.fillStyle(ink, 1);
  flyerGfx.fillCircle(52, 24, 1.2);

  // Small tail stroke.
  flyerGfx.lineStyle(3, ink, 0.9);
  drawWobblySegment(flyerGfx, 12, 38, 2, 44, 3, 0.8, true);
  flyerGfx.generateTexture('flying_enemy', 82, 52);
  flyerGfx.destroy();

  const finishGfx = scene.add.graphics();
  // Hand-drawn finish marker: ink pole + irregular red flag.
  finishGfx.lineStyle(4, 0x1c1b19, 1);
  drawWobblySegment(finishGfx, 14, 4, 14, 122, 9, 1.4, false);
  finishGfx.lineStyle(2, 0x1c1b19, 0.6);
  drawWobblySegment(finishGfx, 18, 6, 18, 120, 9, 1.2, false);
  drawWobblySegment(finishGfx, 6, 122, 28, 122, 4, 0.8, true);

  const flagPoints = [
    { x: 24, y: 18 },
    { x: 98, y: 24 },
    { x: 90, y: 56 },
    { x: 58, y: 50 },
    { x: 30, y: 58 },
    { x: 34, y: 36 },
  ];
  finishGfx.fillStyle(0xd8483e, 0.95);
  finishGfx.beginPath();
  finishGfx.moveTo(flagPoints[0].x, flagPoints[0].y);
  for (let i = 1; i < flagPoints.length; i += 1) {
    finishGfx.lineTo(flagPoints[i].x, flagPoints[i].y);
  }
  finishGfx.closePath();
  finishGfx.fillPath();

  finishGfx.lineStyle(3, 0x1c1b19, 1);
  for (let i = 0; i < flagPoints.length; i += 1) {
    const next = (i + 1) % flagPoints.length;
    drawWobblySegment(
      finishGfx,
      flagPoints[i].x,
      flagPoints[i].y,
      flagPoints[next].x,
      flagPoints[next].y,
      4,
      1.1,
      false
    );
  }
  finishGfx.lineStyle(2, 0x1c1b19, 0.45);
  drawWobblySegment(finishGfx, 36, 32, 82, 36, 5, 0.8, true);
  drawWobblySegment(finishGfx, 38, 44, 78, 46, 5, 0.8, true);
  finishGfx.generateTexture('finish', 110, 130);
  finishGfx.destroy();

  const punchGfx = scene.add.graphics();
  punchGfx.fillStyle(0xd8483e, 0.6);
  punchGfx.fillRect(0, 0, 40, 30);
  punchGfx.generateTexture('punch', 40, 30);
  punchGfx.destroy();

  const slashGfx = scene.add.graphics();
  slashGfx.lineStyle(3, 0x1c1b19, 0.9);
  const curve1 = new Phaser.Curves.QuadraticBezier(
    new Phaser.Math.Vector2(4, 28),
    new Phaser.Math.Vector2(32, 0),
    new Phaser.Math.Vector2(64, 20)
  );
  const points1 = curve1.getPoints(18);
  slashGfx.strokePoints(points1, false, false);
  slashGfx.lineStyle(2, 0x1c1b19, 0.5);
  const curve2 = new Phaser.Curves.QuadraticBezier(
    new Phaser.Math.Vector2(8, 32),
    new Phaser.Math.Vector2(30, 8),
    new Phaser.Math.Vector2(60, 26)
  );
  const points2 = curve2.getPoints(16);
  slashGfx.strokePoints(points2, false, false);
  slashGfx.generateTexture('slash', 68, 36);
  slashGfx.destroy();

  const fireworkGfx = scene.add.graphics();
  fireworkGfx.lineStyle(2, 0x1c1b19, 1);
  fireworkGfx.beginPath();
  fireworkGfx.moveTo(0, 0);
  fireworkGfx.lineTo(6, 0);
  fireworkGfx.strokePath();
  fireworkGfx.generateTexture('firework', 8, 8);
  fireworkGfx.destroy();

  const updraftGfx = scene.add.graphics();
  updraftGfx.lineStyle(2, 0x7fa3d8, 0.7);
  drawWobblySegment(updraftGfx, 10, 150, 10, 10, 9, 1.2, false);
  drawWobblySegment(updraftGfx, 48, 150, 48, 10, 9, 1.2, false);
  updraftGfx.lineStyle(2, 0x1c1b19, 0.45);
  drawWobblySegment(updraftGfx, 12, 140, 24, 120, 4, 1.2, false);
  drawWobblySegment(updraftGfx, 24, 120, 16, 120, 2, 0.8, true);
  drawWobblySegment(updraftGfx, 24, 120, 24, 128, 2, 0.8, false);
  drawWobblySegment(updraftGfx, 34, 90, 44, 68, 4, 1.2, false);
  drawWobblySegment(updraftGfx, 44, 68, 36, 70, 2, 0.8, true);
  drawWobblySegment(updraftGfx, 44, 68, 42, 76, 2, 0.8, false);
  drawWobblySegment(updraftGfx, 18, 56, 30, 34, 4, 1.2, false);
  drawWobblySegment(updraftGfx, 30, 34, 22, 36, 2, 0.8, true);
  drawWobblySegment(updraftGfx, 30, 34, 28, 42, 2, 0.8, false);
  updraftGfx.generateTexture('updraft', 58, 160);
  updraftGfx.destroy();

  const lightrootGfx = scene.add.graphics();
  lightrootGfx.fillStyle(0xeadfbe, 0.95);
  lightrootGfx.fillEllipse(30, 52, 20, 42);
  lightrootGfx.fillStyle(0xeadfbe, 0.92);
  lightrootGfx.fillEllipse(24, 58, 16, 30);
  lightrootGfx.fillEllipse(36, 58, 16, 30);
  lightrootGfx.fillStyle(0x73d4a5, 0.92);
  lightrootGfx.fillCircle(30, 18, 12);
  lightrootGfx.fillCircle(18, 26, 8);
  lightrootGfx.fillCircle(42, 26, 8);
  lightrootGfx.lineStyle(3, 0x1c1b19, 1);
  drawWobblySegment(lightrootGfx, 30, 72, 30, 26, 5, 0.9, false);
  drawWobblySegment(lightrootGfx, 30, 46, 22, 58, 4, 0.8, false);
  drawWobblySegment(lightrootGfx, 30, 50, 38, 60, 4, 0.8, false);
  drawWobblyCircle(lightrootGfx, 30, 22, 15, 14, 0.8);
  drawWobblyCircle(lightrootGfx, 18, 30, 9, 10, 0.7);
  drawWobblyCircle(lightrootGfx, 42, 30, 9, 10, 0.7);
  lightrootGfx.generateTexture('lightroot', 60, 76);
  lightrootGfx.destroy();

  const spotlightGfx = scene.add.graphics();
  const spotlightSteps = 42;
  const spotlightCenter = 180;
  const spotlightRadius = 180;
  for (let i = spotlightSteps; i >= 1; i -= 1) {
    const t = i / spotlightSteps;
    spotlightGfx.fillStyle(0xffffff, 1 / spotlightSteps);
    spotlightGfx.fillCircle(spotlightCenter, spotlightCenter, spotlightRadius * t);
  }
  spotlightGfx.generateTexture('spotlight', 360, 360);
  spotlightGfx.destroy();

  createBossTrexTexture(scene, 'boss_trex', 2.8);

  const fireballGfx = scene.add.graphics();
  fireballGfx.fillStyle(0xd8483e, 1);
  fireballGfx.fillCircle(48, 48, 42);
  fireballGfx.fillStyle(0xb62e25, 0.95);
  fireballGfx.fillCircle(50, 50, 30);
  fireballGfx.lineStyle(6, 0xfff4d6, 0.92);
  drawWobblySegment(fireballGfx, 20, 48, 76, 48, 7, 1.6, true);
  drawWobblySegment(fireballGfx, 28, 28, 70, 70, 7, 1.6, false);
  fireballGfx.lineStyle(4, 0x1c1b19, 0.85);
  drawWobblyCircle(fireballGfx, 48, 48, 40, 18, 1.4);
  fireballGfx.generateTexture('boss_fireball', 96, 96);
  fireballGfx.destroy();

  const shockwaveGfx = scene.add.graphics();
  shockwaveGfx.lineStyle(3, 0xd8483e, 1);
  drawWobblySegment(shockwaveGfx, 2, 18, 16, 4, 4, 0.8, false);
  drawWobblySegment(shockwaveGfx, 16, 4, 30, 18, 4, 0.8, false);
  shockwaveGfx.lineStyle(2, 0x1c1b19, 0.8);
  drawWobblySegment(shockwaveGfx, 4, 18, 16, 8, 4, 0.7, false);
  drawWobblySegment(shockwaveGfx, 16, 8, 28, 18, 4, 0.7, false);
  shockwaveGfx.generateTexture('boss_shockwave', 32, 22);
  shockwaveGfx.destroy();

  const holeGfx = scene.add.graphics();
  holeGfx.fillStyle(0x050505, 1);
  holeGfx.fillEllipse(90, 24, 176, 42);
  holeGfx.fillStyle(0x0e0e0e, 0.95);
  holeGfx.fillEllipse(90, 24, 150, 30);
  holeGfx.lineStyle(3, 0x1c1b19, 0.9);
  drawWobblyCircle(holeGfx, 90, 24, 84, 24, 1.5);
  holeGfx.generateTexture('boss_hole', 180, 50);
  holeGfx.destroy();
}

function buildLevelOne(scene) {
  addPlatform(scene, 0, GROUND_Y, 600);
  addPlatform(scene, 700, GROUND_Y, 420);
  addPlatform(scene, 1250, GROUND_Y - 120, 280);
  addPlatform(scene, 1650, GROUND_Y, 500);
  addPlatform(scene, 2300, GROUND_Y - 160, 260);
  addPlatform(scene, 2600, GROUND_Y, 300);
  addPlatform(scene, 3000, GROUND_Y - 100, 280);
  addPlatform(scene, 3400, GROUND_Y, 380);
  addPlatform(scene, 3950, GROUND_Y - 150, 260);
  addPlatform(scene, 4200, GROUND_Y, 700);

  addSpikes(scene, 500, GROUND_Y + PLATFORM_HALF_HEIGHT - 4, 3);
  addFloatingSpikes(scene, 1150, GROUND_Y, 4);
  addSpikes(scene, 1900, GROUND_Y + PLATFORM_HALF_HEIGHT - 4, 3);
  addSpikes(scene, 2850, GROUND_Y + PLATFORM_HALF_HEIGHT - 12, 3);
  addFloatingSpikes(scene, 4050, GROUND_Y, 4);
  addSpikes(scene, 4700, GROUND_Y + PLATFORM_HALF_HEIGHT - 12, 5);

  addEnemy(scene, 820, GROUND_Y - 140, 780, 1040);
  addEnemy(scene, 1750, GROUND_Y - 140, 1650, 2050, 'legacy');
  addEnemy(scene, 2720, GROUND_Y - 260, 2600, 2900);
  addEnemy(scene, 3550, GROUND_Y - 140, 3400, 3780, 'legacy');
  addEnemy(scene, 4500, GROUND_Y - 140, 4300, 4850);

  addFinish(scene, WORLD_WIDTH - 220, GROUND_Y - 120);
  logPlatformTracker('L1');
}

function buildLevelTwo(scene) {
  addPlatform(scene, 0, GROUND_Y, 520);
  addPlatform(scene, 620, GROUND_Y, 380);
  addPlatform(scene, 1120, GROUND_Y - 120, 320);
  addPlatform(scene, 1500, GROUND_Y, 460);
  addPlatform(scene, 2020, GROUND_Y - 180, 300);
  addPlatform(scene, 2550, GROUND_Y, 420);
  addPlatform(scene, 3100, GROUND_Y - 120, 340);
  addPlatform(scene, 3560, GROUND_Y, 340);
  addPlatform(scene, 4010, GROUND_Y - 170, 320);
  addPlatform(scene, 4450, GROUND_Y, 700);

  addFloatingSpikes(scene, 520, GROUND_Y, 2);
  addFloatingSpikes(scene, 990, GROUND_Y, 3);
  addSpikes(scene, 1900, GROUND_Y + PLATFORM_HALF_HEIGHT - 12, 3);
  addFloatingSpikes(scene, 3000, GROUND_Y, 2);
  addSpikes(scene, 4720, GROUND_Y + PLATFORM_HALF_HEIGHT - 4, 4);

  // Hand-drawn rock blocks for vertical routes.
  addBlock(scene, 720, GROUND_Y - 16, 1.0);
  addBlock(scene, 820, GROUND_Y - 16, 1.0);
  addBlock(scene, 820, GROUND_Y - 84, 1.0);
  addBlock(scene, 1680, GROUND_Y - 16, 1.0);
  addBlock(scene, 2180, GROUND_Y - 196, 1.0);
  addBlock(scene, 2270, GROUND_Y - 264, 1.0);
  addBlock(scene, 3170, GROUND_Y - 136, 1.0);
  addBlock(scene, 3260, GROUND_Y - 204, 1.0);
  addBlock(scene, 4070, GROUND_Y - 186, 1.0);
  addBlock(scene, 4560, GROUND_Y - 16, 1.0);
  addBlock(scene, 4660, GROUND_Y - 16, 1.0);
  addBlock(scene, 4660, GROUND_Y - 84, 1.0);

  addEnemy(scene, 1210, GROUND_Y - 260, 1120, 1420);
  addEnemy(scene, 2630, GROUND_Y - 140, 2550, 2940, 'legacy');
  addEnemy(scene, 3600, GROUND_Y - 140, 3560, 3900);
  addEnemy(scene, 4500, GROUND_Y - 140, 4450, 4970);

  // 2-3 flying dinos that swoop at the player.
  addFlyingEnemy(scene, 1520, GROUND_Y - 330, 1320, 1870);
  addFlyingEnemy(scene, 2860, GROUND_Y - 360, 2640, 3250);
  addFlyingEnemy(scene, 4140, GROUND_Y - 340, 3980, 4490);

  addFinish(scene, WORLD_WIDTH - 220, GROUND_Y - 120);
  logPlatformTracker('L2');
}

function buildLevelThree(scene) {
  addPlatform(scene, 0, GROUND_Y, 500);
  addPlatform(scene, 590, GROUND_Y - 80, 320);
  addPlatform(scene, 1030, GROUND_Y - 320, 320);
  addPlatform(scene, 1480, GROUND_Y - 20, 420);
  addPlatform(scene, 1990, GROUND_Y - 190, 320);
  addPlatform(scene, 2410, GROUND_Y - 60, 300);
  addPlatform(scene, 2820, GROUND_Y - 190, 320);
  addPlatform(scene, 3270, GROUND_Y - 70, 300);
  addPlatform(scene, 3700, GROUND_Y - 210, 360);
  addPlatform(scene, 4180, GROUND_Y - 80, 300);
  addPlatform(scene, 4620, GROUND_Y, 580);

  addSpikes(scene, 430, GROUND_Y + PLATFORM_HALF_HEIGHT - 12, 2);
  addFloatingSpikes(scene, 2140, GROUND_Y, 3);
  addFloatingSpikes(scene, 3050, GROUND_Y, 3);
  addFloatingSpikes(scene, 4500, GROUND_Y, 4);
  addTopSpikes(scene, 3700, GROUND_Y - 210, 2);

  addBlock(scene, 720, GROUND_Y - 96, 1.0);
  addBlock(scene, 1560, GROUND_Y - 36, 1.0);
  addBlock(scene, 2060, GROUND_Y - 206, 1.0);
  addBlock(scene, 2890, GROUND_Y - 206, 1.0);
  addBlock(scene, 3360, GROUND_Y - 86, 1.0);
  addBlock(scene, 3420, GROUND_Y - 154, 1.0);
  addBlock(scene, 4260, GROUND_Y - 96, 1.0);

  addEnemy(scene, 680, GROUND_Y - 220, 590, 900);
  addEnemy(scene, 1620, GROUND_Y - 160, 1480, 1900, 'legacy');
  addEnemy(scene, 2490, GROUND_Y - 200, 2410, 2710);
  addEnemy(scene, 3780, GROUND_Y - 230, 3700, 4060, 'legacy');
  addEnemy(scene, 4700, GROUND_Y - 140, 4620, 5100);

  addFlyingEnemy(scene, 1150, GROUND_Y - 370, 920, 1380);
  addFlyingEnemy(scene, 2690, GROUND_Y - 350, 2450, 3040);
  addFlyingEnemy(scene, 4100, GROUND_Y - 380, 3780, 4470);

  // Updraft lanes: gives extra vertical movement in L3.
  addUpdraftZone(scene, 820, GROUND_Y - 230, 72, 220);
  addUpdraftZone(scene, 2330, GROUND_Y - 270, 72, 220);
  addUpdraftZone(scene, 3560, GROUND_Y - 320, 72, 260);

  addFinish(scene, WORLD_WIDTH - 220, GROUND_Y - 120);
  logPlatformTracker('L3');
}

function buildLevelFour(scene) {
  addPlatform(scene, 0, GROUND_Y, 540);
  addPlatform(scene, 700, GROUND_Y - 100, 320);
  addPlatform(scene, 1120, GROUND_Y - 190, 320);
  addPlatform(scene, 1580, GROUND_Y - 60, 280);
  addPlatform(scene, 1960, GROUND_Y - 170, 340);
  addPlatform(scene, 2440, GROUND_Y - 60, 320);
  addPlatform(scene, 2860, GROUND_Y - 170, 340);
  addPlatform(scene, 3340, GROUND_Y - 40, 320);
  addPlatform(scene, 3780, GROUND_Y - 170, 320);
  addPlatform(scene, 4240, GROUND_Y - 70, 300);
  addPlatform(scene, 4620, GROUND_Y, 580);

  addCrackedPlatform(scene, 540, GROUND_Y - 36, 220);
  addCrackedPlatform(scene, 1450, GROUND_Y - 138, 220);
  addCrackedPlatform(scene, 2300, GROUND_Y - 208, 220);
  addCrackedPlatform(scene, 3200, GROUND_Y - 210, 220);
  addCrackedPlatform(scene, 4070, GROUND_Y - 214, 220);

  addFloatingSpikes(scene, 420, GROUND_Y, 3);
  addFloatingSpikes(scene, 1260, GROUND_Y, 2);
  addFloatingSpikes(scene, 2140, GROUND_Y, 3);
  addFloatingSpikes(scene, 3020, GROUND_Y, 3);
  addFloatingSpikes(scene, 4460, GROUND_Y, 4);
  addTopSpikes(scene, 3780, GROUND_Y - 170, 2);

  addBlock(scene, 780, GROUND_Y - 116, 1.0);
  addBlock(scene, 1660, GROUND_Y - 76, 1.0);
  addBlock(scene, 2500, GROUND_Y - 76, 1.0);
  addBlock(scene, 3430, GROUND_Y - 56, 1.0);

  addEnemy(scene, 780, GROUND_Y - 220, 700, 1020);
  addEnemy(scene, 2050, GROUND_Y - 220, 1960, 2300, 'legacy');
  addEnemy(scene, 2940, GROUND_Y - 220, 2860, 3200);
  addEnemy(scene, 3840, GROUND_Y - 220, 3780, 4100, 'legacy');
  addEnemy(scene, 4720, GROUND_Y - 140, 4620, 5100);

  addFlyingEnemy(scene, 1210, GROUND_Y - 360, 980, 1480);
  addFlyingEnemy(scene, 2660, GROUND_Y - 360, 2380, 3010);
  addFlyingEnemy(scene, 4240, GROUND_Y - 360, 3940, 4520);

  addUpdraftZone(scene, 1360, GROUND_Y - 260, 72, 200);
  addUpdraftZone(scene, 3390, GROUND_Y - 290, 72, 230);

  addFinish(scene, WORLD_WIDTH - 220, GROUND_Y - 120);
  logPlatformTracker('L4');
}

function buildLevelFive(scene) {
  const arenaWidth = scene.scale.width;
  const arenaX = Math.round((WORLD_WIDTH - arenaWidth) / 2);
  bossArena = { x: arenaX, y: 220, width: arenaWidth, height: scene.scale.height };

  addPlatform(scene, arenaX + 110, GROUND_Y, arenaWidth - 220);
}

function buildLevelSix(scene) {
  addPlatform(scene, 0, GROUND_Y, 500);
  addPlatform(scene, 640, GROUND_Y - 110, 300);
  addPlatform(scene, 1060, GROUND_Y - 210, 300);
  addPlatform(scene, 1500, GROUND_Y - 60, 320);
  addPlatform(scene, 1920, GROUND_Y - 190, 320);
  addPlatform(scene, 2360, GROUND_Y - 70, 300);
  addPlatform(scene, 2760, GROUND_Y - 200, 320);
  addPlatform(scene, 3210, GROUND_Y - 50, 300);
  addPlatform(scene, 3630, GROUND_Y - 220, 320);
  addPlatform(scene, 4100, GROUND_Y - 90, 300);
  addPlatform(scene, 4500, GROUND_Y, 700);

  addCrackedPlatform(scene, 520, GROUND_Y - 34, 220);
  addCrackedPlatform(scene, 1710, GROUND_Y - 160, 220);
  addCrackedPlatform(scene, 3030, GROUND_Y - 206, 220);
  addCrackedPlatform(scene, 3950, GROUND_Y - 236, 220);

  addSpikes(scene, 420, GROUND_Y + PLATFORM_HALF_HEIGHT - 8, 3);
  addFloatingSpikes(scene, 1180, GROUND_Y, 2);
  addFloatingSpikes(scene, 2120, GROUND_Y, 3);
  addFloatingSpikes(scene, 3400, GROUND_Y, 3);
  addSpikes(scene, 4700, GROUND_Y + PLATFORM_HALF_HEIGHT - 8, 4);
  addTopSpikes(scene, 3630, GROUND_Y - 220, 2);

  addBlock(scene, 740, GROUND_Y - 124, 1.0);
  addBlock(scene, 1600, GROUND_Y - 80, 1.0);
  addBlock(scene, 2460, GROUND_Y - 88, 1.0);
  addBlock(scene, 3340, GROUND_Y - 66, 1.0);
  addBlock(scene, 4180, GROUND_Y - 106, 1.0);

  addEnemy(scene, 760, GROUND_Y - 226, 640, 940);
  addEnemy(scene, 2000, GROUND_Y - 226, 1920, 2240, 'legacy');
  addEnemy(scene, 2860, GROUND_Y - 236, 2760, 3080);
  addEnemy(scene, 3720, GROUND_Y - 256, 3630, 3950, 'legacy');
  addEnemy(scene, 4700, GROUND_Y - 140, 4500, 5100);

  addFlyingEnemy(scene, 1280, GROUND_Y - 370, 1040, 1560);
  addFlyingEnemy(scene, 2560, GROUND_Y - 380, 2300, 2900);
  addFlyingEnemy(scene, 4220, GROUND_Y - 370, 3940, 4520);

  addUpdraftZone(scene, 980, GROUND_Y - 300, 72, 220);
  addUpdraftZone(scene, 2620, GROUND_Y - 310, 72, 220);
  addUpdraftZone(scene, 3850, GROUND_Y - 320, 72, 250);

  addFinish(scene, WORLD_WIDTH - 220, GROUND_Y - 120);
  logPlatformTracker('L6');
}

function buildLevelSeven(scene) {
  addPlatform(scene, 0, GROUND_Y, 460);
  addPlatform(scene, 560, GROUND_Y - 120, 280);
  addPlatform(scene, 960, GROUND_Y - 230, 260);
  addPlatform(scene, 1320, GROUND_Y - 90, 300);
  addPlatform(scene, 1730, GROUND_Y - 220, 300);
  addPlatform(scene, 2140, GROUND_Y - 340, 300);
  addPlatform(scene, 2570, GROUND_Y - 180, 320);
  addPlatform(scene, 3010, GROUND_Y - 300, 300);
  addPlatform(scene, 3440, GROUND_Y - 150, 320);
  addPlatform(scene, 3880, GROUND_Y - 290, 320);
  addPlatform(scene, 4300, GROUND_Y - 140, 320);
  addPlatform(scene, 4680, GROUND_Y, 520);

  addCrackedPlatform(scene, 430, GROUND_Y - 34, 220);
  addCrackedPlatform(scene, 1460, GROUND_Y - 124, 220);
  addCrackedPlatform(scene, 3180, GROUND_Y - 334, 220);

  addSpikes(scene, 420, GROUND_Y + PLATFORM_HALF_HEIGHT - 10, 2);
  addFloatingSpikes(scene, 1230, GROUND_Y - 90, 2);
  addFloatingSpikes(scene, 2010, GROUND_Y - 220, 3);
  addFloatingSpikes(scene, 3290, GROUND_Y - 150, 2);
  addSpikes(scene, 4720, GROUND_Y + PLATFORM_HALF_HEIGHT - 8, 3);
  addTopSpikes(scene, 3880, GROUND_Y - 290, 2);

  addBlock(scene, 700, GROUND_Y - 130, 1.0);
  addBlock(scene, 1840, GROUND_Y - 230, 1.0);
  addBlock(scene, 2660, GROUND_Y - 190, 1.0);
  addBlock(scene, 3500, GROUND_Y - 160, 1.0);
  addBlock(scene, 4370, GROUND_Y - 150, 1.0);

  addEnemy(scene, 650, GROUND_Y - 250, 560, 840);
  addEnemy(scene, 1400, GROUND_Y - 210, 1320, 1620, 'legacy');
  addEnemy(scene, 2230, GROUND_Y - 460, 2140, 2430);
  addEnemy(scene, 3550, GROUND_Y - 270, 3440, 3760);
  addEnemy(scene, 4760, GROUND_Y - 140, 4680, 5100, 'legacy');

  addFlyingEnemy(scene, 1100, GROUND_Y - 420, 900, 1440);
  addFlyingEnemy(scene, 2860, GROUND_Y - 440, 2500, 3200);
  addFlyingEnemy(scene, 4130, GROUND_Y - 430, 3820, 4460);

  addUpdraftZone(scene, 2470, GROUND_Y - 330, 72, 210);
  addUpdraftZone(scene, 3710, GROUND_Y - 380, 72, 240);

  addLightroot(scene, 280, GROUND_Y - 14);
  addLightroot(scene, 1450, GROUND_Y - 108);
  addLightroot(scene, 2240, GROUND_Y - 354);
  addLightroot(scene, 3140, GROUND_Y - 318);
  addLightroot(scene, 4060, GROUND_Y - 304);

  addFinish(scene, WORLD_WIDTH - 220, GROUND_Y - 120);
  logPlatformTracker('L7');
}

function addPlatform(scene, x, y, width) {
  const platform = platforms.create(x, y, 'platform');
  platform.setOrigin(0, 0.5);
  platform.setScale(width / 200, 1);
  platform.setData('width', width);
  platform.refreshBody();
}

function logPlatformTracker(levelLabel) {
  const platformData = platforms.getChildren().map((p, i) => ({
    id: i + 1,
    x: Math.round(p.x),
    y: Math.round(p.y),
    width: p.getData('width') || Math.round(p.displayWidth),
  }));
  console.log(`[platforms:${levelLabel}]`, platformData);
}

function addSpikes(scene, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    const spike = spikes.create(x + i * 48, y, 'spike');
    spike.setOrigin(0, 1);
    spike.refreshBody();
  }
}

function addFloatingSpikes(scene, x, platformY, count) {
  addSpikes(scene, x, platformY + PLATFORM_HALF_HEIGHT, count);
}

function addTopSpikes(scene, x, platformY, count) {
  addSpikes(scene, x, platformY - 10, count);
}

function addBlock(scene, x, y, scale = 1) {
  const block = blocks.create(x, y, 'rock');
  block.setOrigin(0, 1);
  block.setScale(scale);
  block.refreshBody();
}

function addCrackedPlatform(scene, x, y, width = 220) {
  const platform = crackedPlatforms.create(x, y, 'cracked_platform');
  platform.setOrigin(0, 0.5);
  platform.setScale(width / 200, 1);
  platform.setData('homeX', x);
  platform.setData('homeY', y);
  platform.setData('scaleX', width / 200);
  platform.setData('state', 'idle');
  platform.setData('crackStartAt', 0);
  platform.setData('breakAt', 0);
  platform.setData('breakFrame', 0);
  platform.refreshBody();
}

function addEnemy(scene, x, y, minX, maxX, style = GROUND_ENEMY_STYLE) {
  const enemyStyle = style === 'legacy' ? 'legacy' : 'trex';
  const enemy = enemies.create(x, y, getGroundEnemyTextureKey(enemyStyle, 1));
  enemy.setDisplaySize(120, 120);
  enemy.setOrigin(0.5, 1);
  enemy.body.setSize(56, 88).setOffset(4, 0);
  enemy.setCollideWorldBounds(true);
  enemy.setData('style', enemyStyle);
  enemy.setData('minX', minX);
  enemy.setData('maxX', maxX);
  enemy.setData('speed', 80);
  enemy.setVelocityX(80);
}

function addFlyingEnemy(scene, x, y, minX, maxX) {
  const enemy = flyingEnemies.create(x, y, 'flying_enemy');
  enemy.setDisplaySize(132, 84);
  enemy.setOrigin(0.5, 0.5);
  enemy.body.allowGravity = false;
  enemy.body.setSize(66, 40).setOffset(8, 7);
  enemy.setData('homeY', y);
  enemy.setData('minX', minX);
  enemy.setData('maxX', maxX);
  enemy.setData('speed', 95);
  enemy.setData('swoopRange', 460);
  enemy.setData('nextSwoopAt', 800 + Phaser.Math.Between(0, 900));
  enemy.setData('isSwooping', false);
  enemy.setData('swoopEndAt', 0);
  enemy.setVelocityX(95);
}

function addFinish(scene, x, y) {
  const finish = finishes.create(x, y, 'finish');
  finish.setOrigin(0, 1);
  finish.refreshBody();
}

function addLightroot(scene, x, y) {
  const lightroot = lightroots.create(x, y, 'lightroot');
  lightroot.setOrigin(0.5, 1);
  lightroot.setAlpha(0.82);
  lightroot.setData('activated', false);
  lightroot.refreshBody();
}

function handleCrackedPlatformContact(playerSprite, platform) {
  if (!platform || !platform.active) return;
  if (platform.getData('state') !== 'idle') return;
  if (!playerSprite.body.blocked.down) return;

  const playerBottom = playerSprite.body.y + playerSprite.body.height;
  const platformTop = platform.body.y;
  if (Math.abs(playerBottom - platformTop) > 10) return;

  platform.setData('state', 'cracking');
  platform.setData('crackStartAt', this.time.now);
  platform.setData('breakAt', this.time.now + CRACKED_PLATFORM_BREAK_MS);
  platform.setTint(0xd8483e);
}

function updateCrackedPlatforms(time) {
  if (!crackedPlatforms) return;
  crackedPlatforms.children.iterate((platform) => {
    if (!platform) return;

    const state = platform.getData('state');
    if (state === 'cracking') {
      const breakAt = platform.getData('breakAt');
      const crackStartAt = platform.getData('crackStartAt');
      const elapsed = Math.max(0, time - crackStartAt);
      const progress = elapsed / CRACKED_PLATFORM_BREAK_MS;
      if (progress >= CRACKED_PLATFORM_BREAK_FRAME_TWO_AT && platform.getData('breakFrame') < 2) {
        platform.setTexture('cracked_platform_break_2');
        platform.setData('breakFrame', 2);
      } else if (progress >= CRACKED_PLATFORM_BREAK_FRAME_ONE_AT && platform.getData('breakFrame') < 1) {
        platform.setTexture('cracked_platform_break_1');
        platform.setData('breakFrame', 1);
      }
      if (time >= breakAt) {
        platform.setData('state', 'broken');
        platform.disableBody(true, true);
        return;
      }
    }
  });
}

function addUpdraftZone(scene, x, y, width, height) {
  const tile = scene.add.tileSprite(x + width / 2, y + height / 2, width, height, 'updraft')
    .setAlpha(0.62);
  updraftVisuals.add(tile);
  updraftZones.push({ x, y, width, height, visual: tile });
}

function loadLevel(scene, levelNumber, resetPlayer = false) {
  currentLevel = levelNumber;
  syncBackgroundMusicForLevel(levelNumber);
  isLevelTransitioning = false;
  isInvulnerable = false;
  isGameComplete = false;
  isHitstopping = false;
  scene.physics.resume();

  platforms.clear(true, true);
  spikes.clear(true, true);
  blocks.clear(true, true);
  enemies.clear(true, true);
  flyingEnemies.clear(true, true);
  finishes.clear(true, true);
  crackedPlatforms.clear(true, true);
  lightroots.clear(true, true);
  if (updraftVisuals) {
    updraftVisuals.clear(true, true);
  }
  clearBossActors(scene);
  updraftZones = [];
  activatedLightroots = 0;

  if (levelBannerText) {
    levelBannerText.destroy();
    levelBannerText = null;
  }

  if (levelNumber === 1) {
    respawnPoint = { x: 160, y: GROUND_Y - 120 };
    buildLevelOne(scene);
  } else if (levelNumber === 2) {
    respawnPoint = { x: 120, y: GROUND_Y - 120 };
    buildLevelTwo(scene);
  } else if (levelNumber === 3) {
    respawnPoint = { x: 120, y: GROUND_Y - 120 };
    buildLevelThree(scene);
  } else if (levelNumber === 4) {
    respawnPoint = { x: 120, y: GROUND_Y - 120 };
    buildLevelFour(scene);
  } else if (levelNumber === 5) {
    respawnPoint = { x: WORLD_WIDTH / 2, y: GROUND_Y - 120 };
    buildLevelFive(scene);
    if (bossArena) {
      respawnPoint = { x: bossArena.x + 220, y: GROUND_Y - 120 };
    }
    setupBossEncounter(scene);
  } else if (levelNumber === 6) {
    respawnPoint = { x: 120, y: GROUND_Y - 120 };
    buildLevelSix(scene);
  } else {
    respawnPoint = { x: 120, y: GROUND_Y - 120 };
    buildLevelSeven(scene);
  }

  if (currentLevel === 5 && bossArena) {
    scene.cameras.main.stopFollow();
    scene.cameras.main.setBounds(bossArena.x, bossArena.y, scene.scale.width, scene.scale.height);
    scene.cameras.main.setScroll(bossArena.x, bossArena.y);
  } else {
    scene.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    scene.cameras.main.startFollow(player, true, 0.1, 0.1);
  }

  if (resetPlayer && player) {
    player.clearTint();
    player.setPosition(respawnPoint.x, respawnPoint.y);
    player.setVelocity(0, 0);
    player.setAcceleration(0, 0);
  }

  dashReadyAt = 0;
  dashEndAt = 0;
  isDashing = false;
  queuedAttackUntil = 0;
  attackCooldownUntil = 0;
  hasAttackConnected = false;
  attackUntil = 0;
  playerArmor = currentLevel === 5 ? BOSS_PLAYER_ARMOR_MAX : 1;
  endAttack();
  updateHud();
  updateBossHud();
  updatePlayerHealthHud();
}

function applyUpdraftForces() {
  if (currentLevel < 3) return;
  if (!player || !player.body) return;

  const playerRect = new Phaser.Geom.Rectangle(
    player.body.x,
    player.body.y,
    player.body.width,
    player.body.height
  );

  for (let i = 0; i < updraftZones.length; i += 1) {
    const zone = updraftZones[i];
    const zoneRect = new Phaser.Geom.Rectangle(
      zone.x - 12,
      zone.y - 26,
      zone.width + 24,
      zone.height + 42
    );
    const playerInZone = Phaser.Geom.Intersects.RectangleToRectangle(playerRect, zoneRect);
    if (playerInZone) {
      player.setVelocityY(Math.max(UPDRAFT_MAX_RISE_PLAYER, player.body.velocity.y - UPDRAFT_LIFT_PLAYER));
      break;
    }
  }

  flyingEnemies.children.iterate((enemy) => {
    if (!enemy || !enemy.active || !enemy.body) return;
    const enemyRect = new Phaser.Geom.Rectangle(
      enemy.body.x,
      enemy.body.y,
      enemy.body.width,
      enemy.body.height
    );
    for (let i = 0; i < updraftZones.length; i += 1) {
      const zone = updraftZones[i];
      const zoneRect = new Phaser.Geom.Rectangle(
        zone.x - 10,
        zone.y - 20,
        zone.width + 20,
        zone.height + 30
      );
      const enemyInZone = Phaser.Geom.Intersects.RectangleToRectangle(enemyRect, zoneRect);
      if (enemyInZone) {
        enemy.setVelocityY(Math.max(UPDRAFT_MAX_RISE_FLYER, enemy.body.velocity.y - UPDRAFT_LIFT_FLYER));
        break;
      }
    }
  });
}

function animateUpdraftVisuals(time) {
  if (currentLevel < 3) return;
  for (let i = 0; i < updraftZones.length; i += 1) {
    const zone = updraftZones[i];
    if (!zone.visual) continue;
    zone.visual.tilePositionY += UPDRAFT_ANIM_SPEED;
    zone.visual.alpha = 0.5 + Math.sin((time / 180) + i * 0.7) * 0.12;
  }
}

function handleMovement(scene, time) {
  if (isLevelTransitioning) {
    player.setAccelerationX(0);
    return;
  }

  const left = cursors.left.isDown || wasd.A.isDown;
  const right = cursors.right.isDown || wasd.D.isDown;

  if (!isDashing) {
    if (left) {
      player.setAccelerationX(-900);
      player.setFlipX(true);
      lastFacing = -1;
    } else if (right) {
      player.setAccelerationX(900);
      player.setFlipX(false);
      lastFacing = 1;
    } else {
      player.setAccelerationX(0);
    }
  }

  const jumpPressed = Phaser.Input.Keyboard.JustDown(keyJump) || Phaser.Input.Keyboard.JustDown(wasd.W) || Phaser.Input.Keyboard.JustDown(cursors.up);
  if (jumpPressed && player.body.blocked.down) {
    player.setVelocityY(-680);
  }

  const dashPressed = Phaser.Input.Keyboard.JustDown(keyDash);
  if (dashPressed && time >= dashReadyAt) {
    isDashing = true;
    dashEndAt = time + 3000;
    player.setVelocityX(lastFacing * DASH_SPEED);
    player.setAccelerationX(0);
  }

  if (isDashing) {
    player.setMaxVelocity(DASH_SPEED, 900);
    if (!keyDash.isDown || time >= dashEndAt) {
      isDashing = false;
      dashReadyAt = time + 1000;
    } else {
      player.setVelocityX(lastFacing * DASH_SPEED);
    }
  } else {
    player.setMaxVelocity(RUN_SPEED, 900);
  }

  if (Phaser.Input.Keyboard.JustDown(keyPunch)) {
    queuedAttackUntil = time + ATTACK_BUFFER_MS;
  }
}

function updateAttackState(scene, time) {
  if (queuedAttackUntil > 0 && time <= queuedAttackUntil && canStartAttack(time)) {
    startAttack(scene, time);
  } else if (queuedAttackUntil > 0 && time > queuedAttackUntil) {
    queuedAttackUntil = 0;
  }

  if (!isAttacking) return;

  syncAttackHitbox();
  if (time >= attackUntil) {
    endAttack();
  }
}

function canStartAttack(time) {
  if (isLevelTransitioning || isGameComplete) return false;
  if (isAttacking) return false;
  return time >= attackCooldownUntil;
}

function startAttack(scene, time) {
  isAttacking = true;
  hasAttackConnected = false;
  queuedAttackUntil = 0;
  attackUntil = time + ATTACK_ACTIVE_MS;
  attackCooldownUntil = attackUntil + ATTACK_COOLDOWN_MS;

  const nextVX = player.body.velocity.x + (lastFacing * ATTACK_LUNGE_X);
  player.setVelocityX(Phaser.Math.Clamp(nextVX, -DASH_SPEED, DASH_SPEED));

  punchHitbox.setActive(true);
  punchHitbox.setVisible(false);
  punchHitbox.body.enable = true;
  slashEffect.setVisible(true);
  slashEffect.setAlpha(0.92);
  slashEffect.setFlipX(lastFacing < 0);
  syncAttackHitbox();
}

function syncAttackHitbox() {
  if (!player || !player.body || !punchHitbox || !slashEffect) return;
  punchHitbox.setPosition(
    player.x + lastFacing * ATTACK_REACH_X,
    player.y + ATTACK_REACH_Y
  );
  slashEffect.setPosition(
    player.x + lastFacing * (ATTACK_REACH_X + 8),
    player.y + 4
  );
}

function endAttack() {
  isAttacking = false;
  punchHitbox.setActive(false);
  punchHitbox.setVisible(false);
  punchHitbox.body.enable = false;
  punchHitbox.setPosition(-1000, -1000);
  slashEffect.setVisible(false);
  slashEffect.setAlpha(0);
  slashEffect.setPosition(-1000, -1000);
}

function handleAttackConnect(scene) {
  if (hasAttackConnected) return;
  hasAttackConnected = true;
  triggerHitstop(scene, ATTACK_HITSTOP_MS);
}

function triggerHitstop(scene, durationMs) {
  if (isHitstopping || isGameComplete) return;
  isHitstopping = true;
  scene.physics.world.pause();
  scene.time.delayedCall(durationMs, () => {
    isHitstopping = false;
    if (!isGameComplete && !isLevelTransitioning) {
      scene.physics.world.resume();
    }
  });
}

function updateEnemies(time) {
  enemies.children.iterate((enemy) => {
    if (!enemy || !enemy.active) return;
    const minX = enemy.getData('minX');
    const maxX = enemy.getData('maxX');
    const speed = enemy.getData('speed');
    if (enemy.x <= minX) {
      enemy.setVelocityX(Math.abs(speed));
      enemy.setFlipX(false);
    } else if (enemy.x >= maxX) {
      enemy.setVelocityX(-Math.abs(speed));
      enemy.setFlipX(true);
    }

    const moving = Math.abs(enemy.body.velocity.x) > 8;
    const style = enemy.getData('style') || GROUND_ENEMY_STYLE;
    const frame = moving && Math.floor(time / 170) % 2 === 0
      ? getGroundEnemyTextureKey(style, 1)
      : getGroundEnemyTextureKey(style, 2);
    if (enemy.texture.key !== frame) {
      enemy.setTexture(frame);
    }
  });
}

function updateFlyingEnemies(time) {
  flyingEnemies.children.iterate((enemy) => {
    if (!enemy || !enemy.active) return;

    const minX = enemy.getData('minX');
    const maxX = enemy.getData('maxX');
    const speed = enemy.getData('speed');
    const homeY = enemy.getData('homeY');
    const nextSwoopAt = enemy.getData('nextSwoopAt');
    const isSwooping = enemy.getData('isSwooping');

    if (isSwooping) {
      const dx = player.x - enemy.x;
      const dy = (player.y - 8) - enemy.y;
      enemy.setVelocity(
        Phaser.Math.Clamp(dx * 2.3, -280, 280),
        Phaser.Math.Clamp(dy * 2.2, -220, 320)
      );
      if (time >= enemy.getData('swoopEndAt')) {
        enemy.setData('isSwooping', false);
        enemy.setData('nextSwoopAt', time + Phaser.Math.Between(1700, 2600));
      }
    } else {
      if (enemy.x <= minX) {
        enemy.setVelocityX(Math.abs(speed));
      } else if (enemy.x >= maxX) {
        enemy.setVelocityX(-Math.abs(speed));
      }
      enemy.setVelocityY(Phaser.Math.Clamp((homeY - enemy.y) * 2.6, -90, 90));

      const closeEnoughX = Math.abs(player.x - enemy.x) < enemy.getData('swoopRange');
      const playerBelowOrNear = player.y > enemy.y - 80;
      if (time >= nextSwoopAt && closeEnoughX && playerBelowOrNear && !isLevelTransitioning) {
        enemy.setData('isSwooping', true);
        enemy.setData('swoopEndAt', time + Phaser.Math.Between(900, 1300));
      }
    }

    enemy.setFlipX(enemy.body.velocity.x < 0);
  });
}

function handlePlayerHit(scene) {
  if (isInvulnerable || isLevelTransitioning) return;
  if (currentLevel === 5 && isBossDefeated) return;
  isInvulnerable = true;
  player.setTint(0xd8483e);

  if (currentLevel === 5) {
    playerArmor -= 1;
    updateHud();
    updatePlayerHealthHud();
    if (playerArmor <= 0) {
      resetBossEncounter(scene, true);
      playerArmor = BOSS_PLAYER_ARMOR_MAX;
      player.setVelocity(0, 0);
      player.setPosition(respawnPoint.x, respawnPoint.y);
      updateHud();
      updatePlayerHealthHud();
    } else {
      player.setVelocity(0, -220);
    }
    scene.time.delayedCall(600, () => {
      player.clearTint();
      isInvulnerable = false;
    });
    return;
  }

  player.setVelocity(0, 0);
  player.setPosition(respawnPoint.x, respawnPoint.y);
  scene.time.delayedCall(600, () => {
    player.clearTint();
    isInvulnerable = false;
  });
}

function activateLightroot(scene, lightroot) {
  if (!lightroot || !lightroot.active) return;
  if (lightroot.getData('activated')) return;
  lightroot.setData('activated', true);
  lightroot.setAlpha(1);
  lightroot.setScale(1.08);
  lightroot.clearTint();
  lightroot.body.enable = false;
  activatedLightroots = Math.min(LEVEL_SEVEN_LIGHTROOTS, activatedLightroots + 1);
  spawnFireworks(scene);
}

function getLevelDisplayName(levelNumber) {
  if (levelNumber === 5) return 'Boss';
  return `Level ${levelNumber}`;
}

function reachFinish(scene) {
  if (isLevelTransitioning) return;

  spawnFireworks(scene);
  if (currentLevel < 7) {
    const nextLevel = currentLevel + 1;
    isLevelTransitioning = true;
    if (levelBannerText) levelBannerText.destroy();
    levelBannerText = scene.add.text(
      scene.cameras.main.scrollX + scene.cameras.main.width / 2 - 140,
      scene.cameras.main.scrollY + 120,
      getLevelDisplayName(nextLevel),
      {
        fontFamily: 'Patrick Hand',
        fontSize: '42px',
        color: '#1c1b19',
        backgroundColor: '#f6f2e8',
        padding: { x: 16, y: 8 },
      }
    );
    scene.time.delayedCall(900, () => {
      loadLevel(scene, nextLevel, true);
    });
    return;
  }

  isGameComplete = true;
  endAttack();
  scene.physics.pause();
  if (levelBannerText) levelBannerText.destroy();
  levelBannerText = scene.add.text(player.x - 160, 120, 'You beat Level 7!', {
    fontFamily: 'Patrick Hand',
    fontSize: '42px',
    color: '#1c1b19',
    backgroundColor: '#f6f2e8',
    padding: { x: 16, y: 8 },
  });
}

function updateHud() {
  const hudColor = currentLevel >= DARK_LEVEL_MIN ? '#ffffff' : '#1c1b19';
  hudText.setColor(hudColor);
  dashText.setColor(hudColor);
  const armorText = currentLevel === 5 ? `  Armor: ${playerArmor}/${BOSS_PLAYER_ARMOR_MAX}` : '';
  hudText.setText(`${getLevelDisplayName(currentLevel)}  Move: Arrows/WASD  Jump: Space  Dash: Shift  Punch: F  Dark Toggle: K${armorText}`);
  if (levelSkipText) {
    levelSkipText.setVisible(currentLevel === 1);
  }
  if (levelThreeSkipText) {
    levelThreeSkipText.setVisible(currentLevel < 3);
  }
  if (levelFourSkipText) {
    levelFourSkipText.setVisible(currentLevel < 4);
  }
  if (levelFiveSkipText) {
    levelFiveSkipText.setVisible(currentLevel < 5);
  }
  if (levelSixSkipText) {
    levelSixSkipText.setVisible(currentLevel < 6);
  }
  if (levelSevenSkipText) {
    levelSevenSkipText.setVisible(currentLevel < 7);
  }
  if (prevLevelSkipText) {
    prevLevelSkipText.setVisible(currentLevel > 1);
  }
}

function updateDashUI(time) {
  const remaining = Math.max(0, dashReadyAt - time);
  const lightrootText = currentLevel === 7 ? `  Lightroots: ${activatedLightroots}/${LEVEL_SEVEN_LIGHTROOTS}` : '';
  if (remaining === 0) {
    dashText.setText(`Dash: Ready${lightrootText}`);
  } else {
    dashText.setText(`Dash: ${Math.ceil(remaining / 100) / 10}s${lightrootText}`);
  }
}

function logPlayerTracker(time) {
  if (!player || !player.body) return;
  if (time < nextPlayerTrackLogAt) return;
  nextPlayerTrackLogAt = time + PLAYER_TRACK_LOG_MS;

  const x = Math.round(player.x);
  const y = Math.round(player.y);
  const vx = Math.round(player.body.velocity.x);
  const vy = Math.round(player.body.velocity.y);
  console.log(`[player:L${currentLevel}] x=${x} y=${y} vx=${vx} vy=${vy}`);
}

function updatePaperBackground(scrollX, scrollY) {
  const parallax = 0.4;
  const x = Math.round(-scrollX * parallax);
  const y = Math.round(-scrollY * parallax);
  document.body.style.backgroundPosition = `${x}px ${y}px`;
}

function updateDarknessOverlay(scene) {
  if (!darknessOverlay || !spotlightBrush || !player) return;
  const darkLevelActive = isDarknessEnabled && currentLevel >= DARK_LEVEL_MIN && !isGameComplete;
  darknessOverlay.setVisible(darkLevelActive);
  if (!darkLevelActive) return;

  const cam = scene.cameras.main;
  const playerScreenX = player.x - cam.scrollX;
  const playerScreenY = player.y - cam.scrollY;

  darknessOverlay.clear();
  darknessOverlay.fill(0x000000, DARKNESS_ALPHA);
  spotlightBrush.setScale(SPOTLIGHT_SCALE);
  darknessOverlay.erase(spotlightBrush, playerScreenX, playerScreenY + 4);

  if (currentLevel === 7 && lightroots) {
    spotlightBrush.setScale(LIGHTROOT_AURA_SCALE);
    lightroots.children.iterate((lightroot) => {
      if (!lightroot || !lightroot.active) return;
      if (!lightroot.getData('activated')) return;
      const rootScreenX = lightroot.x - cam.scrollX;
      const rootScreenY = lightroot.y - cam.scrollY - 20;
      darknessOverlay.erase(spotlightBrush, rootScreenX, rootScreenY);
    });
  }
}

function setupBossEncounter(scene) {
  if (!bossArena) return;

  isBossDefeated = false;
  isBossExitTriggered = false;

  boss = scene.physics.add.sprite(bossArena.x + bossArena.width - 240, GROUND_Y - 6, 'boss_trex');
  boss.setOrigin(0.5, 1);
  boss.setDisplaySize(448, 504);
  boss.setImmovable(true);
  boss.body.allowGravity = false;
  boss.setFlipX(true);
  boss.body.setSize(116, 136).setOffset(18, 40);

  bossBodyHitbox = scene.add.zone(boss.x - 140, GROUND_Y - 230, 380, 340);
  scene.physics.add.existing(bossBodyHitbox, true);
  bossLegHitbox = scene.add.zone(boss.x - 96, GROUND_Y - 84, 176, 156);
  scene.physics.add.existing(bossLegHitbox, true);

  scene.physics.add.overlap(player, bossBodyHitbox, () => {
    handlePlayerHit(scene);
  });
  scene.physics.add.overlap(player, bossShockwaves, () => {
    handlePlayerHit(scene);
  });
  scene.physics.add.overlap(player, bossProjectiles, (_, proj) => {
    if (!proj.active) return;
    if (punchHitbox.active && !proj.getData('reflected')) {
      reflectBossProjectile(proj);
      return;
    }
    if (proj.getData('reflected')) return;
    proj.destroy();
    handlePlayerHit(scene);
  });
  scene.physics.add.overlap(punchHitbox, bossProjectiles, (_, proj) => {
    if (!proj.active || proj.getData('reflected')) return;
    reflectBossProjectile(proj);
  });
  scene.physics.add.overlap(bossBodyHitbox, bossProjectiles, (_, obj) => {
    const proj = obj;
    if (!proj || !proj.active || !proj.getData('reflected')) return;
    proj.destroy();
    damageBoss(scene, 1);
  });
  scene.physics.add.overlap(punchHitbox, bossLegHitbox, () => {
    if (!punchHitbox.active) return;
    damageBoss(scene, 1);
  });

  if (!bossHealthMeterBack) {
    bossHealthMeterBack = scene.add.rectangle(scene.scale.width - 232, 20, 200, 24, 0x000000, 1)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(72);
    bossHealthMeterFill = scene.add.rectangle(scene.scale.width - 228, 24, 192, 16, 0xd8483e, 1)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(73);
  }
  if (!playerHealthMeterBack) {
    playerHealthMeterBack = scene.add.rectangle(20, 20, 140, 24, 0x000000, 1)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(72);
    playerHealthMeterFill = scene.add.rectangle(24, 24, 132, 16, 0xd8483e, 1)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(73);
  }

  resetBossEncounter(scene, true);
}

function clearBossActors(scene) {
  if (boss) {
    boss.destroy();
    boss = null;
  }
  if (bossLegHitbox) {
    bossLegHitbox.destroy();
    bossLegHitbox = null;
  }
  if (bossBodyHitbox) {
    bossBodyHitbox.destroy();
    bossBodyHitbox = null;
  }
  if (bossExitHole) {
    bossExitHole.destroy();
    bossExitHole = null;
  }
  if (bossProjectiles) {
    bossProjectiles.clear(true, true);
  }
  if (bossShockwaves) {
    bossShockwaves.clear(true, true);
  }
  if (bossHealthMeterBack) {
    bossHealthMeterBack.setVisible(false);
  }
  if (bossHealthMeterFill) {
    bossHealthMeterFill.setVisible(false);
  }
  if (playerHealthMeterBack) {
    playerHealthMeterBack.setVisible(false);
  }
  if (playerHealthMeterFill) {
    playerHealthMeterFill.setVisible(false);
  }
  isBossDefeated = false;
  isBossExitTriggered = false;
  bossArena = null;
}

function resetBossEncounter(scene, fullReset) {
  if (!boss || currentLevel !== 5) return;

  if (fullReset) {
    bossHealth = BOSS_MAX_HP;
    bossDamageInvulnUntil = 0;
    bossAttackPatternIndex = 0;
    isBossDefeated = false;
    isBossExitTriggered = false;
  }
  bossNextAttackAt = scene.time.now + 900;
  boss.clearTint();
  boss.setAlpha(1);
  boss.setAngle(0);
  boss.setVisible(true);
  boss.body.enable = true;
  if (bossExitHole) {
    bossExitHole.destroy();
    bossExitHole = null;
  }
  if (bossProjectiles) {
    bossProjectiles.clear(true, true);
  }
  if (bossShockwaves) {
    bossShockwaves.clear(true, true);
  }
  updateBossHud();
  updatePlayerHealthHud();
}

function updateBossHud() {
  if (!bossHealthMeterBack || !bossHealthMeterFill) return;
  const show = currentLevel === 5 && !isGameComplete && !isBossDefeated;
  bossHealthMeterBack.setVisible(show);
  bossHealthMeterFill.setVisible(show);
  if (!show) return;

  const ratio = Phaser.Math.Clamp(bossHealth / BOSS_MAX_HP, 0, 1);
  bossHealthMeterFill.displayWidth = 192 * ratio;
}

function updatePlayerHealthHud() {
  if (!playerHealthMeterBack || !playerHealthMeterFill) return;
  const show = currentLevel === 5 && !isGameComplete && !isBossDefeated;
  playerHealthMeterBack.setVisible(show);
  playerHealthMeterFill.setVisible(show);
  if (!show) return;

  const ratio = Phaser.Math.Clamp(playerArmor / BOSS_PLAYER_ARMOR_MAX, 0, 1);
  playerHealthMeterFill.displayWidth = 132 * ratio;
}

function reflectBossProjectile(proj) {
  if (!proj || !proj.active || proj.getData('reflected')) return;
  proj.setData('reflected', true);
  proj.setTint(0xfff4d6);
  proj.setVelocity(
    Math.sign(boss.x - proj.x) * 560,
    -300
  );
}

function damageBoss(scene, amount) {
  if (!boss || currentLevel !== 5 || isBossDefeated) return;
  if (scene.time.now < bossDamageInvulnUntil) return;
  bossDamageInvulnUntil = scene.time.now + BOSS_HIT_INVULN_MS;
  bossHealth = Math.max(0, bossHealth - amount);
  boss.setTint(0xd8483e);
  scene.time.delayedCall(120, () => {
    if (boss) boss.clearTint();
  });
  updateBossHud();

  if (bossHealth > 0) return;
  isBossDefeated = true;
  boss.body.enable = false;
  if (bossLegHitbox) {
    bossLegHitbox.destroy();
    bossLegHitbox = null;
  }
  if (bossBodyHitbox) {
    bossBodyHitbox.destroy();
    bossBodyHitbox = null;
  }
  if (bossProjectiles) bossProjectiles.clear(true, true);
  if (bossShockwaves) bossShockwaves.clear(true, true);
  updateBossHud();
  updatePlayerHealthHud();
  scene.tweens.add({
    targets: boss,
    x: boss.x - 80,
    y: GROUND_Y + 52,
    angle: -86,
    duration: 700,
    ease: 'Quad.easeIn',
    onComplete: () => {
      spawnFireworks(scene);
      const holeX = boss.x + 30;
      boss.setVisible(false);
      spawnBossExitHole(scene, holeX);
      if (levelBannerText) levelBannerText.destroy();
      levelBannerText = scene.add.text(
        scene.cameras.main.scrollX + scene.cameras.main.width / 2 - 170,
        scene.cameras.main.scrollY + 120,
        'Jump Into The Hole!',
        {
          fontFamily: 'Patrick Hand',
          fontSize: '40px',
          color: '#1c1b19',
          backgroundColor: '#f6f2e8',
          padding: { x: 16, y: 8 },
        }
      );
    },
  });
}

function updateBossEncounter(scene, time) {
  if (currentLevel !== 5 || !boss || isLevelTransitioning) return;

  if (isBossDefeated) {
    if (!bossExitHole || isBossExitTriggered || !player || !player.body) return;
    const pRect = new Phaser.Geom.Rectangle(player.body.x, player.body.y, player.body.width, player.body.height);
    const holeRectData = bossExitHole.getData('entryRect');
    const hRect = new Phaser.Geom.Rectangle(
      holeRectData.x,
      holeRectData.y,
      holeRectData.width,
      holeRectData.height
    );
    const enteredHole = Phaser.Geom.Intersects.RectangleToRectangle(pRect, hRect);
    if (enteredHole) {
      triggerBossHoleTransition(scene);
    }
    return;
  }

  if (bossLegHitbox && bossLegHitbox.body) {
    bossLegHitbox.body.x = boss.x - 96;
    bossLegHitbox.body.y = GROUND_Y - 84;
  }
  if (bossBodyHitbox && bossBodyHitbox.body) {
    bossBodyHitbox.body.x = boss.x - 140;
    bossBodyHitbox.body.y = GROUND_Y - 230;
  }

  bossProjectiles.children.iterate((proj) => {
    if (!proj || !proj.active) return;
    if (proj.y > WORLD_HEIGHT + 120 || proj.x < (bossArena.x - 200) || proj.x > (bossArena.x + bossArena.width + 200)) {
      proj.destroy();
    }
  });
  bossShockwaves.children.iterate((wave) => {
    if (!wave || !wave.active) return;
    if (wave.x < bossArena.x - 60 || wave.x > bossArena.x + bossArena.width + 60) {
      wave.destroy();
    }
  });

  if (time < bossNextAttackAt) return;
  bossNextAttackAt = time + Phaser.Math.Between(BOSS_ATTACK_INTERVAL_MIN, BOSS_ATTACK_INTERVAL_MAX);
  const nextPattern = bossAttackPatternIndex % 2;
  bossAttackPatternIndex += 1;
  if (nextPattern === 0) {
    bossStomp(scene);
  } else {
    bossShootFireball(scene);
  }
}

function bossStomp(scene) {
  if (!boss || !boss.active) return;
  scene.tweens.add({
    targets: boss,
    y: GROUND_Y - 20,
    duration: 130,
    yoyo: true,
    ease: 'Quad.easeIn',
    onYoyo: () => {
      spawnShockwave(scene, -1);
      spawnShockwave(scene, 1);
    },
  });
}

function spawnShockwave(scene, dir) {
  if (!boss || !boss.active) return;
  const wave = bossShockwaves.create(boss.x + dir * 36, GROUND_Y - 10, 'boss_shockwave');
  wave.setOrigin(0.5, 1);
  wave.body.allowGravity = false;
  wave.setVelocityX(dir * BOSS_SHOCKWAVE_SPEED);
  wave.setImmovable(true);
  wave.setDisplaySize(54, 36);
  wave.body.setSize(44, 24).setOffset(4, 8);
}

function bossShootFireball(scene) {
  if (!boss || !boss.active) return;
  const mouthX = boss.x - 106;
  const mouthY = boss.y - 200;
  const fireball = bossProjectiles.create(mouthX, mouthY, 'boss_fireball');
  fireball.body.setCircle(36, 12, 12);
  fireball.setData('reflected', false);
  fireball.setBounce(0);
  fireball.body.allowGravity = true;
  fireball.body.gravity.y = 520;

  const speed = Phaser.Math.Between(BOSS_FIREBALL_SPEED_MIN, BOSS_FIREBALL_SPEED_MAX);
  const angleDeg = Phaser.Math.Between(BOSS_FIREBALL_ANGLE_MIN, BOSS_FIREBALL_ANGLE_MAX);
  const angleRad = Phaser.Math.DegToRad(angleDeg);
  fireball.setVelocity(Math.cos(angleRad) * speed, Math.sin(angleRad) * speed);
}

function spawnBossExitHole(scene, x) {
  if (bossExitHole) {
    bossExitHole.destroy();
  }
  bossExitHole = scene.physics.add.staticImage(x, GROUND_Y - 4, 'boss_hole');
  bossExitHole.setOrigin(0.5, 0.5);
  bossExitHole.setDisplaySize(190, 58);
  bossExitHole.setData('entryRect', {
    x: x - 86,
    y: GROUND_Y - 42,
    width: 172,
    height: 74,
  });
  bossExitHole.refreshBody();
}

function triggerBossHoleTransition(scene) {
  if (isBossExitTriggered) return;
  isBossExitTriggered = true;
  isLevelTransitioning = true;
  endAttack();
  player.setAcceleration(0, 0);
  player.setVelocity(0, 260);
  scene.tweens.add({
    targets: player,
    alpha: 0.05,
    duration: 360,
    ease: 'Quad.easeIn',
    onComplete: () => {
      player.setAlpha(1);
      loadLevel(scene, 6, true);
    },
  });
}

function spawnFireworks(scene) {
  const cam = scene.cameras.main;
  const screenY = cam.scrollY + cam.height * 0.45;
  const positions = [
    { x: player.x - 150, y: screenY + 30 },
    { x: player.x, y: screenY - 20 },
    { x: player.x + 150, y: screenY + 20 },
  ];
  const colors = [0xd8483e, 0xf2b705, 0x66c2ff, 0x9be564, 0xfff4d6];

  positions.forEach((pos, idx) => {
    scene.time.delayedCall(idx * 180, () => {
      const flash = scene.add.circle(pos.x, pos.y, 8, 0xfff4d6, 0.9).setDepth(65);
      scene.tweens.add({
        targets: flash,
        scale: 3.2,
        alpha: 0,
        duration: 220,
        ease: 'Quad.easeOut',
        onComplete: () => flash.destroy(),
      });

      const sparkCount = 34;
      for (let i = 0; i < sparkCount; i += 1) {
        const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
        const distance = Phaser.Math.Between(100, 230);
        const duration = Phaser.Math.Between(650, 1050);
        const spark = scene.add.circle(
          pos.x,
          pos.y,
          Phaser.Math.Between(2, 4),
          Phaser.Utils.Array.GetRandom(colors),
          1
        ).setDepth(65);

        scene.tweens.add({
          targets: spark,
          x: pos.x + Math.cos(angle) * distance,
          y: pos.y + Math.sin(angle) * distance + Phaser.Math.Between(20, 110),
          scale: 0.2,
          alpha: 0,
          duration,
          ease: 'Cubic.easeOut',
          onComplete: () => spark.destroy(),
        });
      }
    });
  });
}


function updatePlayerAnimation(time) {
  if (!player || !player.body) return;
  if (time < attackUntil) {
    if (player.texture.key !== 'player_attack') {
      player.setTexture('player_attack');
    }
    return;
  }
  const moving = Math.abs(player.body.velocity.x) > 20;
  const grounded = player.body.blocked.down;
  if (moving && grounded) {
    const frame = Math.floor(time / 150) % 2 === 0 ? 'player_walk1' : 'player_walk2';
    if (player.texture.key !== frame) {
      player.setTexture(frame);
    }
  } else if (player.texture.key !== 'player_idle') {
    player.setTexture('player_idle');
  }
}

function drawWobblyRect(gfx, x, y, w, h, wobble, steps) {
  const points = [];
  const top = buildWobblyLine(x, y, x + w, y, steps, wobble, true);
  const right = buildWobblyLine(x + w, y, x + w, y + h, steps, wobble, false);
  const bottom = buildWobblyLine(x + w, y + h, x, y + h, steps, wobble, true);
  const left = buildWobblyLine(x, y + h, x, y, steps, wobble, false);
  points.push(...top, ...right, ...bottom, ...left);

  gfx.beginPath();
  gfx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) {
    gfx.lineTo(points[i].x, points[i].y);
  }
  gfx.closePath();
  gfx.strokePath();
}

function buildWobblyLine(x1, y1, x2, y2, steps, wobble, horizontal) {
  const points = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = Phaser.Math.Linear(x1, x2, t);
    const y = Phaser.Math.Linear(y1, y2, t);
    const jitter = (Phaser.Math.RND.frac() - 0.5) * wobble;
    if (horizontal) {
      points.push({ x, y: y + jitter });
    } else {
      points.push({ x: x + jitter, y });
    }
  }
  return points;
}

function drawWobblyCircle(gfx, cx, cy, radius, segments, wobble) {
  const points = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = (i / segments) * Math.PI * 2;
    const jitter = (Phaser.Math.RND.frac() - 0.5) * wobble;
    const r = radius + jitter;
    points.push({
      x: cx + Math.cos(t) * r,
      y: cy + Math.sin(t) * r,
    });
  }
  gfx.beginPath();
  gfx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) {
    gfx.lineTo(points[i].x, points[i].y);
  }
  gfx.closePath();
  gfx.strokePath();
}

function drawWobblyStickFigure(gfx, x, y, height, wobble) {
  const headToBody = 4;
  const torsoEnd = y + height * 0.45;
  const hip = y + height * 0.75;

  drawWobblySegment(gfx, x, y + headToBody, x, torsoEnd, 6, wobble, false);
  drawWobblySegment(gfx, x - 20, y + 16, x + 20, y + 20, 6, wobble, true);
  drawWobblySegment(gfx, x, torsoEnd, x - 14, hip + 18, 6, wobble, false);
  drawWobblySegment(gfx, x, torsoEnd, x + 14, hip + 18, 6, wobble, false);
}

function createPlayerTexture(scene, key, legBias, armDrop, swordAngleDeg) {
  const gfx = scene.add.graphics();
  gfx.lineStyle(5, 0x1c1b19, 1);
  drawWobblyCircle(gfx, 28, 16, 13, 18, 1.6);

  // Arms and torso in the reference pose.
  drawWobblySegment(gfx, 28, 28, 28, 62, 6, 1.2, false);
  drawWobblySegment(gfx, 28, 40, 6, 64, 6, 1.2, false);
  drawWobblySegment(gfx, 28, 40, 52, 52 + armDrop, 6, 1.2, true);

  // Legs with a simple walk sway.
  drawWobblySegment(gfx, 28, 62, 14 - legBias, 86, 6, 1.2, false);
  drawWobblySegment(gfx, 28, 62, 38 + legBias, 86, 6, 1.2, false);
  drawWobblySegment(gfx, 10 - legBias, 86, 20 - legBias, 86, 3, 1.0, true);
  drawWobblySegment(gfx, 34 + legBias, 86, 44 + legBias, 86, 3, 1.0, true);

  // Sword hand and sword on right.
  gfx.lineStyle(4, 0x1c1b19, 1);
  // Handle and guard (start at hand).
  drawWobblySegment(gfx, 52, 52 + armDrop, 52, 44 + armDrop, 4, 0.9, false);
  drawWobblySegment(gfx, 44, 44 + armDrop, 60, 44 + armDrop, 3, 0.9, true);
  drawWobblySegment(gfx, 52, 44 + armDrop, 52, 38 + armDrop, 3, 0.9, false);

  // Full blade with a filled shape + outline (angleable).
  const bladeBase = { x: 52, y: 38 + armDrop };
  const bladeLen = 30;
  const bladeHalf = 6;
  const angle = Phaser.Math.DegToRad(swordAngleDeg);
  const dir = { x: Math.cos(angle), y: Math.sin(angle) };
  const perp = { x: -dir.y, y: dir.x };
  const tip = { x: bladeBase.x + dir.x * bladeLen, y: bladeBase.y + dir.y * bladeLen };
  const baseLeft = { x: bladeBase.x + perp.x * bladeHalf, y: bladeBase.y + perp.y * bladeHalf };
  const baseRight = { x: bladeBase.x - perp.x * bladeHalf, y: bladeBase.y - perp.y * bladeHalf };

  gfx.fillStyle(0xf9f5ec, 1);
  gfx.beginPath();
  gfx.moveTo(baseLeft.x, baseLeft.y);
  gfx.lineTo(tip.x, tip.y);
  gfx.lineTo(baseRight.x, baseRight.y);
  gfx.closePath();
  gfx.fillPath();

  gfx.lineStyle(4, 0x1c1b19, 1);
  drawWobblySegment(gfx, baseLeft.x, baseLeft.y, tip.x, tip.y, 4, 0.9, false);
  drawWobblySegment(gfx, tip.x, tip.y, baseRight.x, baseRight.y, 4, 0.9, false);
  drawWobblySegment(gfx, baseLeft.x, baseLeft.y, baseRight.x, baseRight.y, 3, 0.9, true);
  drawWobblySegment(gfx, bladeBase.x + dir.x * 6, bladeBase.y + dir.y * 6, bladeBase.x + dir.x * 22, bladeBase.y + dir.y * 22, 4, 0.6, false);
  gfx.generateTexture(key, 64, 96);
  gfx.destroy();
}

function createLegacyGroundEnemyTexture(scene, key, legSwing = 0, armSwing = 0) {
  const enemyGfx = scene.add.graphics();
  const ink = 0x1c1b19;
  const red = 0xd8483e;

  enemyGfx.lineStyle(4, ink, 1);
  drawWobblyCircle(enemyGfx, 36, 26, 18, 20, 2.0);

  enemyGfx.beginPath();
  enemyGfx.moveTo(16, 28);
  enemyGfx.lineTo(52, 30);
  enemyGfx.lineTo(50, 42);
  enemyGfx.lineTo(16, 40);
  enemyGfx.closePath();
  enemyGfx.strokePath();

  enemyGfx.lineStyle(3, ink, 1);
  for (let i = 0; i < 6; i += 1) {
    const x = 20 + i * 5;
    enemyGfx.beginPath();
    enemyGfx.moveTo(x, 30);
    enemyGfx.lineTo(x + 2, 35);
    enemyGfx.lineTo(x + 4, 30);
    enemyGfx.closePath();
    enemyGfx.strokePath();
  }
  for (let i = 0; i < 5; i += 1) {
    const x = 22 + i * 5;
    enemyGfx.beginPath();
    enemyGfx.moveTo(x, 40);
    enemyGfx.lineTo(x + 2, 35);
    enemyGfx.lineTo(x + 4, 40);
    enemyGfx.closePath();
    enemyGfx.strokePath();
  }

  enemyGfx.lineStyle(4, ink, 1);
  drawWobblyCircle(enemyGfx, 46, 20, 4, 10, 1.0);
  enemyGfx.fillStyle(ink, 1);
  enemyGfx.fillCircle(47, 20, 2);
  enemyGfx.lineStyle(4, red, 1);
  drawWobblySegment(enemyGfx, 36, 14, 48, 12, 3, 0.8, true);

  enemyGfx.lineStyle(4, ink, 1);
  drawWobblyCircle(enemyGfx, 30, 58, 18, 18, 2.0);
  enemyGfx.fillStyle(0xf9f5ec, 1);
  enemyGfx.fillEllipse(30, 60, 24, 20);
  enemyGfx.lineStyle(3, ink, 1);
  enemyGfx.strokeEllipse(30, 60, 24, 20);

  enemyGfx.lineStyle(4, ink, 1);
  drawWobblySegment(enemyGfx, 18, 56, 10, 60 + armSwing, 3, 0.8, true);
  drawWobblySegment(enemyGfx, 40, 56, 48, 60 - armSwing, 3, 0.8, true);

  drawWobblySegment(enemyGfx, 22, 72, 18 - legSwing, 88, 3, 0.8, false);
  drawWobblySegment(enemyGfx, 36, 72, 40 + legSwing, 88, 3, 0.8, false);
  drawWobblySegment(enemyGfx, 12 - legSwing, 88, 22 - legSwing, 88, 2, 0.6, true);
  drawWobblySegment(enemyGfx, 34 + legSwing, 88, 44 + legSwing, 88, 2, 0.6, true);

  enemyGfx.lineStyle(4, ink, 1);
  drawWobblySegment(enemyGfx, 44, 66, 60, 72, 4, 1.0, true);
  drawWobblySegment(enemyGfx, 60, 72, 52, 84, 4, 1.0, false);
  enemyGfx.lineStyle(3, red, 1);
  drawWobblySegment(enemyGfx, 50, 70, 54, 66, 2, 0.6, false);
  drawWobblySegment(enemyGfx, 46, 76, 50, 72, 2, 0.6, false);
  drawWobblySegment(enemyGfx, 32, 36, 28, 26, 3, 0.8, false);
  drawWobblySegment(enemyGfx, 38, 38, 34, 28, 3, 0.8, false);

  enemyGfx.generateTexture(key, 64, 96);
  enemyGfx.destroy();
}

function createTrexEnemyTexture(scene, key, legSwing = 0, headBob = 0) {
  const gfx = scene.add.graphics();
  const ink = 0x1c1b19;
  const body = 0xf9f5ec;
  const red = 0xd8483e;

  // Torso and belly.
  gfx.lineStyle(4, ink, 1);
  drawWobblyCircle(gfx, 28, 56, 20, 22, 1.8);
  gfx.fillStyle(body, 1);
  gfx.fillEllipse(28, 58, 28, 22);
  gfx.lineStyle(3, ink, 1);
  gfx.strokeEllipse(28, 58, 28, 22);

  // Tail.
  gfx.lineStyle(4, ink, 1);
  drawWobblySegment(gfx, 12, 58, -6, 50, 4, 1.0, true);
  drawWobblySegment(gfx, -6, 50, 12, 46, 4, 1.0, false);

  // Neck and head (kept safely inside texture bounds).
  gfx.lineStyle(4, ink, 1);
  drawWobblySegment(gfx, 40, 44, 46, 34 + headBob, 4, 1.0, false);
  drawWobblyCircle(gfx, 50, 28 + headBob, 11, 16, 1.2);

  // Open mouth cavity.
  const mouthPoints = [
    { x: 43, y: 31 + headBob },
    { x: 59, y: 34 + headBob },
    { x: 56, y: 45 + headBob },
    { x: 41, y: 41 + headBob },
  ];
  gfx.fillStyle(0x8b1d1d, 0.9);
  gfx.beginPath();
  gfx.moveTo(mouthPoints[0].x, mouthPoints[0].y);
  for (let i = 1; i < mouthPoints.length; i += 1) {
    gfx.lineTo(mouthPoints[i].x, mouthPoints[i].y);
  }
  gfx.closePath();
  gfx.fillPath();

  gfx.lineStyle(3, ink, 1);
  for (let i = 0; i < mouthPoints.length; i += 1) {
    const next = (i + 1) % mouthPoints.length;
    drawWobblySegment(
      gfx,
      mouthPoints[i].x,
      mouthPoints[i].y,
      mouthPoints[next].x,
      mouthPoints[next].y,
      3,
      0.6,
      false
    );
  }

  // Upper and lower teeth.
  gfx.fillStyle(0xfff4d6, 1);
  for (let i = 0; i < 5; i += 1) {
    const tx = 44.8 + i * 2.9;
    gfx.beginPath();
    gfx.moveTo(tx, 33.9 + headBob);
    gfx.lineTo(tx + 1.2, 36.9 + headBob);
    gfx.lineTo(tx + 2.4, 33.9 + headBob);
    gfx.closePath();
    gfx.fillPath();
  }
  for (let i = 0; i < 4; i += 1) {
    const tx = 45.8 + i * 3.0;
    gfx.beginPath();
    gfx.moveTo(tx, 41.9 + headBob);
    gfx.lineTo(tx + 1.2, 39.1 + headBob);
    gfx.lineTo(tx + 2.4, 41.9 + headBob);
    gfx.closePath();
    gfx.fillPath();
  }

  // Eye and brow.
  gfx.lineStyle(3, ink, 1);
  drawWobblyCircle(gfx, 54, 24 + headBob, 2.4, 8, 0.6);
  gfx.fillStyle(ink, 1);
  gfx.fillCircle(54, 24 + headBob, 1.3);
  gfx.lineStyle(3, red, 1);
  drawWobblySegment(gfx, 49, 19 + headBob, 57, 18 + headBob, 3, 0.6, true);

  // Tiny T-rex arms.
  gfx.lineStyle(4, ink, 1);
  drawWobblySegment(gfx, 40, 56, 47, 53, 3, 0.8, true);
  drawWobblySegment(gfx, 44, 60, 50, 58, 3, 0.8, true);

  // Legs (animated swing).
  drawWobblySegment(gfx, 22, 72, 18 - legSwing, 92, 4, 1.0, false);
  drawWobblySegment(gfx, 34, 72, 38 + legSwing, 92, 4, 1.0, false);
  drawWobblySegment(gfx, 12 - legSwing, 92, 22 - legSwing, 92, 2, 0.8, true);
  drawWobblySegment(gfx, 32 + legSwing, 92, 44 + legSwing, 92, 2, 0.8, true);

  // Back spikes.
  gfx.lineStyle(3, red, 1);
  drawWobblySegment(gfx, 20, 40, 18, 34, 2, 0.6, false);
  drawWobblySegment(gfx, 28, 36, 26, 30, 2, 0.6, false);
  drawWobblySegment(gfx, 36, 38, 34, 32, 2, 0.6, false);

  gfx.generateTexture(key, 64, 96);
  gfx.destroy();
}

function createBossTrexTexture(scene, key, scale = 1) {
  const gfx = scene.add.graphics();
  gfx.setScale(scale);
  const ink = 0x1c1b19;
  const bone = 0xf6efe2;
  const red = 0xd8483e;

  // Massive body and belly.
  gfx.lineStyle(8, ink, 1);
  drawWobblyCircle(gfx, 80, 108, 42, 26, 2.4);
  gfx.fillStyle(bone, 1);
  gfx.fillEllipse(80, 114, 62, 54);
  gfx.lineStyle(5, ink, 0.95);
  gfx.strokeEllipse(80, 114, 62, 54);

  // Big sweeping tail.
  gfx.lineStyle(8, ink, 1);
  drawWobblySegment(gfx, 40, 108, 2, 92, 7, 1.6, true);
  drawWobblySegment(gfx, 2, 92, 10, 78, 4, 1.3, false);
  drawWobblySegment(gfx, 10, 78, 36, 90, 5, 1.3, true);

  // Neck and distinct T-rex head silhouette.
  gfx.lineStyle(8, ink, 1);
  drawWobblySegment(gfx, 106, 84, 126, 60, 6, 1.4, false);
  const headPoints = [
    { x: 112, y: 54 },
    { x: 154, y: 62 },
    { x: 148, y: 90 },
    { x: 118, y: 84 },
  ];
  gfx.beginPath();
  gfx.moveTo(headPoints[0].x, headPoints[0].y);
  for (let i = 1; i < headPoints.length; i += 1) {
    gfx.lineTo(headPoints[i].x, headPoints[i].y);
  }
  gfx.closePath();
  gfx.strokePath();

  // Open mouth cavity.
  const mouth = [
    { x: 116, y: 66 },
    { x: 150, y: 72 },
    { x: 144, y: 88 },
    { x: 114, y: 82 },
  ];
  gfx.fillStyle(0x8b1d1d, 0.94);
  gfx.beginPath();
  gfx.moveTo(mouth[0].x, mouth[0].y);
  for (let i = 1; i < mouth.length; i += 1) {
    gfx.lineTo(mouth[i].x, mouth[i].y);
  }
  gfx.closePath();
  gfx.fillPath();

  gfx.lineStyle(4, ink, 1);
  for (let i = 0; i < mouth.length; i += 1) {
    const next = (i + 1) % mouth.length;
    drawWobblySegment(gfx, mouth[i].x, mouth[i].y, mouth[next].x, mouth[next].y, 4, 0.8, false);
  }

  // Teeth.
  gfx.fillStyle(0xfff4d6, 1);
  for (let i = 0; i < 7; i += 1) {
    const tx = 118 + i * 4.2;
    gfx.beginPath();
    gfx.moveTo(tx, 71);
    gfx.lineTo(tx + 1.6, 76);
    gfx.lineTo(tx + 3.2, 71);
    gfx.closePath();
    gfx.fillPath();
  }
  for (let i = 0; i < 6; i += 1) {
    const tx = 119 + i * 4.4;
    gfx.beginPath();
    gfx.moveTo(tx, 83);
    gfx.lineTo(tx + 1.6, 78.8);
    gfx.lineTo(tx + 3.2, 83);
    gfx.closePath();
    gfx.fillPath();
  }

  // Eye and angry brow.
  gfx.lineStyle(4, ink, 1);
  drawWobblyCircle(gfx, 138, 61, 3.4, 10, 0.8);
  gfx.fillStyle(ink, 1);
  gfx.fillCircle(138, 61, 2);
  gfx.lineStyle(4, red, 1);
  drawWobblySegment(gfx, 130, 53, 143, 50, 4, 0.8, true);

  // Tiny forearms.
  gfx.lineStyle(6, ink, 1);
  drawWobblySegment(gfx, 104, 106, 118, 98, 4, 1.0, true);
  drawWobblySegment(gfx, 106, 118, 120, 112, 4, 1.0, true);

  // Powerful legs.
  gfx.lineStyle(8, ink, 1);
  drawWobblySegment(gfx, 70, 142, 58, 174, 5, 1.2, false);
  drawWobblySegment(gfx, 92, 142, 100, 174, 5, 1.2, false);
  drawWobblySegment(gfx, 46, 174, 66, 174, 3, 0.9, true);
  drawWobblySegment(gfx, 92, 174, 112, 174, 3, 0.9, true);

  // Back spikes for style continuity.
  gfx.lineStyle(4, red, 1);
  drawWobblySegment(gfx, 64, 70, 58, 58, 3, 0.8, false);
  drawWobblySegment(gfx, 80, 66, 74, 54, 3, 0.8, false);
  drawWobblySegment(gfx, 96, 70, 90, 58, 3, 0.8, false);

  gfx.generateTexture(key, Math.round(160 * scale), Math.round(180 * scale));
  gfx.destroy();
}

function getGroundEnemyTextureKey(style, frame) {
  const stylePrefix = style === 'legacy' ? 'enemy_legacy' : 'enemy_trex';
  return `${stylePrefix}_walk${frame}`;
}

function drawWobblySegment(gfx, x1, y1, x2, y2, steps, wobble, horizontalHint) {
  const points = buildWobblyLine(x1, y1, x2, y2, steps, wobble, horizontalHint);
  gfx.beginPath();
  gfx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) {
    gfx.lineTo(points[i].x, points[i].y);
  }
  gfx.strokePath();
}
