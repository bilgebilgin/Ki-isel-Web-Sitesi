const { createClient } = supabase;
const supabaseClient = createClient(
  "https://tsvgefcrrcdtzsjssnoa.supabase.co",
  "sb_publishable_FeEl-Ikhs-m5aTwWys-LVw_XZ42Q-_x"
);

const canvas = document.getElementById("cat-game");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("cat-score");
const restartBtn = document.getElementById("game-restart-btn");
const leaderboardEl = document.getElementById("leaderboard-text");

async function refreshLeaderboard() {
  const { data, error } = await supabaseClient
    .from("game_scores")
    .select("nickname, catches")
    .order("catches", { ascending: false })
    .limit(1);

  if (error || !data || data.length === 0) {
    leaderboardEl.textContent = "Henüz kimse fare yakalamadı, ilk sen ol! 🐭";
    return;
  }

  leaderboardEl.textContent = `🏆 En çok fare yakalayan: ${data[0].nickname} — ${data[0].catches}`;
}

async function submitScore(nickname, catches) {
  const { data: existing } = await supabaseClient
    .from("game_scores")
    .select("catches")
    .eq("nickname", nickname)
    .maybeSingle();

  if (!existing || catches > existing.catches) {
    await supabaseClient
      .from("game_scores")
      .upsert({ nickname, catches, updated_at: new Date().toISOString() });
  }

  refreshLeaderboard();
}

function handleGameOver() {
  if (score <= 0) return;

  let nickname = localStorage.getItem("catGameNickname");
  if (!nickname) {
    nickname = (window.prompt("Skorunu kaydetmek için bir nickname gir:") || "").trim();
    if (nickname) localStorage.setItem("catGameNickname", nickname);
  }

  if (nickname) {
    submitScore(nickname, score).catch(() => {});
  }
}

const GROUND_Y = 160;
const GRAVITY = 0.6;
const JUMP_VELOCITY = -11;
const CAT_X = 50;
const CAT_SIZE = 32;

let catY = GROUND_Y;
let catVelY = 0;
let obstacles = [];
let mouseTarget = null;
let gameSpeed = 4;
let score = 0;
let frame = 0;
let nextCactusFrame = randomRange(60, 120);
let nextMouseFrame = randomRange(150, 250);
let started = false;
let gameOver = false;

function randomRange(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function handleInput() {
  if (gameOver) return;
  if (!started) {
    started = true;
    return;
  }
  if (catY >= GROUND_Y) {
    catVelY = JUMP_VELOCITY;
  }
}

function resetGame() {
  catY = GROUND_Y;
  catVelY = 0;
  obstacles = [];
  mouseTarget = null;
  gameSpeed = 4;
  score = 0;
  frame = 0;
  nextCactusFrame = randomRange(60, 120);
  nextMouseFrame = randomRange(150, 250);
  started = true;
  gameOver = false;
  scoreEl.textContent = "0";
  restartBtn.style.display = "none";
  requestAnimationFrame(loop);
}

function update() {
  if (!started || gameOver) return;
  frame++;

  catVelY += GRAVITY;
  catY += catVelY;
  if (catY > GROUND_Y) {
    catY = GROUND_Y;
    catVelY = 0;
  }

  if (frame % 500 === 0 && gameSpeed < 10) {
    gameSpeed += 0.4;
  }

  nextCactusFrame--;
  if (nextCactusFrame <= 0) {
    obstacles.push({ x: canvas.width, size: 28 });
    nextCactusFrame = randomRange(70, 140);
  }
  obstacles.forEach((o) => (o.x -= gameSpeed));
  obstacles = obstacles.filter((o) => o.x + o.size > 0);

  if (!mouseTarget) {
    nextMouseFrame--;
    if (nextMouseFrame <= 0) {
      mouseTarget = { x: canvas.width + 40, size: 26 };
    }
  } else {
    mouseTarget.x -= gameSpeed;
    if (mouseTarget.x + mouseTarget.size < 0) {
      mouseTarget = null;
      nextMouseFrame = randomRange(150, 280);
    }
  }

  const catBox = { x: CAT_X, y: catY - CAT_SIZE, w: CAT_SIZE, h: CAT_SIZE };

  for (const o of obstacles) {
    const oBox = { x: o.x, y: GROUND_Y - o.size, w: o.size, h: o.size };
    if (boxesOverlap(catBox, oBox)) {
      gameOver = true;
      restartBtn.style.display = "inline-block";
      handleGameOver();
    }
  }

  if (mouseTarget) {
    const mBox = { x: mouseTarget.x, y: GROUND_Y - mouseTarget.size, w: mouseTarget.size, h: mouseTarget.size };
    if (boxesOverlap(catBox, mBox)) {
      score++;
      scoreEl.textContent = score;
      mouseTarget = null;
      nextMouseFrame = randomRange(150, 280);
    }
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "#0d9488";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y + 2);
  ctx.lineTo(canvas.width, GROUND_Y + 2);
  ctx.stroke();

  ctx.textBaseline = "bottom";
  ctx.textAlign = "left";

  ctx.font = `${CAT_SIZE}px sans-serif`;
  ctx.fillText("🐱", CAT_X, catY);

  ctx.font = "28px sans-serif";
  obstacles.forEach((o) => ctx.fillText("🌵", o.x, GROUND_Y));

  if (mouseTarget) {
    ctx.font = "26px sans-serif";
    ctx.fillText("🐭", mouseTarget.x, GROUND_Y);
  }

  if (!started) {
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#1f2937";
    ctx.font = "18px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Başlamak için tıkla 🐱", canvas.width / 2, canvas.height / 2);
    ctx.textAlign = "left";
  }

  if (gameOver) {
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ff6a00";
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Kaktüse çarptın! 🔥", canvas.width / 2, canvas.height / 2 - 10);
    ctx.font = "16px sans-serif";
    ctx.fillStyle = "#1f2937";
    ctx.fillText(`Yakalanan fare: ${score}`, canvas.width / 2, canvas.height / 2 + 18);
    ctx.textAlign = "left";
  }
}

function loop() {
  update();
  draw();
  if (!gameOver) {
    requestAnimationFrame(loop);
  }
}

canvas.addEventListener("click", handleInput);

window.addEventListener("keydown", (e) => {
  if (e.code === "Space" && e.target === document.body) {
    e.preventDefault();
    handleInput();
  }
});

restartBtn.addEventListener("click", resetGame);

requestAnimationFrame(loop);
refreshLeaderboard();
