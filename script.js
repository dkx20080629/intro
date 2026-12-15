document.addEventListener("DOMContentLoaded", () => {
  // 0. 深色 / 淺色模式切換（記住使用者偏好）
  const themeToggleBtn = document.getElementById("theme-toggle");
  const rootEl = document.documentElement;

  const applyTheme = (theme) => {
    const isDark = theme === "dark";
    rootEl.setAttribute("data-theme", isDark ? "dark" : "light");
    if (themeToggleBtn) {
      themeToggleBtn.textContent = isDark ? "☀️ 淺色" : "🌙 深色";
      themeToggleBtn.setAttribute("aria-pressed", String(isDark));
      themeToggleBtn.setAttribute("aria-label", isDark ? "切換淺色模式" : "切換深色模式");
    }
  };

  const savedTheme = localStorage.getItem("theme");
  applyTheme(savedTheme || "dark");

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
      const nextTheme = rootEl.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(nextTheme);
      localStorage.setItem("theme", nextTheme);
    });
  }

  // 1. 回到頂端按鈕
  const backToTopBtn = document.getElementById("back-to-top");

  if (backToTopBtn) {
    const toggleBackToTop = () => {
      if (window.scrollY > 300) {
        backToTopBtn.classList.add("show");
      } else {
        backToTopBtn.classList.remove("show");
      }
    };

    window.addEventListener("scroll", toggleBackToTop, { passive: true });
    toggleBackToTop();

    backToTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // 2. 導覽列目前區塊高亮（Scroll Spy）
  const sections = document.querySelectorAll("main section[id]");
  const navLinks = document.querySelectorAll(".nav-links a");

  const updateActiveNav = () => {
    let currentId = "";
    const scrollPos = window.scrollY + 120;

    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4 && sections.length > 0) {
      currentId = sections[sections.length - 1].id;
    } else {
      sections.forEach((section) => {
        if (scrollPos >= section.offsetTop) {
          currentId = section.id;
        }
      });
    }

    navLinks.forEach((link) => {
      const targetId = link.getAttribute("href")?.slice(1);
      link.classList.toggle("active", targetId === currentId);
    });
  };

  window.addEventListener("scroll", updateActiveNav, { passive: true });
  updateActiveNav();

  // 3. 區塊卡片捲動進場動畫
  const revealTargets = document.querySelectorAll(".timeline-item, .project-card, .piano-card");

  if ("IntersectionObserver" in window && revealTargets.length > 0) {
    revealTargets.forEach((el) => el.classList.add("reveal"));

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    revealTargets.forEach((el) => observer.observe(el));
  }

  // 4. 鋼琴曲目卷軸播放器（點擊曲目播放 + 動態琴弦進度條）
  const reelItems = document.querySelectorAll(".reel-item[data-audio]");

  if (reelItems.length > 0) {
    const audio = new Audio();
    const npBar = document.getElementById("now-playing-bar");
    const npToggle = document.getElementById("np-toggle");
    const npTitle = document.getElementById("np-title");
    const npTime = document.getElementById("np-time");
    const stringCanvas = document.getElementById("np-string");
    const ctx = stringCanvas ? stringCanvas.getContext("2d") : null;

    let activeItem = null;
    let stringPhase = 0;
    let stringAmp = 0;
    let lastFrameTs = performance.now();

    const formatTime = (sec) => {
      if (!Number.isFinite(sec) || sec < 0) return "--:--";
      const mins = Math.floor(sec / 60);
      const secs = Math.floor(sec % 60);
      return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    };

    const clearItemState = (item) => {
      item.classList.remove("is-active", "is-playing");
    };

    const getProgressRatio = () => {
      if (!Number.isFinite(audio.duration) || audio.duration <= 0) return 0;
      return Math.max(0, Math.min(1, audio.currentTime / audio.duration));
    };

    const syncTimeText = () => {
      if (!activeItem || !npTime) return;
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      npTime.textContent = `${formatTime(audio.currentTime)} / ${formatTime(dur)}`;
    };

    const drawVibratingString = (ts) => {
      const dt = Math.min(0.05, (ts - lastFrameTs) / 1000);
      lastFrameTs = ts;

      if (ctx && stringCanvas && npBar && !npBar.hidden) {
        const dpr = window.devicePixelRatio || 1;
        const w = stringCanvas.clientWidth;
        const h = stringCanvas.clientHeight;
        if (w > 0 && h > 0) {
          if (stringCanvas.width !== Math.round(w * dpr) || stringCanvas.height !== Math.round(h * dpr)) {
            stringCanvas.width = Math.round(w * dpr);
            stringCanvas.height = Math.round(h * dpr);
          }

          const playing = Boolean(activeItem && !audio.paused && !audio.ended);
          const targetAmp = playing ? 4.4 : 0;
          stringAmp += (targetAmp - stringAmp) * Math.min(1, dt * 8);
          if (playing) {
            stringPhase += dt * 7.5;
          }

          const isDark = document.documentElement.getAttribute("data-theme") !== "light";
          const playedColor = isDark ? "#eceef2" : "#0f172a";
          const unplayedColor = isDark ? "#232632" : "#cbd5e1";
          const glowColor = isDark ? "rgba(236, 238, 242, 0.55)" : "rgba(79, 70, 229, 0.35)";

          const ratio = getProgressRatio();
          const midY = h / 2;
          const splitX = w * ratio;

          ctx.save();
          ctx.scale(dpr, dpr);
          ctx.clearRect(0, 0, w, h);

          // 未播放段：靜止細弦
          ctx.beginPath();
          ctx.moveTo(splitX, midY);
          ctx.lineTo(w, midY);
          ctx.strokeStyle = unplayedColor;
          ctx.lineWidth = 1.4;
          ctx.stroke();

          // 已播放段：優雅共振弦線
          ctx.beginPath();
          for (let x = 0; x <= splitX; x += 2) {
            const env = splitX > 8 ? Math.sin((x / splitX) * Math.PI) : 0;
            const y = midY + Math.sin(x * 0.085 - stringPhase) * stringAmp * env;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = playedColor;
          ctx.lineWidth = 1.8;
          ctx.shadowColor = glowColor;
          ctx.shadowBlur = stringAmp > 0.2 ? 8 : 0;
          ctx.stroke();

          // 播放頭微光節點
          ctx.beginPath();
          ctx.arc(splitX, midY, 3.6, 0, Math.PI * 2);
          ctx.fillStyle = playedColor;
          ctx.fill();

          ctx.restore();
        }
      }

      requestAnimationFrame(drawVibratingString);
    };

    requestAnimationFrame(drawVibratingString);

    const setPlayingClass = (playing) => {
      document.body.classList.toggle("is-music-playing", playing);
    };

    const selectAndPlay = (item) => {
      const src = item.getAttribute("data-audio");
      const title = item.getAttribute("data-title") || "";

      if (activeItem === item) {
        if (audio.paused) {
          audio.play();
          item.classList.add("is-playing");
          setPlayingClass(true);
          if (npToggle) npToggle.textContent = "⏸";
        } else {
          audio.pause();
          item.classList.remove("is-playing");
          setPlayingClass(false);
          if (npToggle) npToggle.textContent = "▶";
        }
        return;
      }

      if (activeItem) {
        clearItemState(activeItem);
      }

      activeItem = item;
      audio.src = src;
      item.classList.add("is-active", "is-playing");
      setPlayingClass(true);
      if (npBar) npBar.hidden = false;
      if (npTitle) npTitle.textContent = title;
      if (npToggle) npToggle.textContent = "⏸";
      if (npTime) npTime.textContent = "00:00 / --:--";

      audio.play().catch(() => {
        item.classList.remove("is-playing");
        setPlayingClass(false);
        if (npToggle) npToggle.textContent = "▶";
      });
    };

    reelItems.forEach((item) => {
      item.addEventListener("click", () => selectAndPlay(item));
      item.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectAndPlay(item);
        }
      });
    });

    if (npToggle) {
      npToggle.addEventListener("click", () => {
        if (!activeItem) return;
        selectAndPlay(activeItem);
      });
    }

    if (stringCanvas) {
      let dragging = false;
      const seekFromPointer = (e) => {
        if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
        const rect = stringCanvas.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        audio.currentTime = ratio * audio.duration;
        syncTimeText();
      };

      stringCanvas.addEventListener("pointerdown", (e) => {
        dragging = true;
        stringCanvas.setPointerCapture(e.pointerId);
        seekFromPointer(e);
      });

      stringCanvas.addEventListener("pointermove", (e) => {
        if (dragging) seekFromPointer(e);
      });

      stringCanvas.addEventListener("pointerup", () => {
        dragging = false;
      });
    }

    audio.addEventListener("timeupdate", syncTimeText);
    audio.addEventListener("loadedmetadata", syncTimeText);
    audio.addEventListener("ended", () => {
      if (activeItem) {
        activeItem.classList.remove("is-playing");
        setPlayingClass(false);
        if (npToggle) npToggle.textContent = "▶";
      }
    });
  }

  // 5. 互動式飄落音樂記號背景（從上往下飄落 + 滑鼠引力吸引）
  const musicCanvas = document.getElementById("music-canvas");

  if (musicCanvas) {
    const mCtx = musicCanvas.getContext("2d");
    const pointer = { x: -9999, y: -9999, active: false };

    const symbolTypes = [
      { kind: "text", label: "f", italic: true, weight: "700" },
      { kind: "text", label: "p", italic: true, weight: "700" },
      { kind: "text", label: "mf", italic: true, weight: "700" },
      { kind: "text", label: "pp", italic: true, weight: "700" },
      { kind: "text", label: "♯", italic: false, weight: "400" },
      { kind: "text", label: "♭", italic: false, weight: "400" },
      { kind: "text", label: "♮", italic: false, weight: "400" },
      { kind: "text", label: "♪", italic: false, weight: "400" },
      { kind: "text", label: "♫", italic: false, weight: "400" },
      { kind: "clef" },
      { kind: "coda" },
      { kind: "rest" },
      { kind: "cresc" },
      { kind: "dim" },
      { kind: "fermata" }
    ];

    let viewW = window.innerWidth;
    let viewH = window.innerHeight;

    const resizeMusicCanvas = () => {
      const dpr = window.devicePixelRatio || 1;
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      musicCanvas.width = Math.round(viewW * dpr);
      musicCanvas.height = Math.round(viewH * dpr);
      mCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeMusicCanvas();
    window.addEventListener("resize", resizeMusicCanvas);

    window.addEventListener("pointermove", (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    }, { passive: true });

    window.addEventListener("pointerleave", () => {
      pointer.active = false;
    });

    window.addEventListener("blur", () => {
      pointer.active = false;
    });

    const createParticle = (randomY) => {
      const spec = symbolTypes[Math.floor(Math.random() * symbolTypes.length)];
      const size = 15 + Math.random() * 14;
      return {
        spec,
        x: Math.random() * viewW,
        y: randomY ? Math.random() * viewH : -36 - Math.random() * 90,
        vx: (Math.random() - 0.5) * 6,
        vy: 8 + Math.random() * 10,
        baseVy: 8 + Math.random() * 10,
        size,
        angle: (Math.random() - 0.5) * 0.35,
        spin: (Math.random() - 0.5) * 0.12,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 4 + Math.random() * 6,
        baseAlpha: 0.035 + Math.random() * 0.04,
        glow: 0
      };
    };

    const particleCount = Math.min(24, Math.max(14, Math.floor(viewW / 64)));
    const particles = Array.from({ length: particleCount }, () => createParticle(true));

    const drawSymbol = (p, color, alpha) => {
      mCtx.save();
      mCtx.translate(p.x, p.y);
      mCtx.rotate(p.angle);
      mCtx.globalAlpha = alpha;
      mCtx.strokeStyle = color;
      mCtx.fillStyle = color;
      mCtx.lineCap = "round";
      mCtx.lineJoin = "round";

      if (p.glow > 0.05) {
        mCtx.shadowColor = color;
        mCtx.shadowBlur = 6 * p.glow;
      }

      const s = p.size;

      if (p.spec.kind === "text") {
        const style = p.spec.italic ? "italic " : "";
        mCtx.font = `${style}${p.spec.weight} ${Math.round(s)}px Georgia, "Times New Roman", serif`;
        mCtx.textAlign = "center";
        mCtx.textBaseline = "middle";
        mCtx.fillText(p.spec.label, 0, 0);
      } else if (p.spec.kind === "clef") {
        const k = s / 42;
        mCtx.scale(k, k);
        mCtx.lineWidth = 2.1;
        mCtx.beginPath();
        mCtx.moveTo(4, 28);
        mCtx.bezierCurveTo(-6, 33, -13, 25, -10, 19);
        mCtx.bezierCurveTo(-8, 15, -2, 16, -2, 20);
        mCtx.moveTo(4, 28);
        mCtx.lineTo(-2, -26);
        mCtx.bezierCurveTo(-3, -34, 5, -35, 7, -28);
        mCtx.bezierCurveTo(9, -20, 2, -12, -8, -4);
        mCtx.bezierCurveTo(-17, 4, -17, 17, -6, 21);
        mCtx.bezierCurveTo(6, 25, 15, 16, 12, 6);
        mCtx.bezierCurveTo(10, -2, -2, -3, -5, 4);
        mCtx.bezierCurveTo(-7, 9, -3, 13, 2, 13);
        mCtx.stroke();
      } else if (p.spec.kind === "coda") {
        const r = s * 0.42;
        mCtx.lineWidth = 1.8;
        mCtx.beginPath();
        mCtx.ellipse(0, 0, r * 0.72, r, 0, 0, Math.PI * 2);
        mCtx.moveTo(0, -r * 1.38);
        mCtx.lineTo(0, r * 1.38);
        mCtx.moveTo(-r * 1.15, 0);
        mCtx.lineTo(r * 1.15, 0);
        mCtx.stroke();
      } else if (p.spec.kind === "rest") {
        const k = s / 36;
        mCtx.scale(k, k);
        mCtx.lineWidth = 2.6;
        mCtx.beginPath();
        mCtx.moveTo(-4, -18);
        mCtx.lineTo(5, -7);
        mCtx.lineTo(-5, 3);
        mCtx.lineTo(5, 13);
        mCtx.bezierCurveTo(-4, 12, -7, 18, -2, 24);
        mCtx.stroke();
      } else if (p.spec.kind === "cresc") {
        const w = s * 1.35;
        const h = s * 0.24;
        mCtx.lineWidth = 1.7;
        mCtx.beginPath();
        mCtx.moveTo(w / 2, -h);
        mCtx.lineTo(-w / 2, 0);
        mCtx.lineTo(w / 2, h);
        mCtx.stroke();
      } else if (p.spec.kind === "dim") {
        const w = s * 1.35;
        const h = s * 0.24;
        mCtx.lineWidth = 1.7;
        mCtx.beginPath();
        mCtx.moveTo(-w / 2, -h);
        mCtx.lineTo(w / 2, 0);
        mCtx.lineTo(-w / 2, h);
        mCtx.stroke();
      } else if (p.spec.kind === "fermata") {
        const r = s * 0.55;
        mCtx.lineWidth = 1.9;
        mCtx.beginPath();
        mCtx.arc(0, r * 0.28, r, Math.PI * 1.08, Math.PI * 1.92);
        mCtx.stroke();
        mCtx.beginPath();
        mCtx.arc(0, r * 0.14, Math.max(2, s * 0.09), 0, Math.PI * 2);
        mCtx.fill();
      }

      mCtx.restore();
    };

    let lastMusicTs = performance.now();

    const animateMusicBg = (ts) => {
      const dt = Math.min(0.05, (ts - lastMusicTs) / 1000);
      lastMusicTs = ts;

      mCtx.clearRect(0, 0, viewW, viewH);

      const isDark = document.documentElement.getAttribute("data-theme") !== "light";
      const playingBoost = document.body.classList.contains("is-music-playing") ? 1.18 : 1;
      const color = isDark ? "#cfd5e3" : "#475569";
      const attractRadius = 190;

      for (const p of particles) {
        p.swayPhase += dt * 0.7;
        const targetVx = Math.sin(p.swayPhase) * p.swayAmp;
        const targetVy = p.baseVy * playingBoost;

        // 自然回復至溫和飄落速度
        p.vx += (targetVx - p.vx) * Math.min(1, dt * 1.8);
        p.vy += (targetVy - p.vy) * Math.min(1, dt * 1.8);

        let targetGlow = 0;

        if (pointer.active) {
          const dx = pointer.x - p.x;
          const dy = pointer.y - p.y;
          const dist = Math.hypot(dx, dy);

          if (dist < attractRadius && dist > 1) {
            const strength = 1 - dist / attractRadius;
            targetGlow = strength;
            const nx = dx / dist;
            const ny = dy / dist;

            // 外圍溫和吸引向滑鼠，太靠近時轉為優雅環繞避免擠成一點
            if (dist > 40) {
              const pull = 150 * strength * strength;
              p.vx += nx * pull * dt;
              p.vy += ny * pull * dt;
              p.vx += -ny * 28 * strength * dt;
              p.vy += nx * 28 * strength * dt;
            } else {
              const cushion = (40 - dist) * 5;
              p.vx -= nx * cushion * dt;
              p.vy -= ny * cushion * dt;
            }
          }
        }

        // 限制最大速度保持絲滑不亂飛
        const speed = Math.hypot(p.vx, p.vy);
        if (speed > 140) {
          p.vx = (p.vx / speed) * 140;
          p.vy = (p.vy / speed) * 140;
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.angle += p.spin * dt;
        p.glow += (targetGlow - p.glow) * Math.min(1, dt * 5);

        // 掉出底部或左右太遠時從上方重新生成
        if (p.y > viewH + 50) {
          Object.assign(p, createParticle(false));
        } else if (p.x < -60) {
          p.x = viewW + 50;
        } else if (p.x > viewW + 60) {
          p.x = -50;
        }

        // 中央曲目卷軸區域自動再淡一點，不干擾閱讀文字
        const centerDist = Math.abs(p.x - viewW / 2);
        const centerDim = centerDist < 340 ? 0.55 : 1;
        const alpha = Math.min(0.26, (p.baseAlpha * playingBoost + p.glow * 0.16) * centerDim);
        drawSymbol(p, color, alpha);
      }

      requestAnimationFrame(animateMusicBg);
    };

    requestAnimationFrame(animateMusicBg);
  }
});
