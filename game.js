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

  const SIZE = 720;
  const WORLD_WIDTH = SIZE * 3;
  const PLAYER_SPEED = 170;
  const GATE_Y = 670;
  const PLAYER_RADIUS = 13;
  const keys = new Set();
  const solved = [false, false, false];
  const images = { park: null, cafe: null, hamel: null, heroine: null };
  const sceneDefs = [
    {
      key: "park", name: "이순신공원", en: "STAGE 01 · FIRST STOP",
      intro: "바다를 보며 함께 걸었던 곳을 다시 찾아가 보자.",
      quiz: {
        x: 330, y: 620, title: "공원에 남은 상징", question: "이순신공원 한가운데서 바다를 바라보는 장면에 서 있는 인물은?",
        options: ["이순신 장군 동상", "하멜등대", "거북선 모형"], answer: 0,
        success: "좋아. 첫 번째 기억을 찾았어. 오른쪽 길이 열렸어."
      },
      walkable: [[[90, 330], [720, 330], [720, 720], [76, 720], [26, 635], [28, 535], [72, 455]]],
      blocked: [
        { x: 135, y: 445, w: 155, h: 122, label: "벤치와 화단" },
        { x: 402, y: 362, w: 196, h: 214, label: "동상 기단" },
        { x: 296, y: 510, w: 86, h: 67, label: "화분" },
        { x: 392, y: 642, w: 155, h: 78, label: "앞쪽 관목" },
        { x: 0, y: 345, w: 74, h: 195, label: "정원" },
        { x: 650, y: 516, w: 70, h: 132, label: "꽃밭" }
      ]
    },
    {
      key: "cafe", name: "카페 여수에서", en: "STAGE 02 · SEA WINDOW",
      intro: "창가의 바다를 지나 두 번째 기억을 찾아가자.",
      quiz: {
        x: 560, y: 392, title: "바다를 담은 창", question: "카페 장면에서 바다를 가장 오래 바라볼 수 있는 곳은 어디일까?",
        options: ["바다가 보이는 창가", "주방 안쪽", "가게 밖 주차장"], answer: 0,
        success: "창가의 기억을 찾았어. 하멜등대로 이어지는 길이 열렸어."
      },
      walkable: [[[0, 292], [704, 292], [720, 720], [0, 720]]],
      blocked: [
        { x: 76, y: 350, w: 190, h: 145, label: "카운터" },
        { x: 292, y: 474, w: 153, h: 120, label: "테이블" },
        { x: 482, y: 518, w: 148, h: 104, label: "좌석" },
        { x: 0, y: 292, w: 40, h: 90, label: "벽" }
      ]
    },
    {
      key: "hamel", name: "하멜등대", en: "STAGE 03 · THE LAST VIEW",
      intro: "노을 아래 마지막 장소에서 여행을 마무리하자.",
      quiz: {
        x: 620, y: 620, title: "마지막 질문", question: "여수의 마지막 풍경 앞에서 주인공이 건네고 싶은 말은?",
        options: ["오늘 여행은 여기까지야", "앞으로의 여행도 내 곁에서 함께해 줄래?", "다음엔 혼자 올게"], answer: 1,
        success: "세 장소의 기억을 모두 모았어. 이제 마지막 말을 전할 시간이야."
      },
      walkable: [[[0, 360], [720, 360], [720, 720], [0, 720]]],
      blocked: [
        { x: 464, y: 352, w: 122, h: 220, label: "등대와 난간" },
        { x: 138, y: 508, w: 112, h: 96, label: "바위" },
        { x: 274, y: 594, w: 122, h: 92, label: "바위" },
        { x: 0, y: 360, w: 32, h: 115, label: "바다" }
      ]
    }
  ];

  const player = { x: 125, y: 620, direction: 2, frame: 1 };
  let cameraX = 0;
  let walkMapVisible = true;
  let modalOpen = false;
  let activeQuizIndex = 0;
  let clock = 0;
  let lastTime = performance.now();
  let lastHint = "";
  let lastHudStage = -1;
  let lastSolvedMask = "";
  let loaded = false;

  function loadImage(url) {
    return new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => {
        console.error("이미지 파일을 불러오지 못했습니다:", url);
        resolve(null);
      };
      image.src = url;
    });
  }

  function stageAt(worldX) {
    return Math.max(0, Math.min(sceneDefs.length - 1, Math.floor(worldX / SIZE)));
  }

  function pointInPolygon(x, y, polygon) {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i][0], yi = polygon[i][1];
      const xj = polygon[j][0], yj = polygon[j][1];
      const crosses = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 0.00001) + xi);
      if (crosses) inside = !inside;
    }
    return inside;
  }

  function isWalkable(worldX, y) {
    if (worldX < PLAYER_RADIUS || worldX > WORLD_WIDTH - PLAYER_RADIUS || y < 330 || y > SIZE - 20) return false;
    const index = stageAt(worldX);
    const localX = worldX - index * SIZE;
    const scene = sceneDefs[index];
    if (!scene.walkable.some((polygon) => pointInPolygon(localX, y, polygon))) return false;
    return !scene.blocked.some((rect) => localX + PLAYER_RADIUS > rect.x && localX - PLAYER_RADIUS < rect.x + rect.w && y + PLAYER_RADIUS > rect.y && y - PLAYER_RADIUS < rect.y + rect.h);
  }

  function canCross(oldX, nextX, y) {
    const from = stageAt(oldX);
    const to = stageAt(nextX);
    if (to <= from) return true;
    for (let index = from; index < to; index++) {
      if (!solved[index]) {
        setHint(`${sceneDefs[index].name} 퀴즈를 맞히면 다음 구역이 열려.`);
        return false;
      }
      if (Math.abs(y - GATE_Y) > 58) {
        setHint("열린 문은 아래쪽 연결 길에 있어. 문 앞까지 걸어가 봐.");
        return false;
      }
    }
    return true;
  }

  function setHint(text) {
    if (text !== lastHint) {
      hint.textContent = text;
      lastHint = text;
    }
  }

  function nearestQuiz(index = stageAt(player.x)) {
    const scene = sceneDefs[index];
    const qx = index * SIZE + scene.quiz.x;
    return { scene, index, x: qx, y: scene.quiz.y, distance: Math.hypot(player.x - qx, player.y - scene.quiz.y) };
  }

  function updateHud() {
    const index = stageAt(player.x);
    const scene = sceneDefs[index];
    const solvedMask = solved.map((value) => value ? "1" : "0").join("");
    if (index !== lastHudStage || solvedMask !== lastSolvedMask) {
      chapter.textContent = scene.en;
      placeName.textContent = scene.name;
      memory.textContent = scene.intro;
      gameBadge.textContent = scene.en;
      routeNode.innerHTML = "";
      progressNode.innerHTML = "";
      sceneDefs.forEach((entry, i) => {
        const row = document.createElement("div");
        row.className = "stop" + (i === index ? " current" : "") + (solved[i] ? " visited" : "");
        row.innerHTML = '<span class="dot"></span><span>' + entry.name + (solved[i] ? " · 완료" : "") + "</span>";
        routeNode.appendChild(row);
        const segment = document.createElement("span");
        if (solved[i]) segment.className = "done";
        else if (i === index) segment.className = "current";
        progressNode.appendChild(segment);
      });
      if (solved[index]) {
        questStatus.textContent = index === sceneDefs.length - 1 ? "마지막 질문까지 완료했어. 함께 걸을 다음 여행을 시작해." : "퀴즈 완료. 아래쪽 연결 길로 가면 다음 장소가 열려.";
      } else {
        questStatus.textContent = `${scene.name} 표식에서 퀴즈를 풀어 다음 문을 열어봐.`;
      }
      lastHudStage = index;
      lastSolvedMask = solvedMask;
    }
    const near = nearestQuiz(index);
    if (!modalOpen && near.distance < 100 && !solved[index]) setHint("표식 가까이 왔어. E를 눌러 퀴즈를 풀어봐.");
    else if (!modalOpen && near.distance < 100 && solved[index]) setHint("이 장소 퀴즈는 완료했어. 아래쪽 연결 길로 가자.");
  }

  function drawPolygon(polygon, offsetX, fill, stroke, dash = []) {
    if (!polygon.length) return;
    ctx.beginPath();
    polygon.forEach(([x, y], i) => {
      const screenX = offsetX + x - cameraX;
      if (i === 0) ctx.moveTo(screenX, y);
      else ctx.lineTo(screenX, y);
    });
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) {
      ctx.save();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.setLineDash(dash);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawWalkability() {
    if (!walkMapVisible) return;
    sceneDefs.forEach((scene, index) => {
      const offsetX = index * SIZE;
      scene.walkable.forEach((polygon) => drawPolygon(polygon, offsetX, "rgba(62, 193, 160, .09)", "rgba(116, 235, 204, .5)", [8, 7]));
      scene.blocked.forEach((rect) => {
        const x = offsetX + rect.x - cameraX;
        ctx.fillStyle = "rgba(237, 102, 104, .18)";
        ctx.strokeStyle = "rgba(255, 151, 140, .72)";
        ctx.lineWidth = 2;
        ctx.fillRect(x, rect.y, rect.w, rect.h);
        ctx.strokeRect(x, rect.y, rect.w, rect.h);
      });
    });
  }

  function drawQuizMarker(scene, index) {
    const x = index * SIZE + scene.quiz.x - cameraX;
    const y = scene.quiz.y - 44;
    if (x < -70 || x > SIZE + 70) return;
    const pulse = 1 + Math.sin(clock * 3.2 + index) * 0.08;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = solved[index] ? "rgba(117, 218, 181, .25)" : "rgba(229, 185, 109, .27)";
    ctx.strokeStyle = solved[index] ? "#8be0bd" : "#ffdc91";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff2d1";
    ctx.font = "bold 21px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(solved[index] ? "✓" : "?", 0, 1);
    ctx.restore();
    ctx.fillStyle = "#fff2d5";
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.shadowColor = "#09111d";
    ctx.shadowBlur = 5;
    ctx.fillText(solved[index] ? "기억 완료" : "QUIZ · E", x, y - 31);
    ctx.shadowBlur = 0;
  }

  function drawGate(index) {
    const x = (index + 1) * SIZE - cameraX;
    if (x < -25 || x > SIZE + 25) return;
    const open = solved[index];
    ctx.save();
    ctx.strokeStyle = open ? "rgba(112, 218, 178, .9)" : "rgba(246, 190, 105, .9)";
    ctx.fillStyle = open ? "rgba(80, 204, 157, .13)" : "rgba(235, 162, 81, .18)";
    ctx.lineWidth = 4;
    ctx.fillRect(x - 8, GATE_Y - 57, 16, 114);
    ctx.strokeRect(x - 8, GATE_Y - 57, 16, 114);
    ctx.fillStyle = "#fff1d5";
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.shadowColor = "#09111d";
    ctx.shadowBlur = 5;
    ctx.fillText(open ? "OPEN" : "QUIZ TO OPEN", x, GATE_Y - 69);
    ctx.restore();
  }

  function drawPlayer() {
    const screenX = player.x - cameraX;
    const drawX = screenX - 24;
    const drawY = player.y - 48;
    if (images.heroine) {
      ctx.drawImage(images.heroine, player.frame * 48, player.direction * 48, 48, 48, drawX, drawY, 48, 48);
    } else {
      ctx.fillStyle = "#f0c187";
      ctx.beginPath();
      ctx.arc(screenX, drawY + 11, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#334b73";
      ctx.fillRect(drawX + 9, drawY + 21, 30, 25);
    }
    ctx.save();
    ctx.fillStyle = "rgba(4, 9, 16, .37)";
    ctx.beginPath();
    ctx.ellipse(screenX, player.y - 2, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function draw() {
    ctx.fillStyle = "#172337";
    ctx.fillRect(0, 0, SIZE, SIZE);
    sceneDefs.forEach((scene, index) => {
      const x = index * SIZE - cameraX;
      if (x > SIZE || x + SIZE < 0) return;
      const image = images[scene.key];
      if (image) ctx.drawImage(image, x, 0, SIZE, SIZE);
      else {
        ctx.fillStyle = index === 1 ? "#4b5262" : "#39556a";
        ctx.fillRect(x, 0, SIZE, SIZE);
        ctx.fillStyle = "#f4e4c0";
        ctx.font = "bold 24px Georgia, serif";
        ctx.fillText(scene.name, x + 32, 70);
      }
    });
    drawWalkability();
    sceneDefs.forEach(drawQuizMarker);
    drawGate(0);
    drawGate(1);
    drawPlayer();
  }

  function move(dx, dy, dt) {
    if (!dx && !dy) return false;
    const magnitude = Math.hypot(dx, dy) || 1;
    dx /= magnitude;
    dy /= magnitude;
    const nextX = Math.max(PLAYER_RADIUS, Math.min(WORLD_WIDTH - PLAYER_RADIUS, player.x + dx * PLAYER_SPEED * dt));
    const nextY = Math.max(330, Math.min(SIZE - 20, player.y + dy * PLAYER_SPEED * dt));
    let moved = false;
    const horizontalX = nextX;
    if (canCross(player.x, horizontalX, player.y) && isWalkable(horizontalX, player.y)) {
      player.x = horizontalX;
      moved = true;
    }
    if (isWalkable(player.x, nextY)) {
      player.y = nextY;
      moved = true;
    }
    if (moved) {
      if (Math.abs(dx) > Math.abs(dy)) player.direction = dx < 0 ? 1 : 2;
      else player.direction = dy < 0 ? 3 : 0;
      player.frame = Math.floor(clock * 9) % 3;
    }
    return moved;
  }

  function update(dt) {
    let dx = 0, dy = 0;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) dx -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) dx += 1;
    if (keys.has("ArrowUp") || keys.has("KeyW")) dy -= 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) dy += 1;
    const moving = move(dx, dy, dt);
    if (!moving) player.frame = 1;
    const targetCamera = Math.max(0, Math.min(WORLD_WIDTH - SIZE, player.x - SIZE / 2));
    cameraX += (targetCamera - cameraX) * Math.min(1, dt * 7);
    updateHud();
  }

  function openQuiz(index) {
    activeQuizIndex = index;
    const scene = sceneDefs[index];
    modalOpen = true;
    quizKicker.textContent = `MEMORY QUIZ · 0${index + 1}`;
    quizTitle.textContent = scene.quiz.title;
    quizQuestion.textContent = scene.quiz.question;
    quizChoices.innerHTML = "";
    quizFeedback.textContent = "정답을 골라 다음 길을 열어봐.";
    closeQuiz.textContent = "계속 걷기";
    if (solved[index]) {
      if (index === sceneDefs.length - 1) {
        quizKicker.textContent = "THE NEXT JOURNEY";
        quizTitle.textContent = "나와 결혼해 줄래?";
        quizQuestion.textContent = "함께 걸어온 여수의 길처럼, 앞으로의 여행도 네 곁에서 함께하고 싶어.";
        quizFeedback.textContent = "세 장소의 기억을 모두 모았어.";
      } else {
        quizFeedback.textContent = "이 퀴즈는 이미 맞혔어. 다음 구역으로 갈 수 있어.";
      }
      closeQuiz.focus();
    } else {
      scene.quiz.options.forEach((option, optionIndex) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "quiz-choice";
        button.textContent = `${String.fromCharCode(65 + optionIndex)}. ${option}`;
        button.addEventListener("click", () => answerQuiz(optionIndex));
        quizChoices.appendChild(button);
      });
      quizChoices.querySelector("button")?.focus();
    }
    dialog.classList.add("open");
    dialog.setAttribute("aria-hidden", "false");
  }

  function answerQuiz(optionIndex) {
    const scene = sceneDefs[activeQuizIndex];
    if (optionIndex !== scene.quiz.answer) {
      quizFeedback.textContent = "아직 정답이 아니야. 주변을 다시 살펴보고 골라봐.";
      return;
    }
    solved[activeQuizIndex] = true;
    quizChoices.innerHTML = "";
    quizFeedback.textContent = activeQuizIndex === sceneDefs.length - 1
      ? "세 장소의 기억을 모두 모았어. 함께 걸을 다음 여행을 시작하자."
      : scene.quiz.success;
    updateHud();
    if (activeQuizIndex === sceneDefs.length - 1) {
      quizKicker.textContent = "THE NEXT JOURNEY";
      quizTitle.textContent = "나와 결혼해 줄래?";
      quizQuestion.textContent = "함께 걸어온 여수의 길처럼, 앞으로의 여행도 네 곁에서 함께하고 싶어.";
    }
  }

  function closeDialog() {
    dialog.classList.remove("open");
    dialog.setAttribute("aria-hidden", "true");
    modalOpen = false;
    updateHud();
  }

  function interact() {
    if (modalOpen) return;
    const index = stageAt(player.x);
    const near = nearestQuiz(index);
    if (near.distance <= 88) {
      openQuiz(index);
      return;
    }
    if (!solved[index]) setHint(`${near.scene.name}의 ? 표식 가까이 가면 E로 퀴즈를 열 수 있어.`);
    else setHint("다음 장소로 가려면 아래쪽 연결 문을 찾아봐.");
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    clock += dt;
    if (loaded) {
      if (!modalOpen) update(dt);
      draw();
    }
    requestAnimationFrame(loop);
  }

  closeQuiz.addEventListener("click", closeDialog);
  dialog.addEventListener("click", (event) => { if (event.target === dialog) closeDialog(); });
  walkToggle.addEventListener("click", () => {
    walkMapVisible = !walkMapVisible;
    walkToggle.setAttribute("aria-pressed", String(walkMapVisible));
    walkToggle.textContent = `이동 구역 표시: ${walkMapVisible ? "켬" : "끔"}`;
  });
  window.addEventListener("keydown", (event) => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(event.code)) event.preventDefault();
    if (event.code === "Escape" && modalOpen) { closeDialog(); return; }
    if (event.code === "KeyE" || event.code === "Enter" || event.code === "Space") {
      if (!event.repeat) interact();
      return;
    }
    keys.add(event.code);
  });
  window.addEventListener("keyup", (event) => keys.delete(event.code));
  window.addEventListener("blur", () => keys.clear());

  Promise.all([
    loadImage("./assets/park.png"),
    loadImage("./assets/cafe.png"),
    loadImage("./assets/hamel.png"),
    loadImage("./assets/heroine.png")
  ]).then(([park, cafe, hamel, heroine]) => {
    images.park = park;
    images.cafe = cafe;
    images.hamel = hamel;
    images.heroine = heroine;
    loaded = true;
    if (!heroine) setHint("캐릭터 그림을 못 찾았어. assets/heroine.png 파일을 확인해줘.");
    updateHud();
  });
  requestAnimationFrame(loop);
})();

