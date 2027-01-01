(() => {
  "use strict";
  const canvas = document.getElementById("game");
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: false });
  const hint = document.getElementById("hint");
  const placeName = document.getElementById("placeName");
  const chapter = document.getElementById("chapter");
  const memory = document.getElementById("memory");
  const routeNode = document.getElementById("route");
  const sceneBackdrop = document.getElementById("sceneBackdrop");
  const heroFallback = document.getElementById("heroFallback");
  const dialogNode = document.getElementById("dialog");
  const dialogTitle = document.getElementById("dialogTitle");
  const dialogText = document.getElementById("dialogText");
  const dialogKicker = document.getElementById("dialogKicker");
  const closeButton = document.getElementById("closeDialog");
  const fadeNode = document.getElementById("fade");

  if (!gl) {
    hint.textContent = "이 브라우저에서 WebGL을 사용할 수 없어.";
    return;
  }

  const vertexSource = [
    "attribute vec2 a_position;",
    "attribute vec2 a_uv;",
    "uniform vec2 u_resolution;",
    "varying vec2 v_uv;",
    "void main() {",
    "  vec2 clip = (a_position / u_resolution) * 2.0 - 1.0;",
    "  gl_Position = vec4(clip * vec2(1.0, -1.0), 0.0, 1.0);",
    "  v_uv = a_uv;",
    "}"
  ].join("\n");
  const fragmentSource = [
    "precision mediump float;",
    "uniform sampler2D u_image;",
    "varying vec2 v_uv;",
    "void main() { gl_FragColor = texture2D(u_image, v_uv); }"
  ].join("\n");
  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    hint.textContent = "화면을 준비하지 못했어.";
    console.error(gl.getProgramInfoLog(program));
    return;
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  const stride = 4 * Float32Array.BYTES_PER_ELEMENT;
  const posLoc = gl.getAttribLocation(program, "a_position");
  const uvLoc = gl.getAttribLocation(program, "a_uv");
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, stride, 0);
  gl.enableVertexAttribArray(uvLoc);
  gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, stride, 2 * Float32Array.BYTES_PER_ELEMENT);
  gl.uniform2f(gl.getUniformLocation(program, "u_resolution"), canvas.width, canvas.height);
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(gl.getUniformLocation(program, "u_image"), 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  function loadTexture(url) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => {
        const texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        resolve({ texture, width: image.width, height: image.height });
      };
      image.onerror = () => reject(new Error("이미지를 불러오지 못했어: " + url));
      image.src = url;
    });
  }
  function draw(image, x, y, width, height, sx = 0, sy = 0, sw = image.width, sh = image.height) {
    if (!image) return;
    const u0 = sx / image.width;
    const u1 = (sx + sw) / image.width;
    const vTop = 1 - sy / image.height;
    const vBottom = 1 - (sy + sh) / image.height;
    gl.bindTexture(gl.TEXTURE_2D, image.texture);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      x, y, u0, vTop, x + width, y, u1, vTop, x, y + height, u0, vBottom,
      x, y + height, u0, vBottom, x + width, y, u1, vTop, x + width, y + height, u1, vBottom
    ]), gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  const sceneDefs = [
    {
      key: "park", name: "이순신공원", en: "STAGE 01 · FIRST STOP",
      intro: "바다를 보며 함께 걸었던 곳을 다시 찾아가 보자.",
      start: { x: 115, y: 600 }, zone: { minX: 28, maxX: 690, minY: 390, maxY: 680 },
      spots: [{ x: 478, y: 418, r: 100, title: "이순신공원", text: "바다를 바라보며 천천히 걸었던 길.\n그날의 바람과 웃음이 다시 떠오른다." }]
    },
    {
      key: "cafe", name: "카페 여수에서", en: "STAGE 02 · SEA WINDOW",
      intro: "큰 창 너머로 바다가 한 장면처럼 펼쳐지는 카페.",
      start: { x: 80, y: 635 }, zone: { minX: 28, maxX: 690, minY: 430, maxY: 680 },
      spots: [
        { x: 454, y: 418, r: 112, title: "바다를 담은 창", text: "창가에 앉아 오래 바라보았던 여수 바다.\n오늘은 그 풍경을 둘이 다시 걷는다." },
        { x: 185, y: 550, r: 86, title: "하멜등대 벽화", text: "붉은 등대와 파도 그림 앞에서\n잠시 걸음을 멈춰 본다." }
      ]
    },
    {
      key: "hamel", name: "하멜등대", en: "STAGE 03 · THE LAST VIEW",
      intro: "노을 아래 마지막으로 함께 걷는 방파제.",
      start: { x: 82, y: 640 }, zone: { minX: 25, maxX: 690, minY: 380, maxY: 680 },
      spots: [{ x: 485, y: 360, r: 120, title: "하멜등대", text: "여수 여행의 마지막 풍경 앞에 섰다." }]
    }
  ];
  let heroTexture = null;
  let sceneIndex = 0;
  const visited = [false, false, false];
  const player = { ...sceneDefs[0].start, direction: 0, animation: 1 };
  let moving = false;
  let dialogOpen = false;
  let transition = null;
  const keys = new Set();
  let lastTime = performance.now();
  let clock = 0;
  let loaded = false;

  function updateRoute() {
    routeNode.innerHTML = "";
    sceneDefs.forEach((scene, i) => {
      const row = document.createElement("div");
      row.className = "stop" + (i === sceneIndex ? " current" : "") + (visited[i] ? " visited" : "");
      row.innerHTML = '<span class="dot"></span><span>' + scene.name + "</span>";
      routeNode.appendChild(row);
    });
    placeName.textContent = sceneDefs[sceneIndex].name;
    chapter.textContent = sceneDefs[sceneIndex].en;
    memory.textContent = sceneDefs[sceneIndex].intro;
    sceneBackdrop.src = "./assets/" + sceneDefs[sceneIndex].key + ".png";
  }
  function openDialog(title, text, proposal = false) {
    dialogTitle.textContent = title;
    dialogText.textContent = text;
    dialogKicker.textContent = proposal ? "THE NEXT JOURNEY" : "여행의 기록";
    dialogNode.classList.add("open");
    dialogOpen = true;
    closeButton.textContent = proposal ? "이 장면을 간직하기" : "계속 걷기";
  }
  function closeDialog() {
    dialogNode.classList.remove("open");
    dialogOpen = false;
  }
  closeButton.addEventListener("click", closeDialog);
  dialogNode.addEventListener("click", (event) => { if (event.target === dialogNode) closeDialog(); });

  function nearestSpot() {
    let best = null;
    for (const spot of sceneDefs[sceneIndex].spots) {
      const dist = Math.hypot(player.x - spot.x, player.y - spot.y);
      if (dist <= spot.r && (!best || dist < best.dist)) best = { spot, dist };
    }
    return best;
  }
  function interact() {
    if (dialogOpen) { closeDialog(); return; }
    const found = nearestSpot();
    if (!found) {
      hint.textContent = "기억이 머무는 곳 가까이 가면 E로 열 수 있어.";
      return;
    }
    visited[sceneIndex] = true;
    updateRoute();
    if (sceneIndex === 2 && visited[0] && visited[1]) {
      openDialog("나와 결혼해 줄래?", "함께 걸어온 여수의 길처럼, 앞으로의 여행도 네 곁에서 함께하고 싶어.\n나와 결혼해 줄래?", true);
    } else {
      openDialog(found.spot.title, found.spot.text);
    }
  }
  function changeScene(direction) {
    if (transition || (direction < 0 && sceneIndex === 0) || (direction > 0 && sceneIndex === 2)) return;
    transition = { direction, phase: "out", alpha: 0 };
  }
  function update(dt) {
    if (transition) {
      const amount = dt * 2.5;
      if (transition.phase === "out") {
        transition.alpha = Math.min(1, transition.alpha + amount);
        if (transition.alpha >= 1) {
          sceneIndex += transition.direction;
          const scene = sceneDefs[sceneIndex];
          player.x = transition.direction > 0 ? 55 : 665;
          player.y = Math.max(scene.zone.minY + 30, Math.min(scene.zone.maxY - 10, player.y));
          transition.phase = "in";
          updateRoute();
        }
      } else {
        transition.alpha = Math.max(0, transition.alpha - amount);
        if (transition.alpha <= 0) transition = null;
      }
      return;
    }
    if (dialogOpen) return;
    let dx = 0, dy = 0;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) dx -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) dx += 1;
    if (keys.has("ArrowUp") || keys.has("KeyW")) dy -= 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) dy += 1;
    moving = dx !== 0 || dy !== 0;
    if (moving) {
      const length = Math.hypot(dx, dy);
      dx /= length; dy /= length;
      player.x += dx * 190 * dt;
      player.y += dy * 170 * dt;
      if (Math.abs(dx) > Math.abs(dy)) player.direction = dx < 0 ? 1 : 2;
      else player.direction = dy < 0 ? 3 : 0;
      player.animation = Math.floor(clock * 8) % 3;
    } else {
      player.animation = 1;
    }
    const zone = sceneDefs[sceneIndex].zone;
    player.y = Math.max(zone.minY, Math.min(zone.maxY, player.y));
    if (player.x > zone.maxX) {
      if (sceneIndex < sceneDefs.length - 1) changeScene(1);
      else player.x = zone.maxX;
    }
    if (player.x < zone.minX) {
      if (sceneIndex > 0) changeScene(-1);
      else player.x = zone.minX;
    }
  }
  function draw() {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    draw(heroTexture, player.x - 27, player.y - 57, 54, 54, player.animation * 48, player.direction * 48, 48, 48);
    heroFallback.style.left = (10 + player.x - 27) + "px";
    heroFallback.style.top = (10 + player.y - 57) + "px";
    heroFallback.style.backgroundPosition = (-player.animation * 54) + "px " + (-player.direction * 54) + "px";
    fadeNode.style.opacity = transition ? String(transition.alpha) : "0";
  }
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    clock += dt;
    if (loaded) {
      update(dt);
      draw();
      const near = nearestSpot();
      if (!dialogOpen && !transition) {
        if (near) hint.textContent = "E를 눌러 이 순간을 다시 떠올려봐.";
        else if (sceneIndex < 2 && player.x > 610) hint.textContent = "오른쪽 끝으로 걸어가 다음 장소로.";
        else if (sceneIndex > 0 && player.x < 95) hint.textContent = "왼쪽 끝으로 걸어가 이전 장소로.";
        else hint.textContent = "방향키로 걷고, 기억이 머무는 곳에서 E를 눌러봐.";
      }
    }
    requestAnimationFrame(loop);
  }
  window.addEventListener("keydown", (event) => {
    if (["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Space"].includes(event.code)) event.preventDefault();
    if (event.code === "KeyE" || event.code === "Enter" || event.code === "Space") {
      if (!event.repeat) interact();
      return;
    }
    keys.add(event.code);
  });
  window.addEventListener("keyup", (event) => keys.delete(event.code));
  window.addEventListener("blur", () => keys.clear());

  Promise.all([
    loadTexture("./assets/heroine.png")
  ]).then(([heroine]) => {
    heroTexture = heroine;
    loaded = true;
    updateRoute();
    hint.textContent = "이순신 동상 가까이 가서 E를 눌러봐.";
  }).catch((error) => {
    hint.textContent = "장면 그림을 불러오지 못했어. 폴더 안내를 확인해줘.";
    console.error(error);
  });
  requestAnimationFrame(loop);
})();
