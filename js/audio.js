/**
 * Magic Book v16 iOS Offline Edition — Pure HTML5 Baked-LUFS iOS Silent-Switch Safe Audio Engine
 *   - Continuous global V28A Warm Velvet Orchestral Master (-15.4 LUFS, 3:19): NEVER restarts across page turns or Preface!
 *   - Pure Binaural 9.0 Hz Alpha Waves in D Major (alpha_9hz_d_major_deck.mp3, -37.4 LUFS, 60s qsin Dual-Deck A/B):
 *       ON by default! Unlocks & starts synchronously on LINE 1 of Open Book click (plays right through Preface!).
 *   - 6 Individual Per-World Zero-Gap Dual-Deck A/B Ambience Loops (-42.9..-45.4 LUFS, 60s, 4s qsin):
 *       P1: amb_p1_lantern_falls_deck.mp3     (Distant valley falls)
 *       P2: amb_p2_sakura_lane_deck.mp3       (Quiet blossom night breeze)
 *       P3: amb_p3_ryokan_garden_deck.mp3     (Still koi pond & garden)
 *       P4: amb_p4_tea_cafe_deck.mp3          (Calm canal & far mist)
 *       P5: amb_p5_bamboo_hollow_deck.mp3     (Bamboo brook & water spout)
 *       P6: amb_p6_moonlight_sanctuary_deck.mp3 (Warm hot-spring stream)
 *   - SILENT TAPS: ZERO touch sounds (0 touch_*.mp3, 0 chime_*.mp3!).
 *   - Whisper-soft parchment page turn (page_turn_vellum.mp3, -38.45 LUFS) ONLY on page turns.
 *   - Control exclusively via .muted + .play()/.pause() (NEVER .volume for iOS Safari!).
 */
(function (global) {
  "use strict";

  const PAGE_TURN_URL = "./audio/page_turn_vellum.mp3";
  const CROSSFADE_AT_SEC = 56.0;
  const DECK_WATCHDOG_MS = 150;

  class DualDeckLoop {
    constructor(deckA, deckB, label) {
      this.deckA = deckA;
      this.deckB = deckB;
      this.label = label || "";
      this.active = deckA;
      this.standby = deckB;
      this.shouldPlay = false;
      this.timer = null;
      this.crossfades = 0;
      this.lastCrossfadePerf = -1e9;

      [this.deckA, this.deckB].forEach((deck) => {
        if (!deck) return;
        deck.loop = false;
        deck.addEventListener("timeupdate", () => {
          if (deck === this.active) this.checkCrossfade();
        });
        deck.addEventListener("ended", () => {
          try {
            deck.muted = true;
            deck.currentTime = 0;
          } catch (_) {}
        });
      });
    }

    primeSync(startActiveAudible) {
      [this.deckA, this.deckB].forEach((deck) => {
        if (!deck) return;
        try {
          const wantAudibleNow = Boolean(startActiveAudible && deck === this.active);
          deck.muted = !wantAudibleNow;
          const p = deck.play();
          if (p && p.then) {
            p.then(() => {
              if (!this.shouldPlay || deck !== this.active) {
                deck.pause();
                deck.currentTime = 0;
              }
            }).catch(() => {});
          }
        } catch (_) {}
      });
    }

    _startMonitor() {
      if (this.timer) return;
      this.timer = setInterval(() => this.checkCrossfade(), DECK_WATCHDOG_MS);
    }

    _stopMonitor() {
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
    }

    checkCrossfade() {
      if (!this.shouldPlay) return;
      const act = this.active;
      const stby = this.standby;
      if (!act || !stby || act.paused) return;

      const triggerAt = Math.min(
        CROSSFADE_AT_SEC,
        (act.duration && isFinite(act.duration) && act.duration > 8) ? (act.duration - 4.0) : CROSSFADE_AT_SEC
      );
      if (act.currentTime >= triggerAt) {
        const nowPerf = performance.now();
        if (nowPerf - this.lastCrossfadePerf < 1500) return;
        this.lastCrossfadePerf = nowPerf;
        try {
          stby.currentTime = 0;
          stby.muted = false;
          const p = stby.play();
          if (p && p.catch) p.catch(() => {});
        } catch (_) {}
        this.active = stby;
        this.standby = act;
        this.crossfades++;
      }
    }

    setPlaying(on, restartFromZero) {
      const next = !!on;
      const changed = next !== this.shouldPlay;
      this.shouldPlay = next;

      if (!next) {
        this._stopMonitor();
        [this.deckA, this.deckB].forEach((deck) => {
          if (!deck) return;
          deck.muted = true;
          deck.pause();
          if (restartFromZero) {
            try { deck.currentTime = 0; } catch (_) {}
          }
        });
        return;
      }

      if (changed && restartFromZero) {
        this.active = this.deckA;
        this.standby = this.deckB;
        if (this.standby) {
          this.standby.pause();
          this.standby.muted = true;
          try { this.standby.currentTime = 0; } catch (_) {}
        }
        if (this.active) {
          try { this.active.currentTime = 0; } catch (_) {}
        }
      }

      if (this.active) {
        this.active.muted = false;
        if (this.active.paused) {
          const p = this.active.play();
          if (p && p.catch) p.catch(() => {});
        }
      }
      if (this.standby) {
        const ct = this.standby.currentTime || 0;
        if (ct >= 55.5 && ct < 59.8) {
          this.standby.muted = false;
          if (this.standby.paused) {
            const p2 = this.standby.play();
            if (p2 && p2.catch) p2.catch(() => {});
          }
        } else {
          this.standby.muted = true;
          this.standby.pause();
        }
      }
      this._startMonitor();
    }

    seekActive(sec) {
      if (!this.active) return false;
      this.active.currentTime = sec;
      this.checkCrossfade();
      return true;
    }

    getSrc() {
      return this.deckA ? this.deckA.getAttribute("src") : null;
    }

    getInfo() {
      const di = (d) => d ? {
        id: d.id,
        src: d.getAttribute("src"),
        loop: d.loop,
        paused: d.paused,
        muted: d.muted,
        currentTime: Number((d.currentTime || 0).toFixed(2)),
        duration: Number((d.duration || 0).toFixed(2)),
      } : null;
      return {
        label: this.label,
        src: this.getSrc(),
        shouldPlay: this.shouldPlay,
        activeId: this.active ? this.active.id : null,
        standbyId: this.standby ? this.standby.id : null,
        crossfades: this.crossfades,
        deckA: di(this.deckA),
        deckB: di(this.deckB),
        isAudible: Boolean(
          (this.deckA && !this.deckA.paused && !this.deckA.muted) ||
          (this.deckB && !this.deckB.paused && !this.deckB.muted)
        ),
      };
    }
  }

  class MagicBookV10Audio {
    constructor(worlds) {
      if (typeof navigator !== "undefined" && navigator.audioSession) {
        try { navigator.audioSession.type = "playback"; } catch (_) {}
      }

      this.v28aEl = document.getElementById("v28aMasterEl");

      // 6 Individual Per-World Zero-Gap Dual-Deck A/B Ambience Loops (pages 1..6)
      this.worldLoops = {};
      const list = worlds || global.MB10_WORLDS || [];
      list.forEach((w) => {
        const dA = document.getElementById(`ambDeck${w.page}A`);
        const dB = document.getElementById(`ambDeck${w.page}B`);
        this.worldLoops[w.page] = new DualDeckLoop(dA, dB, w.ambienceLabel || w.title);
      });

      // Pure Binaural 9 Hz Alpha Waves in D Major (ON by default!)
      this.alphaWavesLoop = new DualDeckLoop(
        document.getElementById("alphaDeckA"),
        document.getElementById("alphaDeckB"),
        "Alpha Waves (9 Hz)"
      );

      this.unlocked = false;
      this.musicEnabled = true;
      this.ambienceEnabled = true;
      this.alphaWavesEnabled = true; // ON by default!
      this.activePageNum = 0;        // 0 = Cover/Preface, 1..6 = World page
      this.pageNatureAwakened = false;

      this.onExternalMusicToggle = null;
      this.mediaHandlersBound = false;
      this.currentMediaTitle = "Chapter I · Eastern Lanterns";

      // ZERO touch sounds! Only soft parchment page-turn foley (2 round-robin HTML5 voices)
      this.pageTurnPlays = 0;
      this.touchFoleyPlays = 0;
      this.pageTurnVoices = [0, 1].map(() => {
        const a = document.createElement("audio");
        a.src = PAGE_TURN_URL;
        a.preload = "auto";
        a.playsInline = true;
        a.setAttribute("playsinline", "");
        a.setAttribute("webkit-playsinline", "");
        a.muted = true;
        document.body.appendChild(a);
        return a;
      });
      this.pageTurnCursor = 0;
    }

    get waterEnabled() { return this.ambienceEnabled; }
    set waterEnabled(v) { this.ambienceEnabled = !!v; }
    get calmWavesEnabled() { return this.alphaWavesEnabled; }
    set calmWavesEnabled(v) { this.alphaWavesEnabled = !!v; }

    updateMediaSession(title, artworkRelPath) {
      this.currentMediaTitle = title || "Chapter I · Eastern Lanterns";
      if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
      try {
        if (typeof MediaMetadata !== "undefined") {
          const coverAbs = new URL(
            artworkRelPath || "./assets/covers/book_cover_512.jpg",
            global.location.href
          ).href;
          navigator.mediaSession.metadata = new MediaMetadata({
            title: this.currentMediaTitle,
            artist: "Maryna Aksenov",
            album: "Chapter I: Eastern Lanterns",
            artwork: [{ src: coverAbs, sizes: "512x512", type: "image/jpeg" }],
          });
        }
        if (!this.mediaHandlersBound) {
          this.mediaHandlersBound = true;
          try {
            navigator.mediaSession.setActionHandler("play", () => {
              this.setMusicEnabled(true);
              if (this.onExternalMusicToggle) this.onExternalMusicToggle(true);
            });
            navigator.mediaSession.setActionHandler("pause", () => {
              this.setMusicEnabled(false);
              if (this.onExternalMusicToggle) this.onExternalMusicToggle(false);
            });
          } catch (_) {}
        }
        navigator.mediaSession.playbackState = this.musicEnabled ? "playing" : "paused";
      } catch (_) {}
    }

    /**
     * MUST be called synchronously on LINE 1 of first touchstart / pointerdown / click!
     * Unlocks V28A Warm Velvet, Binaural 9 Hz Alpha Waves A/B decks (ON by default!),
     * all 6 per-world ambience A/B decks, and page-turn vellum.
     */
    unlockSync() {
      if (typeof navigator !== "undefined" && navigator.audioSession) {
        try { navigator.audioSession.type = "playback"; } catch (_) {}
      }

      // 1. Continuous V28A Warm Velvet Master (NEVER resets across Preface or pages!)
      if (this.v28aEl) {
        this.v28aEl.muted = !this.musicEnabled;
        if (this.musicEnabled && this.v28aEl.paused) {
          const p = this.v28aEl.play();
          if (p && p.catch) p.catch(() => {});
        }
      }

      if (this.unlocked) {
        if (this.alphaWavesEnabled) {
          this.alphaWavesLoop.setPlaying(true, false);
        }
        return;
      }
      this.unlocked = true;

      // 2. Synchronously prime & start Binaural 9 Hz Alpha Waves (ON by default!)
      this.alphaWavesLoop.shouldPlay = this.alphaWavesEnabled;
      this.alphaWavesLoop.primeSync(this.alphaWavesEnabled);

      // 3. Synchronously prime all 6 individual per-world ambience A/B pairs
      Object.keys(this.worldLoops).forEach((k) => {
        this.worldLoops[k].primeSync(false);
      });

      // 4. Prime soft parchment page-turn voices synchronously
      for (let i = 0; i < this.pageTurnVoices.length; i++) {
        const el = this.pageTurnVoices[i];
        try {
          el.muted = true;
          const pr = el.play();
          if (pr && pr.then) {
            pr.then(() => {
              if (el.muted) {
                el.pause();
                el.currentTime = 0;
              }
            }).catch(() => {});
          }
        } catch (_) {}
      }

      this._syncAmbience();
    }

    _syncAmbience() {
      // Strictly ONLY the active page's unique ambience deck may play (and only when awakened + enabled)!
      Object.keys(this.worldLoops).forEach((k) => {
        const pNum = Number(k);
        const loop = this.worldLoops[pNum];
        const wantThis = (
          this.unlocked &&
          this.ambienceEnabled &&
          this.activePageNum === pNum &&
          this.pageNatureAwakened
        );
        loop.setPlaying(wantThis, false);
      });

      const wantAlpha = this.unlocked && this.alphaWavesEnabled;
      this.alphaWavesLoop.setPlaying(wantAlpha, false);
    }

    setPageAmbienceContext(pageNum, isNatureAwakened) {
      this.activePageNum = pageNum > 0 ? pageNum : 0;
      this.pageNatureAwakened = !!isNatureAwakened;
      this._syncAmbience();
    }

    setMusicEnabled(on) {
      this.musicEnabled = !!on;
      if (this.v28aEl) {
        this.v28aEl.muted = !this.musicEnabled;
        if (this.musicEnabled) {
          if (this.v28aEl.paused) {
            const p = this.v28aEl.play();
            if (p && p.catch) p.catch(() => {});
          }
        } else {
          this.v28aEl.pause();
        }
      }
      if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
        try { navigator.mediaSession.playbackState = this.musicEnabled ? "playing" : "paused"; } catch (_) {}
      }
    }

    setAmbienceEnabled(on) {
      this.ambienceEnabled = !!on;
      this._syncAmbience();
    }

    setAlphaWavesEnabled(on) {
      this.alphaWavesEnabled = !!on;
      this._syncAmbience();
    }

    setCalmWavesEnabled(on) {
      this.setAlphaWavesEnabled(on);
    }

    playPageTurn() {
      if (!this.musicEnabled) return false;
      const voice = this.pageTurnVoices[this.pageTurnCursor % this.pageTurnVoices.length];
      this.pageTurnCursor++;
      try {
        voice.muted = false;
        voice.currentTime = 0;
        const p = voice.play();
        if (p && p.catch) p.catch(() => {});
        this.pageTurnPlays++;
        return true;
      } catch (_) {
        return false;
      }
    }

    pauseAllForNativeExit() {
      try {
        if (this.v28aEl) {
          this.v28aEl.muted = true;
          this.v28aEl.pause();
        }
        this.alphaWavesLoop.setPlaying(false, false);
        Object.keys(this.worldLoops).forEach((k) => {
          this.worldLoops[k].setPlaying(false, false);
        });
        for (let i = 0; i < this.pageTurnVoices.length; i++) {
          this.pageTurnVoices[i].muted = true;
          this.pageTurnVoices[i].pause();
        }
        if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
          navigator.mediaSession.playbackState = "paused";
        }
      } catch (_) {}
    }

    resumeFromNative() {
      if (!this.unlocked) return;
      this.setMusicEnabled(this.musicEnabled);
      this._syncAmbience();
    }

    getActiveWorldLoop() {
      return this.worldLoops[this.activePageNum] || null;
    }

    getDiagnostics() {
      const ms = (typeof navigator !== "undefined" && navigator.mediaSession && navigator.mediaSession.metadata)
        ? navigator.mediaSession.metadata
        : null;
      const audibleDecks = [];
      const allWorldDecks = {};
      Object.keys(this.worldLoops).forEach((k) => {
        const info = this.worldLoops[k].getInfo();
        allWorldDecks[k] = info;
        if (info.isAudible) {
          audibleDecks.push({ page: Number(k), src: info.src, label: info.label });
        }
      });
      const activeLoop = this.getActiveWorldLoop();
      return {
        unlocked: this.unlocked,
        musicEnabled: this.musicEnabled,
        ambienceEnabled: this.ambienceEnabled,
        alphaWavesEnabled: this.alphaWavesEnabled,
        activePageNum: this.activePageNum,
        pageNatureAwakened: this.pageNatureAwakened,
        v28aSrc: this.v28aEl ? this.v28aEl.getAttribute("src") : null,
        v28aPaused: this.v28aEl ? this.v28aEl.paused : true,
        v28aMuted: this.v28aEl ? this.v28aEl.muted : true,
        v28aCurrentTime: this.v28aEl ? Number((this.v28aEl.currentTime || 0).toFixed(3)) : 0,
        activeWorldAmbience: activeLoop ? activeLoop.getInfo() : null,
        audibleWorldDecks: audibleDecks,
        allWorldDecks: allWorldDecks,
        alphaWaves: this.alphaWavesLoop.getInfo(),
        touchFoleyPlays: this.touchFoleyPlays, // Strictly 0 (silent taps!)
        pageTurnPlays: this.pageTurnPlays,
        pageTurnUrl: PAGE_TURN_URL,
        mediaSession: ms ? {
          title: ms.title,
          artist: ms.artist,
          album: ms.album,
          artworkSrc: (ms.artwork && ms.artwork[0]) ? ms.artwork[0].src : null,
        } : null,
      };
    }
  }

  global.MagicBookV10Audio = MagicBookV10Audio;
})(window);
