/* New D'Katu Guest House */
(() => {
  "use strict";

  const mapsUrl = "https://www.google.com/maps/place/d\'Katu+Guest+House/@-7.3078579,110.4872733,17z";

  /* ================= Helpers ================= */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  async function readContent(name) {
    const response = await fetch(`content/${name}.json`, { cache: "no-cache" });
    if (!response.ok) throw new Error(`Gagal memuat konten ${name}.`);
    return response.json();
  }

  function galleryPhoto(path, caption) {
    const match = typeof path === "string" && path.match(/^\/img\/galeri\/(.+\.(?:jpe?g|png|webp|avif))$/i);
    if (!match) return null;
    let parts;
    try {
      parts = match[1].split("/").map((part) => decodeURIComponent(part));
    } catch {
      return null;
    }
    if (parts.some((part) => !part || part === "." || part === ".." || /[\u0000-\u001f\\/]/.test(part))) return null;
    const filename = parts.map(encodeURIComponent).join("/");
    const full = `img/galeri/${filename}`;
    const legacyName = filename.match(/^([a-z0-9-]+)-l\.webp$/)?.[1];
    return {
      full, caption,
      thumbnail: legacyName ? `img/${legacyName}-s.webp` : full,
      mobile: legacyName === "bedroom-4-twin" ? "img/bedroom-4-twin-mobile-l.webp" : null,
    };
  }

  function galleryThumbnail(photo, alt) {
    const img = document.createElement("img");
    img.alt = alt;
    img.loading = "lazy";
    img.decoding = "async";
    if (photo.thumbnail !== photo.full) {
      img.addEventListener("error", () => { img.src = photo.full; }, { once: true });
    }
    img.src = photo.thumbnail;
    return img;
  }

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ramp = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
  const ease = (t) => t * t * (3 - 2 * t);
  const easeIn = (t) => t * t * t;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const reduced = motion.matches;

  /* ================= Menu ================= */
  const menuBtn = $(".menu-btn");
  if (menuBtn) {
    const nav = $(".nav-pill");
    const toggleMenu = (open) => {
      nav.classList.toggle("open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "Tutup menu" : "Buka menu");
    };
    menuBtn.addEventListener("click", () => toggleMenu(!nav.classList.contains("open")));
    nav.addEventListener("click", () => toggleMenu(false));
    document.addEventListener("click", (e) => {
      if (!nav.contains(e.target) && !menuBtn.contains(e.target)) toggleMenu(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("open")) {
        toggleMenu(false);
        menuBtn.focus();
      }
    });
    matchMedia("(max-width: 760px)").addEventListener("change", () => toggleMenu(false));
  }

  /* ================= Contact links ================= */
  $$("[data-maps]").forEach((a) => (a.href = mapsUrl));
  readContent("contact").then(({ airbnb, email, whatsapp }) => {
    let bookingUrl;
    try {
      bookingUrl = new URL(airbnb);
    } catch {
      // Keep the existing booking links if this field is invalid.
    }
    if (bookingUrl?.protocol === "https:" && !bookingUrl.username && !bookingUrl.password) {
      $$("a[data-airbnb]").forEach((a) => (a.href = bookingUrl.href));
      $("#book-form")?.setAttribute("action", bookingUrl.href);
    }
    if (typeof email === "string" && /^[A-Z0-9._%+-]+@[A-Z0-9-]+(?:\.[A-Z0-9-]+)+$/i.test(email)) {
      $$("[data-email]").forEach((a) => (a.href = `mailto:${encodeURIComponent(email).replace("%40", "@")}`));
      $$("[data-email-address]").forEach((label) => (label.textContent = email));
    }
    const number = typeof whatsapp === "string" && whatsapp.replace(/\D/g, "");
    if (number && /^[1-9]\d{7,14}$/.test(number)) {
      const url = `https://wa.me/${number}`;
      const message = "Halo, saya ingin bertanya tentang New D’Katu Guest House.";
      $$("[data-whatsapp]").forEach((a) => {
        a.href = a.hasAttribute("data-whatsapp-message") ? `${url}?text=${encodeURIComponent(message)}` : url;
      });
    }
  }).catch((error) => console.warn(error));

  /* ================= Lightbox ================= */
  const lb = $("#lightbox");
  const lbImage = lb?.querySelector(".lb-fig img");
  const phoneGallery = matchMedia("(max-width: 760px)");
  const lbPhotoSrc = (photo) => phoneGallery.matches && photo.mobile ? photo.mobile : photo.full;
  let lbList = [], lbIdx = 0;
  function lbShow(i) {
    lbIdx = (i + lbList.length) % lbList.length;
    const photo = lbList[lbIdx];
    lbImage.src = lbPhotoSrc(photo);
    lbImage.alt = photo.caption;
    $(".lb-count", lb).textContent = `${lbIdx + 1} / ${lbList.length}`;
    $$(".lb-thumbs button", lb).forEach((b, k) => b.setAttribute("aria-current", String(k === lbIdx)));
    const cur = $$(".lb-thumbs button", lb)[lbIdx];
    if (cur) {
      const thumbs = cur.parentElement;
      thumbs.scrollLeft += cur.getBoundingClientRect().left - thumbs.getBoundingClientRect().left
        - (thumbs.clientWidth - cur.offsetWidth) / 2;
    }
    if (lbList.length > 1) new Image().src = lbPhotoSrc(lbList[(lbIdx + 1) % lbList.length]);
  }
  function lbOpen(title, list, start = 0) {
    if (!lb || !list.length) return;
    lbList = list;
    $$(".lb-prev, .lb-next", lb).forEach((button) => { button.hidden = list.length === 1; });
    $(".lb-top h3", lb).textContent = title;
    const t = $(".lb-thumbs", lb);
    t.innerHTML = "";
    list.forEach((photo, k) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", `Foto ${k + 1}: ${photo.caption}`);
      b.appendChild(galleryThumbnail(photo, ""));
      b.addEventListener("click", () => lbShow(k));
      t.appendChild(b);
    });
    lb.showModal();
    lbShow(start);
  }
  if (lb) {
    phoneGallery.addEventListener("change", () => {
      if (lb.open && lbList[lbIdx].mobile) lbImage.src = lbPhotoSrc(lbList[lbIdx]);
    });
    $(".lb-close", lb).addEventListener("click", () => lb.close());
    $(".lb-prev", lb).addEventListener("click", () => lbShow(lbIdx - 1));
    $(".lb-next", lb).addEventListener("click", () => lbShow(lbIdx + 1));
    lb.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") lbShow(lbIdx - 1);
      if (e.key === "ArrowRight") lbShow(lbIdx + 1);
    });
    let x0 = null;
    const fig = $(".lb-fig", lb);
    fig.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
    fig.addEventListener("touchend", (e) => {
      if (x0 == null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 45) lbShow(lbIdx + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }

  /* ================= Rooms (home) ================= */
  const roomsEl = $("#rooms-grid");
  if (roomsEl) {
    readContent("rooms").then(({ rooms }) => {
      for (const { title, description, photos: paths } of rooms) {
        const photos = paths.map((path) => galleryPhoto(path, title)).filter(Boolean);
        if (!photos.length) continue;
        const count = `${photos.length} foto`;
        const b = document.createElement("button");
        b.type = "button";
        b.className = "room";
        b.setAttribute("aria-label", `Lihat ${title}, ${count}`);
        b.innerHTML = '<div class="ph"><span class="count"></span></div><h3></h3><p></p>';
        $(".ph", b).prepend(galleryThumbnail(photos[0], title));
        $(".count", b).textContent = count;
        $("h3", b).textContent = title;
        $("p", b).textContent = description;
        b.addEventListener("click", () => lbOpen(title, photos));
        roomsEl.appendChild(b);
      }
    }).catch(() => { roomsEl.textContent = "Foto ruangan belum dapat dimuat."; });
  }

  /* ================= Highlight (home) ================= */
  const hlEl = $("#highlight-grid");
  if (hlEl) {
    readContent("highlights").then(({ photos: entries }) => {
      const photos = entries.map(({ image, title }) => galleryPhoto(image, title)).filter(Boolean);
      photos.forEach((photo, index) => {
        const b = document.createElement("button");
        b.type = "button";
        b.setAttribute("aria-label", `Lihat foto: ${photo.caption}`);
        b.innerHTML = "<figure><figcaption></figcaption></figure>";
        $("figure", b).prepend(galleryThumbnail(photo, photo.caption));
        $("figcaption", b).textContent = photo.caption;
        b.addEventListener("click", () => lbOpen("Spot favorit", photos, index));
        hlEl.appendChild(b);
      });
    }).catch(() => { hlEl.textContent = "Highlight belum dapat dimuat."; });
  }

  /* ================= Reviews marquee (info) ================= */
  const track = $(".reviews-track");
  if (track && !reduced) track.innerHTML += track.innerHTML.replace(/<article /g, '<article aria-hidden="true" ');
  const mq = $(".marquee-track");
  if (mq && !reduced) mq.innerHTML += mq.innerHTML;

  /* ================= Booking form (kontak) ================= */
  const form = $("#book-form");
  if (form) {
    const ci = $("#ci", form), co = $("#co", form);
    const formatDate = (date) => [
      date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")
    ].join("-");
    const followingDay = (value) => {
      const date = new Date(value + "T12:00:00");
      date.setDate(date.getDate() + 1);
      return formatDate(date);
    };
    ci.min = formatDate(new Date());
    co.min = followingDay(ci.min);
    ci.addEventListener("change", () => {
      co.min = followingDay(ci.value && ci.value >= ci.min ? ci.value : ci.min);
      if (ci.validity.valid && (!co.value || co.value < co.min)) co.value = co.min;
    });
  }

  /* ================= Hero: sky · word · house (home) ================= */
  const root = document.documentElement;
  const tour = $(".tour");
  if (!tour) { root.classList.remove("is-loading"); return; }
  const stage = $(".tour-stage", tour);
  const scene = $(".scene", tour);
  const sky = $(".layer.sky", tour);
  const house = $(".layer.house", tour);
  const trees = $(".layer.trees", tour);
  const wrap = $(".word-wrap", tour);
  const word = $(".hero-word", tour);
  const meta = $(".hero-meta", tour);
  const side = $(".hero-side", tour);
  const cue = $(".scroll-cue", tour);
  if (cue) cue.addEventListener("click", () => scrollBy({ top: innerHeight * 0.9, behavior: motion.matches ? "auto" : "smooth" }));
  // while the scroll hint shows, the phone "Cek tanggal" button waits (they share the bottom-left corner)
  const cueOn = (on) => document.documentElement.classList.toggle("cue-on", !!cue && on);
  cueOn(scrollY < 40);
  addEventListener("scroll", () => { if (motion.matches) cueOn(scrollY < 40); }, { passive: true });
  const inside = $(".inside", tour);
  const insideImg = $(".inside img", tour);
  const insideCopy = $(".inside-copy", tour);
  const IMG_AR = 1672 / 941;          // landscape photo
  const IMG_AR_P = 941 / 1672;        // tall phone photo (used in portrait)
  let drift = 1;                      // parallax strength, smaller in portrait
  const BASE_Y = 0.505;   // where the letters' baseline sits in the photo (0 = top)
  const BASELINE = 0.86;  // Bebas Neue baseline, in em from the top of a line-height:1 box
  const fine = matchMedia("(hover: hover) and (pointer: fine)");

  let ci = 0;
  word.innerHTML = ["NEW", "D’KATU"].map((row) =>
    `<span class="row">${[...row].map((c) => `<span class="ch" style="--i:${ci++}">${c}</span>`).join("")}</span>`
  ).join("");
  const BASE_Y_PORTRAIT = 0.6;      // roof ridge of the tall photo sits at ~0.57

  function layout() {
    const w = stage.clientWidth, h = motion.matches ? inside.clientHeight : stage.clientHeight;
    const portrait = matchMedia("(orientation: portrait)").matches;
    const ar = portrait ? IMG_AR_P : IMG_AR;
    const sw = Math.max(w, h * ar), sh = sw / ar;
    drift = portrait ? 0.45 : 1;
    const left = clamp(w / 2 - 0.5 * sw, w - sw, 0);
    const top = clamp(h / 2 - 0.5 * sh, h - sh, 0);
    Object.assign(scene.style, { width: sw + "px", height: sh + "px", left: left + "px", top: top + "px" });
    wrap.classList.toggle("stacked", portrait);
    wrap.style.fontSize = "100px";
    const mw = wrap.scrollWidth || 400;
    const rows = portrait ? 2 : 1;
    const target = Math.min(sw * 0.86, w * (portrait ? 0.9 : 0.9));
    const capByHeight = (sh * (portrait ? 0.26 : 0.33)) / (0.7 * rows);
    const blockH = rows * BASELINE + (rows - 1) * 0.02;   // in em
    const baseY = (portrait ? BASE_Y_PORTRAIT : BASE_Y) * sh;
    // keep the top of the letters below the menu bar
    const head = document.querySelector(".site-head");
    const minTop = (head ? head.offsetHeight : 80) + 12;
    const capByMenu = (baseY + top - minTop) / (blockH - 0.12);
    const fs = Math.max(24, Math.min((100 * target) / mw, capByHeight, capByMenu));
    wrap.style.fontSize = fs + "px";
    wrap.style.left = (((w / 2 - left) / sw) * 100) + "%";
    wrap.style.top = (baseY - blockH * fs) + "px";
  }

  // pointer target (tx,ty) and smoothed value (cx,cy), both -1..1
  let tx = 0, ty = 0, cx = 0, cy = 0, p = 0, inView = true, queued = false;
  const progress = () => {
    const r = tour.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, tour.offsetHeight - stage.clientHeight), 0, 1);
  };

  function apply(ix, iy) {
    const a = ease(ramp(p, 0, 0.22));          // word lifts away
    const z = easeIn(ramp(p, 0.18, 0.62));      // walk to the front door
    ix *= drift; iy *= drift;
    sky.style.transform = `translate3d(${ix * -10}px, ${iy * -6}px, 0) scale(${1 + z * 2.2})`;
    house.style.transform = trees.style.transform =
      `translate3d(${ix * -26}px, ${iy * -12}px, 0) scale(${1 + a * 0.04 + z * 7})`;
    wrap.style.transform = `translate(-50%, 0) translate3d(${ix * -18}px, calc(${a * -55}% + ${iy * -9}px), 0)`;
    wrap.style.opacity = String(1 - ramp(p, 0.1, 0.24));
    if (side) {
      side.style.transform = `translate3d(${ix * -6}px, ${iy * -4}px, 0)`;
      side.style.opacity = String(1 - ramp(p, 0.02, 0.1));
    }
    meta.style.opacity = String(1 - ramp(p, 0.02, 0.12));
    if (cue) {
      const o = 1 - ramp(p, 0, 0.05);
      cue.style.opacity = String(o);
      cue.style.pointerEvents = o > 0.3 ? "auto" : "none";
      cueOn(o > 0.05);
    }
    meta.style.transform = `translateY(${ramp(p, 0, 0.12) * 20}px)`;
    scene.style.opacity = String(1 - ramp(p, 0.5, 0.62));
    const ins = ramp(p, 0.48, 0.62);
    inside.style.opacity = String(ins);
    insideImg.style.transform = `scale(${1.3 - 0.3 * ease(ramp(p, 0.48, 0.86))})`;
    const c = ease(ramp(p, 0.7, 0.84));
    insideCopy.style.opacity = String(c);
    insideCopy.style.transform = `translateY(${(1 - c) * 24}px)`;
    inside.style.pointerEvents = c > 0.5 ? "auto" : "none";
    inside.inert = c <= 0.5;
  }

  function tick(t) {
    queued = false;
    if (motion.matches) return;
    cx += (tx - cx) * 0.07;
    cy += (ty - cy) * 0.07;
    let ix = cx, iy = cy;
    const drift = !fine.matches && p < 0.2;   // touch screens: slow ambient drift
    if (drift) { ix += Math.sin(t / 1600) * 0.45; iy += Math.cos(t / 2300) * 0.3; }
    apply(ix, iy);
    if (inView && (drift || Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002)) wake();
  }
  function wake() { if (!queued) { queued = true; requestAnimationFrame(tick); } }

  stage.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const b = stage.getBoundingClientRect();
    tx = ((e.clientX - b.left) / b.width) * 2 - 1;
    ty = ((e.clientY - b.top) / b.height) * 2 - 1;
    wake();
  });
  stage.addEventListener("pointerleave", () => { tx = ty = 0; wake(); });
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (inView) wake(); }).observe(stage);

  function refresh() {
    if (motion.matches) {
      for (const el of [scene, sky, house, trees, wrap, meta, insideImg, insideCopy, side, cue]) {
        if (!el) continue;
        el.style.removeProperty("transform");
        el.style.removeProperty("opacity");
      }
      inside.style.removeProperty("opacity");
      inside.style.removeProperty("pointer-events");
      inside.inert = false;
    }
    layout();
    if (!motion.matches) { p = progress(); apply(cx, cy); wake(); }
  }
  addEventListener("scroll", () => { if (!motion.matches) { p = progress(); wake(); } }, { passive: true });
  addEventListener("resize", refresh);
  motion.addEventListener("change", refresh);
  refresh();

  // Intro: wait for the house cut-out and the font, then let everything rise
  const fgImg = $("img", house);
  const ready = Promise.all([
    fgImg.decode ? fgImg.decode().catch(() => {}) : Promise.resolve(),
    document.fonts ? document.fonts.ready : Promise.resolve(),
  ]);
  Promise.race([ready, new Promise((r) => setTimeout(r, 2500))]).then(() => {
    refresh();
    root.classList.remove("is-loading");
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("is-ready")));
  });
})();
