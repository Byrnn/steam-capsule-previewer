// Steam Capsule Previewer & 2026 Resizer (100% Client-Side, Zero Upload)
(function () {
  const CAPSULES = [
    {
      id: "header",
      name: "Header Capsule",
      width: 920,
      height: 430,
      filename: "steam_header_capsule_920x430.png",
      note: "Top of store page, recommendations, and Big Picture."
    },
    {
      id: "small",
      name: "Small Capsule",
      width: 462,
      height: 174,
      filename: "steam_small_capsule_462x174.png",
      note: "Search results, wishlists, top sellers (scaled down to 184x69 & 120x45)."
    },
    {
      id: "main",
      name: "Main Capsule",
      width: 1232,
      height: 706,
      filename: "steam_main_capsule_1232x706.png",
      note: "Front-page featured carousel and major Steam sales."
    },
    {
      id: "vertical",
      name: "Vertical Capsule",
      width: 748,
      height: 896,
      filename: "steam_vertical_capsule_748x896.png",
      note: "Seasonal sale pages and portrait promotional grids."
    },
    {
      id: "library-capsule",
      name: "Library Capsule",
      width: 600,
      height: 900,
      filename: "steam_library_capsule_600x900.png",
      note: "2:3 vertical cover in player Steam libraries."
    },
    {
      id: "library-hero",
      name: "Library Hero",
      width: 3840,
      height: 1240,
      filename: "steam_library_hero_3840x1240.png",
      note: "Wide background banner at the top of a player's Library page."
    }
  ];

  // Configure your direct checkout URL here (Ko-fi / Creem / Gumroad / PayPal.me)
  // Leave empty to use direct email order intake.
  const CHECKOUT_URL = "";
  const ORDER_EMAIL = "2651172908lyf@gmail.com";

  const state = {
    bgImg: null,
    logoImg: null,
    focalX: 50,
    focalY: 50,
    zoom: 100,
    logoScale: 52,
    logoX: 50,
    logoY: 50,
    gameTitle: "STARFORGE DRIFTER",
    gameTags: "Roguelike, Action RPG, Indie, Singleplayer",
    gamePrice: "$14.99",
    gameDiscount: "-20%",
    showSafeZones: false
  };

  function el(id) {
    return document.getElementById(id);
  }

  // Generate high-contrast sample indie game artwork so users can test in 1 click
  function createDemoArtwork() {
    const c = document.createElement("canvas");
    c.width = 1920;
    c.height = 1080;
    const ctx = c.getContext("2d");

    const grad = ctx.createLinearGradient(0, 0, 1920, 1080);
    grad.addColorStop(0, "#0b132b");
    grad.addColorStop(0.5, "#1c2541");
    grad.addColorStop(1, "#3a1c5c");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1920, 1080);

    // Glowing planet
    const rad = ctx.createRadialGradient(1320, 420, 40, 1320, 420, 390);
    rad.addColorStop(0, "#ffd166");
    rad.addColorStop(0.35, "#ef476f");
    rad.addColorStop(0.75, "rgba(114, 9, 183, 0.25)");
    rad.addColorStop(1, "rgba(11, 19, 43, 0)");
    ctx.fillStyle = rad;
    ctx.beginPath();
    ctx.arc(1320, 420, 390, 0, Math.PI * 2);
    ctx.fill();

    // Crisp stars
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 160; i++) {
      const sx = (i * 197) % 1920;
      const sy = (i * 353) % 1080;
      const sr = (i % 3) + 1;
      ctx.fillRect(sx, sy, sr, sr);
    }

    // Horizon ridge
    ctx.fillStyle = "#090f1f";
    ctx.beginPath();
    ctx.moveTo(0, 860);
    ctx.lineTo(360, 740);
    ctx.lineTo(780, 830);
    ctx.lineTo(1220, 690);
    ctx.lineTo(1640, 790);
    ctx.lineTo(1920, 720);
    ctx.lineTo(1920, 1080);
    ctx.lineTo(0, 1080);
    ctx.closePath();
    ctx.fill();

    // Bold title baked into demo key art
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0,0,0,0.9)";
    ctx.shadowBlur = 24;
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 132px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("STARFORGE", 840, 450);
    ctx.fillStyle = "#66c0f4";
    ctx.font = "800 84px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("DRIFTER", 840, 575);
    ctx.restore();

    const img = new Image();
    img.onload = function () {
      state.bgImg = img;
      renderAll();
    };
    img.src = c.toDataURL("image/png");
  }

  // Draw neighbor mockup thumbnails for Steam Search Feed realism
  function drawNeighborThumb(canvasId, c1, c2, title, sub) {
    const c = el(canvasId);
    if (!c) return;
    c.width = 368;
    c.height = 138;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 368, 138);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 368, 138);
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(0, 0, 368, 138);
    ctx.fillStyle = "#fff";
    ctx.font = "800 32px 'Segoe UI', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(title, 184, 72);
    ctx.fillStyle = "#ffd166";
    ctx.font = "700 16px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(sub, 184, 102);
  }

  function drawCapsuleToCanvas(canvas, targetW, targetH, showSafe) {
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#0e1621";
    ctx.fillRect(0, 0, targetW, targetH);

    if (state.bgImg) {
      const img = state.bgImg;
      const baseScale = Math.max(targetW / img.width, targetH / img.height);
      const scale = baseScale * (state.zoom / 100);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const overflowX = drawW - targetW;
      const overflowY = drawH - targetH;
      const dx = -overflowX * (state.focalX / 100);
      const dy = -overflowY * (state.focalY / 100);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, dx, dy, drawW, drawH);
    }

    if (state.logoImg) {
      const logo = state.logoImg;
      const maxLogoW = targetW * (state.logoScale / 100);
      const maxLogoH = targetH * 0.75;
      const lScale = Math.min(maxLogoW / logo.width, maxLogoH / logo.height);
      const lw = logo.width * lScale;
      const lh = logo.height * lScale;
      const lx = (targetW - lw) * (state.logoX / 100);
      const ly = (targetH - lh) * (state.logoY / 100);
      ctx.drawImage(logo, lx, ly, lw, lh);
    }

    if (showSafe) {
      ctx.save();
      ctx.strokeStyle = "rgba(164, 208, 7, 0.85)";
      ctx.lineWidth = Math.max(2, Math.round(targetW / 240));
      ctx.setLineDash([10, 6]);
      const padX = targetW * 0.08;
      const padY = targetH * 0.1;
      ctx.strokeRect(padX, padY, targetW - padX * 2, targetH - padY * 2);
      ctx.restore();
    }
  }

  function analyzeReadability(smallCanvas) {
    const ctx = smallCanvas.getContext("2d");
    const { data, width, height } = ctx.getImageData(0, 0, smallCanvas.width, smallCanvas.height);
    let sumLum = 0;
    let sumSq = 0;
    const n = width * height;
    for (let i = 0; i < data.length; i += 4) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      sumLum += lum;
      sumSq += lum * lum;
    }
    const mean = sumLum / n;
    const std = Math.sqrt(Math.max(0, sumSq / n - mean * mean));

    const srcEl = el("diag-source");
    const conEl = el("diag-contrast");
    const darkEl = el("diag-darkness");

    if (state.bgImg) {
      const w = state.bgImg.width;
      const h = state.bgImg.height;
      srcEl.textContent = `${w}×${h} px` + (w >= 1920 ? " (High-Res OK)" : " (Upscaling Risk)");
      srcEl.className = w >= 1920 ? "status-ok" : w >= 1232 ? "status-warn" : "status-bad";
    }

    if (std >= 52) {
      conEl.textContent = `Strong (${Math.round(std)})`;
      conEl.className = "status-ok";
    } else if (std >= 34) {
      conEl.textContent = `Medium (${Math.round(std)})`;
      conEl.className = "status-warn";
    } else {
      conEl.textContent = `Low / Muddy (${Math.round(std)})`;
      conEl.className = "status-bad";
    }

    if (mean < 45) {
      darkEl.textContent = "Too Dark on #1b2838";
      darkEl.className = "status-warn";
    } else if (mean > 215) {
      darkEl.textContent = "Very Bright (Check Logo)";
      darkEl.className = "status-warn";
    } else {
      darkEl.textContent = "Balanced for Steam UI";
      darkEl.className = "status-ok";
    }
  }

  function renderAll() {
    // Feed previews
    const feedCanvas = el("feed-your-canvas");
    if (feedCanvas) {
      drawCapsuleToCanvas(feedCanvas, 462, 174, false);
      analyzeReadability(feedCanvas);
    }
    const micro184 = el("micro-184");
    if (micro184) drawCapsuleToCanvas(micro184, 184, 69, false);
    const micro120 = el("micro-120");
    if (micro120) drawCapsuleToCanvas(micro120, 120, 45, false);

    // Update feed text
    if (el("feed-your-title")) el("feed-your-title").textContent = state.gameTitle || "Untitled Indie Game";
    if (el("feed-your-tags")) el("feed-your-tags").textContent = state.gameTags || "Indie, Action";
    if (el("feed-your-price")) el("feed-your-price").textContent = state.gamePrice || "$14.99";
    if (el("feed-your-discount")) {
      const d = (state.gameDiscount || "").trim();
      el("feed-your-discount").textContent = d;
      el("feed-your-discount").style.display = d ? "inline-block" : "none";
    }

    // All 6 capsule cards
    CAPSULES.forEach((cap) => {
      const c = el("preview-" + cap.id);
      if (c) {
        // Preview canvas scaled nicely for fast rendering; export draws full native resolution
        const previewScale = Math.min(1, 520 / cap.width);
        const pw = Math.round(cap.width * previewScale);
        const ph = Math.round(cap.height * previewScale);
        drawCapsuleToCanvas(c, pw, ph, state.showSafeZones);
      }
    });
  }

  function exportSingleCapsule(cap) {
    const out = document.createElement("canvas");
    drawCapsuleToCanvas(out, cap.width, cap.height, false);
    out.toBlob(function (blob) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = cap.filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    }, "image/png");
  }

  // Minimal zero-dependency ZIP builder (STORE mode, CRC32 compliant)
  const crcTable = (function () {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[n] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      c = crcTable[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  function buildZip(files) {
    const encoder = new TextEncoder();
    const localChunks = [];
    const centralChunks = [];
    let offset = 0;

    files.forEach((file) => {
      const nameBytes = encoder.encode(file.name);
      const data = file.bytes;
      const crc = crc32(data);

      const local = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0, true);
      lv.setUint16(8, 0, true); // STORE
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      local.set(nameBytes, 30);

      localChunks.push(local, data);

      const central = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(central.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      central.set(nameBytes, 46);

      centralChunks.push(central);
      offset += local.length + data.length;
    });

    let centralSize = 0;
    centralChunks.forEach((c) => (centralSize += c.length));

    const end = new Uint8Array(22);
    const ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob([...localChunks, ...centralChunks, end], { type: "application/zip" });
  }

  async function exportAllZip() {
    const btn = el("btn-download-zip");
    const prevText = btn.textContent;
    btn.textContent = "Generating 6 Full-Res PNGs...";
    btn.disabled = true;

    try {
      const files = [];
      for (const cap of CAPSULES) {
        const out = document.createElement("canvas");
        drawCapsuleToCanvas(out, cap.width, cap.height, false);
        const blob = await new Promise((resolve) => out.toBlob(resolve, "image/png"));
        const buf = await blob.arrayBuffer();
        files.push({ name: cap.filename, bytes: new Uint8Array(buf) });
      }
      const zipBlob = buildZip(files);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(zipBlob);
      const slug = (state.gameTitle || "steam-capsules").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "steam-capsules";
      a.download = `${slug}-steam-capsules-2026.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } finally {
      btn.textContent = prevText;
      btn.disabled = false;
    }
  }

  function handleFileInput(file, targetKey) {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = function (ev) {
      const img = new Image();
      img.onload = function () {
        state[targetKey] = img;
        renderAll();
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function initCapsuleTool() {
    const grid = el("capsules-grid");
    if (!grid) return;

    // Build capsule cards
    grid.innerHTML = "";
    CAPSULES.forEach((cap) => {
      const card = document.createElement("div");
      card.className = "capsule-card";
      card.innerHTML = `
        <div class="capsule-head">
          <strong>${cap.name}</strong>
          <span class="capsule-dim">${cap.width}×${cap.height}</span>
        </div>
        <div class="capsule-preview-box">
          <canvas id="preview-${cap.id}"></canvas>
        </div>
        <p class="capsule-note">${cap.note}</p>
        <button type="button" class="btn-secondary" data-export="${cap.id}">Download ${cap.width}×${cap.height} PNG</button>
      `;
      grid.appendChild(card);
    });

    grid.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-export]");
      if (!btn) return;
      const cap = CAPSULES.find((c) => c.id === btn.dataset.export);
      if (cap) exportSingleCapsule(cap);
    });

    // Dropzone & uploads
    const dz = el("bg-dropzone");
    const bgInput = el("bg-file");
    dz.addEventListener("click", () => bgInput.click());
    dz.addEventListener("dragover", (e) => { e.preventDefault(); dz.classList.add("dragover"); });
    dz.addEventListener("dragleave", () => dz.classList.remove("dragover"));
    dz.addEventListener("drop", (e) => {
      e.preventDefault();
      dz.classList.remove("dragover");
      if (e.dataTransfer.files[0]) handleFileInput(e.dataTransfer.files[0], "bgImg");
    });
    bgInput.addEventListener("change", (e) => {
      if (e.target.files[0]) handleFileInput(e.target.files[0], "bgImg");
    });

    const logoInput = el("logo-file");
    el("btn-upload-logo").addEventListener("click", () => logoInput.click());
    logoInput.addEventListener("change", (e) => {
      if (e.target.files[0]) {
        handleFileInput(e.target.files[0], "logoImg");
        el("logo-controls").style.display = "block";
      }
    });
    el("btn-clear-logo").addEventListener("click", () => {
      state.logoImg = null;
      logoInput.value = "";
      el("logo-controls").style.display = "none";
      renderAll();
    });

    el("btn-demo").addEventListener("click", createDemoArtwork);
    el("btn-download-zip").addEventListener("click", exportAllZip);

    // Sliders & inputs
    const bindRange = (id, key, labelId, suffix) => {
      const input = el(id);
      if (!input) return;
      input.addEventListener("input", () => {
        state[key] = Number(input.value);
        if (labelId && el(labelId)) el(labelId).textContent = input.value + suffix;
        renderAll();
      });
    };

    bindRange("focal-x", "focalX", "val-focal-x", "%");
    bindRange("focal-y", "focalY", "val-focal-y", "%");
    bindRange("zoom-level", "zoom", "val-zoom", "%");
    bindRange("logo-scale", "logoScale", "val-logo-scale", "%");
    bindRange("logo-x", "logoX", "val-logo-x", "%");
    bindRange("logo-y", "logoY", "val-logo-y", "%");

    const bindText = (id, key) => {
      const input = el(id);
      if (!input) return;
      input.addEventListener("input", () => {
        state[key] = input.value;
        renderAll();
      });
    };

    bindText("game-title", "gameTitle");
    bindText("game-tags", "gameTags");
    bindText("game-price", "gamePrice");
    bindText("game-discount", "gameDiscount");

    const safeCheck = el("toggle-safe");
    if (safeCheck) {
      safeCheck.addEventListener("change", () => {
        state.showSafeZones = safeCheck.checked;
        renderAll();
      });
    }

    // Wire Zero-Friction Order Intake (Gmail Web + 1-Click Copy + mailto fallback)
    function buildOrderPayload() {
      const steam = (el("ord-steam") && el("ord-steam").value.trim()) || state.gameTitle || "(paste Steam URL)";
      const art = (el("ord-art") && el("ord-art").value.trim()) || "(will share after confirmation)";
      const contact = (el("ord-contact") && el("ord-contact").value.trim()) || "(reply to this email)";
      const subject = `Steam Capsule Polish + 10-Point CTR Audit ($19 Early Bird) - ${steam}`;
      const body =
        `Hi! I'd like to book the 24h Steam Capsule Polish + 10-Point CTR Audit ($19 Early Bird).\n\n` +
        `1. Steam URL / Game Title: ${steam}\n` +
        `2. Raw Art / Logo Link: ${art}\n` +
        `3. Best Contact (Email/Discord): ${contact}\n\n` +
        `Please confirm if my raw art works before sending payment details.`;
      return { subject, body };
    }

    function syncOrderLinks() {
      const { subject, body } = buildOrderPayload();
      const mailBtn = el("btn-order-audit");
      const gmailBtn = el("btn-order-gmail");
      if (CHECKOUT_URL && gmailBtn) {
        gmailBtn.href = CHECKOUT_URL;
        gmailBtn.textContent = "Book & Pay Instantly ($19 Early Bird)";
      } else if (gmailBtn) {
        gmailBtn.href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(ORDER_EMAIL)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      }
      if (mailBtn) {
        mailBtn.href = `mailto:${ORDER_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      }
    }

    ["ord-steam", "ord-art", "ord-contact"].forEach((id) => {
      const inp = el(id);
      if (inp) inp.addEventListener("input", syncOrderLinks);
    });

    const copyOrderBtn = el("btn-copy-order");
    if (copyOrderBtn) {
      copyOrderBtn.addEventListener("click", async () => {
        const { subject, body } = buildOrderPayload();
        const fullText = `To: ${ORDER_EMAIL}\nSubject: ${subject}\n\n${body}`;
        const statusEl = el("order-copy-status");
        try {
          await navigator.clipboard.writeText(fullText);
          if (statusEl) statusEl.textContent = `Copied! Paste into any email app and send to ${ORDER_EMAIL}.`;
        } catch (err) {
          if (statusEl) statusEl.textContent = `Email directly: ${ORDER_EMAIL}`;
        }
      });
    }

    syncOrderLinks();

    // Neighbor thumbnails in realistic Steam feed
    drawNeighborThumb("neighbor-1", "#1d4e89", "#0f2027", "HOLLOW RIFT", "ACTION ROGUELIKE");
    drawNeighborThumb("neighbor-2", "#4a1942", "#1a1423", "DUNGEON CRAFT", "CO-OP SURVIVAL");

    // Load demo art immediately so first screen is alive on page load
    createDemoArtwork();
  }

  document.addEventListener("DOMContentLoaded", initCapsuleTool);
})();
