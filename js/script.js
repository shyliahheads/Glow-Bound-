
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const levelNumber = document.getElementById("levelNumber");
const scoreDisplay = document.getElementById("score");
const bestDisplay = document.getElementById("bestScore");
const startScreen = document.getElementById("startScreen");
const messageScreen = document.getElementById("messageScreen");
const messageEyebrow = document.getElementById("messageEyebrow");
const messageTitle = document.getElementById("messageTitle");
const messageText = document.getElementById("messageText");
const startButton = document.getElementById("startButton");
const messageButton = document.getElementById("messageButton");
const restartButton = document.getElementById("restartButton");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;

const GRAVITY = 0.55;
const MOVE_SPEED = 4;
const JUMP_POWER = 11.5;

const levels = [
  {
    platforms: [
      { x: 0, y: 480, w: 360, h: 60 },
      { x: 430, y: 425, w: 150, h: 24 },
      { x: 650, y: 365, w: 150, h: 24 },
      { x: 870, y: 420, w: 170, h: 24 },
      { x: 1110, y: 350, w: 150, h: 24 },
      { x: 1350, y: 430, w: 250, h: 60 }
    ],
    coins: [
      { x: 490, y: 385 },
      { x: 710, y: 325 },
      { x: 930, y: 380 },
      { x: 1170, y: 310 }
    ],
    hazards: [
      { x: 270, y: 464, w: 38, h: 16 },
      { x: 1450, y: 414, w: 42, h: 16 }
    ],
    checkpoint: { x: 1130, y: 350 },
    finish: { x: 1530, y: 370 }
  },

  {
    platforms: [
      { x: 0, y: 480, w: 260, h: 60 },
      { x: 330, y: 420, w: 130, h: 24 },
      { x: 530, y: 350, w: 130, h: 24 },
      { x: 730, y: 410, w: 130, h: 24 },
      { x: 930, y: 330, w: 150, h: 24 },
      { x: 1150, y: 390, w: 130, h: 24 },
      { x: 1370, y: 450, w: 260, h: 60 }
    ],
    coins: [
      { x: 370, y: 380 },
      { x: 570, y: 310 },
      { x: 770, y: 370 },
      { x: 980, y: 290 },
      { x: 1200, y: 350 }
    ],
    hazards: [
      { x: 170, y: 464, w: 42, h: 16 },
      { x: 1450, y: 434, w: 45, h: 16 }
    ],
    checkpoint: { x: 1160, y: 390 },
    finish: { x: 1530, y: 390 }
  },

  {
    platforms: [
      { x: 0, y: 480, w: 230, h: 60 },
      { x: 300, y: 420, w: 120, h: 24 },
      { x: 480, y: 350, w: 120, h: 24 },
      { x: 660, y: 410, w: 120, h: 24 },
      { x: 840, y: 330, w: 120, h: 24 },
      { x: 1020, y: 390, w: 120, h: 24 },
      { x: 1200, y: 320, w: 120, h: 24 },
      { x: 1400, y: 440, w: 250, h: 50 }
    ],
    coins: [
      { x: 335, y: 380 },
      { x: 515, y: 310 },
      { x: 695, y: 370 },
      { x: 875, y: 290 },
      { x: 1055, y: 350 },
      { x: 1235, y: 280 }
    ],
    hazards: [
      { x: 90, y: 464, w: 42, h: 16 },
      { x: 1460, y: 424, w: 45, h: 16 }
    ],
    checkpoint: { x: 1210, y: 320 },
    finish: { x: 1540, y: 380 }
  }
];

let currentLevel = 0;
let score = 0;
let bestScore = Number(localStorage.getItem("glowboundBest")) || 0;

let gameRunning = false;
let cameraX = 0;
let lastTime = 0;

let collectedCoins = [];
let checkpointReached = false;
let jumpQueued = false;

const keys = {};

const player = {
  x: 60,
  y: 420,
  w: 24,
  h: 28,
  vx: 0,
  vy: 0,
  grounded: false
};

function level() {
  return levels[currentLevel];
}

function updateStats() {
  levelNumber.textContent = currentLevel + 1;
  scoreDisplay.textContent = score;
  bestDisplay.textContent = bestScore;
}

function resetPlayer() {
  player.x = 60;
  player.y = 420;
  player.vx = 0;
  player.vy = 0;
  player.grounded = false;

  cameraX = 0;
}

function loadLevel() {
  collectedCoins = [];
  checkpointReached = false;
  jumpQueued = false;

  resetPlayer();
  updateStats();
}

function startGame() {
  score = 0;
  currentLevel = 0;

  loadLevel();

  startScreen.classList.add("hidden");
  messageScreen.classList.add("hidden");

  gameRunning = true;
  lastTime = 0;

  updateStats();
}

function showMessage(eyebrow, title, text, buttonText) {
  gameRunning = false;

  messageEyebrow.textContent = eyebrow;
  messageTitle.textContent = title;
  messageText.textContent = text;
  messageButton.textContent = buttonText;

  messageScreen.classList.remove("hidden");
}

function respawn() {
  if (checkpointReached) {
    player.x = level().checkpoint.x;
    player.y = level().checkpoint.y - player.h;
  } else {
    player.x = 60;
    player.y = 420;
  }

  player.vx = 0;
  player.vy = 0;
  player.grounded = false;
}

function rectangleCollision(a, b) {
  return a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y;
}

function update(deltaScale) {
  const oldY = player.y;

  player.vx = 0;

  if (keys.ArrowLeft || keys.a || keys.A) {
    player.vx = -MOVE_SPEED;
  }

  if (keys.ArrowRight || keys.d || keys.D) {
    player.vx = MOVE_SPEED;
  }

  // Jump once when the jump key is pressed.
  if (jumpQueued && player.grounded) {
    player.vy = -JUMP_POWER;
    player.grounded = false;
  }

  jumpQueued = false;

  player.x += player.vx * deltaScale;
  player.x = Math.max(0, player.x);

  player.y += player.vy * deltaScale;
  player.vy += GRAVITY * deltaScale;

  player.grounded = false;

  // Check whether the player lands on a platform.
  for (const platform of level().platforms) {
    const wasAbove = oldY + player.h <= platform.y;

    const nowTouches = player.y + player.h >= platform.y;

    const horizontalOverlap =
      player.x + player.w > platform.x &&
      player.x < platform.x + platform.w;

    if (
      wasAbove &&
      nowTouches &&
      horizontalOverlap &&
      player.vy >= 0
    ) {
      player.y = platform.y - player.h;
      player.vy = 0;
      player.grounded = true;
    }
  }

  // Collect stars.
  level().coins.forEach((coin, index) => {
    if (!collectedCoins.includes(index)) {
      const coinBox = {
        x: coin.x - 9,
        y: coin.y - 9,
        w: 18,
        h: 18
      };

      if (rectangleCollision(player, coinBox)) {
        collectedCoins.push(index);
        score += 10;
        updateStats();
      }
    }
  });

  // Check for hazards.
  for (const hazard of level().hazards) {
    if (rectangleCollision(player, hazard)) {
      respawn();
      return;
    }
  }

  // Activate checkpoint.
  const checkpoint = level().checkpoint;

  if (
    !checkpointReached &&
    player.x + player.w > checkpoint.x
  ) {
    checkpointReached = true;
  }

  // Respawn if the player falls off the screen.
  if (player.y > HEIGHT + 100) {
    respawn();
    return;
  }

  // Check the finish flag.
  const finishArea = {
    x: level().finish.x,
    y: level().finish.y,
    w: 30,
    h: 80
  };

  if (rectangleCollision(player, finishArea)) {
    if (currentLevel < levels.length - 1) {
      showMessage(
        "LEVEL COMPLETE",
        "Nice work!",
        `You collected ${collectedCoins.length} of ${level().coins.length} stars.`,
        "NEXT LEVEL"
      );
    } else {
      if (score > bestScore) {
        bestScore = score;

        localStorage.setItem("glowboundBest", bestScore);
      }

      updateStats();

      showMessage(
        "GAME COMPLETE",
        "You did it!",
        `Final score: ${score}. You cleared all ${levels.length} levels.`,
        "PLAY AGAIN"
      );
    }
  }

  // Follow the player with the camera.
  cameraX = Math.max(0, Math.min(player.x - 260, 700));
}

function drawBackground() {
  ctx.fillStyle = "#171525";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Small background pixels.
  ctx.fillStyle = "#39314f";

  for (let x = 30; x < WIDTH; x += 90) {
    const screenX = (x - cameraX * 0.25 + WIDTH) % WIDTH;

    ctx.fillRect(screenX, 65 + (x % 4) * 28, 3, 3);
  }

  ctx.fillStyle = "#211d32";
  ctx.fillRect(0, 500, WIDTH, 40);
}

function drawPlatforms() {
  for (const platform of level().platforms) {
    const x = Math.floor(platform.x - cameraX);

    ctx.fillStyle = "#77718e";
    ctx.fillRect(x, platform.y, platform.w, platform.h);

    ctx.fillStyle = "#c0b3e8";
    ctx.fillRect(x, platform.y, platform.w, 5);

    ctx.fillStyle = "#514966";
    ctx.fillRect(
      x,
      platform.y + platform.h - 4,
      platform.w,
      4
    );
  }
}

function drawCoins() {
  level().coins.forEach((coin, index) => {
    if (!collectedCoins.includes(index)) {
      const x = Math.floor(coin.x - cameraX);

      ctx.fillStyle = "#ffd166";
      ctx.fillRect(x - 5, coin.y - 8, 10, 16);
      ctx.fillRect(x - 8, coin.y - 5, 16, 10);

      ctx.fillStyle = "#fff1bd";
      ctx.fillRect(x - 2, coin.y - 5, 4, 10);
    }
  });
}

function drawHazards() {
  for (const hazard of level().hazards) {
    const x = Math.floor(hazard.x - cameraX);

    ctx.fillStyle = "#ef6a83";

    for (let i = 0; i < hazard.w; i += 14) {
      ctx.beginPath();

      ctx.moveTo(x + i, hazard.y + hazard.h);
      ctx.lineTo(x + i + 7, hazard.y);
      ctx.lineTo(x + i + 14, hazard.y + hazard.h);

      ctx.fill();
    }
  }
}

function drawCheckpointAndFinish() {
  const checkpoint = level().checkpoint;
  const cx = checkpoint.x - cameraX;

  ctx.fillStyle = checkpointReached ? "#8ce99a" : "#77718e";

  ctx.fillRect(cx, checkpoint.y, 5, 70);
  ctx.fillRect(cx + 5, checkpoint.y, 22, 14);

  const finish = level().finish;
  const fx = finish.x - cameraX;

  ctx.fillStyle = "#f5f3ff";
  ctx.fillRect(fx, finish.y, 5, 80);

  ctx.fillStyle = "#b49aff";
  ctx.fillRect(fx + 5, finish.y, 28, 18);
}

function drawPlayer() {
  const x = Math.floor(player.x - cameraX);
  const y = Math.floor(player.y);

  ctx.fillStyle = "#f7f4ff";
  ctx.fillRect(x, y, player.w, player.h);

  ctx.fillStyle = "#b49aff";
  ctx.fillRect(x, y, player.w, 4);

  ctx.fillStyle = "#29253d";
  ctx.fillRect(x + 5, y + 9, 4, 4);
  ctx.fillRect(x + 15, y + 9, 4, 4);
  ctx.fillRect(x + 7, y + 20, 10, 3);
}

function draw() {
  drawBackground();
  drawPlatforms();
  drawCoins();
  drawHazards();
  drawCheckpointAndFinish();
  drawPlayer();
}

function gameLoop(timestamp) {
  const deltaScale = lastTime
    ? Math.min((timestamp - lastTime) / 16.67, 2)
    : 1;

  lastTime = timestamp;

  if (gameRunning) {
    update(deltaScale);
  }

  draw();

  requestAnimationFrame(gameLoop);
}

// Start the game.
startButton.addEventListener("click", startGame);

// Move to the next level or play again.
messageButton.addEventListener("click", () => {
  if (
    currentLevel < levels.length - 1 &&
    messageButton.textContent === "NEXT LEVEL"
  ) {
    currentLevel++;

    loadLevel();

    messageScreen.classList.add("hidden");
    gameRunning = true;
  } else {
    startGame();
  }
});

// Restart the current level.
restartButton.addEventListener("click", () => {
  loadLevel();

  startScreen.classList.add("hidden");
  messageScreen.classList.add("hidden");

  gameRunning = true;
});

// Keyboard controls.
document.addEventListener("keydown", event => {
  const movementKeys = [
    "ArrowLeft",
    "ArrowRight",
    "ArrowUp",
    "Space"
  ];

  if (movementKeys.includes(event.code)) {
    event.preventDefault();
  }

  if (
    event.code === "Space" ||
    event.code === "ArrowUp" ||
    event.key === "w" ||
    event.key === "W"
  ) {
    if (!event.repeat) {
      jumpQueued = true;
    }
  }

  keys[event.code] = true;
  keys[event.key] = true;
});

document.addEventListener("keyup", event => {
  keys[event.code] = false;
  keys[event.key] = false;
});

// Touch controls for smaller screens.
document.querySelectorAll(".touch-button").forEach(button => {
  const key = button.dataset.key;

  button.addEventListener("pointerdown", event => {
    event.preventDefault();

    if (key === "Space") {
      jumpQueued = true;
    } else {
      keys[key] = true;
    }

    button.setPointerCapture(event.pointerId);
  });

  ["pointerup", "pointerleave", "pointercancel"].forEach(type => {
    button.addEventListener(type, () => {
      keys[key] = false;
    });
  });
});

// Load the saved best score and draw the opening screen.
updateStats();
draw();
requestAnimationFrame(gameLoop);

