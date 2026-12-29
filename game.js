(function () {
  "use strict";

  const DATA = window.GAME_DATA;
  const SFX = window.AudioFX;
  const SAVE_KEY = "priyas_dawn_drive_v1";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  // UI elements
  const hud = document.getElementById("hud");
  const hudDay = document.getElementById("hudDay");
  const hudCoins = document.getElementById("hudCoins");
  const hudPeace = document.getElementById("hudPeace");
  const objectiveText = document.getElementById("objectiveText");
  const driveProgressWrap = document.getElementById("driveProgressWrap");
  const driveRouteLabel = document.getElementById("driveRouteLabel");
  const driveLandmarkLabel = document.getElementById("driveLandmarkLabel");
  const driveProgressFill = document.getElementById("driveProgressFill");
  const stepChips = Array.from(document.querySelectorAll(".step-chip"));
  const toastEl = document.getElementById("toast");

  const controlsWalk = document.getElementById("controlsWalk");
  const joystickBase = document.getElementById("joystickBase");
  const joystickKnob = document.getElementById("joystickKnob");
  const btnAction = document.getElementById("btnAction");
  const controlsDrive = document.getElementById("controlsDrive");
  const btnLeft = document.getElementById("btnLeft");
  const btnRight = document.getElementById("btnRight");
  const btnHorn = document.getElementById("btnHorn");

  const titleScreen = document.getElementById("titleScreen");
  const btnStart = document.getElementById("btnStart");
  const coffeeModal = document.getElementById("coffeeModal");
  const brewCursor = document.getElementById("brewCursor");
  const brewRounds = document.getElementById("brewRounds");
  const btnBrewTap = document.getElementById("btnBrewTap");
  const workModal = document.getElementById("workModal");
  const workBarFill = document.getElementById("workBarFill");
  const workPercent = document.getElementById("workPercent");
  const workGrid = document.getElementById("workGrid");
  const chatModal = document.getElementById("chatModal");
  const chatAvatar = document.getElementById("chatAvatar");
  const chatSpeaker = document.getElementById("chatSpeaker");
  const chatLine = document.getElementById("chatLine");
  const chatReplyBox = document.getElementById("chatReplyBox");
  const chatChoices = document.getElementById("chatChoices");
  const btnChatDone = document.getElementById("btnChatDone");

  const summaryModal = document.getElementById("summaryModal");
  const summaryTitle = document.getElementById("summaryTitle");
  const summaryTempleLine = document.getElementById("summaryTempleLine");
  const sumCoins = document.getElementById("sumCoins");
  const sumPeace = document.getElementById("sumPeace");
  const sumTemple = document.getElementById("sumTemple");
  const sumStreak = document.getElementById("sumStreak");
  const btnNextDay = document.getElementById("btnNextDay");

  const menuModal = document.getElementById("menuModal");
  const tabGarage = document.getElementById("tabGarage");
  const tabTemples = document.getElementById("tabTemples");
  const garageList = document.getElementById("garageList");
  const templeList = document.getElementById("templeList");
  const menuCoins = document.getElementById("menuCoins");

  // Save state
  let save = loadSave();

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          day: parsed.day || 1,
          streak: parsed.streak || 0,
          coins: typeof parsed.coins === "number" ? parsed.coins : 60,
          ownedCars: Array.isArray(parsed.ownedCars) && parsed.ownedCars.length ? parsed.ownedCars : ["stealth-sedan"],
          equippedCar: parsed.equippedCar || "stealth-sedan",
          visitedTemples: Array.isArray(parsed.visitedTemples) ? parsed.visitedTemples : []
        };
      }
    } catch (_) {}
    return {
      day: 1,
      streak: 0,
      coins: 60,
      ownedCars: ["stealth-sedan"],
      equippedCar: "stealth-sedan",
      visitedTemples: []
    };
  }

  function persistSave() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch (_) {}
  }

  function getEquippedCar() {
    return DATA.cars.find((c) => c.id === save.equippedCar) || DATA.cars[0];
  }

  function getTodayTemple() {
    return DATA.temples[(save.day - 1) % DATA.temples.length];
  }

  function getTodayBillboard() {
    return DATA.billboards[(save.day - 1) % DATA.billboards.length];
  }

  // Viewport
  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    canvas.style.width = vw + "px";
    canvas.style.height = vh + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  // Game state
  let mode = "title"; // title | home | drive-office | office | drive-home | summary
  let officeStep = "coffee"; // coffee | work | chat | exit
  let dayCoins = 0;
  let peace = 80;
  let hasCoffee = false;
  let activeModal = null;
  let toastTimer = null;
  let time = 0;
  let screenShake = 0;
  let lastFrame = performance.now();

  // Input state
  const keys = {};
  let joyVec = { x: 0, y: 0, active: false, id: null, ox: 0, oy: 0 };
  let walkTarget = null; // normalized {x, y} in current scene
  let autoInteractOnArrive = false;
  let driveSteerHeld = 0; // -1 left, 1 right
  let driveDragStartX = null;

  // Player (normalized coordinates 0..1 within playable area)
  const player = {
    x: 0.5,
    y: 0.62,
    vx: 0,
    vy: 0,
    facing: 1,
    walkAnim: 0
  };

  // Drive state
  const drive = {
    progress: 0, // 0..1
    duration: 21, // seconds
    lane: 1, // 0 left, 1 center, 2 right
    lanePos: 1, // smooth float 0..2
    speed: 1,
    boostTimer: 0,
    bumpTimer: 0,
    roadOffset: 0,
    templeSeen: false,
    templeDarshan: false,
    billboardSeen: false,
    billboardCheered: false,
    honkWave: 0,
    spawnTimer: 0.6,
    items: [], // collectibles & traffic
    isReturn: false
  };

  // Particles & floating labels
  const particles = [];
  const floatTexts = [];
  const stars = Array.from({ length: 48 }, () => ({
    x: Math.random(),
    y: Math.random() * 0.45,
    r: 0.8 + Math.random() * 1.5,
    p: Math.random() * Math.PI * 2
  }));
  const birds = Array.from({ length: 6 }, (_, i) => ({
    x: Math.random(),
    y: 0.14 + Math.random() * 0.14,
    speed: 0.02 + Math.random() * 0.02,
    flap: i * 1.1
  }));
  const clouds = Array.from({ length: 5 }, (_, i) => ({
    x: i * 0.25,
    y: 0.1 + (i % 3) * 0.07,
    w: 90 + (i % 3) * 45,
    speed: 0.008 + (i % 2) * 0.005
  }));

  // Coffee mini-game state
  const brew = { pos: 0.1, dir: 1, round: 1, score: 0, running: false };
  // Work mini-game state
  let workScore = 0;

  // Helpers
  function showToast(msg, ms = 2100) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add("hidden");
    }, ms);
  }

  function addCoins(amount, label, sx, sy) {
    save.coins += amount;
    dayCoins += amount;
    persistSave();
    updateHud();
    if (label && sx !== undefined) {
      floatTexts.push({ x: sx, y: sy, text: label, life: 1.2, maxLife: 1.2, color: "#ffd782" });
    }
  }

  function addPeace(amount) {
    peace = Math.max(0, Math.min(100, peace + amount));
    updateHud();
  }

  function spawnBurst(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const spd = 45 + Math.random() * 115;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 30,
        r: 2 + Math.random() * 3.5,
        color,
        life: 0.65 + Math.random() * 0.55,
        maxLife: 1.2
      });
    }
  }

  function updateHud() {
    hudDay.textContent = `DAY ${save.day}`;
    hudCoins.textContent = save.coins;
    hudPeace.textContent = Math.round(peace);
    menuCoins.textContent = save.coins;
    btnStart.textContent = `Start Day ${save.day}`;

    const stepOrder = ["home", "drive-office", "coffee", "work", "chat", "drive-home"];
    let currentKey = "home";
    if (mode === "home") currentKey = "home";
    else if (mode === "drive-office") currentKey = "drive-office";
    else if (mode === "office") currentKey = officeStep === "exit" ? "drive-home" : officeStep;
    else if (mode === "drive-home") currentKey = "drive-home";
    else if (mode === "summary") currentKey = "summary";

    const idx = currentKey === "summary" ? 6 : stepOrder.indexOf(currentKey);
    stepChips.forEach((chip) => {
      const ci = stepOrder.indexOf(chip.dataset.step);
      chip.classList.toggle("active", ci === idx);
      chip.classList.toggle("done", ci < idx);
    });
  }

  function setObjective(text) {
    objectiveText.textContent = text;
  }

  function showOnlyOverlay(el) {
    [titleScreen, coffeeModal, workModal, chatModal, summaryModal, menuModal].forEach((m) => {
      m.classList.toggle("hidden", m !== el);
    });
    activeModal = el;
  }

  function hideAllOverlays() {
    showOnlyOverlay(null);
  }

  function refreshControls() {
    const isWalk = (mode === "home" || mode === "office") && !activeModal;
    const isDrive = (mode === "drive-office" || mode === "drive-home") && !activeModal;
    controlsWalk.classList.toggle("hidden", !isWalk);
    controlsDrive.classList.toggle("hidden", !isDrive);
    driveProgressWrap.classList.toggle("hidden", !isDrive);
    hud.classList.toggle("hidden", mode === "title");
  }

  // Scene coordinates (pixel mappings so layouts look crisp on iPhone & desktop)
  function getHomePoints() {
    const groundTop = vh * 0.52;
    const roadY = vh * 0.72;
    return {
      door: { x: vw * 0.5, y: groundTop + vh * 0.03 },
      pickup: { x: vw * 0.5, y: roadY - 24 },
      cab: { x: vw * 0.5, y: roadY + 12 }
    };
  }

  function getOfficeLayout() {
    const marginX = Math.max(20, Math.min(vw * 0.07, 64));
    const roomW = Math.min(vw - marginX * 2, 620);
    const roomX = (vw - roomW) / 2;
    const roomY = Math.max(128, vh * 0.21);
    const roomH = Math.min(vh - roomY - 122, 480);

    return {
      roomX,
      roomY,
      roomW,
      roomH,
      stations: {
        coffee: { x: roomX + roomW * 0.22, y: roomY + roomH * 0.26, label: "Coffee Bar", action: "Grab Coffee" },
        work: { x: roomX + roomW * 0.74, y: roomY + roomH * 0.3, label: "Priya's Desk", action: "Sit & Work" },
        chat: { x: roomX + roomW * 0.52, y: roomY + roomH * 0.66, label: "Friends Lounge", action: "Chit-Chat" },
        exit: { x: roomX + roomW * 0.5, y: roomY + roomH - 20, label: "Exit to Cab", action: "Ride Home" }
      }
    };
  }

  function getCurrentStationTarget() {
    if (mode === "home") {
      const p = getHomePoints();
      return { x: p.pickup.x, y: p.pickup.y, action: "Board Cab", key: "cab" };
    }
    if (mode === "office") {
      const off = getOfficeLayout();
      const s = off.stations[officeStep];
      return { x: s.x, y: s.y, action: s.action, key: officeStep };
    }
    return null;
  }

  // Start / Phase transitions
  function startNewDay() {
    SFX.unlock();
    SFX.tap();
    dayCoins = 0;
    peace = 80;
    hasCoffee = false;
    mode = "home";
    officeStep = "coffee";
    walkTarget = null;
    autoInteractOnArrive = false;
    player.x = 0.5;
    player.y = 0.57;
    player.facing = 1;
    hideAllOverlays();
    updateHud();
    setObjective("Walk to the glowing pickup point & board your black cab");
    btnAction.textContent = "Board Cab";
    refreshControls();
    showToast(`Day ${save.day} · Peaceful Sunrise`, 2200);
  }

  function startDrive(isReturn) {
    mode = isReturn ? "drive-home" : "drive-office";
    drive.isReturn = isReturn;
    drive.progress = 0;
    drive.duration = isReturn ? 18 : 20;
    drive.lane = 1;
    drive.lanePos = 1;
    drive.boostTimer = 0;
    drive.bumpTimer = 0;
    drive.templeSeen = false;
    drive.templeDarshan = false;
    drive.billboardSeen = false;
    drive.billboardCheered = false;
    drive.honkWave = 0;
    drive.spawnTimer = 0.5;
    drive.items = [];
    walkTarget = null;
    driveSteerHeld = 0;

    const temple = getTodayTemple();
    driveRouteLabel.textContent = isReturn ? "Office → Home" : "Home → Office";
    driveLandmarkLabel.textContent = temple.name;
    setObjective(
      isReturn
        ? "Swipe or tap ‹ › to glide home past the glowing Shiva temple"
        : "Swipe or tap ‹ › · Collect stars & pass the Shiva temple!"
    );
    SFX.horn();
    updateHud();
    refreshControls();
  }

  function enterOffice() {
    mode = "office";
    officeStep = "coffee";
    hasCoffee = false;
    player.x = 0.5;
    player.y = 0.86;
    walkTarget = null;
    autoInteractOnArrive = false;
    setObjective("Step 1: Grab a fresh morning coffee at the Café Bar");
    btnAction.textContent = "Grab Coffee";
    updateHud();
    refreshControls();
    showToast("Welcome to the Office, Priya!", 2000);
  }

  function completeDay() {
    mode = "summary";
    save.streak += 1;
    const temple = getTodayTemple();
    if (!save.visitedTemples.includes(temple.id)) {
      save.visitedTemples.push(temple.id);
    }
    const homeBonus = 40;
    addCoins(homeBonus);
    persistSave();
    SFX.dayComplete();

    summaryTitle.textContent = `Day ${save.day} Complete`;
    summaryTempleLine.textContent = `${temple.name}, ${temple.state} — "${temple.blessing}"`;
    sumCoins.textContent = `+${dayCoins}`;
    sumPeace.textContent = `${Math.round(peace)}%`;
    sumTemple.textContent = temple.name.split(" ")[0];
    sumStreak.textContent = `${save.streak} Day${save.streak === 1 ? "" : "s"}`;
    btnNextDay.textContent = `Start Day ${save.day + 1} Sunrise`;

    save.day += 1;
    persistSave();

    showOnlyOverlay(summaryModal);
    updateHud();
    refreshControls();
  }

  // Trigger contextual interaction
  function performAction() {
    if (activeModal) return;
    SFX.unlock();
    if (mode === "home") {
      SFX.tap();
      startDrive(false);
    } else if (mode === "office") {
      if (officeStep === "coffee") openCoffeeGame();
      else if (officeStep === "work") openWorkGame();
      else if (officeStep === "chat") openChatModal();
      else if (officeStep === "exit") {
        SFX.tap();
        startDrive(true);
      }
    }
  }

  btnAction.addEventListener("click", () => {
    const tgt = getCurrentStationTarget();
    if (!tgt) return;
    // Allow direct action right away so iPhone play feels effortless & fast
    performAction();
  });

  // Mini-game 1: Coffee Brew
  function openCoffeeGame() {
    brew.pos = 0.08;
    brew.dir = 1;
    brew.round = 1;
    brew.score = 0;
    brew.running = true;
    brewRounds.textContent = "Round 1 of 2";
    btnBrewTap.textContent = "Pour Perfect Shot";
    showOnlyOverlay(coffeeModal);
    refreshControls();
    SFX.tap();
  }

  btnBrewTap.addEventListener("click", () => {
    if (!brew.running) return;
    const hitPerfect = brew.pos >= 0.36 && brew.pos <= 0.64;
    const bonus = hitPerfect ? 22 : 12;
    brew.score += bonus;
    SFX.coffee();
    if (brew.round === 1) {
      brew.round = 2;
      brewRounds.textContent = hitPerfect ? "Golden crema! Round 2 of 2" : "Smooth shot! Round 2 of 2";
      brew.dir *= -1;
    } else {
      brew.running = false;
      hasCoffee = true;
      addCoins(brew.score);
      addPeace(10);
      officeStep = "work";
      hideAllOverlays();
      const off = getOfficeLayout();
      spawnBurst(off.stations.coffee.x, off.stations.coffee.y, "#f5c46b", 18);
      setObjective("Step 2: Walk to Priya's Desk and get work done");
      btnAction.textContent = "Sit & Work";
      updateHud();
      refreshControls();
      showToast(hitPerfect ? `Perfect Filter Coffee! +${brew.score} ◈` : `Warm Coffee Ready! +${brew.score} ◈`, 2200);
    }
  });

  // Mini-game 2: Work Desk Sprint
  function openWorkGame() {
    workScore = 0;
    workBarFill.style.width = "0%";
    workPercent.textContent = "0% complete";
    workGrid.innerHTML = "";
    const tasks = DATA.workTasks.slice(0, 6);
    tasks.forEach((task) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "task-btn";
      btn.innerHTML = `<span class="t-ico">${task.icon}</span><span>${task.label}</span>`;
      btn.addEventListener("click", () => {
        if (btn.classList.contains("done")) return;
        btn.classList.add("done");
        SFX.taskDone();
        workScore = Math.min(100, workScore + task.points);
        workBarFill.style.width = `${workScore}%`;
        workPercent.textContent = `${workScore}% complete`;
        if (workScore >= 100) {
          setTimeout(() => {
            addCoins(50);
            officeStep = "chat";
            hideAllOverlays();
            const off = getOfficeLayout();
            spawnBurst(off.stations.work.x, off.stations.work.y, "#ffbe63", 20);
            setObjective("Step 3: Join your friends in the lounge for a chit-chat!");
            btnAction.textContent = "Chit-Chat";
            updateHud();
            refreshControls();
            showToast("Work Crushed! +50 ◈ Salary Bonus", 2200);
          }, 260);
        }
      });
      workGrid.appendChild(btn);
    });
    showOnlyOverlay(workModal);
    refreshControls();
    SFX.tap();
  }

  // Mini-game 3: Friends Chit-Chat
  function openChatModal() {
    const chat = DATA.chats[(save.day - 1 + Math.floor(Math.random() * 2)) % DATA.chats.length];
    chatAvatar.textContent = chat.speaker[0];
    chatAvatar.style.borderColor = chat.color;
    chatAvatar.style.color = chat.color;
    chatSpeaker.textContent = chat.speaker;
    chatLine.textContent = `"${chat.line}"`;
    chatReplyBox.classList.add("hidden");
    chatReplyBox.textContent = "";
    btnChatDone.classList.add("hidden");
    chatChoices.innerHTML = "";
    chatChoices.classList.remove("hidden");

    chat.choices.forEach((choice) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice-btn";
      btn.textContent = choice.text;
      btn.addEventListener("click", () => {
        SFX.chatPop();
        addCoins(choice.coins);
        addPeace(choice.mood * 0.5);
        chatReplyBox.textContent = `${chat.speaker}: "${choice.reply}"  (+${choice.coins} ◈)`;
        chatReplyBox.classList.remove("hidden");
        chatChoices.classList.add("hidden");
        btnChatDone.classList.remove("hidden");
      });
      chatChoices.appendChild(btn);
    });

    showOnlyOverlay(chatModal);
    refreshControls();
    SFX.chatPop();
  }

  btnChatDone.addEventListener("click", () => {
    SFX.tap();
    officeStep = "exit";
    hideAllOverlays();
    const off = getOfficeLayout();
    spawnBurst(off.stations.chat.x, off.stations.chat.y, "#ff9e5e", 18);
    setObjective("Great vibes! Head to the Exit Door to catch your sunset cab home");
    btnAction.textContent = "Ride Home";
    updateHud();
    refreshControls();
    showToast("Evening sunset awaits outside!", 2000);
  });

  // Garage & Temple Diary UI
  function openMenu(tab = "garage") {
    SFX.unlock();
    SFX.tap();
    renderGarage();
    renderTemples();
    switchMenuTab(tab);
    showOnlyOverlay(menuModal);
    refreshControls();
  }

  function switchMenuTab(tab) {
    const isGarage = tab === "garage";
    tabGarage.classList.toggle("active", isGarage);
    tabTemples.classList.toggle("active", !isGarage);
    garageList.classList.toggle("hidden", !isGarage);
    templeList.classList.toggle("hidden", isGarage);
  }

  function renderGarage() {
    menuCoins.textContent = save.coins;
    garageList.innerHTML = "";
    DATA.cars.forEach((car) => {
      const owned = save.ownedCars.includes(car.id);
      const equipped = save.equippedCar === car.id;
      const row = document.createElement("div");
      row.className = "list-item" + (equipped ? " equipped" : "");
      row.innerHTML = `
        <div style="display:flex;align-items:center;gap:12px;">
          <div class="car-swatch" style="background:${car.bodyColor};border-color:${car.trimColor};"></div>
          <div class="item-left">
            <div class="item-title">${car.name}</div>
            <div class="item-sub">${car.subtitle}</div>
          </div>
        </div>
      `;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mini-btn" + (owned && !equipped ? " solid" : "");
      if (equipped) {
        btn.textContent = "Active";
        btn.disabled = true;
      } else if (owned) {
        btn.textContent = "Equip";
        btn.addEventListener("click", () => {
          save.equippedCar = car.id;
          persistSave();
          SFX.taskDone();
          renderGarage();
          showToast(`${car.name} ready!`);
        });
      } else {
        btn.textContent = `${car.price} ◈`;
        btn.className = save.coins >= car.price ? "mini-btn solid" : "mini-btn";
        btn.disabled = save.coins < car.price;
        btn.addEventListener("click", () => {
          if (save.coins < car.price) return;
          save.coins -= car.price;
          save.ownedCars.push(car.id);
          save.equippedCar = car.id;
          persistSave();
          SFX.dayComplete();
          updateHud();
          renderGarage();
          showToast(`Unlocked ${car.name}!`);
        });
      }
      row.appendChild(btn);
      garageList.appendChild(row);
    });
  }

  function renderTemples() {
    templeList.innerHTML = "";
    DATA.temples.forEach((t, idx) => {
      const visited = save.visitedTemples.includes(t.id);
      const row = document.createElement("div");
      row.className = "list-item" + (visited ? " equipped" : "");
      row.innerHTML = `
        <div class="item-left">
          <div class="item-title">${idx + 1}. ${t.name}</div>
          <div class="item-sub">${t.state} · ${visited ? t.note : "Ride your daily cab to receive sunrise darshan."}</div>
        </div>
        <span class="stamp ${visited ? "" : "locked"}">${visited ? "Darshan" : "Soon"}</span>
      `;
      templeList.appendChild(row);
    });
  }

  // Event wiring
  btnStart.addEventListener("click", startNewDay);
  btnNextDay.addEventListener("click", startNewDay);
  document.getElementById("btnOpenGarageTitle").addEventListener("click", () => openMenu("garage"));
  document.getElementById("btnOpenTemplesTitle").addEventListener("click", () => openMenu("temples"));
  document.getElementById("btnSummaryGarage").addEventListener("click", () => openMenu("garage"));
  document.getElementById("btnSummaryTemples").addEventListener("click", () => openMenu("temples"));
  document.getElementById("btnMenu").addEventListener("click", () => openMenu("garage"));
  tabGarage.addEventListener("click", () => switchMenuTab("garage"));
  tabTemples.addEventListener("click", () => switchMenuTab("temples"));
  document.getElementById("btnCloseMenu").addEventListener("click", () => {
    if (mode === "title") showOnlyOverlay(titleScreen);
    else if (mode === "summary") showOnlyOverlay(summaryModal);
    else hideAllOverlays();
    refreshControls();
  });

  document.getElementById("btnMute").addEventListener("click", (e) => {
    const m = SFX.toggleMute();
    e.currentTarget.textContent = m ? "✕" : "♪";
    showToast(m ? "Sound muted" : "Peaceful sound on", 1200);
  });

  // Drive controls
  function steerLane(delta) {
    if (mode !== "drive-office" && mode !== "drive-home") return;
    const next = Math.max(0, Math.min(2, drive.lane + delta));
    if (next !== drive.lane) {
      drive.lane = next;
      SFX.tap();
    }
  }

  function triggerHonk() {
    if (mode !== "drive-office" && mode !== "drive-home") return;
    SFX.horn();
    drive.honkWave = 1.0;
    if (drive.billboardSeen && !drive.billboardCheered) {
      drive.billboardCheered = true;
      addCoins(25);
      addPeace(8);
      SFX.fanCheer();
      spawnBurst(vw * 0.5, vh * 0.36, "#ffd270", 24);
      showToast("REBEL STAR Salute! +25 ◈", 2200);
    }
  }

  btnLeft.addEventListener("pointerdown", (e) => { e.preventDefault(); steerLane(-1); });
  btnRight.addEventListener("pointerdown", (e) => { e.preventDefault(); steerLane(1); });
  btnHorn.addEventListener("pointerdown", (e) => { e.preventDefault(); triggerHonk(); });

  // Keyboard support for desktop testing
  window.addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if (mode === "drive-office" || mode === "drive-home") {
      if (e.code === "ArrowLeft" || e.code === "KeyA") steerLane(-1);
      if (e.code === "ArrowRight" || e.code === "KeyD") steerLane(1);
      if (e.code === "Space") triggerHonk();
    } else if ((mode === "home" || mode === "office") && !activeModal) {
      if (e.code === "Enter" || e.code === "Space") performAction();
    }
  });
  window.addEventListener("keyup", (e) => { keys[e.code] = false; });

  // Virtual joystick for walking
  joystickBase.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    const rect = joystickBase.getBoundingClientRect();
    joyVec.active = true;
    joyVec.id = e.pointerId;
    joyVec.ox = rect.left + rect.width / 2;
    joyVec.oy = rect.top + rect.height / 2;
    walkTarget = null;
    autoInteractOnArrive = false;
    joystickBase.setPointerCapture(e.pointerId);
    updateJoystick(e.clientX, e.clientY);
  });

  joystickBase.addEventListener("pointermove", (e) => {
    if (!joyVec.active || e.pointerId !== joyVec.id) return;
    updateJoystick(e.clientX, e.clientY);
  });

  function resetJoystick() {
    joyVec.active = false;
    joyVec.x = 0;
    joyVec.y = 0;
    joystickKnob.style.transform = "translate(0px, 0px)";
  }
  joystickBase.addEventListener("pointerup", resetJoystick);
  joystickBase.addEventListener("pointercancel", resetJoystick);

  function updateJoystick(cx, cy) {
    const dx = cx - joyVec.ox;
    const dy = cy - joyVec.oy;
    const maxR = 26;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const nx = dist > 0 ? dx / dist : 0;
    const ny = dist > 0 ? dy / dist : 0;
    joyVec.x = (nx * clamped) / maxR;
    joyVec.y = (ny * clamped) / maxR;
    joystickKnob.style.transform = `translate(${nx * clamped}px, ${ny * clamped}px)`;
  }

  // Canvas pointer (swipe to steer during drive, tap to walk/interact in Home & Office)
  canvas.addEventListener("pointerdown", (e) => {
    if (activeModal) return;
    SFX.unlock();
    const x = e.clientX;
    const y = e.clientY;
    if (mode === "drive-office" || mode === "drive-home") {
      driveDragStartX = x;
      return;
    }
    if (mode === "home") {
      const p = getHomePoints();
      const dCab = Math.hypot(x - p.cab.x, y - p.cab.y);
      if (dCab < 72) {
        walkTarget = { x: p.pickup.x, y: p.pickup.y };
        autoInteractOnArrive = true;
      } else {
        walkTarget = { x, y };
        autoInteractOnArrive = false;
      }
    } else if (mode === "office") {
      const tgt = getCurrentStationTarget();
      if (tgt && Math.hypot(x - tgt.x, y - tgt.y) < 62) {
        walkTarget = { x: tgt.x, y: tgt.y };
        autoInteractOnArrive = true;
      } else {
        walkTarget = { x, y };
        autoInteractOnArrive = false;
      }
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    if ((mode === "drive-office" || mode === "drive-home") && driveDragStartX !== null) {
      const dx = e.clientX - driveDragStartX;
      if (Math.abs(dx) > 36) {
        steerLane(dx > 0 ? 1 : -1);
        driveDragStartX = e.clientX;
      }
    }
  });

  window.addEventListener("pointerup", () => {
    driveDragStartX = null;
  });

  // Update Loop
  function update(dt) {
    time += dt;
    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 2.5);

    // Update birds & clouds
    birds.forEach((b) => {
      b.x += b.speed * dt;
      if (b.x > 1.12) b.x = -0.12;
      b.flap += dt * 7;
    });
    clouds.forEach((c) => {
      c.x += c.speed * dt;
      if (c.x > 1.25) c.x = -0.25;
    });

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 120 * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.y -= 42 * dt;
      ft.life -= dt;
      if (ft.life <= 0) floatTexts.splice(i, 1);
    }

    // Coffee mini-game cursor
    if (brew.running && activeModal === coffeeModal) {
      const spd = brew.round === 1 ? 1.15 : 1.55;
      brew.pos += brew.dir * spd * dt;
      if (brew.pos > 0.94) { brew.pos = 0.94; brew.dir = -1; }
      if (brew.pos < 0.06) { brew.pos = 0.06; brew.dir = 1; }
      brewCursor.style.left = `${brew.pos * 100}%`;
    }

    // Walking update (Home & Office)
    if ((mode === "home" || mode === "office") && !activeModal) {
      updateWalking(dt);
    }

    // Driving update
    if ((mode === "drive-office" || mode === "drive-home") && !activeModal) {
      updateDriving(dt);
    }
  }

  function updateWalking(dt) {
    let mvx = 0;
    let mvy = 0;

    if (joyVec.active) {
      mvx = joyVec.x;
      mvy = joyVec.y;
    } else {
      if (keys["ArrowLeft"] || keys["KeyA"]) mvx -= 1;
      if (keys["ArrowRight"] || keys["KeyD"]) mvx += 1;
      if (keys["ArrowUp"] || keys["KeyW"]) mvy -= 1;
      if (keys["ArrowDown"] || keys["KeyS"]) mvy += 1;
    }

    let px = player.x * vw;
    let py = player.y * vh;
    const speed = Math.min(vw, vh) * 0.42;

    if (mvx !== 0 || mvy !== 0) {
      const len = Math.hypot(mvx, mvy);
      px += (mvx / len) * speed * dt;
      py += (mvy / len) * speed * dt;
      walkTarget = null;
      autoInteractOnArrive = false;
      player.facing = mvx >= 0 ? 1 : -1;
      player.walkAnim += dt * 11;
    } else if (walkTarget) {
      const dx = walkTarget.x - px;
      const dy = walkTarget.y - py;
      const d = Math.hypot(dx, dy);
      if (d > 8) {
        px += (dx / d) * speed * 1.1 * dt;
        py += (dy / d) * speed * 1.1 * dt;
        player.facing = dx >= 0 ? 1 : -1;
        player.walkAnim += dt * 11;
      } else {
        walkTarget = null;
        if (autoInteractOnArrive) {
          autoInteractOnArrive = false;
          performAction();
        }
      }
    }

    // Clamp to walkable bounds
    if (mode === "home") {
      px = Math.max(vw * 0.1, Math.min(vw * 0.9, px));
      py = Math.max(vh * 0.52, Math.min(vh * 0.78, py));
    } else {
      const off = getOfficeLayout();
      px = Math.max(off.roomX + 26, Math.min(off.roomX + off.roomW - 26, px));
      py = Math.max(off.roomY + 56, Math.min(off.roomY + off.roomH - 18, py));
    }

    player.x = px / vw;
    player.y = py / vh;
  }

  function updateDriving(dt) {
    const car = getEquippedCar();
    const boostMult = drive.boostTimer > 0 ? 1.32 : 1;
    const bumpMult = drive.bumpTimer > 0 ? 0.65 : 1;
    if (drive.boostTimer > 0) drive.boostTimer -= dt;
    if (drive.bumpTimer > 0) drive.bumpTimer -= dt;
    if (drive.honkWave > 0) drive.honkWave = Math.max(0, drive.honkWave - dt * 1.8);

    const effSpeed = car.speedBonus * boostMult * bumpMult;
    drive.progress += (dt / drive.duration) * (0.94 + effSpeed * 0.12);
    drive.roadOffset = (drive.roadOffset + dt * 520 * effSpeed) % 90;
    drive.lanePos += (drive.lane - drive.lanePos) * Math.min(1, dt * 11 * car.handling);

    driveProgressFill.style.width = `${Math.min(100, drive.progress * 100)}%`;

    // Sacred Shiva Temple Landmark around 42% of the ride
    if (drive.progress >= 0.32 && !drive.templeSeen) {
      drive.templeSeen = true;
      const t = getTodayTemple();
      showToast(`Approaching ${t.name} ॐ`, 2000);
    }
    if (drive.progress >= 0.44 && !drive.templeDarshan) {
      drive.templeDarshan = true;
      const t = getTodayTemple();
      if (!save.visitedTemples.includes(t.id)) {
        save.visitedTemples.push(t.id);
        persistSave();
      }
      SFX.templeBell();
      addCoins(25, "+25 Darshan", vw * 0.5, vh * 0.46);
      addPeace(15);
      spawnBurst(vw * 0.5, vh * 0.38, "#ffd270", 28);
      showToast(`Om Namah Shivaya · ${t.name}`, 2800);
    }

    // Prabhas Billboard around 68% of the ride
    if (drive.progress >= 0.62 && !drive.billboardSeen) {
      drive.billboardSeen = true;
      showToast("REBEL STAR Billboard! Tap HONK to salute!", 2200);
    }
    if (drive.progress >= 0.72 && drive.billboardSeen && !drive.billboardCheered) {
      drive.billboardCheered = true;
      addCoins(15, "+15 Vibe", vw * 0.5, vh * 0.46);
      SFX.fanCheer();
      spawnBurst(vw * 0.5, vh * 0.34, "#ff9e43", 18);
    }

    // Spawn stars, coffee & gentle traffic
    drive.spawnTimer -= dt;
    if (drive.spawnTimer <= 0 && drive.progress < 0.9) {
      drive.spawnTimer = 0.62 + Math.random() * 0.45;
      const lane = Math.floor(Math.random() * 3);
      const r = Math.random();
      let kind = "star";
      if (r < 0.22) kind = "coffee";
      else if (r < 0.48) kind = "traffic";
      drive.items.push({ lane, z: 0, kind, hit: false });
    }

    // Update items (z: 0 horizon -> 1 car -> 1.18 past)
    const carY = vh * 0.74;
    for (let i = drive.items.length - 1; i >= 0; i--) {
      const it = drive.items[i];
      it.z += dt * (it.kind === "traffic" ? 0.56 : 0.72) * effSpeed;

      if (!it.hit && it.z >= 0.88 && it.z <= 1.03 && Math.abs(it.lane - drive.lanePos) < 0.46) {
        it.hit = true;
        const ix = getLaneScreenX(it.lane, it.z);
        if (it.kind === "star") {
          SFX.coin();
          addCoins(10, "+10", ix, carY - 30);
          spawnBurst(ix, carY, "#ffd782", 10);
        } else if (it.kind === "coffee") {
          SFX.coffee();
          drive.boostTimer = 2.6;
          addCoins(15, "BOOST!", ix, carY - 30);
          addPeace(4);
          spawnBurst(ix, carY, "#ff9c42", 14);
        } else {
          SFX.bump();
          drive.bumpTimer = 0.8;
          screenShake = 0.6;
          spawnBurst(ix, carY, "#ff6b6b", 12);
          floatTexts.push({ x: ix, y: carY - 30, text: "Easy!", life: 0.9, maxLife: 0.9, color: "#ff9b8f" });
        }
      }

      if (it.z > 1.25 || (it.hit && it.kind !== "traffic")) {
        drive.items.splice(i, 1);
      }
    }

    if (drive.progress >= 1) {
      if (drive.isReturn) {
        completeDay();
      } else {
        enterOffice();
      }
    }
  }

  function getRoadGeometry() {
    const horizonY = vh * 0.36;
    const bottomY = vh * 1.02;
    const topHalfW = Math.min(vw * 0.14, 90);
    const botHalfW = Math.min(vw * 0.47, 290);
    return { horizonY, bottomY, topHalfW, botHalfW };
  }

  function getLaneScreenX(laneFloat, z) {
    const g = getRoadGeometry();
    const p = Math.pow(Math.max(0, z), 1.45);
    const halfW = g.topHalfW + (g.botHalfW - g.topHalfW) * p;
    const offset = (laneFloat - 1) * (halfW * 0.66);
    return vw * 0.5 + offset;
  }

  function getRoadY(z) {
    const g = getRoadGeometry();
    const p = Math.pow(Math.max(0, z), 1.45);
    return g.horizonY + (g.bottomY - g.horizonY) * p;
  }

  // Rendering
  function render() {
    ctx.save();
    if (screenShake > 0) {
      const mag = screenShake * 6;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    if (mode === "title") {
      renderTitleBackdrop();
    } else if (mode === "home") {
      renderHomeScene();
    } else if (mode === "drive-office" || mode === "drive-home") {
      renderDriveScene();
    } else if (mode === "office") {
      renderOfficeScene();
    } else if (mode === "summary") {
      renderSky("dusk", 0.56);
      renderHills(vh * 0.56, "#08080c", "#141016");
      renderStars(1.0);
    }

    renderParticles();
    renderFloatTexts();
    ctx.restore();
  }

  function renderSky(mood, horizonY) {
    const grad = ctx.createLinearGradient(0, 0, 0, horizonY + 80);
    if (mood === "dusk") {
      grad.addColorStop(0, "#020205");
      grad.addColorStop(0.38, "#100a14");
      grad.addColorStop(0.74, "#3b1820");
      grad.addColorStop(1, "#ff7a36");
    } else if (mood === "day") {
      grad.addColorStop(0, "#06080f");
      grad.addColorStop(0.45, "#191c28");
      grad.addColorStop(0.82, "#7e4f28");
      grad.addColorStop(1, "#f5be66");
    } else {
      // Iconic peaceful sunrise (obsidian black melting into molten saffron gold)
      grad.addColorStop(0, "#030306");
      grad.addColorStop(0.35, "#0d0f1a");
      grad.addColorStop(0.68, "#4c261d");
      grad.addColorStop(0.88, "#d9732b");
      grad.addColorStop(1, "#ffd27a");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, vw, vh);

    // Rising sun orb & atmospheric halo
    const sunX = vw * 0.5;
    const sunY = mood === "dusk" ? horizonY - 4 : horizonY - 18 + Math.sin(time * 0.35) * 3;
    const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, Math.min(vw, vh) * 0.42);
    halo.addColorStop(0, mood === "dusk" ? "rgba(255,150,82,0.58)" : "rgba(255,226,154,0.68)");
    halo.addColorStop(0.45, mood === "dusk" ? "rgba(255,95,45,0.22)" : "rgba(255,156,66,0.24)");
    halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, vw, vh);

    ctx.beginPath();
    ctx.arc(sunX, sunY, Math.min(48, vw * 0.11), 0, Math.PI * 2);
    ctx.fillStyle = mood === "dusk" ? "#ff9e5e" : "#ffe7a8";
    ctx.fill();

    // Soft clouds
    clouds.forEach((c) => {
      const cx = c.x * vw;
      const cy = c.y * vh;
      ctx.fillStyle = mood === "dusk" ? "rgba(255,140,95,0.10)" : "rgba(255,214,150,0.13)";
      ctx.beginPath();
      ctx.ellipse(cx, cy, c.w, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Peaceful dawn birds
    ctx.strokeStyle = "rgba(18, 12, 10, 0.72)";
    ctx.lineWidth = 2;
    birds.forEach((b) => {
      const bx = b.x * vw;
      const by = b.y * vh;
      const wing = Math.sin(b.flap) * 4;
      ctx.beginPath();
      ctx.moveTo(bx - 8, by + wing);
      ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 4, bx + 8, by + wing);
      ctx.stroke();
    });
  }

  function renderStars(alpha = 0.75) {
    stars.forEach((s) => {
      const tw = 0.45 + 0.55 * Math.sin(time * 2.2 + s.p);
      ctx.fillStyle = `rgba(255, 244, 214, ${alpha * tw * 0.65})`;
      ctx.beginPath();
      ctx.arc(s.x * vw, s.y * vh, s.r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function renderHills(horizonY, nearColor = "#07070b", farColor = "#1a1216") {
    // Far range
    ctx.fillStyle = farColor;
    ctx.beginPath();
    ctx.moveTo(0, vh);
    ctx.lineTo(0, horizonY + 8);
    ctx.quadraticCurveTo(vw * 0.22, horizonY - 46, vw * 0.46, horizonY - 6);
    ctx.quadraticCurveTo(vw * 0.72, horizonY - 62, vw, horizonY + 4);
    ctx.lineTo(vw, vh);
    ctx.closePath();
    ctx.fill();

    // Near dark hills
    ctx.fillStyle = nearColor;
    ctx.beginPath();
    ctx.moveTo(0, vh);
    ctx.lineTo(0, horizonY + 26);
    ctx.quadraticCurveTo(vw * 0.28, horizonY - 10, vw * 0.58, horizonY + 22);
    ctx.quadraticCurveTo(vw * 0.84, horizonY - 14, vw, horizonY + 20);
    ctx.lineTo(vw, vh);
    ctx.closePath();
    ctx.fill();
  }

  function drawTempleSilhouette(x, y, scale, style, glowing = true) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    if (glowing) {
      const glow = ctx.createRadialGradient(0, -56, 8, 0, -50, 95);
      glow.addColorStop(0, "rgba(255, 200, 95, 0.58)");
      glow.addColorStop(0.6, "rgba(255, 130, 42, 0.16)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -50, 95, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#08070a";
    ctx.strokeStyle = "rgba(245, 196, 107, 0.65)";
    ctx.lineWidth = 1.6;

    if (style === "adiyogi" || style === "coastal") {
      // Iconic serene Shiva bust / meditative silhouette in pure black
      ctx.beginPath();
      ctx.moveTo(-48, 0);
      ctx.quadraticCurveTo(-40, -40, -18, -50);
      ctx.quadraticCurveTo(-20, -76, 0, -84);
      ctx.quadraticCurveTo(20, -76, 18, -50);
      ctx.quadraticCurveTo(40, -40, 48, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crescent moon glow on crown
      ctx.strokeStyle = "#ffe5a3";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(6, -78, 7, 0.6, Math.PI * 1.45);
      ctx.stroke();

      // Soft tilak lines
      ctx.strokeStyle = "rgba(255,220,145,0.78)";
      ctx.lineWidth = 1.3;
      for (let i = -2; i <= 2; i += 2) {
        ctx.beginPath();
        ctx.moveTo(-7, -64 + i);
        ctx.lineTo(7, -64 + i);
        ctx.stroke();
      }
    } else if (style === "gopuram") {
      // South Indian tiered Gopuram (Srisailam, Rameswaram, Brihadeeswarar)
      for (let t = 0; t < 5; t++) {
        const w = 68 - t * 11;
        const h = 15;
        const ty = -t * 14 - h;
        ctx.fillRect(-w / 2, ty, w, h);
        ctx.strokeRect(-w / 2, ty, w, h);
      }
      // Barrel crown & golden kalasams
      ctx.beginPath();
      ctx.roundRect(-16, -86, 32, 16, [12, 12, 2, 2]);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffd270";
      [-8, 0, 8].forEach((kx) => {
        ctx.beginPath();
        ctx.arc(kx, -90, 2.5, 0, Math.PI * 2);
        ctx.fill();
      });
    } else {
      // Nagara / Himalayan Shikhara (Kedarnath, Kashi, Somnath, Mahakaleshwar)
      ctx.fillRect(-38, -22, 76, 22);
      ctx.beginPath();
      ctx.moveTo(-30, -22);
      ctx.quadraticCurveTo(-24, -68, 0, -90);
      ctx.quadraticCurveTo(24, -68, 30, -22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Golden Kalasha
      ctx.fillStyle = "#ffd270";
      ctx.beginPath();
      ctx.arc(0, -94, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing Trishul beside temple
    ctx.strokeStyle = "#ffd782";
    ctx.lineWidth = 2.4;
    const tx = 44;
    ctx.beginPath();
    ctx.moveTo(tx, 0);
    ctx.lineTo(tx, -64);
    ctx.moveTo(tx - 9, -46);
    ctx.quadraticCurveTo(tx, -38, tx + 9, -46);
    ctx.lineTo(tx + 9, -58);
    ctx.moveTo(tx - 9, -46);
    ctx.lineTo(tx - 9, -58);
    ctx.stroke();

    // Warm flickering diya lamps at base
    [-22, 0, 22].forEach((dx, i) => {
      const flick = 0.75 + 0.25 * Math.sin(time * 9 + i * 2);
      ctx.fillStyle = `rgba(255, 195, 75, ${flick})`;
      ctx.beginPath();
      ctx.arc(dx, -4, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }

  function drawPrabhasBillboard(x, y, scale, billboard) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Steel poles
    ctx.fillStyle = "#16161c";
    ctx.fillRect(-46, -24, 5, 68);
    ctx.fillRect(41, -24, 5, 68);

    // Spotlight glow beams
    const beam = ctx.createRadialGradient(0, -56, 10, 0, -56, 98);
    beam.addColorStop(0, "rgba(255, 206, 108, 0.36)");
    beam.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.arc(0, -56, 98, 0, Math.PI * 2);
    ctx.fill();

    // Matte black & gold hoarding frame
    ctx.fillStyle = "#09090d";
    ctx.strokeStyle = "#f5c46b";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-66, -94, 132, 74, 8);
    ctx.fill();
    ctx.stroke();

    // Stylized silhouette figure (tribute energy)
    ctx.fillStyle = "rgba(245, 196, 107, 0.16)";
    ctx.beginPath();
    ctx.arc(-40, -60, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(-55, -48, 30, 26, [12, 12, 0, 0]);
    ctx.fill();

    // Crisp molten-gold typography
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffaa4a";
    ctx.font = "800 9px -apple-system, sans-serif";
    ctx.fillText(billboard.top, 12, -74);

    ctx.fillStyle = "#ffe5a8";
    ctx.font = "900 20px -apple-system, sans-serif";
    ctx.fillText(billboard.main, 12, -52);

    ctx.fillStyle = "rgba(255,255,255,0.68)";
    ctx.font = "600 7.5px -apple-system, sans-serif";
    ctx.fillText(billboard.sub, 12, -34);

    ctx.restore();
  }

  function drawCar(x, y, scale, car, isRearView = true, showHeadlights = true) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.62)";
    ctx.beginPath();
    ctx.ellipse(0, 24, 48, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Headlight beam projected forward
    if (showHeadlights) {
      const cone = ctx.createLinearGradient(0, -18, 0, -140);
      cone.addColorStop(0, "rgba(255, 224, 152, 0.34)");
      cone.addColorStop(1, "rgba(255, 224, 152, 0)");
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(-30, -10);
      ctx.lineTo(-68, -140);
      ctx.lineTo(68, -140);
      ctx.lineTo(30, -10);
      ctx.closePath();
      ctx.fill();
    }

    // Wheels
    ctx.fillStyle = "#040406";
    ctx.fillRect(-40, 8, 12, 16);
    ctx.fillRect(28, 8, 12, 16);

    // Body (sleek matte/gloss black)
    const bodyH = car.isSuv ? 44 : 36;
    const bodyGrad = ctx.createLinearGradient(0, -bodyH, 0, 18);
    bodyGrad.addColorStop(0, car.shineColor);
    bodyGrad.addColorStop(0.5, car.bodyColor);
    bodyGrad.addColorStop(1, "#020204");
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = car.trimColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-42, -16, 84, 34, 11);
    ctx.fill();
    ctx.stroke();

    // Cabin greenhouse
    ctx.fillStyle = "#0b0d14";
    ctx.beginPath();
    ctx.moveTo(-30, -14);
    ctx.lineTo(-22, -(car.isSuv ? 38 : 32));
    ctx.lineTo(22, -(car.isSuv ? 38 : 32));
    ctx.lineTo(30, -14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Sunrise rim reflection along roof
    ctx.strokeStyle = "rgba(255, 224, 158, 0.55)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-18, -(car.isSuv ? 36 : 30));
    ctx.lineTo(18, -(car.isSuv ? 36 : 30));
    ctx.stroke();

    if (isRearView) {
      // Glowing signature black-car tail light bar
      ctx.fillStyle = "#ff4e42";
      ctx.shadowColor = "#ff4e42";
      ctx.shadowBlur = 12;
      ctx.fillRect(-35, -3, 18, 5);
      ctx.fillRect(17, -3, 18, 5);
      ctx.shadowBlur = 0;

      // Center subtle gold emblem / license plate
      ctx.fillStyle = car.trimColor;
      ctx.fillRect(-10, -2, 20, 3);
      ctx.fillStyle = "#16161c";
      ctx.strokeStyle = "rgba(245,196,107,0.6)";
      ctx.lineWidth = 1;
      ctx.fillRect(-14, 5, 28, 9);
      ctx.strokeRect(-14, 5, 28, 9);
      ctx.fillStyle = "#f5c46b";
      ctx.font = "800 5.5px -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("PRIYA", 0, 11.2);
    } else {
      // Side profile headlights
      ctx.fillStyle = car.headlight;
      ctx.fillRect(28, -4, 11, 5);
    }

    ctx.restore();
  }

  function drawSideCab(x, y, scale, car) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Ground shadow
    ctx.fillStyle = "rgba(0,0,0,0.58)";
    ctx.beginPath();
    ctx.ellipse(0, 18, 66, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Headlight beam
    const g = ctx.createLinearGradient(58, 0, 170, 0);
    g.addColorStop(0, "rgba(255, 224, 148, 0.36)");
    g.addColorStop(1, "rgba(255, 224, 148, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(58, -5);
    ctx.lineTo(170, -28);
    ctx.lineTo(170, 22);
    ctx.lineTo(58, 7);
    ctx.closePath();
    ctx.fill();

    // Sleek black sedan/SUV side silhouette
    ctx.fillStyle = car.bodyColor;
    ctx.strokeStyle = car.trimColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-60, -14, 122, 26, 9);
    ctx.fill();
    ctx.stroke();

    // Cabin roof
    ctx.fillStyle = "#10121a";
    ctx.beginPath();
    ctx.moveTo(-36, -13);
    ctx.lineTo(-16, car.isSuv ? -36 : -31);
    ctx.lineTo(24, car.isSuv ? -36 : -31);
    ctx.lineTo(42, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Headlight & tail light
    ctx.fillStyle = car.headlight;
    ctx.fillRect(54, -8, 8, 6);
    ctx.fillStyle = "#ff4e42";
    ctx.fillRect(-60, -8, 6, 6);

    // Alloy wheels
    [-36, 36].forEach((wx) => {
      ctx.fillStyle = "#040406";
      ctx.beginPath();
      ctx.arc(wx, 12, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = car.trimColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(wx, 12, 5.5, 0, Math.PI * 2);
      ctx.stroke();
    });

    ctx.restore();
  }

  function drawCharacter(x, y, name, outfitColor, accentColor, scale = 1, holdingCoffee = false, isWalking = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const bob = isWalking ? Math.abs(Math.sin(player.walkAnim)) * 4 : Math.sin(time * 2.8) * 1.4;

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath();
    ctx.ellipse(0, 2, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body (sleek black outfit for Priya, muted elegant tones for friends)
    ctx.fillStyle = outfitColor;
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-10, -28 - bob, 20, 24, [8, 8, 4, 4]);
    ctx.fill();
    ctx.stroke();

    // Head
    ctx.fillStyle = "#e6b89c";
    ctx.beginPath();
    ctx.arc(0, -37 - bob, 10, 0, Math.PI * 2);
    ctx.fill();

    // Hair
    ctx.fillStyle = "#111014";
    ctx.beginPath();
    ctx.arc(0, -40 - bob, 10.5, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-10.5, -40 - bob, 4, 15);
    ctx.fillRect(6.5, -40 - bob, 4, 13);

    // Subtle tiny gold bindi / smile
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(0, -39 - bob, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Coffee cup in hand
    if (holdingCoffee) {
      ctx.fillStyle = "#f5c46b";
      ctx.fillRect(9, -20 - bob, 7, 9);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1;
      ctx.strokeRect(9, -20 - bob, 7, 9);
    }

    // Small crisp name label
    if (name) {
      ctx.fillStyle = "rgba(6, 6, 9, 0.78)";
      ctx.beginPath();
      ctx.roundRect(-24, -64 - bob, 48, 14, 7);
      ctx.fill();
      ctx.fillStyle = accentColor;
      ctx.font = "700 8.5px -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(name, 0, -54 - bob);
    }

    ctx.restore();
  }

  // Title Backdrop
  function renderTitleBackdrop() {
    const isPortrait = vh > vw;
    const hY = isPortrait ? vh * 0.33 : vh * 0.44;
    renderSky("sunrise", hY);
    renderStars(0.55);
    renderHills(hY, "#09080c", "#1f1519");

    // Shiva Temple silhouetted on right sunrise hill
    drawTempleSilhouette(vw * 0.78, hY + 14, Math.min(1.05, vw / 420), getTodayTemple().style, true);

    // Rebel Star billboard glowing on left
    drawPrabhasBillboard(vw * 0.22, hY + 6, Math.min(0.86, vw / 500), getTodayBillboard());

    // Highway perspective preview
    const g = getRoadGeometry();
    ctx.fillStyle = "#08080b";
    ctx.beginPath();
    ctx.moveTo(vw * 0.5 - g.topHalfW, hY + 16);
    ctx.lineTo(vw * 0.5 + g.topHalfW, hY + 16);
    ctx.lineTo(vw * 0.5 + g.botHalfW * 1.15, vh);
    ctx.lineTo(vw * 0.5 - g.botHalfW * 1.15, vh);
    ctx.closePath();
    ctx.fill();

    // Animated golden dashes
    ctx.strokeStyle = "rgba(245, 196, 107, 0.55)";
    ctx.lineWidth = 3;
    const off = (time * 90) % 46;
    for (let y = hY + 26 + off; y < vh; y += 46) {
      ctx.beginPath();
      ctx.moveTo(vw * 0.5, y);
      ctx.lineTo(vw * 0.5, y + 20);
      ctx.stroke();
    }

    // Hero black car gliding smoothly
    const sway = Math.sin(time * 0.9) * 14;
    const carY = isPortrait ? vh * 0.44 : vh * 0.59;
    drawCar(vw * 0.5 + sway, carY, Math.min(1.18, vw / 360), getEquippedCar(), true, true);
  }

  // Home exterior scene
  function renderHomeScene() {
    const hY = vh * 0.42;
    renderSky("sunrise", hY);
    renderStars(0.35);
    renderHills(hY, "#0b0a0e", "#221619");

    // Distant sacred Shiva temple spire on sunrise horizon
    drawTempleSilhouette(vw * 0.82, hY + 10, 0.58, getTodayTemple().style, true);

    // Lawn / dark courtyard
    ctx.fillStyle = "#0f1014";
    ctx.fillRect(0, hY + 10, vw, vh - hY);

    // Priya's sleek matte-black & gold modern villa
    const hx = vw * 0.5;
    const hy = hY + 20;
    ctx.fillStyle = "#0a0a0e";
    ctx.strokeStyle = "rgba(245, 196, 107, 0.35)";
    ctx.lineWidth = 1.6;
    ctx.fillRect(hx - 120, hy - 30, 240, 96);
    ctx.strokeRect(hx - 120, hy - 30, 240, 96);
    // Roof overhang
    ctx.fillStyle = "#17171f";
    ctx.fillRect(hx - 134, hy - 42, 268, 16);
    // Warm golden lit windows
    ctx.fillStyle = "rgba(255, 200, 105, 0.72)";
    ctx.fillRect(hx - 96, hy - 8, 52, 34);
    ctx.fillRect(hx + 44, hy - 8, 52, 34);
    // Door
    ctx.fillStyle = "#1b1610";
    ctx.strokeStyle = "#f5c46b";
    ctx.fillRect(hx - 20, hy + 10, 40, 56);
    ctx.strokeRect(hx - 20, hy + 10, 40, 56);

    // House label
    ctx.fillStyle = "#f5c46b";
    ctx.font = "800 10px -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PRIYA'S HOME", hx, hy - 50);

    // Walkpath to pickup curb
    const pts = getHomePoints();
    ctx.fillStyle = "#18181f";
    ctx.fillRect(hx - 22, hy + 66, 44, pts.pickup.y - (hy + 66) + 12);

    // Street
    ctx.fillStyle = "#07070a";
    ctx.fillRect(0, pts.cab.y - 26, vw, 110);
    ctx.strokeStyle = "rgba(245, 196, 107, 0.35)";
    ctx.setLineDash([18, 18]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, pts.cab.y + 18);
    ctx.lineTo(vw, pts.cab.y + 18);
    ctx.stroke();
    ctx.setLineDash([]);

    // Glowing Pickup Point beacon
    const pulse = 0.7 + 0.3 * Math.sin(time * 5);
    ctx.strokeStyle = `rgba(245, 196, 107, ${pulse})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(pts.pickup.x, pts.pickup.y, 34 + pulse * 6, 12 + pulse * 2, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#ffd782";
    ctx.font = "800 10px -apple-system, sans-serif";
    ctx.fillText("CAB PICKUP", pts.pickup.x, pts.pickup.y - 22);

    // Waiting sleek Black Office Cab
    drawSideCab(pts.cab.x - 4, pts.cab.y + 4, Math.min(1.06, vw / 390), getEquippedCar());

    // Dotted guide line from Priya to pickup
    const px = player.x * vw;
    const py = player.y * vh;
    ctx.strokeStyle = "rgba(245, 196, 107, 0.45)";
    ctx.setLineDash([6, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(pts.pickup.x, pts.pickup.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw Priya
    drawCharacter(px, py, "PRIYA", "#09090d", "#f5c46b", 1.15, false, Math.hypot(joyVec.x, joyVec.y) > 0.1 || !!walkTarget);
  }

  // Highway Drive Scene
  function renderDriveScene() {
    const g = getRoadGeometry();
    const mood = drive.isReturn ? "dusk" : "sunrise";
    renderSky(mood, g.horizonY);
    renderStars(drive.isReturn ? 0.95 : 0.35);
    renderHills(g.horizonY, "#09080c", drive.isReturn ? "#1d1018" : "#24161a");

    // Draw roadside scrolling temple landmark approaching
    if (drive.progress >= 0.24 && drive.progress <= 0.56) {
      const tProg = (drive.progress - 0.24) / 0.32;
      const scale = 0.38 + Math.pow(tProg, 1.3) * 1.1;
      const tx = vw * 0.5 + (g.topHalfW + tProg * (vw * 0.32 + 120));
      const ty = g.horizonY + tProg * vh * 0.44;
      drawTempleSilhouette(tx, ty, scale, getTodayTemple().style, true);

      // Subtle golden darshan arch glow at 42-46%
      if (drive.progress >= 0.4 && drive.progress <= 0.48) {
        const a = 0.25 * (1 - Math.abs(drive.progress - 0.44) / 0.04);
        ctx.fillStyle = `rgba(255, 210, 112, ${a})`;
        ctx.fillRect(0, 0, vw, vh);
      }
    }

    // Draw Prabhas Rebel Star billboard approaching on left
    if (drive.progress >= 0.52 && drive.progress <= 0.82) {
      const bProg = (drive.progress - 0.52) / 0.3;
      const scale = 0.36 + Math.pow(bProg, 1.25) * 1.02;
      const bx = vw * 0.5 - (g.topHalfW + bProg * (vw * 0.32 + 100));
      const by = g.horizonY + bProg * vh * 0.42;
      drawPrabhasBillboard(bx, by, scale, getTodayBillboard());
    }

    // Highway ground shoulders
    ctx.fillStyle = "#060609";
    ctx.fillRect(0, g.horizonY, vw, vh - g.horizonY);

    // Sleek dark asphalt trapezoid
    const roadGrad = ctx.createLinearGradient(0, g.horizonY, 0, vh);
    roadGrad.addColorStop(0, "#171419");
    roadGrad.addColorStop(0.5, "#0d0d11");
    roadGrad.addColorStop(1, "#050508");
    ctx.fillStyle = roadGrad;
    ctx.beginPath();
    ctx.moveTo(vw * 0.5 - g.topHalfW, g.horizonY);
    ctx.lineTo(vw * 0.5 + g.topHalfW, g.horizonY);
    ctx.lineTo(vw * 0.5 + g.botHalfW, g.bottomY);
    ctx.lineTo(vw * 0.5 - g.botHalfW, g.bottomY);
    ctx.closePath();
    ctx.fill();

    // Warm golden edge guardrails
    ctx.strokeStyle = drive.isReturn ? "rgba(255, 130, 68, 0.55)" : "rgba(245, 196, 107, 0.58)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(vw * 0.5 - g.topHalfW, g.horizonY);
    ctx.lineTo(vw * 0.5 - g.botHalfW, g.bottomY);
    ctx.moveTo(vw * 0.5 + g.topHalfW, g.horizonY);
    ctx.lineTo(vw * 0.5 + g.botHalfW, g.bottomY);
    ctx.stroke();

    // Dashed lane dividers
    ctx.strokeStyle = "rgba(255, 224, 158, 0.34)";
    ctx.lineWidth = 2;
    for (let d = 0; d < 10; d++) {
      const z0 = ((d / 10) + (drive.roadOffset / 90) * 0.1) % 1;
      const z1 = Math.min(1, z0 + 0.045);
      const y0 = getRoadY(z0);
      const y1 = getRoadY(z1);
      [-0.5, 0.5].forEach((offsetLane) => {
        const x0 = getLaneScreenX(1 + offsetLane * 1.02, z0);
        const x1 = getLaneScreenX(1 + offsetLane * 1.02, z1);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      });
    }

    // Collectibles & traffic sorted back-to-front
    drive.items
      .slice()
      .sort((a, b) => a.z - b.z)
      .forEach((it) => {
        if (it.hit && it.kind !== "traffic") return;
        const ix = getLaneScreenX(it.lane, it.z);
        const iy = getRoadY(it.z);
        const sc = 0.25 + Math.pow(it.z, 1.2) * 0.92;
        if (it.kind === "star") {
          ctx.save();
          ctx.translate(ix, iy - 12 * sc);
          ctx.fillStyle = "#ffd782";
          ctx.shadowColor = "#ffaa3b";
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(0, 0, 12 * sc, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.fillStyle = "#0b0907";
          ctx.font = `800 ${Math.max(8, 12 * sc)}px sans-serif`;
          ctx.textAlign = "center";
          ctx.fillText("✦", 0, 4 * sc);
          ctx.restore();
        } else if (it.kind === "coffee") {
          ctx.save();
          ctx.translate(ix, iy - 12 * sc);
          ctx.fillStyle = "#181512";
          ctx.strokeStyle = "#f5c46b";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(-10 * sc, -13 * sc, 20 * sc, 24 * sc, 4 * sc);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#ffaa4a";
          ctx.font = `800 ${Math.max(7, 10 * sc)}px sans-serif`;
          ctx.textAlign = "center";
          ctx.fillText("☕", 0, 4 * sc);
          ctx.restore();
        } else {
          drawCar(
            ix,
            iy,
            sc * 0.86,
            { bodyColor: "#262832", shineColor: "#484c5c", trimColor: "#98a0b0", headlight: "#ddd" },
            true,
            false
          );
        }
      });

    // Honk wave ring
    const carX = getLaneScreenX(drive.lanePos, 0.94);
    const carY = vh * 0.74;
    if (drive.honkWave > 0) {
      const r = 40 + (1 - drive.honkWave) * 140;
      ctx.strokeStyle = `rgba(255, 212, 118, ${drive.honkWave * 0.8})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(carX, carY - 10, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Player's Black Car
    drawCar(carX, carY, Math.min(1.16, vw / 350), getEquippedCar(), true, true);
  }

  // Office Interior Scene
  function renderOfficeScene() {
    const off = getOfficeLayout();
    const skyMood = officeStep === "exit" ? "dusk" : "day";
    renderSky(skyMood, off.roomY + 80);

    // Subtle dark surround
    ctx.fillStyle = "rgba(5, 5, 8, 0.82)";
    ctx.fillRect(0, 0, vw, vh);

    // Office marble floor (sleek matte black + gold grid lines)
    ctx.fillStyle = "#0e0e13";
    ctx.strokeStyle = "rgba(245, 196, 107, 0.34)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(off.roomX, off.roomY, off.roomW, off.roomH, 20);
    ctx.fill();
    ctx.stroke();

    // Subtle floor tiles
    ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
    ctx.lineWidth = 1;
    for (let x = off.roomX + 56; x < off.roomX + off.roomW; x += 56) {
      ctx.beginPath();
      ctx.moveTo(x, off.roomY + 56);
      ctx.lineTo(x, off.roomY + off.roomH);
      ctx.stroke();
    }

    // Panoramic Sunrise / Sunset Windows along top wall
    const winGrad = ctx.createLinearGradient(0, off.roomY, 0, off.roomY + 58);
    if (officeStep === "exit") {
      winGrad.addColorStop(0, "#120c18");
      winGrad.addColorStop(1, "#ff8744");
    } else {
      winGrad.addColorStop(0, "#181d2b");
      winGrad.addColorStop(1, "#f7c46b");
    }
    ctx.fillStyle = winGrad;
    ctx.beginPath();
    ctx.roundRect(off.roomX + 18, off.roomY + 12, off.roomW - 36, 42, 8);
    ctx.fill();
    ctx.strokeStyle = "rgba(245, 196, 107, 0.25)";
    ctx.stroke();

    // Wall art badges inside window frames (Car + Trishul + Prabhas vibe)
    ctx.fillStyle = "rgba(6,6,9,0.52)";
    ctx.font = "800 9px -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("BLACK GT  ·  ॐ SHIVA  ·  REBEL STAR", off.roomX + off.roomW * 0.5, off.roomY + 37);

    // 1. Espresso Coffee Bar
    const c = off.stations.coffee;
    ctx.fillStyle = "#1a1714";
    ctx.strokeStyle = "#f5c46b";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(c.x - 56, c.y - 24, 112, 46, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f5c46b";
    ctx.font = "800 10px -apple-system, sans-serif";
    ctx.fillText("CAFÉ BAR", c.x, c.y + 4);

    // 2. Priya's Desk + tiny black model car
    const w = off.stations.work;
    ctx.fillStyle = "#121218";
    ctx.strokeStyle = "rgba(245, 196, 107, 0.65)";
    ctx.beginPath();
    ctx.roundRect(w.x - 56, w.y - 24, 112, 48, 10);
    ctx.fill();
    ctx.stroke();
    // Monitor glow
    ctx.fillStyle = "#ffd782";
    ctx.fillRect(w.x - 24, w.y - 16, 48, 8);
    ctx.fillStyle = "#f5c46b";
    ctx.font = "800 9.5px -apple-system, sans-serif";
    ctx.fillText("PRIYA'S DESK", w.x, w.y + 12);

    // 3. Friends Lounge & buddies
    const ch = off.stations.chat;
    ctx.fillStyle = "#171720";
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath();
    ctx.roundRect(ch.x - 76, ch.y - 26, 152, 62, 16);
    ctx.fill();
    ctx.stroke();
    drawCharacter(ch.x - 44, ch.y + 18, "ANANYA", "#261f16", "#f5c46b", 0.85);
    drawCharacter(ch.x, ch.y + 12, "KARTHIK", "#1a2029", "#ff9e5e", 0.85);
    drawCharacter(ch.x + 44, ch.y + 18, "MEERA", "#201b26", "#e6ecf5", 0.85);

    // 4. Exit Door
    const ex = off.stations.exit;
    ctx.fillStyle = officeStep === "exit" ? "rgba(255, 156, 66, 0.35)" : "rgba(255,255,255,0.08)";
    ctx.strokeStyle = "#f5c46b";
    ctx.beginPath();
    ctx.roundRect(ex.x - 44, ex.y - 10, 88, 22, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffe5a8";
    ctx.font = "800 9px -apple-system, sans-serif";
    ctx.fillText("EXIT → CAB", ex.x, ex.y + 4);

    // Active objective glowing beacon ring + guide arrow
    const tgt = getCurrentStationTarget();
    const px = player.x * vw;
    const py = player.y * vh;
    if (tgt) {
      const pulse = 0.65 + 0.35 * Math.sin(time * 5.2);
      ctx.strokeStyle = `rgba(245, 196, 107, ${pulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tgt.x, tgt.y, 42 + pulse * 8, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(245, 196, 107, 0.42)";
      ctx.setLineDash([6, 8]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, py - 12);
      ctx.lineTo(tgt.x, tgt.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw Priya
    drawCharacter(
      px,
      py,
      "PRIYA",
      "#09090d",
      "#f5c46b",
      1.12,
      hasCoffee,
      Math.hypot(joyVec.x, joyVec.y) > 0.1 || !!walkTarget
    );
  }

  function renderParticles() {
    particles.forEach((p) => {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function renderFloatTexts() {
    floatTexts.forEach((ft) => {
      const a = Math.max(0, ft.life / ft.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = ft.color;
      ctx.font = "800 15px -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(ft.text, ft.x, ft.y);
    });
    ctx.globalAlpha = 1;
  }

  // Main animation loop
  function loop(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  updateHud();
  refreshControls();
  requestAnimationFrame(loop);
})();
