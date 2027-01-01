(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d", { alpha: false });
  const hint = document.getElementById("hint");
  const placeName = document.getElementById("placeName");
  const chapter = document.getElementById("chapter");
  const memory = document.getElementById("memory");
  const routeNode = document.getElementById("route");
  const progressNode = document.getElementById("progress");
  const gameBadge = document.getElementById("gameBadge");
  const questStatus = document.getElementById("questStatus");
  const walkToggle = document.getElementById("walkToggle");
  const dialog = document.getElementById("quizDialog");
  const quizKicker = document.getElementById("quizKicker");
  const quizTitle = document.getElementById("quizTitle");
  const quizQuestion = document.getElementById("quizQuestion");
  const quizChoices = document.getElementById("quizChoices");
  const quizFeedback = document.getElementById("quizFeedback");
  const closeQuiz = document.getElementById("closeQuiz");

  const TILE = 30;
  const GRID_W = 24;
  const GRID_H = 24;
  const STAGE_W = GRID_W * TILE;
  const WORLD_W = STAGE_W * 3;
  const SPEED = 155;
  const GATE_Y = 600;
  const atlasCell = 32;
  const keys = new Set();
  const solved = [false, false, false];
  const images = { tileset: null, heroine: null };
  const sceneDefs = [
    {
      name: "이순신공원", en: "STAGE 01 · FIRST STOP",
      intro: "바다와 돌길 사이에서 첫 번째 기억을 찾아보자.",
      quiz: { x: 480, y: 510, title: "공원에 남은 상징", question: "이순신공원 한가운데서 바다를 바라보는 장군은 누구일까?", options: ["이순신 장군", "하멜", "장보고"], answer: 0 },
      objects: [
        { tile: 32, x: 26, y: 214, w: 150, h: 160, solid: { x: 52, y: 344, w: 52, h: 24 } },
        { tile: 33, x: 518, y: 205, w: 144, h: 166, solid: { x: 558, y: 340, w: 54, h: 28 } },
        { tile: 40, x: 116, y: 450, w: 118, h: 82, solid: { x: 132, y: 492, w: 82, h: 30 } },
        { tile: 41, x: 270, y: 414, w: 52, h: 94, solid: { x: 290, y: 484, w: 14, h: 18 } },
        { tile: 61, x: 378, y: 322, w: 116, h: 156, solid: { x: 401, y: 420, w: 72, h: 40 } },
        { tile: 43, x: 528, y: 442, w: 86, h: 63, solid: { x: 540, y: 480, w: 62, h: 19 } },
        { tile: 45, x: 72, y: 270, w: 90, h: 44, solid: { x: 78, y: 294, w: 78, h: 12 } },
        { tile: 46, x: 612, y: 265, w: 84, h: 52, solid: { x: 622, y: 292, w: 62, h: 12 } },
        { tile: 38, x: 15, y: 430, w: 98, h: 67, solid: { x: 20, y: 474, w: 82, h: 16 } },
        { tile: 39, x: 610, y: 472, w: 98, h: 70, solid: { x: 618, y: 518, w: 82, h: 18 } }
      ]
    },
    {
      name: "카페 여수에서", en: "STAGE 02 · SEA WINDOW",
      intro: "창가의 바다를 지나 두 번째 기억을 찾아가자.",
      quiz: { x: 330, y: 390, title: "바다를 담은 창", question: "카페 장면에서 바다를 가장 오래 바라볼 수 있는 곳은 어디일까?", options: ["바다가 보이는 창가", "주방 안쪽", "가게 밖 주차장"], answer: 0 },
      objects: [
        { tile: 49, x: 786, y: 182, w: 224, h: 162, solid: { x: 800, y: 312, w: 196, h: 30 } },
        { tile: 50, x: 1024, y: 422, w: 93, h: 75, solid: { x: 1042, y: 470, w: 58, h: 20 } },
        { tile: 51, x: 1174, y: 330, w: 145, h: 125, solid: { x: 1212, y: 414, w: 69, h: 25 } },
        { tile: 52, x: 934, y: 443, w: 58, h: 74, solid: { x: 950, y: 492, w: 27, h: 18 } },
        { tile: 54, x: 1306, y: 326, w: 78, h: 110, solid: { x: 1328, y: 410, w: 30, h: 20 } },
        { tile: 55, x: 800, y: 452, w: 65, h: 83, solid: { x: 820, y: 516, w: 28, h: 16 } },
        { tile: 45, x: 772, y: 255, w: 92, h: 45, solid: { x: 778, y: 281, w: 78, h: 12 } },
        { tile: 38, x: 1280, y: 478, w: 98, h: 68, solid: { x: 1286, y: 518, w: 84, h: 18 } }
      ]
    },
    {
      name: "하멜등대", en: "STAGE 03 · THE LAST VIEW",
      intro: "노을 아래 마지막 장소에서 여행을 마무리하자.",
      quiz: { x: 540, y: 570, title: "마지막 질문", question: "여수의 마지막 풍경 앞에서 건네고 싶은 말은?", options: ["오늘 여행은 여기까지야", "앞으로의 여행도 내 곁에서 함께해 줄래?", "다음엔 혼자 올게"], answer: 1 },
      objects: [
        { tile: 57, x: 1812, y: 203, w: 144, h: 202, solid: { x: 1840, y: 362, w: 92, h: 30 } },
        { tile: 59, x: 1544, y: 368, w: 126, h: 90, solid: { x: 1560, y: 420, w: 92, h: 28 } },
        { tile: 59, x: 1692, y: 484, w: 128, h: 87, solid: { x: 1710, y: 528, w: 90, h: 26 } },
        { tile: 60, x: 2044, y: 431, w: 66, h: 72, solid: { x: 2064, y: 480, w: 28, h: 18 } },
        { tile: 45, x: 1480, y: 282, w: 110, h: 48, solid: { x: 1486, y: 310, w: 98, h: 12 } },
        { tile: 46, x: 2030, y: 268, w: 102, h: 54, solid: { x: 2040, y: 300, w: 80, h: 12 } },
        { tile: 39, x: 1812, y: 484, w: 96, h: 70, solid: { x: 1820, y: 526, w: 80, h: 18 } }
      ]
    }
  ];

  const world = makeWorld();
  const player = { x: 126, y: 600, direction: 0, frame: 1 };
  let cameraX = 0;
  let walkMapVisible = true;
  let modalOpen = false;
  let activeQuizIndex = 0;
  let clock = 0;
  let lastTime = performance.now();
  let lastHudStage = -1;
  let lastSolvedMask = "";
  let hintNow = "";
  let loaded = false;

  function makeWorld() {
    const ground = Array(GRID_W * 3 * GRID_H).fill(8);
    const at = (x, y) => y * GRID_W * 3 + x;
    const put = (stage, x, y, tile) => { ground[at(stage * GRID_W + x, y)] = tile; };
    const rect = (stage, x, y, w, h, tile) => {
      for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) put(stage, xx, yy, tile + ((xx + yy) % 3 === 0 ? 1 : 0));
    };

    for (let stage = 0; stage < 3; stage++) {
      for (let y = 0; y < GRID_H; y++) for (let x = 0; x < GRID_W; x++) put(stage, x, y, 8 + ((x * 3 + y) % 2));
      const waterRows = stage === 1 ? 5 : 7;
      rect(stage, 0, 0, GRID_W, waterRows, 16);
      for (let x = 0; x < GRID_W; x++) put(stage, x, waterRows, x % 3 === 0 ? 19 : 18);
      rect(stage, 0, waterRows + 1, GRID_W, 2, 8);
    }

    // 이순신공원: 물가 산책로, 넓은 포장 광장, 잔디 정원.
    rect(0, 2, 10, 20, 12, 0);
    rect(0, 0, 17, 24, 5, 1);
    rect(0, 2, 8, 3, 7, 0);
    rect(0, 19, 8, 3, 8, 0);
    rect(0, 1, 9, 3, 2, 13);
    rect(0, 20, 9, 3, 2, 14);
    rect(0, 0, 12, 2, 6, 9);
    rect(0, 22, 12, 2, 5, 10);

    // 카페 앞 바다 전망: 돌길과 잔디 마당이 한 길로 이어진다.
    rect(1, 0, 10, 24, 12, 0);
    rect(1, 2, 8, 20, 3, 1);
    rect(1, 3, 13, 17, 2, 1);
    rect(1, 0, 18, 24, 5, 0);
    rect(1, 1, 8, 2, 3, 13);
    rect(1, 21, 8, 2, 4, 14);
    rect(1, 0, 13, 2, 4, 9);
    rect(1, 22, 12, 2, 5, 10);

    // 하멜등대: 바다 옆 방파제와 광장을 넓게 연결.
    rect(2, 0, 10, 24, 12, 0);
    rect(2, 1, 8, 22, 3, 1);
    rect(2, 0, 15, 24, 3, 1);
    rect(2, 1, 20, 22, 3, 0);
    rect(2, 1, 8, 2, 5, 13);
    rect(2, 21, 8, 2, 5, 14);
    rect(2, 2, 9, 3, 2, 19);
    rect(2, 20, 9, 2, 2, 19);
    return { ground, objects: sceneDefs.flatMap((scene, stage) => scene.objects.map((object) => ({ ...object, stage }))) };
  }

  function setHint(text) {
    if (text !== hintNow) { hint.textContent = text; hintNow = text; }
  }

  function loadImage(url) {
    return new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => { console.error("이미지 파일을 불러오지 못했습니다:", url); resolve(null); };
      image.src = url;
    });
  }

  function stageAt(x) { return Math.max(0, Math.min(2, Math.floor(x / STAGE_W))); }
  function tileAt(x, y) {
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    if (tx < 0 || tx >= GRID_W * 3 || ty < 0 || ty >= GRID_H) return -1;
    return world.ground[ty * GRID_W * 3 + tx];
  }
  function isWater(tile) { return tile >= 16 && tile <= 18; }
  function isWalkable(x, y) {
    if (x < 12 || x > WORLD_W - 12 || y < 36 || y > GRID_H * TILE - 12) return false;
    const tile = tileAt(x, y);
    if (tile < 0 || isWater(tile)) return false;
    return !world.objects.some((object) => object.solid && x > object.solid.x && x < object.solid.x + object.solid.w && y > object.solid.y && y < object.solid.y + object.solid.h);
  }
  function canCross(oldX, nextX, y) {
    const from = stageAt(oldX), to = stageAt(nextX);
    if (to <= from) return true;
    for (let i = from; i < to; i++) {
      if (!solved[i]) { setHint(`${sceneDefs[i].name} 퀴즈를 맞히면 다음 구역 문이 열려.`); return false; }
      if (Math.abs(y - GATE_Y) > 56) { setHint("아래쪽 산책로의 열린 문으로 가야 다음 장소에 갈 수 있어."); return false; }
    }
    return true;
  }
  function nearestQuiz(index = stageAt(player.x)) {
    const scene = sceneDefs[index];
    const localX = scene.quiz.x;
    const worldX = Math.floor(index * STAGE_W / TILE) * TILE + localX;
    return { scene, index, x: worldX, y: scene.quiz.y, distance: Math.hypot(player.x - worldX, player.y - scene.quiz.y) };
  }

  function updateHud() {
    const index = stageAt(player.x), scene = sceneDefs[index];
    const mask = solved.map((value) => value ? "1" : "0").join("");
    if (index !== lastHudStage || mask !== lastSolvedMask) {
      chapter.textContent = scene.en; placeName.textContent = scene.name; memory.textContent = scene.intro; gameBadge.textContent = scene.en;
      routeNode.innerHTML = ""; progressNode.innerHTML = "";
      sceneDefs.forEach((entry, i) => {
        const row = document.createElement("div");
        row.className = "stop" + (i === index ? " current" : "") + (solved[i] ? " visited" : "");
        row.innerHTML = '<span class="dot"></span><span>' + entry.name + (solved[i] ? " · 완료" : "") + "</span>";
        routeNode.appendChild(row);
        const bar = document.createElement("span");
        if (solved[i]) bar.className = "done"; else if (i === index) bar.className = "current";
        progressNode.appendChild(bar);
      });
      questStatus.textContent = solved[index]
        ? (index === 2 ? "마지막 질문까지 완료했어. 함께 걸을 다음 여행을 시작해." : "퀴즈 완료. 아래쪽 연결 길로 가면 다음 장소가 열려.")
        : `${scene.name}의 표식으로 가서 퀴즈를 풀어봐.`;
      lastHudStage = index; lastSolvedMask = mask;
    }
    const near = nearestQuiz(index);
    if (!modalOpen && near.distance < 96) setHint(solved[index] ? "이 장소 퀴즈는 완료했어. 아래쪽 연결 길로 가자." : "표식 가까이 왔어. E를 눌러 퀴즈를 풀어봐.");
  }

  function sourceFor(tile) {
    return { x: (tile % 8) * atlasCell, y: Math.floor(tile / 8) * atlasCell };
  }
  function drawGroundTile(tile, x, y) {
    if (!images.tileset || tile < 0) return;
    const p = sourceFor(tile);
    const base = tile < 8 ? "#b48e74" : tile < 16 ? "#426c43" : tile < 24 ? "#247daa" : tile < 32 ? "#927561" : tile < 40 ? "#426c43" : tile < 48 ? "#52734b" : tile < 56 ? "#80543c" : "#456755";
    ctx.fillStyle = base; ctx.fillRect(x, y, TILE, TILE);
    ctx.drawImage(images.tileset, p.x + 3, p.y + 3, atlasCell - 6, atlasCell - 6, x, y, TILE, TILE);
  }
  function drawObject(object) {
    if (!images.tileset) return;
    const p = sourceFor(object.tile);
    ctx.drawImage(images.tileset, p.x, p.y, atlasCell, atlasCell, object.x - cameraX, object.y, object.w, object.h);
  }

  function drawWorld() {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#314c51"; ctx.fillRect(0, 0, 720, 720);
    for (let y = 0; y < GRID_H; y++) for (let x = 0; x < GRID_W * 3; x++) {
      const screenX = x * TILE - cameraX;
      if (screenX < -TILE || screenX > 720) continue;
      drawGroundTile(world.ground[y * GRID_W * 3 + x], screenX, y * TILE);
    }
    if (walkMapVisible) {
      for (let y = 0; y < GRID_H; y++) for (let x = 0; x < GRID_W * 3; x++) {
        const screenX = x * TILE - cameraX, tile = world.ground[y * GRID_W * 3 + x];
        if (screenX < -TILE || screenX > 720) continue;
        if (!isWater(tile)) { ctx.fillStyle = "rgba(45, 206, 150, .09)"; ctx.fillRect(screenX, y * TILE, TILE, TILE); }
      }
      world.objects.forEach((object) => {
        if (!object.solid) return;
        const x = object.solid.x - cameraX;
        ctx.fillStyle = "rgba(235, 82, 88, .17)"; ctx.strokeStyle = "rgba(255, 154, 140, .65)"; ctx.lineWidth = 1;
        ctx.fillRect(x, object.solid.y, object.solid.w, object.solid.h); ctx.strokeRect(x, object.solid.y, object.solid.w, object.solid.h);
      });
    }

    const drawables = world.objects.map((object) => ({ type: "object", y: object.y + object.h, item: object }));
    drawables.push({ type: "player", y: player.y });
    drawables.sort((a, b) => a.y - b.y);
    drawables.forEach((entry) => {
      if (entry.type === "player") drawPlayer();
      else {
        const object = entry.item;
        const px = object.x - cameraX;
        if (px + object.w < -20 || px > 740) return;
        drawObject(object);
      }
    });
    sceneDefs.forEach((scene, index) => drawQuestion(scene, index));
    drawGate(0); drawGate(1);
    drawCompass();
  }

  function drawPlayer() {
    const screenX = player.x - cameraX;
    const frameWidth = 128, frameHeight = 128;
    if (images.heroine) {
      ctx.drawImage(images.heroine, player.frame * frameWidth, player.direction * frameHeight, frameWidth, frameHeight, screenX - 42, player.y - 100, 84, 100);
    } else {
      ctx.fillStyle = "#386a92"; ctx.fillRect(screenX - 20, player.y - 70, 40, 62);
    }
  }

  function drawQuestion(scene, index) {
    const x = scene.quiz.x + index * STAGE_W - cameraX, y = scene.quiz.y - 30;
    if (x < -40 || x > 760) return;
    const pulse = 1 + Math.sin(clock * 3 + index) * .08;
    ctx.save(); ctx.translate(x, y); ctx.scale(pulse, pulse);
    ctx.fillStyle = solved[index] ? "#287c6b" : "#b48543"; ctx.strokeStyle = "#fff0c4"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff4d7"; ctx.font = "bold 18px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(solved[index] ? "✓" : "?", 0, 0);
    ctx.restore();
    ctx.fillStyle = "#fff0c7"; ctx.font = "bold 11px system-ui"; ctx.textAlign = "center"; ctx.shadowColor = "#07101a"; ctx.shadowBlur = 4;
    ctx.fillText(solved[index] ? "기억 완료" : "E · 퀴즈", x, y - 24); ctx.shadowBlur = 0;
  }

  function drawGate(index) {
    const x = (index + 1) * STAGE_W - cameraX;
    if (x < -20 || x > 740) return;
    ctx.fillStyle = solved[index] ? "rgba(75,205,158,.25)" : "rgba(233,175,79,.22)";
    ctx.fillRect(x - 9, GATE_Y - 38, 18, 76);
    ctx.strokeStyle = solved[index] ? "#8be0bd" : "#ffdb93"; ctx.lineWidth = 3; ctx.strokeRect(x - 9, GATE_Y - 38, 18, 76);
    ctx.fillStyle = "#fff1d2"; ctx.font = "bold 10px system-ui"; ctx.textAlign = "center"; ctx.shadowColor = "#07101a"; ctx.shadowBlur = 4;
    ctx.fillText(solved[index] ? "OPEN" : "QUIZ", x, GATE_Y - 49); ctx.shadowBlur = 0;
  }
  function drawCompass() {
    const x = 660, y = 38;
    ctx.fillStyle = "rgba(8,17,29,.68)"; ctx.fillRect(x - 31, y - 22, 58, 44);
    ctx.strokeStyle = "#e3bd75"; ctx.strokeRect(x - 31, y - 22, 58, 44);
    ctx.fillStyle = "#f4e6c8"; ctx.font = "bold 12px system-ui"; ctx.textAlign = "center"; ctx.fillText("WALK", x - 2, y + 4);
  }

  function move(dx, dy, dt) {
    if (!dx && !dy) return false;
    const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
    const nextX = Math.max(12, Math.min(WORLD_W - 12, player.x + dx * SPEED * dt));
    const nextY = Math.max(36, Math.min(GRID_H * TILE - 12, player.y + dy * SPEED * dt));
    let moved = false;
    if (canCross(player.x, nextX, player.y) && isWalkable(nextX, player.y)) { player.x = nextX; moved = true; }
    if (isWalkable(player.x, nextY)) { player.y = nextY; moved = true; }
    if (moved) {
      if (Math.abs(dx) > Math.abs(dy)) player.direction = dx < 0 ? 1 : 2;
      else player.direction = dy < 0 ? 3 : 0;
      player.frame = Math.floor(clock * 8) % 3;
    }
    return moved;
  }
  function update(dt) {
    let dx = 0, dy = 0;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) dx -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) dx += 1;
    if (keys.has("ArrowUp") || keys.has("KeyW")) dy -= 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) dy += 1;
    if (!move(dx, dy, dt)) player.frame = 1;
    const target = Math.max(0, Math.min(WORLD_W - 720, player.x - 360));
    cameraX += (target - cameraX) * Math.min(1, dt * 7);
    updateHud();
  }

  function openQuiz(index) {
    activeQuizIndex = index;
    const scene = sceneDefs[index], quiz = scene.quiz;
    modalOpen = true;
    quizKicker.textContent = index === 2 && solved[index] ? "THE NEXT JOURNEY" : `MEMORY QUIZ · 0${index + 1}`;
    quizTitle.textContent = index === 2 && solved[index] ? "나와 결혼해 줄래?" : quiz.title;
    quizQuestion.textContent = index === 2 && solved[index] ? "함께 걸어온 여수의 길처럼, 앞으로의 여행도 네 곁에서 함께하고 싶어." : quiz.question;
    quizChoices.innerHTML = "";
    quizFeedback.textContent = solved[index] ? (index === 2 ? "세 장소의 기억을 모두 모았어." : "이미 완료한 퀴즈야. 다음 구역으로 갈 수 있어.") : "정답을 골라 다음 길을 열어봐.";
    if (!solved[index]) quiz.options.forEach((option, optionIndex) => {
      const button = document.createElement("button"); button.type = "button"; button.className = "quiz-choice";
      button.textContent = `${String.fromCharCode(65 + optionIndex)}. ${option}`;
      button.addEventListener("click", () => answerQuiz(optionIndex)); quizChoices.appendChild(button);
    });
    closeQuiz.textContent = "계속 걷기";
    dialog.classList.add("open"); dialog.setAttribute("aria-hidden", "false");
    (quizChoices.querySelector("button") || closeQuiz).focus();
  }
  function answerQuiz(answer) {
    const scene = sceneDefs[activeQuizIndex];
    if (answer !== scene.quiz.answer) { quizFeedback.textContent = "아직 정답이 아니야. 주변을 다시 살펴보고 골라봐."; return; }
    solved[activeQuizIndex] = true; quizChoices.innerHTML = "";
    if (activeQuizIndex === 2) {
      quizKicker.textContent = "THE NEXT JOURNEY"; quizTitle.textContent = "나와 결혼해 줄래?";
      quizQuestion.textContent = "함께 걸어온 여수의 길처럼, 앞으로의 여행도 네 곁에서 함께하고 싶어.";
      quizFeedback.textContent = "세 장소의 기억을 모두 모았어.";
    } else quizFeedback.textContent = "좋아. 이 장소의 기억을 찾았어. 아래쪽 문이 열렸어.";
    updateHud();
  }
  function closeDialog() { dialog.classList.remove("open"); dialog.setAttribute("aria-hidden", "true"); modalOpen = false; updateHud(); }
  function interact() {
    if (modalOpen) return;
    const index = stageAt(player.x), near = nearestQuiz(index);
    if (near.distance <= 76) openQuiz(index);
    else setHint(`${near.scene.name}의 퀴즈 표식 가까이 가면 E를 눌러 열 수 있어.`);
  }

  closeQuiz.addEventListener("click", closeDialog);
  dialog.addEventListener("click", (event) => { if (event.target === dialog) closeDialog(); });
  walkToggle.addEventListener("click", () => {
    walkMapVisible = !walkMapVisible; walkToggle.setAttribute("aria-pressed", String(walkMapVisible));
    walkToggle.textContent = `이동 구역 표시: ${walkMapVisible ? "켬" : "끔"}`;
  });
  window.addEventListener("keydown", (event) => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(event.code)) event.preventDefault();
    if (event.code === "Escape" && modalOpen) { closeDialog(); return; }
    if (["KeyE", "Enter", "Space"].includes(event.code)) { if (!event.repeat) interact(); return; }
    keys.add(event.code);
  });
  window.addEventListener("keyup", (event) => keys.delete(event.code));
  window.addEventListener("blur", () => keys.clear());

  Promise.all([loadImage("./assets/tileset.png"), loadImage("./assets/heroine.png")]).then(([tileset, heroine]) => {
    images.tileset = tileset; images.heroine = heroine; loaded = true;
    if (!tileset || !heroine) setHint("도트 에셋을 못 찾았어. assets 폴더의 tileset.png와 heroine.png를 확인해줘.");
    updateHud();
  });
  requestAnimationFrame(function loop(now) {
    const dt = Math.min(.05, (now - lastTime) / 1000); lastTime = now; clock += dt;
    if (loaded) { if (!modalOpen) update(dt); drawWorld(); }
    requestAnimationFrame(loop);
  });
})();

