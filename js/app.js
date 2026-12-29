/**
 * Magic Book v16 — iOS Offline Edition: Zero Stripes + 2x Alive + Stone Fountain on P.5 + Poetic Cover & Preface ("A Light Left On") + V28A Warm Velvet
 * - Lossless smooth PNG depth maps (./depth/p1..p6_depth_smooth.png) + single-pass 5-tap cross-blurred parallax + macro low-freq wind + dithering -> 0 stripes
 * - 2x living photorealistic nature elements strictly inside reveal (P.5 tsukubai stone fountain stream + concentric oval bowl ripples + kettle steam + lively brook/cascade;
 *   all 6 worlds warm ±6% candle-flame breath; P.2 wet cobblestone reflections + micro-sakura Stage 3+; P.3 full koi pond ripple + water rings + dual onsen & matcha steam;
 *   P.4 silky distant cliff waterfall ribbons + canal highlights + tea steam; P.6 red bridge stream + hot-spring terrace steam + 12 sky lanterns Stage 4+)
 * - Poetic Velvet Cover ("A Place the Day Can’t Find", 0 fireflies) + Inner Velvet Preface ("A Light Left On", verbatim note, italic "Maryna", "Come In")
 *   remembered in localStorage + "Read Preface" button in Menu
 * - V28A Warm Velvet (-15.4 LUFS, SHA256 6462b863...) + Binaural 9.0 Hz Alpha Waves in D Major (ON by default) + 6 isolated World Ambience decks + silent taps
 */
(function () {
  "use strict";

  const STORAGE_KEY = "mb16_ch1_eastern_lanterns_v1";
  const BEACON_IDLE_SEC = 3.5;
  const UI_GUARD_PAD_PX = 10;
  const EDGE_ZONE_PX = 52;
  const SWIPE_THRESHOLD_PX = 55;
  const PAGE_TURN_MS = 600;

  const CHAPTER = window.MB10_CHAPTER;
  const WORLDS = window.MB10_WORLDS;
  const EPILOGUE_VIEW = WORLDS.length + 1; // 7 = Final Velvet Epilogue ("The Light Stays On")

  // DOM
  const canvas = document.getElementById("glCanvas");
  const videoMap = {};
  WORLDS.forEach((w) => {
    videoMap[w.page] = document.getElementById(w.videoId);
  });

  const coverScreenEl = document.getElementById("coverScreen");
  const openBookBtn = document.getElementById("openBookBtn");

  const prefaceScreenEl = document.getElementById("prefaceScreen");
  const comeInBtn = document.getElementById("comeInBtn");

  const epilogueScreenEl = document.getElementById("epilogueScreen");
  const closeBookBtn = document.getElementById("closeBookBtn");
  const returnLanternsBtn = document.getElementById("returnLanternsBtn");

  const pageTurnStageEl = document.getElementById("pageTurnStage");
  const turnLeafEl = document.getElementById("turnLeaf");
  const turnLeafImgEl = document.getElementById("turnLeafImg");

  const pageChromeEl = document.getElementById("pageChrome");
  const titlePillEl = document.getElementById("titlePill");
  const titleNameEl = document.getElementById("titleName");
  const stageStepEl = document.getElementById("stageStep");
  const miniPanelEl = document.getElementById("miniPanel");
  const cameraBtn = document.getElementById("cameraBtn");
  const musicBtn = document.getElementById("musicBtn");
  const menuBtn = document.getElementById("menuBtn");

  const whisperCueEl = document.getElementById("whisperCue");
  const whisperTextEl = document.getElementById("whisperText");
  const finaleBarEl = document.getElementById("finaleBar");
  const finaleNextBtn = document.getElementById("finaleNextBtn");
  const finalePostcardBtn = document.getElementById("finalePostcardBtn");
  const finaleReplayBtn = document.getElementById("finaleReplayBtn");

  const bottomNavEl = document.getElementById("bottomNav");
  const prevPageBtn = document.getElementById("prevPageBtn");
  const nextPageBtn = document.getElementById("nextPageBtn");
  const navLabelBtn = document.getElementById("navLabelBtn");

  const menuOverlayEl = document.getElementById("menuOverlay");
  const menuCloseBtn = document.getElementById("menuCloseBtn");
  const contentsGridEl = document.getElementById("contentsGrid");
  const toggleMusicEl = document.getElementById("toggleMusic");
  const toggleAmbienceEl = document.getElementById("toggleAmbience");
  const ambienceDescEl = document.getElementById("ambienceDesc");
  const toggleAlphaWavesEl = document.getElementById("toggleAlphaWaves");
  const actionCoverBtn = document.getElementById("actionCoverBtn");
  const actionPrefaceBtn = document.getElementById("actionPrefaceBtn");
  const actionEpilogueBtn = document.getElementById("actionEpilogueBtn");
  const actionResetPageBtn = document.getElementById("actionResetPageBtn");
  const actionResetBookBtn = document.getElementById("actionResetBookBtn");

  const toastEl = document.getElementById("toast");
  const loadingVeilEl = document.getElementById("loadingVeil");

  if (window.location && window.location.protocol === "file:") {
    Object.keys(videoMap).forEach((k) => {
      if (videoMap[k]) videoMap[k].removeAttribute("crossorigin");
    });
  }

  const audio = new window.MagicBookV10Audio(WORLDS);
  const renderer = new window.MagicBookV10Renderer(canvas, videoMap, WORLDS);

  function createFreshPageState(world) {
    return {
      currentStage: 1, // 1..4, 5 = Free Sanctuary / 100%
      litAt: new Array(world.points.length).fill(-1),
      restoredLit: new Array(world.points.length).fill(false),
      litCount: 0,
      completedAt: -1,
      restoredCompleted: false,
      freeSanctuary: false,
      freeTaps: 0,
    };
  }

  const pageStates = WORLDS.map((w) => createFreshPageState(w));

  // Velvet leaf texture for 3D page-turn animation to/from the Preface screen
  let cachedPrefaceLeafUrl = null;
  function getPrefaceLeafDataUrl() {
    if (cachedPrefaceLeafUrl) return cachedPrefaceLeafUrl;
    try {
      const c = document.createElement("canvas");
      c.width = 270;
      c.height = 480;
      const ctx = c.getContext("2d");
      const bg = ctx.createRadialGradient(135, 195, 18, 135, 240, 320);
      bg.addColorStop(0, "#1c2c48");
      bg.addColorStop(0.55, "#0e192b");
      bg.addColorStop(1, "#070d18");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 270, 480);

      const glow = ctx.createRadialGradient(135, 185, 4, 135, 185, 110);
      glow.addColorStop(0, "rgba(244, 196, 112, 0.22)");
      glow.addColorStop(1, "rgba(244, 196, 112, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 270, 480);

      ctx.strokeStyle = "rgba(232, 192, 112, 0.34)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(14, 14, 242, 452);
      ctx.strokeStyle = "rgba(232, 192, 112, 0.16)";
      ctx.lineWidth = 1;
      ctx.strokeRect(20, 20, 230, 440);

      cachedPrefaceLeafUrl = c.toDataURL("image/jpeg", 0.85);
    } catch (_) {
      cachedPrefaceLeafUrl = CHAPTER.coverImage;
    }
    return cachedPrefaceLeafUrl;
  }

  // 3D Parallax Sensor State (iOS Gyro + Autonomous Figure-8 Breath + Gentle Pointer)
  const parallaxState = {
    gyroBound: false,
    gyroPermissionAsked: false,
    gyroActive: false,
    baseBeta: null,
    baseGamma: null,
    gyroTargetX: 0,
    gyroTargetY: 0,
    pointerTargetX: 0,
    pointerTargetY: 0,
    smoothX: 0,
    smoothY: 0,
  };

  function bindGyroListener() {
    if (parallaxState.gyroBound || typeof window === "undefined" || !("DeviceOrientationEvent" in window)) return;
    parallaxState.gyroBound = true;
    window.addEventListener("deviceorientation", (ev) => {
      if (typeof ev.gamma !== "number" || typeof ev.beta !== "number") return;
      if (parallaxState.baseGamma === null) {
        parallaxState.baseGamma = ev.gamma;
        parallaxState.baseBeta = ev.beta;
      }
      parallaxState.gyroActive = true;
      const dGamma = Math.max(-28, Math.min(28, ev.gamma - parallaxState.baseGamma));
      const dBeta  = Math.max(-24, Math.min(24, ev.beta - parallaxState.baseBeta));
      parallaxState.gyroTargetX = (dGamma / 28.0) * 0.0145;
      parallaxState.gyroTargetY = (dBeta / 24.0) * 0.0105;
    }, { passive: true });
  }

  // Must be triggered synchronously inside a user gesture (e.g., Open Book click) for iOS 13+ Safari!
  function requestGyroPermissionSync() {
    if (parallaxState.gyroPermissionAsked) return;
    parallaxState.gyroPermissionAsked = true;
    try {
      if (
        typeof DeviceOrientationEvent !== "undefined" &&
        typeof DeviceOrientationEvent.requestPermission === "function"
      ) {
        DeviceOrientationEvent.requestPermission()
          .then((res) => {
            if (res === "granted") bindGyroListener();
          })
          .catch(() => {});
      } else {
        bindGyroListener();
      }
    } catch (_) {
      bindGyroListener();
    }
  }

  if (
    typeof DeviceOrientationEvent !== "undefined" &&
    typeof DeviceOrientationEvent.requestPermission !== "function"
  ) {
    bindGyroListener();
  }

  const appState = {
    viewIndex: 0, // 0 = Cover, -1 = Preface ("A Light Left On"), 1..6 = Pages 1..6, 7 = Epilogue ("The Light Stays On")
    prefaceSeen: false,
    isTurning: false,
    lastFrameSec: 0,
    lastInteractionSec: 0,
    beaconActive: false,
    beaconAlpha: 0,
    uiGuardBlockedTaps: 0,
    pageTurnsCount: 0,
    pointerDown: false,
    swipeStartX: 0,
    swipeStartY: 0,
    swipeEdge: null,
    swipeTriggered: false,
    menuOpen: false,
  };

  let toastTimer = null;
  let finaleDissolveTimer = null;
  let turnTimer = null;

  // =========================================================================
  // PERSISTENCE (memory + localStorage, including prefaceSeen)
  // =========================================================================
  function saveProgress() {
    try {
      const payload = {
        prefaceSeen: appState.prefaceSeen,
        pages: pageStates.map((ps) => ({
          currentStage: ps.currentStage,
          litIds: ps.litAt.reduce((acc, v, i) => {
            if (v >= 0 || (ps.restoredLit && ps.restoredLit[i])) acc.push(i);
            return acc;
          }, []),
          freeSanctuary: ps.freeSanctuary,
        })),
        alphaWavesEnabled: audio.alphaWavesEnabled,
        ambienceEnabled: audio.ambienceEnabled,
        musicEnabled: audio.musicEnabled,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (_) {}
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (typeof data.prefaceSeen === "boolean") {
        appState.prefaceSeen = data.prefaceSeen;
      }
      if (data && Array.isArray(data.pages) && data.pages.length === WORLDS.length) {
        data.pages.forEach((saved, idx) => {
          const ps = pageStates[idx];
          const w = WORLDS[idx];
          if (!saved || !Array.isArray(saved.litIds)) return;
          ps.litAt.fill(-1);
          ps.restoredLit.fill(false);
          ps.completedAt = -1;
          ps.restoredCompleted = false;
          let c = 0;
          saved.litIds.forEach((id) => {
            if (id >= 0 && id < w.points.length) {
              ps.litAt[id] = 0.0;
              ps.restoredLit[id] = true;
              c++;
            }
          });
          ps.litCount = c;
          ps.currentStage = Math.min(5, Math.max(1, saved.currentStage || 1));
          ps.freeSanctuary = Boolean(saved.freeSanctuary || c >= w.points.length);
          if (ps.freeSanctuary) {
            ps.currentStage = 5;
            ps.completedAt = 0.0;
            ps.restoredCompleted = true;
            for (let i = 0; i < w.points.length; i++) {
              ps.litAt[i] = 0.0;
              ps.restoredLit[i] = true;
            }
            ps.litCount = w.points.length;
          }
        });
      }
      if (typeof data.ambienceEnabled === "boolean") audio.ambienceEnabled = data.ambienceEnabled;
      if (typeof data.alphaWavesEnabled === "boolean") audio.alphaWavesEnabled = data.alphaWavesEnabled;
    } catch (_) {}
  }

  // =========================================================================
  // MULTI-PAGE CINEMA VIDEO MANAGER (Only active page 1..6 plays; inactive paused!)
  // =========================================================================
  function syncActiveCinemaVideo(targetPageNum) {
    const active = typeof targetPageNum === "number" ? targetPageNum : appState.viewIndex;
    for (let p = 1; p <= WORLDS.length; p++) {
      const v = videoMap[p];
      if (!v) continue;
      if (p === active) {
        if (v.paused) {
          const pr = v.play();
          if (pr && pr.catch) pr.catch(() => {});
        }
      } else {
        if (!v.paused) {
          try { v.pause(); } catch (_) {}
        }
      }
    }
  }

  // =========================================================================
  // HELPERS
  // =========================================================================
  function getElapsedSec() {
    return (performance.now() - renderer.startPerf) / 1000.0;
  }

  function getActiveWorld() {
    if (appState.viewIndex < 1 || appState.viewIndex > WORLDS.length) return null;
    return WORLDS[appState.viewIndex - 1];
  }

  function getActivePageState() {
    if (appState.viewIndex < 1 || appState.viewIndex > WORLDS.length) return null;
    return pageStates[appState.viewIndex - 1];
  }

  function getPagePercent(pageNum) {
    const w = WORLDS[pageNum - 1];
    const ps = pageStates[pageNum - 1];
    if (!w || !ps || w.points.length === 0) return 0;
    return Math.round((ps.litCount / w.points.length) * 100);
  }

  function isPageNatureAwakened(pageNum) {
    const w = WORLDS[pageNum - 1];
    const ps = pageStates[pageNum - 1];
    if (!w || !ps || !w.ambienceCats) return false;
    if (ps.freeSanctuary) return true;
    for (let i = 0; i < w.points.length; i++) {
      if (ps.litAt[i] >= 0 && w.ambienceCats.indexOf(w.points[i].cat) >= 0) {
        return true;
      }
    }
    return false;
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("visible"), 2200);
  }

  function pulseHaptic(ms) {
    try { if (navigator.vibrate) navigator.vibrate(ms || 10); } catch (_) {}
  }

  function resetBeaconTimer() {
    appState.lastInteractionSec = getElapsedSec();
    appState.beaconActive = false;
  }

  function isInUiGuardZone(clientX, clientY) {
    const guarded = [titlePillEl, miniPanelEl, bottomNavEl];
    if (finaleBarEl.classList.contains("visible")) guarded.push(finaleBarEl);
    for (let i = 0; i < guarded.length; i++) {
      const el = guarded[i];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (
        clientX >= r.left - UI_GUARD_PAD_PX &&
        clientX <= r.right + UI_GUARD_PAD_PX &&
        clientY >= r.top - UI_GUARD_PAD_PX &&
        clientY <= r.bottom + UI_GUARD_PAD_PX
      ) {
        return true;
      }
    }
    return false;
  }

  // =========================================================================
  // CHROME & ZERO-SPOILER BOOK CONTENTS (Option 1: Velvet & Gold Sealed)
  // =========================================================================
  function syncMusicUI() {
    const on = audio.musicEnabled;
    musicBtn.classList.toggle("active", on);
    musicBtn.classList.toggle("muted", !on);
    musicBtn.setAttribute("aria-pressed", String(on));
    toggleMusicEl.classList.toggle("on", on);
    toggleMusicEl.setAttribute("aria-pressed", String(on));
  }
  audio.onExternalMusicToggle = syncMusicUI;

  function syncSoundTogglesUI() {
    syncMusicUI();
    toggleAmbienceEl.classList.toggle("on", audio.ambienceEnabled);
    toggleAmbienceEl.setAttribute("aria-pressed", String(audio.ambienceEnabled));
    toggleAlphaWavesEl.classList.toggle("on", audio.alphaWavesEnabled);
    toggleAlphaWavesEl.setAttribute("aria-pressed", String(audio.alphaWavesEnabled));

    const w = getActiveWorld();
    ambienceDescEl.textContent = w ? w.ambienceLabel : "Individual distant nature per world";
  }

  function renderBookContents() {
    contentsGridEl.innerHTML = "";
    WORLDS.forEach((w) => {
      const pct = getPagePercent(w.page);
      const isUnlocked = pct >= 100;
      const isCurrent = appState.viewIndex === w.page;
      const card = document.createElement("button");
      card.type = "button";
      card.className = "content-card"
        + (isUnlocked ? " unlocked" : " sealed")
        + (isCurrent ? " current active" : "");
      card.setAttribute("data-page", String(w.page));
      card.setAttribute("data-sealed", isUnlocked ? "false" : "true");
      if (isUnlocked) {
        card.innerHTML = `
          <img src="${w.thumbUrl}" alt="${w.title}" loading="eager">
          <div class="content-card-scrim"></div>
          <div class="content-card-top">
            <span class="content-page-num">P.${w.page}</span>
            <span class="content-pct complete">100%</span>
          </div>
          <div class="content-card-bottom">
            <div class="content-card-title">${w.title}</div>
            <div class="content-prog-track"><div class="content-prog-fill" style="width:100%"></div></div>
          </div>
        `;
      } else {
        const statusLabel = pct === 0 ? "UNAWAKENED" : "AWAKENING";
        card.innerHTML = `
          <div class="content-seal-frame" aria-hidden="true"></div>
          <div class="content-card-top">
            <span class="content-page-num">P.${w.page}</span>
            <span class="content-pct">${pct}%</span>
          </div>
          <div class="content-seal-center" aria-hidden="true">
            <svg class="content-seal-icon" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">
              <path d="M17.2 5.4A8.6 8.6 0 1 0 21.8 18.8A6.7 6.7 0 0 1 17.2 5.4Z"/>
              <circle cx="17.8" cy="10.2" r="0.95" fill="currentColor" stroke="none"/>
              <circle cx="20.6" cy="13.2" r="0.7" fill="currentColor" stroke="none"/>
              <circle cx="15.8" cy="13.8" r="0.6" fill="currentColor" stroke="none"/>
            </svg>
            <span class="content-seal-status">${statusLabel}</span>
          </div>
          <div class="content-card-bottom">
            <div class="content-card-title">${w.title}</div>
            <div class="content-prog-track"><div class="content-prog-fill" style="width:${pct}%"></div></div>
          </div>
        `;
      }
      card.addEventListener("click", () => {
        audio.unlockSync();
        closeMenu();
        if (w.page !== appState.viewIndex) {
          syncActiveCinemaVideo(w.page);
          const dir = (appState.viewIndex <= 0 || w.page > appState.viewIndex) ? "forward" : "backward";
          goToView(w.page, dir);
        }
      });
      contentsGridEl.appendChild(card);
    });
  }

  function openMenu() {
    renderBookContents();
    syncSoundTogglesUI();
    appState.menuOpen = true;
    menuOverlayEl.classList.add("open");
    menuOverlayEl.setAttribute("aria-hidden", "false");
  }

  function closeMenu() {
    appState.menuOpen = false;
    menuOverlayEl.classList.remove("open");
    menuOverlayEl.setAttribute("aria-hidden", "true");
  }

  function setWhisperPrompt(text, dissolveAfterMs) {
    if (finaleDissolveTimer) {
      clearTimeout(finaleDissolveTimer);
      finaleDissolveTimer = null;
    }
    whisperCueEl.classList.remove("dissolved");
    whisperCueEl.classList.add("switching");
    setTimeout(() => {
      whisperTextEl.textContent = text;
      whisperCueEl.classList.remove("switching");
    }, 150);

    if (dissolveAfterMs > 0) {
      finaleDissolveTimer = setTimeout(() => {
        whisperCueEl.classList.add("dissolved");
      }, dissolveAfterMs);
    }
  }

  function updatePageChrome(stageChanged, instantPrompt) {
    const isCover = appState.viewIndex === 0;
    const isPreface = appState.viewIndex === -1;
    const isEpilogue = appState.viewIndex === EPILOGUE_VIEW;
    const isWorldPage = appState.viewIndex >= 1 && appState.viewIndex <= WORLDS.length;

    coverScreenEl.classList.toggle("hidden", !isCover);
    if (prefaceScreenEl) {
      prefaceScreenEl.classList.toggle("hidden", !isPreface);
    }
    if (epilogueScreenEl) {
      epilogueScreenEl.classList.toggle("hidden", !isEpilogue);
    }
    pageChromeEl.classList.toggle("hidden", !isWorldPage);

    if (!isWorldPage) {
      finaleBarEl.classList.remove("visible");
      syncActiveCinemaVideo(0);
      audio.setPageAmbienceContext(0, false);
      const sessionTitle = isPreface
        ? `A Light Left On · ${CHAPTER.title}`
        : (isEpilogue ? `The Light Stays On · ${CHAPTER.title}` : `${CHAPTER.numeral} · ${CHAPTER.title}`);
      audio.updateMediaSession(sessionTitle, CHAPTER.coverArtwork512);
      return;
    }

    const w = getActiveWorld();
    const ps = getActivePageState();
    titleNameEl.textContent = w.title;
    navLabelBtn.textContent = `Page ${w.page} / ${WORLDS.length} · ${w.title}`;

    if (ps.currentStage <= 4) {
      stageStepEl.textContent = `${ps.currentStage}/4`;
      stageStepEl.classList.remove("done");
      finaleBarEl.classList.remove("visible");
      const prompt = w.stages[ps.currentStage - 1].prompt;
      if (instantPrompt) {
        if (finaleDissolveTimer) clearTimeout(finaleDissolveTimer);
        whisperCueEl.classList.remove("dissolved", "switching");
        whisperTextEl.textContent = prompt;
      } else if (stageChanged) {
        setWhisperPrompt(prompt, 0);
      }
    } else {
      stageStepEl.classList.add("done");
      finaleNextBtn.textContent = w.page < WORLDS.length
        ? "Next Page ›"
        : "Final Page ›";
      if (instantPrompt) {
        whisperCueEl.classList.add("dissolved");
        finaleBarEl.classList.add("visible");
      } else if (stageChanged) {
        setWhisperPrompt(`${w.title} Awakened`, 2500);
        setTimeout(() => {
          const curPs = getActivePageState();
          if (curPs && curPs.freeSanctuary) finaleBarEl.classList.add("visible");
        }, 2600);
      }
    }

    syncActiveCinemaVideo(w.page);
    audio.setPageAmbienceContext(w.page, isPageNatureAwakened(w.page));
    audio.updateMediaSession(w.title, w.coverUrl);
    syncSoundTogglesUI();
  }

  // =========================================================================
  // 60FPS 3D PAGE-TURN NAVIGATION (Cover <-> Preface (-1) <-> Page 1..6)
  // =========================================================================
  function restoreVisualFXForPage(pageNum) {
    const w = WORLDS[pageNum - 1];
    const ps = pageStates[pageNum - 1];
    const nowSec = getElapsedSec();

    renderer.cometTrigger = -1.0;
    if (w.hasSkyLanterns) {
      let skyCount = 0;
      const perPoint = w.page === 6 ? 3 : 2; // P.6 Stage 4 launches 4 * 3 = 12 varied-depth sky lanterns!
      for (let i = 0; i < w.points.length; i++) {
        if (w.points[i].cat === "sky_lantern" && ps.litAt[i] >= 0) {
          renderer.launchSkyLantern(w.points[i].x, Math.min(0.32, w.points[i].y + 0.14), nowSec, perPoint, true);
          skyCount++;
        }
      }
      if (skyCount > 0 && w.page === 1) renderer.cometTrigger = nowSec + 0.8;
    }

    for (let i = 0; i < 20; i++) {
      const pt = w.points[i];
      renderer.glintAlpha[i] = (pt && pt.stage === ps.currentStage && ps.litAt[i] < 0) ? 1.0 : 0.0;
    }
  }

  function getLeafImageForView(idx, nowSec, preferSnapshot) {
    if (idx === 0) return CHAPTER.coverImage;
    if (idx === -1 || idx === EPILOGUE_VIEW) return getPrefaceLeafDataUrl();
    if (preferSnapshot) {
      return renderer.captureLeafSnapshot(nowSec) || WORLDS[idx - 1].masterUrl;
    }
    return getPagePercent(idx) > 45 ? WORLDS[idx - 1].masterUrl : WORLDS[idx - 1].twilightUrl;
  }

  async function goToView(targetIndex, direction) {
    const clamped = Math.max(-1, Math.min(EPILOGUE_VIEW, targetIndex));
    if (clamped === appState.viewIndex || appState.isTurning) return;

    const fromIndex = appState.viewIndex;
    let dir = direction;
    if (!dir) {
      if (fromIndex === 0 && (clamped === -1 || clamped >= 1)) dir = "forward";
      else if (fromIndex === -1 && clamped >= 1) dir = "forward";
      else if (fromIndex === -1 && clamped === 0) dir = "backward";
      else if (clamped === -1 && fromIndex >= 1) dir = "backward";
      else if (fromIndex === EPILOGUE_VIEW && clamped === 0) dir = "backward";
      else dir = clamped > fromIndex ? "forward" : "backward";
    }

    appState.isTurning = true;

    const isTargetWorld = clamped >= 1 && clamped <= WORLDS.length;
    syncActiveCinemaVideo(isTargetWorld ? clamped : 0);

    if (isTargetWorld) {
      await renderer.ensurePageLoaded(clamped);
    }

    const nowSec = getElapsedSec();
    audio.playPageTurn();
    pulseHaptic(8);
    appState.pageTurnsCount++;

    if (dir === "forward") {
      const leafSrc = getLeafImageForView(fromIndex, nowSec, true);

      appState.viewIndex = clamped;
      if (isTargetWorld) {
        renderer.setActivePage(clamped);
        restoreVisualFXForPage(clamped);
        syncUniforms(nowSec, 0.016);
        renderer.render(nowSec, 0.016);
      }
      resetBeaconTimer();
      appState.beaconAlpha = 0;
      updatePageChrome(false, true);

      turnLeafImgEl.src = leafSrc;
      turnLeafEl.classList.remove("flip-forward", "flip-backward");
      pageTurnStageEl.classList.add("active");
      void turnLeafEl.offsetWidth;
      turnLeafEl.classList.add("flip-forward");

      if (turnTimer) clearTimeout(turnTimer);
      turnTimer = setTimeout(() => {
        pageTurnStageEl.classList.remove("active");
        turnLeafEl.classList.remove("flip-forward");
        appState.isTurning = false;
      }, PAGE_TURN_MS + 20);
    } else {
      const incomingSrc = getLeafImageForView(clamped, nowSec, false);

      turnLeafImgEl.src = incomingSrc;
      turnLeafEl.classList.remove("flip-forward", "flip-backward");
      pageTurnStageEl.classList.add("active");
      void turnLeafEl.offsetWidth;
      turnLeafEl.classList.add("flip-backward");

      if (turnTimer) clearTimeout(turnTimer);
      turnTimer = setTimeout(() => {
        appState.viewIndex = clamped;
        if (isTargetWorld) {
          renderer.setActivePage(clamped);
          restoreVisualFXForPage(clamped);
          syncUniforms(getElapsedSec(), 0.016);
          renderer.render(getElapsedSec(), 0.016);
        }
        resetBeaconTimer();
        appState.beaconAlpha = 0;
        updatePageChrome(false, true);

        pageTurnStageEl.classList.remove("active");
        turnLeafEl.classList.remove("flip-backward");
        appState.isTurning = false;
      }, PAGE_TURN_MS);
    }
  }

  function openBookFromCover() {
    if (!appState.prefaceSeen) {
      goToView(-1, "forward");
    } else {
      syncActiveCinemaVideo(1);
      goToView(1, "forward");
    }
  }

  function enterFromPreface() {
    appState.prefaceSeen = true;
    saveProgress();
    syncActiveCinemaVideo(1);
    goToView(1, "forward");
  }

  function stepNext() {
    if (appState.viewIndex === 0) {
      openBookFromCover();
    } else if (appState.viewIndex === -1) {
      enterFromPreface();
    } else if (appState.viewIndex < WORLDS.length) {
      goToView(appState.viewIndex + 1, "forward");
    } else if (appState.viewIndex === WORLDS.length) {
      goToView(EPILOGUE_VIEW, "forward");
    } else if (appState.viewIndex === EPILOGUE_VIEW) {
      goToView(0, "backward");
    }
  }

  function stepPrev() {
    if (appState.viewIndex === -1) {
      goToView(0, "backward");
    } else if (appState.viewIndex === EPILOGUE_VIEW) {
      goToView(WORLDS.length, "backward");
    } else if (appState.viewIndex > 0) {
      goToView(appState.viewIndex - 1, "backward");
    }
  }

  // =========================================================================
  // SILENT TAP POINT AWAKENING (0 touch sounds!)
  // =========================================================================
  function countVisibleGlints() {
    const w = getActiveWorld();
    const ps = getActivePageState();
    if (!w || !ps || ps.currentStage > 4) return 0;
    let n = 0;
    for (let i = 0; i < w.points.length; i++) {
      if (w.points[i].stage === ps.currentStage && ps.litAt[i] < 0) n++;
    }
    return n;
  }

  function lightPoint(idx) {
    const w = getActiveWorld();
    const ps = getActivePageState();
    if (!w || !ps || ps.litAt[idx] >= 0) return false;

    const pt = w.points[idx];
    const nowSec = getElapsedSec();
    ps.litAt[idx] = nowSec;
    ps.litCount++;
    resetBeaconTimer();

    renderer.spawnTouchSpark(pt.x, pt.y, nowSec);
    renderer.spawnRipple(pt.x, pt.y, nowSec, pt.cat.startsWith("water") ? 0.19 : 0.12);
    pulseHaptic(8);

    if (w.ambienceCats && w.ambienceCats.indexOf(pt.cat) >= 0) {
      audio.setPageAmbienceContext(w.page, true);
    }

    if (w.hasSkyLanterns && pt.cat === "sky_lantern") {
      renderer.launchSkyLantern(pt.x, Math.min(0.32, pt.y + 0.14), nowSec, 3, true);
      if (w.page === 1 && renderer.cometTrigger < 0) renderer.cometTrigger = nowSec + 0.4;
    }

    let stageChanged = false;
    if (ps.currentStage <= 4) {
      const rem = w.points.filter((p) => p.stage === ps.currentStage && ps.litAt[p.id] < 0).length;
      if (rem === 0) {
        ps.currentStage++;
        stageChanged = true;
        if (ps.currentStage > 4) {
          ps.completedAt = nowSec;
          ps.freeSanctuary = true;
        }
      }
    }

    saveProgress();
    updatePageChrome(stageChanged, false);
    return true;
  }

  function handleCanvasTouchAt(clientX, clientY, isTapDown) {
    if (appState.viewIndex < 1 || appState.viewIndex > WORLDS.length || appState.isTurning || appState.menuOpen) return false;
    if (isInUiGuardZone(clientX, clientY)) {
      if (isTapDown) appState.uiGuardBlockedTaps++;
      return false;
    }

    const w = getActiveWorld();
    const ps = getActivePageState();
    if (!w || !ps) return false;

    const art = renderer.viewportToArt(clientX, clientY);

    if (ps.freeSanctuary) {
      if (!isTapDown) return false;
      const nowSec = getElapsedSec();
      ps.freeTaps++;
      renderer.spawnRipple(art.x, art.yTopDown, nowSec, art.yTopDown > 0.72 ? 0.18 : 0.12);
      renderer.spawnTouchSpark(art.x, art.yTopDown, nowSec);
      if (w.hasSkyLanterns) {
        renderer.launchSkyLantern(art.x, Math.min(0.76, art.yTopDown), nowSec, 1, false);
      }
      pulseHaptic(6);
      return true;
    }

    const aspectY = 1920.0 / 1080.0;
    let bestIdx = -1;
    let bestDist = 1e9;
    for (let i = 0; i < w.points.length; i++) {
      const p = w.points[i];
      if (p.stage !== ps.currentStage || ps.litAt[i] >= 0) continue;
      const dx = art.x - p.x;
      const dy = (art.yTopDown - p.y) * aspectY;
      const d = Math.hypot(dx, dy);
      if (d <= p.hit * 1.40 && d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    if (bestIdx >= 0) {
      return lightPoint(bestIdx);
    }
    return false;
  }

  // =========================================================================
  // EVENT WIRING (Line-1 Sync Unlock + Gyro Permission + Preface + Edge-Swipe)
  // =========================================================================
  openBookBtn.addEventListener("touchstart", () => {
    audio.unlockSync();
    if (appState.prefaceSeen) syncActiveCinemaVideo(1);
  }, { passive: true });

  openBookBtn.addEventListener("click", (e) => {
    audio.unlockSync();
    requestGyroPermissionSync();
    e.stopPropagation();
    openBookFromCover();
  });

  coverScreenEl.addEventListener("touchstart", (e) => {
    audio.unlockSync();
    if (e.touches && e.touches[0]) {
      appState.swipeStartX = e.touches[0].clientX;
      appState.swipeStartY = e.touches[0].clientY;
      appState.swipeEdge = "cover";
      appState.swipeTriggered = false;
    }
  }, { passive: true });

  coverScreenEl.addEventListener("touchmove", (e) => {
    if (appState.swipeEdge !== "cover" || appState.swipeTriggered || !e.touches || !e.touches[0]) return;
    const dx = e.touches[0].clientX - appState.swipeStartX;
    const dy = e.touches[0].clientY - appState.swipeStartY;
    if (dx < -SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy) * 1.3) {
      appState.swipeTriggered = true;
      requestGyroPermissionSync();
      openBookFromCover();
    }
  }, { passive: true });

  coverScreenEl.addEventListener("pointerdown", (e) => {
    if (e.target === openBookBtn || openBookBtn.contains(e.target)) return;
    audio.unlockSync();
    appState.swipeStartX = e.clientX;
    appState.swipeStartY = e.clientY;
    appState.swipeEdge = "cover";
    appState.swipeTriggered = false;
  });

  coverScreenEl.addEventListener("pointermove", (e) => {
    if (appState.swipeEdge !== "cover" || appState.swipeTriggered) return;
    const dx = e.clientX - appState.swipeStartX;
    const dy = e.clientY - appState.swipeStartY;
    if (dx < -SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy) * 1.3) {
      appState.swipeTriggered = true;
      requestGyroPermissionSync();
      openBookFromCover();
    }
  });

  coverScreenEl.addEventListener("pointerup", () => { appState.swipeEdge = null; });

  // Inner Velvet Preface ("A Light Left On") Interactions
  if (comeInBtn) {
    comeInBtn.addEventListener("touchstart", () => {
      audio.unlockSync();
      syncActiveCinemaVideo(1);
    }, { passive: true });

    comeInBtn.addEventListener("click", (e) => {
      audio.unlockSync();
      requestGyroPermissionSync();
      e.stopPropagation();
      enterFromPreface();
    });
  }

  if (prefaceScreenEl) {
    prefaceScreenEl.addEventListener("touchstart", (e) => {
      audio.unlockSync();
      if (e.touches && e.touches[0]) {
        appState.swipeStartX = e.touches[0].clientX;
        appState.swipeStartY = e.touches[0].clientY;
        appState.swipeEdge = "preface";
        appState.swipeTriggered = false;
      }
    }, { passive: true });

    prefaceScreenEl.addEventListener("touchmove", (e) => {
      if (appState.swipeEdge !== "preface" || appState.swipeTriggered || !e.touches || !e.touches[0]) return;
      const dx = e.touches[0].clientX - appState.swipeStartX;
      const dy = e.touches[0].clientY - appState.swipeStartY;
      if (Math.abs(dx) > SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy) * 1.3) {
        appState.swipeTriggered = true;
        if (dx < -SWIPE_THRESHOLD_PX) enterFromPreface();
        else if (dx > SWIPE_THRESHOLD_PX) goToView(0, "backward");
      }
    }, { passive: true });

    prefaceScreenEl.addEventListener("pointerdown", (e) => {
      if (comeInBtn && (e.target === comeInBtn || comeInBtn.contains(e.target))) return;
      audio.unlockSync();
      appState.swipeStartX = e.clientX;
      appState.swipeStartY = e.clientY;
      appState.swipeEdge = "preface";
      appState.swipeTriggered = false;
    });

    prefaceScreenEl.addEventListener("pointermove", (e) => {
      if (appState.swipeEdge !== "preface" || appState.swipeTriggered) return;
      const dx = e.clientX - appState.swipeStartX;
      const dy = e.clientY - appState.swipeStartY;
      if (Math.abs(dx) > SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy) * 1.3) {
        appState.swipeTriggered = true;
        if (dx < -SWIPE_THRESHOLD_PX) enterFromPreface();
        else if (dx > SWIPE_THRESHOLD_PX) goToView(0, "backward");
      }
    });

    prefaceScreenEl.addEventListener("pointerup", () => { appState.swipeEdge = null; });
  }

  // Final Velvet Epilogue ("The Light Stays On") Interactions
  if (closeBookBtn) {
    closeBookBtn.addEventListener("click", (e) => {
      audio.unlockSync();
      e.stopPropagation();
      goToView(0, "backward");
    });
  }

  if (returnLanternsBtn) {
    returnLanternsBtn.addEventListener("click", (e) => {
      audio.unlockSync();
      e.stopPropagation();
      openMenu();
    });
  }

  if (epilogueScreenEl) {
    epilogueScreenEl.addEventListener("touchstart", (e) => {
      audio.unlockSync();
      if (e.touches && e.touches[0]) {
        appState.swipeStartX = e.touches[0].clientX;
        appState.swipeStartY = e.touches[0].clientY;
        appState.swipeEdge = "epilogue";
        appState.swipeTriggered = false;
      }
    }, { passive: true });

    epilogueScreenEl.addEventListener("touchmove", (e) => {
      if (appState.swipeEdge !== "epilogue" || appState.swipeTriggered || !e.touches || !e.touches[0]) return;
      const dx = e.touches[0].clientX - appState.swipeStartX;
      const dy = e.touches[0].clientY - appState.swipeStartY;
      if (dx > SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy) * 1.3) {
        appState.swipeTriggered = true;
        goToView(WORLDS.length, "backward");
      }
    }, { passive: true });

    epilogueScreenEl.addEventListener("pointerdown", (e) => {
      if (
        (closeBookBtn && (e.target === closeBookBtn || closeBookBtn.contains(e.target))) ||
        (returnLanternsBtn && (e.target === returnLanternsBtn || returnLanternsBtn.contains(e.target)))
      ) return;
      audio.unlockSync();
      appState.swipeStartX = e.clientX;
      appState.swipeStartY = e.clientY;
      appState.swipeEdge = "epilogue";
      appState.swipeTriggered = false;
    });

    epilogueScreenEl.addEventListener("pointermove", (e) => {
      if (appState.swipeEdge !== "epilogue" || appState.swipeTriggered) return;
      const dx = e.clientX - appState.swipeStartX;
      const dy = e.clientY - appState.swipeStartY;
      if (dx > SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy) * 1.3) {
        appState.swipeTriggered = true;
        goToView(WORLDS.length, "backward");
      }
    });

    epilogueScreenEl.addEventListener("pointerup", () => { appState.swipeEdge = null; });
  }

  canvas.addEventListener("touchstart", (e) => {
    audio.unlockSync();
    syncActiveCinemaVideo();
    e.preventDefault();
  }, { passive: false });

  canvas.addEventListener("touchmove", (e) => {
    e.preventDefault();
  }, { passive: false });

  // Gentle desktop pointer parallax
  window.addEventListener("pointermove", (e) => {
    if (appState.viewIndex < 1 || appState.viewIndex > WORLDS.length) return;
    const nx = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2.0;
    const ny = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2.0;
    parallaxState.pointerTargetX = nx * 0.0055;
    parallaxState.pointerTargetY = ny * 0.0040;
  }, { passive: true });

  canvas.addEventListener("pointerdown", (e) => {
    audio.unlockSync();
    syncActiveCinemaVideo();
    if (appState.viewIndex < 1 || appState.viewIndex > WORLDS.length || appState.isTurning || appState.menuOpen) return;

    if (isInUiGuardZone(e.clientX, e.clientY)) {
      appState.uiGuardBlockedTaps++;
      return;
    }

    const vw = window.innerWidth;
    appState.pointerDown = true;
    appState.swipeStartX = e.clientX;
    appState.swipeStartY = e.clientY;
    appState.swipeTriggered = false;
    if (e.clientX <= EDGE_ZONE_PX) {
      appState.swipeEdge = "left";
    } else if (e.clientX >= vw - EDGE_ZONE_PX) {
      appState.swipeEdge = "right";
    } else {
      appState.swipeEdge = null;
    }

    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    handleCanvasTouchAt(e.clientX, e.clientY, true);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!appState.pointerDown || appState.isTurning || appState.menuOpen) return;

    if (appState.swipeEdge && !appState.swipeTriggered) {
      const dx = e.clientX - appState.swipeStartX;
      const dy = e.clientY - appState.swipeStartY;
      if (Math.abs(dx) > SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy) * 1.35) {
        appState.swipeTriggered = true;
        appState.pointerDown = false;
        if (appState.swipeEdge === "right" && dx < -SWIPE_THRESHOLD_PX) {
          stepNext();
          return;
        }
        if (appState.swipeEdge === "left" && dx > SWIPE_THRESHOLD_PX) {
          stepPrev();
          return;
        }
      }
    }

    const ps = getActivePageState();
    if (ps && !ps.freeSanctuary) {
      handleCanvasTouchAt(e.clientX, e.clientY, false);
    }
  });

  function endCanvasPointer(e) {
    appState.pointerDown = false;
    appState.swipeEdge = null;
    try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
  }
  canvas.addEventListener("pointerup", endCanvasPointer);
  canvas.addEventListener("pointercancel", endCanvasPointer);

  [titlePillEl, miniPanelEl, bottomNavEl, finaleBarEl].forEach((el) => {
    if (!el) return;
    el.addEventListener("pointerdown", (e) => {
      audio.unlockSync();
      e.stopPropagation();
    });
  });

  function saveCurrentPostcard() {
    const w = getActiveWorld();
    if (!w) return;
    const dataUrl = renderer.exportPostcardDataUrl(getElapsedSec());
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${w.id}-postcard.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    pulseHaptic(10);
    showToast("Postcard Saved");
  }

  cameraBtn.addEventListener("click", () => {
    audio.unlockSync();
    saveCurrentPostcard();
  });

  finalePostcardBtn.addEventListener("click", () => {
    audio.unlockSync();
    saveCurrentPostcard();
  });

  function resetActivePage(fromMenu) {
    const w = getActiveWorld();
    if (!w) return;
    pageStates[w.page - 1] = createFreshPageState(w);
    renderer.setActivePage(w.page);
    restoreVisualFXForPage(w.page);
    syncUniforms(getElapsedSec(), 0.016);
    renderer.render(getElapsedSec(), 0.016);
    resetBeaconTimer();
    saveProgress();
    renderBookContents();
    if (fromMenu) closeMenu();
    updatePageChrome(false, true);
    pulseHaptic(10);
    showToast(`${w.title} Reset`);
  }

  if (finaleReplayBtn) {
    finaleReplayBtn.addEventListener("click", () => {
      audio.unlockSync();
      resetActivePage(false);
    });
  }

  finaleNextBtn.addEventListener("click", () => {
    audio.unlockSync();
    stepNext();
  });

  musicBtn.addEventListener("click", () => {
    audio.unlockSync();
    const next = !audio.musicEnabled;
    audio.setMusicEnabled(next);
    syncSoundTogglesUI();
    saveProgress();
    pulseHaptic(8);
    showToast(next ? "Music On" : "Music Muted");
  });

  menuBtn.addEventListener("click", () => {
    audio.unlockSync();
    openMenu();
  });

  prevPageBtn.addEventListener("click", () => {
    audio.unlockSync();
    stepPrev();
  });

  nextPageBtn.addEventListener("click", () => {
    audio.unlockSync();
    stepNext();
  });

  navLabelBtn.addEventListener("click", () => {
    audio.unlockSync();
    openMenu();
  });

  menuCloseBtn.addEventListener("click", closeMenu);
  menuOverlayEl.addEventListener("click", (e) => {
    if (e.target === menuOverlayEl) closeMenu();
  });

  toggleMusicEl.addEventListener("click", () => {
    audio.unlockSync();
    audio.setMusicEnabled(!audio.musicEnabled);
    syncSoundTogglesUI();
    saveProgress();
    pulseHaptic(8);
  });

  toggleAmbienceEl.addEventListener("click", () => {
    audio.unlockSync();
    audio.setAmbienceEnabled(!audio.ambienceEnabled);
    syncSoundTogglesUI();
    saveProgress();
    pulseHaptic(8);
    showToast(audio.ambienceEnabled ? "World Ambience On" : "World Ambience Off");
  });

  toggleAlphaWavesEl.addEventListener("click", () => {
    audio.unlockSync();
    audio.setAlphaWavesEnabled(!audio.alphaWavesEnabled);
    syncSoundTogglesUI();
    saveProgress();
    pulseHaptic(8);
    showToast(audio.alphaWavesEnabled ? "Alpha Waves (9 Hz) On" : "Alpha Waves (9 Hz) Off");
  });

  actionCoverBtn.addEventListener("click", () => {
    audio.unlockSync();
    closeMenu();
    goToView(0, "backward");
  });

  if (actionPrefaceBtn) {
    actionPrefaceBtn.addEventListener("click", () => {
      audio.unlockSync();
      closeMenu();
      goToView(-1, "backward");
    });
  }

  if (actionEpilogueBtn) {
    actionEpilogueBtn.addEventListener("click", () => {
      audio.unlockSync();
      closeMenu();
      goToView(EPILOGUE_VIEW, "forward");
    });
  }

  actionResetPageBtn.addEventListener("click", () => {
    audio.unlockSync();
    resetActivePage(true);
  });

  actionResetBookBtn.addEventListener("click", () => {
    audio.unlockSync();
    for (let i = 0; i < WORLDS.length; i++) {
      pageStates[i] = createFreshPageState(WORLDS[i]);
    }
    if (appState.viewIndex >= 1 && appState.viewIndex <= WORLDS.length) {
      renderer.setActivePage(appState.viewIndex);
      restoreVisualFXForPage(appState.viewIndex);
      syncUniforms(getElapsedSec(), 0.016);
      renderer.render(getElapsedSec(), 0.016);
    }
    resetBeaconTimer();
    saveProgress();
    renderBookContents();
    closeMenu();
    updatePageChrome(false, true);
    pulseHaptic(12);
    showToast("Chapter I Reset");
  });

  // =========================================================================
  // UNIFORM SYNC & MAIN LOOP (Smooth Single-Pass Depth Parallax Breath + Gyro)
  // =========================================================================
  function syncUniforms(nowSec, dt) {
    const w = getActiveWorld();
    const ps = getActivePageState();
    if (!w || !ps) return;

    // 1. Update smooth 3D Depth Parallax (autonomous figure-8 breath + iPhone gyro + desktop pointer)
    const autoX = Math.sin(nowSec * 0.42) * 0.0085;
    const autoY = Math.sin(nowSec * 0.84 + 0.65) * 0.0055;
    const targetPx = autoX + (parallaxState.gyroActive ? parallaxState.gyroTargetX : parallaxState.pointerTargetX);
    const targetPy = autoY + (parallaxState.gyroActive ? parallaxState.gyroTargetY : parallaxState.pointerTargetY);
    const lp = 1.0 - Math.exp(-(dt || 0.016) * 4.5);
    parallaxState.smoothX += (targetPx - parallaxState.smoothX) * lp;
    parallaxState.smoothY += (targetPy - parallaxState.smoothY) * lp;
    renderer.parallaxX = Math.max(-0.020, Math.min(0.020, parallaxState.smoothX));
    renderer.parallaxY = Math.max(-0.015, Math.min(0.015, parallaxState.smoothY));

    let upperSum = 0;
    let lowerSum = 0;
    let riverSum = 0;
    let waterAnySum = 0;
    let blossomSum = 0;
    let skySum = 0;

    renderer.pointPos.fill(0);
    for (let i = 0; i < w.points.length; i++) {
      const p = w.points[i];
      const st = ps.litAt[i];
      let prog = 0;
      if (ps.freeSanctuary || (ps.restoredLit && ps.restoredLit[i])) {
        prog = 1.0;
      } else if (st >= 0) {
        const raw = Math.min(1, Math.max(0, (nowSec - st) / w.bloomDur));
        prog = 1.0 - Math.pow(1.0 - raw, 2.4);
      }
      renderer.pointPos[i * 4 + 0] = p.x;
      renderer.pointPos[i * 4 + 1] = 1.0 - p.y;
      renderer.pointPos[i * 4 + 2] = p.r;
      renderer.pointPos[i * 4 + 3] = prog;

      const targetGlint = (p.stage === ps.currentStage && st < 0) ? 1.0 : 0.0;
      renderer.glintAlpha[i] += (targetGlint - renderer.glintAlpha[i]) * 0.12;

      if (p.cat === "water_upper") upperSum += prog;
      if (p.cat === "water_lower") lowerSum += prog;
      if (p.cat === "water_river") riverSum += prog;
      if (p.cat === "water" || p.cat.startsWith("water_")) waterAnySum += prog;
      if (p.cat === "blossom") blossomSum += prog;
      if (p.cat === "sky_lantern" || p.cat === "sky_glow") skySum += prog;
    }
    for (let i = w.points.length; i < 20; i++) {
      renderer.glintAlpha[i] = 0;
    }

    renderer.upperFallsReveal = Math.min(1, upperSum / 2.0);
    renderer.lowerFallsReveal = Math.min(1, lowerSum);
    renderer.riverReveal = Math.min(1, riverSum);
    renderer.waterAnyReveal = Math.min(1, waterAnySum / 2.0);
    renderer.blossomReveal = Math.min(1, blossomSum / 1.5);
    renderer.skyReveal = Math.min(1, skySum / 2.5);

    if (ps.freeSanctuary || ps.restoredCompleted) {
      renderer.finalUnity = 1.0;
    } else if (ps.completedAt >= 0) {
      const uRaw = Math.min(1, Math.max(0, (nowSec - ps.completedAt) / 1.4));
      renderer.finalUnity = 0.5 - 0.5 * Math.cos(uRaw * Math.PI);
    } else {
      renderer.finalUnity = 0;
    }

    // 5-Second Adaptive Gentle Beacon
    const idleSec = nowSec - appState.lastInteractionSec;
    const shouldBeacon = !appState.menuOpen && !appState.isTurning && ps.currentStage <= 4 && idleSec >= BEACON_IDLE_SEC;
    appState.beaconActive = shouldBeacon;
    const targetB = shouldBeacon ? 1.0 : 0.0;
    const step = 1.0 - Math.exp(-(dt || 0.016) * 4.2);
    appState.beaconAlpha += (targetB - appState.beaconAlpha) * step;
    renderer.beaconAlpha = appState.beaconAlpha;
  }

  function tick() {
    const nowSec = getElapsedSec();
    const dt = Math.min(0.05, Math.max(0.001, nowSec - appState.lastFrameSec));
    appState.lastFrameSec = nowSec;

    if (appState.viewIndex >= 1 && appState.viewIndex <= WORLDS.length) {
      syncUniforms(nowSec, dt);
      renderer.resize();
      renderer.render(nowSec, dt);
    }
    requestAnimationFrame(tick);
  }

  window.addEventListener("resize", () => renderer.resize());

  // =========================================================================
  // QA HOOK (window.__MB14 + backwards-compatible __MB13 / __MB12 / __MB10 / __LF9)
  // =========================================================================
  const qaApi = {
    getPoints() {
      const w = getActiveWorld();
      const ps = getActivePageState();
      if (!w || !ps) return [];
      return w.points.map((p) => {
        const vp = renderer.artToViewport(p.x, p.y);
        return { ...p, vpX: vp.x, vpY: vp.y, lit: ps.litAt[p.id] >= 0 };
      });
    },
    getAllPagesPoints() {
      return WORLDS.map((w) => ({
        page: w.page,
        title: w.title,
        points: w.points.map((p) => {
          const vp = renderer.artToViewport(p.x, p.y);
          return { ...p, vpX: vp.x, vpY: vp.y };
        }),
      }));
    },
    goToView(idx, dir) {
      return goToView(idx, dir);
    },
    setIdleOffsetSec(sec) {
      appState.lastInteractionSec = getElapsedSec() - sec;
      if (appState.viewIndex >= 1 && appState.viewIndex <= WORLDS.length) {
        const now = getElapsedSec();
        syncUniforms(now, 0.45);
        renderer.render(now, 0.016);
      }
    },
    setAlphaWaves(on) {
      audio.setAlphaWavesEnabled(on);
      syncSoundTogglesUI();
      saveProgress();
    },
    setCalmWaves(on) {
      this.setAlphaWaves(on);
    },
    finishActiveBlooms() {
      const ps = getActivePageState();
      const w = getActiveWorld();
      if (!ps || !w) return;
      const now = getElapsedSec();
      for (let i = 0; i < w.points.length; i++) {
        if (ps.litAt[i] >= 0) ps.litAt[i] = now - 5.0;
      }
      if (ps.completedAt >= 0) ps.completedAt = now - 5.0;
      syncUniforms(now, 0.016);
      renderer.render(now, 0.016);
    },
    exportPostcardDataUrl() {
      return renderer.exportPostcardDataUrl(getElapsedSec());
    },
    getAllVideos() {
      return WORLDS.map((w) => renderer.getPageVideoDiagnostics(w.page));
    },
    getState() {
      const w = getActiveWorld();
      const ps = getActivePageState();
      const activeVid = w ? renderer.getPageVideoDiagnostics(w.page) : null;
      const coverMeaningEl = document.querySelector(".cover-meaning");
      const coverMetaEl = document.querySelector(".cover-meta");
      const prefaceTitleEl = document.querySelector("#prefaceScreen .preface-title");
      const prefaceBodyEls = Array.from(document.querySelectorAll("#prefaceScreen .preface-body"));
      const prefaceSigEl = document.querySelector("#prefaceScreen .preface-signature");
      const comeInSpanEl = comeInBtn ? comeInBtn.querySelector("span") : null;
      const epilogueTitleEl = document.querySelector("#epilogueScreen .epilogue-title");
      const epilogueBodyEls = Array.from(document.querySelectorAll("#epilogueScreen .epilogue-body"));
      const epilogueSigEl = document.querySelector("#epilogueScreen .epilogue-signature");
      const closeBookSpanEl = closeBookBtn ? closeBookBtn.querySelector("span") : null;
      const returnLanternsSpanEl = returnLanternsBtn ? returnLanternsBtn.querySelector("span") : null;
      const epilogueWhisperEl = document.getElementById("epilogueWhisper");

      return {
        ready: renderer.ready,
        version: "v16",
        viewIndex: appState.viewIndex,
        isCover: appState.viewIndex === 0,
        isPreface: appState.viewIndex === -1,
        isEpilogue: appState.viewIndex === EPILOGUE_VIEW,
        prefaceSeen: appState.prefaceSeen,
        hasReadPrefaceBtn: Boolean(actionPrefaceBtn),
        hasReadEpilogueBtn: Boolean(actionEpilogueBtn),
        coverFirefliesRemoved: !document.getElementById("coverDustCanvas"),
        coverMeaning: coverMeaningEl ? coverMeaningEl.textContent.trim() : "",
        coverMeta: coverMetaEl ? coverMetaEl.textContent.trim() : "",
        prefaceTitle: prefaceTitleEl ? prefaceTitleEl.textContent.trim() : "",
        prefaceBodies: prefaceBodyEls.map((el) => el.textContent.trim()),
        prefaceSignature: prefaceSigEl ? prefaceSigEl.textContent.trim() : "",
        prefaceCta: comeInSpanEl ? comeInSpanEl.textContent.trim() : "",
        epilogueTitle: epilogueTitleEl ? epilogueTitleEl.textContent.trim() : "",
        epilogueBodies: epilogueBodyEls.map((el) => el.textContent.trim()),
        epilogueSignature: epilogueSigEl ? epilogueSigEl.textContent.trim() : "",
        epiloguePrimaryCta: closeBookSpanEl ? closeBookSpanEl.textContent.trim() : "",
        epilogueSecondaryCta: returnLanternsSpanEl ? returnLanternsSpanEl.textContent.trim() : "",
        epilogueWhisper: epilogueWhisperEl ? epilogueWhisperEl.textContent.trim() : "",
        depthUrls: WORLDS.map((item) => item.depthUrl),
        isTurning: appState.isTurning,
        pageTurnsCount: appState.pageTurnsCount,
        worldTitle: w ? w.title : (appState.viewIndex === -1 ? "Preface" : (appState.viewIndex === EPILOGUE_VIEW ? "Epilogue" : "Cover")),
        worldId: w ? w.id : (appState.viewIndex === -1 ? "preface" : (appState.viewIndex === EPILOGUE_VIEW ? "epilogue" : "cover")),
        ambienceLabel: w ? w.ambienceLabel : null,
        currentStage: ps ? ps.currentStage : 0,
        whisperText: whisperTextEl.textContent,
        whisperDissolved: whisperCueEl.classList.contains("dissolved"),
        finaleVisible: finaleBarEl.classList.contains("visible"),
        finaleNextText: finaleNextBtn.textContent,
        hasFinaleReplayBtn: Boolean(finaleReplayBtn),
        rendererFinalUnity: Number(renderer.finalUnity.toFixed(3)),
        pointProgs: w ? w.points.map((_, idx) => Number((renderer.pointPos[idx * 4 + 3] || 0).toFixed(3))) : [],
        litCount: ps ? ps.litCount : 0,
        totalPoints: w ? w.points.length : 0,
        percent: w ? getPagePercent(w.page) : 0,
        visibleGlints: countVisibleGlints(),
        beaconActive: appState.beaconActive,
        beaconAlpha: Number(appState.beaconAlpha.toFixed(3)),
        freeSanctuary: ps ? ps.freeSanctuary : false,
        uiGuardBlockedTaps: appState.uiGuardBlockedTaps,
        menuOpen: appState.menuOpen,
        canvasWidth: canvas.width,
        canvasHeight: canvas.height,
        parallax: {
          x: Number(renderer.parallaxX.toFixed(5)),
          y: Number(renderer.parallaxY.toFixed(5)),
          gyroActive: parallaxState.gyroActive,
        },
        skyLanternsActiveCount: renderer.skyLanterns.length,
        microSakuraReveal: Number(renderer.blossomReveal.toFixed(3)),
        pagesSummary: WORLDS.map((item) => ({
          page: item.page,
          title: item.title,
          percent: getPagePercent(item.page),
          stage: pageStates[item.page - 1].currentStage,
        })),
        viewportLocked: (getComputedStyle(document.body).position === "fixed" && getComputedStyle(document.body).overflow === "hidden"),
        activeVideo: activeVid,
        allVideos: WORLDS.map((item) => renderer.getPageVideoDiagnostics(item.page)),
        audio: audio.getDiagnostics(),
      };
    },
  };
  window.__MB16 = qaApi;
  window.__MB15 = qaApi;
  window.__MB14 = qaApi;
  window.__MB13 = qaApi;
  window.__MB12 = qaApi;
  window.__MB10 = qaApi;
  window.__LF9 = qaApi;

  // =========================================================================
  // BOOT
  // =========================================================================
  loadProgress();
  syncSoundTogglesUI();

  renderer.init().then(() => {
    renderer.setActivePage(1);
    restoreVisualFXForPage(1);
    resetBeaconTimer();
    updatePageChrome(false, true);
    loadingVeilEl.classList.add("done");
    requestAnimationFrame(tick);
  }).catch((err) => {
    console.error("[MagicBook v14] Init error:", err);
  });

  // =========================================================================
  // NATIVE IOS WKWEBVIEW BRIDGE (window.SoundQuestBridge)
  // =========================================================================
  function detectEmbeddedMode() {
    try {
      const sp = new URLSearchParams(window.location.search || "");
      if (sp.get("embedded") === "1" || sp.get("embedded") === "true") return true;
    } catch (_) {}
    try {
      if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.soundQuest) {
        return true;
      }
      if (window.SoundQuestNative && typeof window.SoundQuestNative.exitCreativeReset === "function") {
        return true;
      }
    } catch (_) {}
    return false;
  }

  const isEmbeddedIOS = detectEmbeddedMode();
  if (isEmbeddedIOS && document.body) {
    document.body.classList.add("sq-embedded");
  }

  function pauseAllVideosNative() {
    for (let p = 1; p <= WORLDS.length; p++) {
      const v = videoMap[p];
      if (v && !v.paused) {
        try { v.pause(); } catch (_) {}
      }
    }
  }

  function exitCreativeReset(reason) {
    const exitReason = reason || "user_back";
    saveProgress();
    audio.pauseAllForNativeExit();
    pauseAllVideosNative();

    const payload = {
      action: "exitCreativeReset",
      module: "magic_book_ch1",
      chapterId: CHAPTER.id,
      version: "v16",
      reason: exitReason,
    };

    let deliveredVia = "event";
    try {
      if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.soundQuest) {
        window.webkit.messageHandlers.soundQuest.postMessage(payload);
        deliveredVia = "webkit.messageHandlers.soundQuest";
      } else if (window.SoundQuestNative && typeof window.SoundQuestNative.exitCreativeReset === "function") {
        window.SoundQuestNative.exitCreativeReset(exitReason);
        deliveredVia = "SoundQuestNative";
      } else if (window.parent && window.parent !== window && typeof window.parent.postMessage === "function") {
        window.parent.postMessage({ type: "SOUNDQUEST_EXIT_CREATIVE_RESET", ...payload }, "*");
        deliveredVia = "parent.postMessage";
      }
    } catch (_) {}

    try {
      window.dispatchEvent(new CustomEvent("soundquest:exitCreativeReset", { detail: { ...payload, deliveredVia } }));
    } catch (_) {}

    return { ok: true, deliveredVia, payload };
  }

  const coverBackBtn = document.getElementById("coverBackBtn");
  const epilogueBackBtn = document.getElementById("epilogueBackBtn");
  const actionExitSoundQuestBtn = document.getElementById("actionExitSoundQuestBtn");

  if (coverBackBtn) {
    coverBackBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      exitCreativeReset("cover_back_button");
    });
  }
  if (epilogueBackBtn) {
    epilogueBackBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      exitCreativeReset("epilogue_back_button");
    });
  }
  if (actionExitSoundQuestBtn) {
    actionExitSoundQuestBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      closeMenu();
      exitCreativeReset("menu_back_button");
    });
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      audio.pauseAllForNativeExit();
      pauseAllVideosNative();
    } else if (appState.viewIndex >= 1 && appState.viewIndex <= WORLDS.length) {
      audio.resumeFromNative();
      syncActiveCinemaVideo(appState.viewIndex);
    } else if (appState.viewIndex === -1 || appState.viewIndex === EPILOGUE_VIEW) {
      audio.resumeFromNative();
    }
  });

  window.SoundQuestBridge = {
    version: "v16-ios-offline",
    module: "magic_book_ch1",
    isEmbedded: isEmbeddedIOS,
    exitCreativeReset,
    pauseAudio: () => {
      audio.pauseAllForNativeExit();
      pauseAllVideosNative();
    },
    resumeAudio: () => {
      audio.resumeFromNative();
      if (appState.viewIndex >= 1 && appState.viewIndex <= WORLDS.length) {
        syncActiveCinemaVideo(appState.viewIndex);
      }
    },
    getProgress: () => WORLDS.map((w) => ({
      page: w.page,
      id: w.id,
      title: w.title,
      percent: getPagePercent(w.page),
      completed: getPagePercent(w.page) === 100,
    })),
  };
})();
