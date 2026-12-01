(() => {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  if (!canvas) return;

  const context = canvas.getContext("2d");
  const scoreDisplay = document.getElementById("score");
  const bestDisplay = document.getElementById("best-score");
  const bricksDisplay = document.getElementById("bricks-left");
  const livesDisplay = document.getElementById("lives");
  const overlay = document.getElementById("game-overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayCopy = document.getElementById("overlay-copy");
  const overlayAction = document.getElementById("overlay-action");
  const gameAction = document.getElementById("game-action");
  const statusDisplay = document.getElementById("game-status");

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;
  const BRICK_COLUMNS = 10;
  const BRICK_ROWS = 5;
  const BRICK_WIDTH = 62;
  const BRICK_HEIGHT = 18;
  const BRICK_GAP = 10;
  const BRICK_LEFT = (WIDTH - (BRICK_COLUMNS * BRICK_WIDTH + (BRICK_COLUMNS - 1) * BRICK_GAP)) / 2;
  const BRICK_TOP = 64;
  const PADDLE_WIDTH = 104;
  const PADDLE_HEIGHT = 12;
  const PADDLE_Y = HEIGHT - 32;
  const BALL_RADIUS = 8;
  const COLORS = ["#8d83ee", "#7970e7", "#6557d9", "#f0a7ce", "#79cdb5"];

  let state = "ready";
  let score = 0;
  let lives = 3;
  let best = readBestScore();
  let bricks = [];
  let paddleX = (WIDTH - PADDLE_WIDTH) / 2;
  let ballX = WIDTH / 2;
  let ballY = PADDLE_Y - BALL_RADIUS - 2;
  let ballVelocityX = 3.8;
  let ballVelocityY = -4.8;
  const keys = new Set();

  function readBestScore() {
    try {
      return Number(window.localStorage.getItem("ai109-breakout-best")) || 0;
    } catch {
      return 0;
    }
  }

  function saveBestScore() {
    try {
      window.localStorage.setItem("ai109-breakout-best", String(best));
    } catch {
      // The game remains playable when browser storage is unavailable.
    }
  }

  function makeBricks() {
    bricks = [];
    for (let row = 0; row < BRICK_ROWS; row += 1) {
      for (let column = 0; column < BRICK_COLUMNS; column += 1) {
        bricks.push({
          x: BRICK_LEFT + column * (BRICK_WIDTH + BRICK_GAP),
          y: BRICK_TOP + row * (BRICK_HEIGHT + 10),
          width: BRICK_WIDTH,
          height: BRICK_HEIGHT,
          color: COLORS[row],
          visible: true,
        });
      }
    }
  }

  function resetBall() {
    ballX = paddleX + PADDLE_WIDTH / 2;
    ballY = PADDLE_Y - BALL_RADIUS - 2;
    ballVelocityX = Math.random() < 0.5 ? -3.8 : 3.8;
    ballVelocityY = -4.8;
  }

  function resetGame() {
    score = 0;
    lives = 3;
    paddleX = (WIDTH - PADDLE_WIDTH) / 2;
    makeBricks();
    resetBall();
    state = "ready";
    updateInterface();
    draw();
  }

  function startOrToggle() {
    if (state === "playing") {
      state = "paused";
      statusDisplay.textContent = "Game paused. Resume when you are ready.";
    } else if (state === "ready" || state === "paused") {
      state = "playing";
      statusDisplay.textContent = "Game in progress. Keep the ball above the paddle.";
    } else {
      resetGame();
      state = "playing";
      statusDisplay.textContent = "New game started. Good luck!";
    }
    updateInterface();
  }

  function updateInterface() {
    scoreDisplay.textContent = String(score);
    bestDisplay.textContent = String(best);
    bricksDisplay.textContent = String(bricks.filter((brick) => brick.visible).length);
    livesDisplay.textContent = String(lives);

    const overlayMessages = {
      ready: ["Ready to play?", "Use the left and right arrow keys, A and D, or move your pointer to control the paddle. Press Space to pause.", "Start game"],
      paused: ["Game paused", "Your score and remaining bricks are saved. Resume whenever you are ready.", "Resume game"],
      won: ["You cleared the board!", `You scored ${score} points. Play another round and try to beat your best.`, "Play again"],
      lost: ["Game over", `You scored ${score} points. Give it another try and see if you can clear the board.`, "Play again"],
    };
    const message = overlayMessages[state];
    overlay.hidden = state === "playing";
    if (message) {
      overlayTitle.textContent = message[0];
      overlayCopy.textContent = message[1];
      overlayAction.textContent = message[2];
    }
    gameAction.textContent = state === "playing" ? "Pause game" : state === "paused" ? "Resume game" : state === "ready" ? "Start game" : "Play again";
  }

  function finishGame(result) {
    state = result;
    updateInterface();
    statusDisplay.textContent = result === "won" ? "You won! Every brick is cleared." : "No lives remain. Start a new game to play again.";
  }

  function movePaddleFromPointer(event) {
    const bounds = canvas.getBoundingClientRect();
    const scale = WIDTH / bounds.width;
    paddleX = Math.max(0, Math.min(WIDTH - PADDLE_WIDTH, (event.clientX - bounds.left) * scale - PADDLE_WIDTH / 2));
    if (state !== "playing") resetBall();
    draw();
  }

  function draw() {
    context.clearRect(0, 0, WIDTH, HEIGHT);
    context.fillStyle = "#17182c";
    context.fillRect(0, 0, WIDTH, HEIGHT);

    context.fillStyle = "#ffffff08";
    for (let x = 24; x < WIDTH; x += 32) {
      for (let y = 20; y < HEIGHT; y += 32) context.fillRect(x, y, 2, 2);
    }

    for (const brick of bricks) {
      if (!brick.visible) continue;
      context.fillStyle = brick.color;
      context.beginPath();
      context.roundRect(brick.x, brick.y, brick.width, brick.height, 5);
      context.fill();
      context.fillStyle = "#ffffff32";
      context.fillRect(brick.x + 7, brick.y + 4, brick.width - 14, 2);
    }

    context.shadowColor = "#a59aff";
    context.shadowBlur = 18;
    context.fillStyle = "#d9d5ff";
    context.beginPath();
    context.roundRect(paddleX, PADDLE_Y, PADDLE_WIDTH, PADDLE_HEIGHT, 7);
    context.fill();
    context.shadowBlur = 0;

    context.shadowColor = "#ffffff";
    context.shadowBlur = 14;
    context.fillStyle = "#fff";
    context.beginPath();
    context.arc(ballX, ballY, BALL_RADIUS, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;
  }

  function update() {
    if (state !== "playing") return;

    if (keys.has("ArrowLeft") || keys.has("a")) paddleX -= 7;
    if (keys.has("ArrowRight") || keys.has("d")) paddleX += 7;
    paddleX = Math.max(0, Math.min(WIDTH - PADDLE_WIDTH, paddleX));

    const previousX = ballX;
    const previousY = ballY;
    ballX += ballVelocityX;
    ballY += ballVelocityY;

    if (ballX - BALL_RADIUS <= 0 || ballX + BALL_RADIUS >= WIDTH) ballVelocityX *= -1;
    if (ballY - BALL_RADIUS <= 0) ballVelocityY = Math.abs(ballVelocityY);

    if (ballVelocityY > 0 && ballY + BALL_RADIUS >= PADDLE_Y && ballY - BALL_RADIUS <= PADDLE_Y + PADDLE_HEIGHT && ballX >= paddleX && ballX <= paddleX + PADDLE_WIDTH) {
      const hitPosition = (ballX - (paddleX + PADDLE_WIDTH / 2)) / (PADDLE_WIDTH / 2);
      ballVelocityX = hitPosition * 5.2;
      ballVelocityY = -Math.max(4.2, Math.sqrt(52 - ballVelocityX * ballVelocityX));
      ballY = PADDLE_Y - BALL_RADIUS - 1;
    }

    for (const brick of bricks) {
      if (!brick.visible) continue;
      const overlaps = ballX + BALL_RADIUS > brick.x && ballX - BALL_RADIUS < brick.x + brick.width && ballY + BALL_RADIUS > brick.y && ballY - BALL_RADIUS < brick.y + brick.height;
      if (!overlaps) continue;

      brick.visible = false;
      if (previousY + BALL_RADIUS <= brick.y || previousY - BALL_RADIUS >= brick.y + brick.height) {
        ballVelocityY *= -1;
      } else if (previousX + BALL_RADIUS <= brick.x || previousX - BALL_RADIUS >= brick.x + brick.width) {
        ballVelocityX *= -1;
      } else {
        ballVelocityY *= -1;
      }
      score += (BRICK_ROWS - Math.floor((brick.y - BRICK_TOP) / (BRICK_HEIGHT + 10))) * 10;
      if (score > best) {
        best = score;
        saveBestScore();
      }
      break;
    }

    if (ballY - BALL_RADIUS > HEIGHT) {
      lives -= 1;
      if (lives <= 0) finishGame("lost");
      else {
        resetBall();
        statusDisplay.textContent = `Ball lost. ${lives} ${lives === 1 ? "life" : "lives"} remaining.`;
      }
    }

    if (state === "playing" && bricks.every((brick) => !brick.visible)) finishGame("won");
    updateInterface();
  }

  function frame() {
    update();
    draw();
    window.requestAnimationFrame(frame);
  }

  document.addEventListener("keydown", (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (["ArrowLeft", "ArrowRight", " "].includes(event.key)) event.preventDefault();
    if (key === " " || key === "Spacebar") {
      if (!event.repeat) startOrToggle();
      return;
    }
    if (["ArrowLeft", "ArrowRight", "a", "d"].includes(key)) keys.add(key);
  });

  document.addEventListener("keyup", (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    keys.delete(key);
  });

  window.addEventListener("blur", () => {
    keys.clear();
    if (state === "playing") {
      state = "paused";
      statusDisplay.textContent = "Game paused when the page lost focus.";
      updateInterface();
    }
  });

  canvas.addEventListener("pointermove", movePaddleFromPointer);
  canvas.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "mouse") movePaddleFromPointer(event);
  });
  gameAction.addEventListener("click", startOrToggle);
  overlayAction.addEventListener("click", startOrToggle);

  makeBricks();
  updateInterface();
  draw();
  window.requestAnimationFrame(frame);
})();
