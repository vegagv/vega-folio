// Shared content + rendering for the portfolio pages.
// Edit the data below to update copy across every page.

const CONTACT = {
  // TODO: replace with your real contact details.
  email: "hello@example.com",
  linkedin: "https://www.linkedin.com/in/gabrielvega13/",
};

// The three "Snapshot" projects shown on the home page (in this order).
// Cards (Home and "More projects"): the headline is the `capability`; the eyebrow tag is
// "Company: Project name" (`name`), or just the company until a project has a name.
// `image` (optional) fills the card; `onDark: true` switches the card's text to white for photos.
// If an image file is missing, the card simply shows its plain grey background.
// A project's page content lives in project.html as <template id="case-{slug}">; without one it shows the placeholders.
const PROJECTS = [
  {
    slug: "brand-identity",
    brand: "coca-cola",
    name: "Coca-Cola Studios",
    capability: "Brand Exploration",
    image: "assets/projects/coca-cola/card.jpg",
    onDark: true,
  },
  { slug: "ux-ui", brand: "lg", capability: "UX / UI" },
  {
    slug: "campaign",
    brand: "dove",
    name: "Pass the CROWN",
    capability: "Purpose Campaign",
    image: "assets/projects/dove/card.jpg",
    tile: true, // the collage repeats down the card instead of being cropped
    onDark: true,
  },
];
const projectTitle = (p) => p.capability;
const projectTag = (p) => (p.name ? `${brandBySlug(p.brand).name}: ${p.name}` : brandBySlug(p.brand).name);

// Brand collections: rows on Home / project pages, cards on Brand Collections, columns on collection pages.
// `industry` is the tag on the Brand Collections cards.
const BRANDS = [
  { slug: "kumho", name: "Kumho", industry: "Automotive", meta: "Brand and Responsive web · Automotive", status: "Locked" },
  { slug: "lg", name: "LG", industry: "Home & Media", meta: "Electronics · [N] pieces", status: "Locked" },
  { slug: "dove", name: "Dove", industry: "Beauty", meta: "Personal care · [N] pieces", status: "Locked" },
  { slug: "coca-cola", name: "Coca-Cola", industry: "Food & Beverage", meta: "Internal communications · [N] pieces", status: "Locked" },
  // Hidden for now; uncomment to bring vitaminwater back everywhere.
  // { slug: "vitaminwater", name: "vitaminwater", industry: "Food & Beverage", meta: "Package design · [N] pieces", status: "Locked" },
];

// Password gate for "Locked" collections.
// The password itself is never stored here, only its SHA-256 hash. To change it, run:
//   printf '%s' 'your-new-password' | shasum -a 256
// and paste the hex string below. One password unlocks every collection.
const ACCESS = {
  passwordHash: "6f281157ab246f0e1f35db82165d3448ee1e39077ab0d720fca7dddf014249d6",
  storageKey: "gv-unlocked",
};

const brandBySlug = (slug) => BRANDS.find((b) => b.slug === slug);
const isLocked = (b) => b && b.status === "Locked";
// Unlocking is remembered in this browser (all tabs, later visits) until its site data is cleared.
const isUnlocked = () => { try { return localStorage.getItem(ACCESS.storageKey) === "1"; } catch (e) { return false; } };

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

let gate; // the <dialog>, built once

function buildGate() {
  gate = document.createElement("dialog");
  gate.className = "gate";
  gate.setAttribute("aria-labelledby", "gate-title");
  gate.innerHTML = `
    <form class="gate__form" method="dialog" novalidate>
      <span class="eyebrow">Locked collection</span>
      <h2 class="gate__title" id="gate-title"></h2>
      <p class="gate__body">This work is under NDA. Enter the password to view it, or say hello to request access.</p>
      <label class="gate__label" for="gate-pw">Password</label>
      <input class="gate__input" id="gate-pw" name="password" type="password" autocomplete="current-password" required />
      <p class="gate__error" role="alert" hidden>That password didn’t work. Try again.</p>
      <div class="btn-row">
        <button class="btn btn--solid" type="submit">Unlock</button>
        <button class="btn" type="button" data-gate-cancel>Cancel</button>
      </div>
      <a class="gate__request" data-contact="email" href="mailto:${esc(CONTACT.email)}">Request access →</a>
    </form>`;
  document.body.appendChild(gate);
  return gate;
}

// Opens the gate. Resolves true once the right password is entered, false if cancelled.
function openGate(brand) {
  if (!gate) buildGate();
  const form = gate.querySelector("form");
  const input = gate.querySelector("#gate-pw");
  const error = gate.querySelector(".gate__error");
  gate.querySelector(".gate__title").textContent = brand ? brand.name : "Collection";
  error.hidden = true;
  input.value = "";
  input.removeAttribute("aria-invalid");

  return new Promise((resolve) => {
    const finish = (ok) => {
      form.removeEventListener("submit", onSubmit);
      gate.removeEventListener("cancel", onCancel);
      cancelBtn.removeEventListener("click", onCancel);
      if (gate.open) gate.close();
      resolve(ok);
    };
    const onSubmit = async (e) => {
      e.preventDefault();
      if ((await sha256(input.value)) === ACCESS.passwordHash) {
        try { localStorage.setItem(ACCESS.storageKey, "1"); } catch (e) {}
        finish(true);
      } else {
        error.hidden = false;
        input.setAttribute("aria-invalid", "true");
        input.select();
      }
    };
    const onCancel = (e) => {
      e.preventDefault();
      finish(false);
    };
    const cancelBtn = gate.querySelector("[data-gate-cancel]");
    form.addEventListener("submit", onSubmit);
    gate.addEventListener("cancel", onCancel);
    cancelBtn.addEventListener("click", onCancel);
    gate.showModal();
    input.focus();
  });
}

// Intercept clicks on links to locked collections.
function wireLockedLinks() {
  document.addEventListener("click", async (e) => {
    const link = e.target.closest("a[data-brand]");
    if (!link || isUnlocked()) return;
    const brand = brandBySlug(link.dataset.brand);
    if (!isLocked(brand)) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // new tab: the page itself gates
    e.preventDefault();
    if (await openGate(brand)) location.href = link.href;
  });
}

// After unlocking, show "Unlocked" instead of the lock.
function statusFor(b) {
  if (!b.status) return "";
  if (isLocked(b) && isUnlocked()) return `<div class="status">Unlocked</div>`;
  return `<div class="status">${isLocked(b) ? '<img src="assets/icon-lock.svg" width="20" height="20" alt="" />' : ""}${esc(b.status)}</div>`;
}
const param = (key) => new URLSearchParams(location.search).get(key);

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function brandInner(b) {
  return `
    <div class="brand-row__brand">
      <div class="placeholder brand-logo" aria-hidden="true">Logo</div>
      <div class="brand-text">
        <h3 class="brand-text__name">${esc(b.name)}</h3>
        <p class="brand-text__meta">${esc(b.meta)}</p>
      </div>
    </div>
    ${statusFor(b)}`;
}

// Brand rows (Home, project and collection pages). On a collection page, `current` marks the
// collection you're on.
function renderBrandRows(el, current) {
  el.innerHTML = BRANDS.map(
    (b) =>
      `<a class="brand-row" data-brand="${b.slug}" href="collection.html?brand=${b.slug}"${b.slug === current ? ' aria-current="page"' : ""}>${brandInner(b)}</a>`
  ).join("");
}

// Brand Collections page: one large card per brand.
function renderBrandCards(el) {
  el.innerHTML = BRANDS.map(
    (b) => `
      <a class="brand-card" data-brand="${b.slug}" href="collection.html?brand=${b.slug}">
        <span class="tag">${esc(b.industry)}</span>
        <h2 class="panel__title">${esc(b.name)}</h2>
        <span class="panel__link">View project →</span>
      </a>`
  ).join("");
}

// A project card's image layer and classes (Home cards and "More projects" cards share them).
function cardMedia(p) {
  const media = p.image && p.tile
    ? `<span class="panel__media panel__media--tile" style="background-image: url('${p.image}')" aria-hidden="true"></span>`
    : p.image
    ? `<img class="panel__media" src="${p.image}" alt="" onerror="this.parentElement.classList.remove('panel--media', 'panel--on-dark'); this.remove()">`
    : "";
  const classes = `${p.image ? " panel--media" : ""}${p.onDark ? " panel--on-dark" : ""}`;
  return { media, classes };
}

// A row of wide project cards, each with its card image, eyebrow and headline as on Home:
//  - "More projects" on a project (page or modal): the other two, in card order;
//  - the About page: all three (pass no `currentSlug`, a `heading` and `asTag: true`, so the
//    heading is the same pill as Home's "Capabilities at glance").
// `hrefFor(project)` gives each link's address.
function renderMoreProjects(el, currentSlug, hrefFor, heading = "More projects", { asTag = false } = {}) {
  const others = PROJECTS.filter((p) => p.slug !== currentSlug);
  el.innerHTML = `
    ${asTag ? `<span class="tag tag--section">${esc(heading)}</span>` : `<h2 class="eyebrow">${esc(heading)}</h2>`}
    <div class="more-projects__list" style="--cards: ${others.length}">
      ${others
        .map((p) => {
          const { media, classes } = cardMedia(p);
          return `
        <a class="more-project${PROJECTS.indexOf(p) === 1 ? " more-project--alt" : ""}${classes}" href="${hrefFor(p)}" data-project="${p.slug}">
          ${media}
          <span class="tag">${esc(projectTag(p))}</span>
          <span class="panel__title">${esc(projectTitle(p))}</span>
          <span class="panel__link">View project →</span>
        </a>`;
        })
        .join("")}
    </div>`;
}

function renderPanels(el) {
  el.innerHTML = PROJECTS.map((p) => {
    const { media, classes } = cardMedia(p);
    return `
      <a class="panel${classes}" href="project.html?p=${p.slug}">
        ${media}
        <span class="tag">${esc(projectTag(p))}</span>
        <h2 class="panel__title">${esc(projectTitle(p))}</h2>
        <span class="panel__link">View project →</span>
      </a>`;
  }).join("");
}

// Fill brand-specific bits of a case-study page (project.html / collection.html).
function fillCaseStudy(brand, titleSuffix) {
  if (!brand) return;
  document.querySelectorAll("[data-brand-name]").forEach((n) => (n.textContent = brand.name));
  document.title = `${titleSuffix} — Gabe Vega`;
}

// Mobile burger menu.
function wireNav() {
  const nav = document.querySelector(".nav");
  const toggle = nav && nav.querySelector("[data-nav-toggle]");
  if (!toggle) return;

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  // As the menu finishes opening or closing, the nav pill springs like the light/dark knob landing:
  // opening stretches it a touch taller then settles; closing squashes it then springs back.
  const spring = (open) => {
    if (reduceMotion.matches) return;
    nav.animate(
      open
        ? [{ transform: "none" }, { transform: "scale(0.99, 1.04)", offset: 0.35 }, { transform: "scale(1.005, 0.985)", offset: 0.7 }, { transform: "none" }]
        : [{ transform: "none" }, { transform: "scale(1.02, 0.94)", offset: 0.35 }, { transform: "scale(0.995, 1.02)", offset: 0.7 }, { transform: "none" }],
      { duration: 480, delay: open ? 380 : 340, easing: "ease-out" }
    );
  };

  const setOpen = (open) => {
    if (nav.classList.contains("is-open") === open) return;
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    spring(open);
  };

  toggle.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
  nav.querySelectorAll(".nav__right a").forEach((a) => a.addEventListener("click", () => setOpen(false)));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("is-open")) {
      setOpen(false);
      toggle.focus();
    }
  });
  document.addEventListener("click", (e) => {
    if (nav.classList.contains("is-open") && !nav.contains(e.target)) setOpen(false);
  });
  matchMedia("(min-width: 721px)").addEventListener("change", (e) => e.matches && setOpen(false));
}

// Reveal a nav element only once a matching element on the page has scrolled up under the nav.
// Pages without the anchor show the nav element from the start.
function revealOnScrollPast(anchorSelector, el, onToggle) {
  const anchor = document.querySelector(anchorSelector);
  const header = document.querySelector(".site-header");
  if (!anchor || !el || !header) return;

  let observer;
  const observe = () => {
    if (observer) observer.disconnect();
    // Treat everything under the floating nav as already "scrolled past".
    observer = new IntersectionObserver(
      ([entry]) => {
        const passed = !entry.isIntersecting && entry.boundingClientRect.bottom <= entry.rootBounds.top;
        el.classList.toggle("is-visible", passed);
        if (onToggle) onToggle(passed);
      },
      { rootMargin: `-${header.offsetHeight}px 0px 0px 0px` }
    );
    observer.observe(anchor);
  };
  observe();
  addEventListener("resize", observe);
}

function wireNavReveals() {
  const nav = document.querySelector(".nav");
  if (!nav) return;
  // "| Designer + Director" appears after the hero title that already says it.
  revealOnScrollPast("[data-sub-anchor]", nav.querySelector(".nav__brand-sub"));
}

// Tablet and mobile: as each project card slides up over the previous one, shrink and dim the one underneath.
function wireCardStack() {
  const panels = [...document.querySelectorAll(".panel")];
  if (panels.length < 2) return;
  const mobile = matchMedia("(max-width: 960px)"); // stacked on tablet and mobile
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let ticking = false;

  const reset = () => panels.forEach((p) => { p.style.transform = ""; p.style.filter = ""; });

  const update = () => {
    ticking = false;
    if (!mobile.matches || reduceMotion.matches) return reset();
    panels.forEach((card, i) => {
      const next = panels[i + 1];
      if (!next) return;
      const a = card.getBoundingClientRect();
      const b = next.getBoundingClientRect();
      // 0 when the next card is a full card-height below, 1 when it fully covers this one.
      const p = Math.min(1, Math.max(0, 1 - (b.top - a.top) / a.height));
      card.style.transform = p ? `scale(${1 - p * 0.08})` : "";
      card.style.filter = p ? `brightness(${1 - p * 0.25})` : "";
    });
  };

  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  mobile.addEventListener("change", update);
  update();
}

// Home headline: "I’m a designer who shapes how brands are ___" cycles seen → chosen → trusted → remembered, every 2.5s.
// Visitors who reduce motion keep the first word; screen readers read the full sentence (in the HTML).
function wireHeadlineRotator() {
  const rotator = document.querySelector("[data-rotator]");
  if (!rotator) return;
  const words = [...rotator.children];
  if (words.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let i = 0;
  setInterval(() => {
    if (document.hidden) return;
    const leaving = words[i];
    i = (i + 1) % words.length;
    const entering = words[i];
    entering.dataset.state = "below";
    void entering.offsetWidth; // commit the "below" position before animating in
    entering.dataset.state = "in";
    leaving.dataset.state = "out";
    // Once it has rolled out the top, park it back below, ready for its next turn.
    setTimeout(() => { if (words[i] !== leaving) delete leaving.dataset.state; }, 650);
  }, 2500);
}

// Calls to action (.btn--cta): add the four hover blobs, and once per page the SVG "goo" filter that
// blurs them together and sharpens the result into one liquid shape (see .btn__blobs in styles.css).
function wireCtaBlobs() {
  const ctas = document.querySelectorAll(".btn--cta");
  if (!ctas.length) return;
  if (!document.getElementById("gv-goo")) {
    document.body.insertAdjacentHTML(
      "beforeend",
      `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
        <filter id="gv-goo">
          <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="blur" />
          <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8" />
        </filter>
      </svg>`
    );
  }
  ctas.forEach((cta) => {
    if (cta.querySelector(".btn__blobs")) return;
    cta.insertAdjacentHTML("beforeend", `<span class="btn__blobs" aria-hidden="true"><span></span><span></span><span></span><span></span></span>`);
  });
}

// Mobile: swap "GABE VEGA" and "Designer + Director" in the nav every 6 seconds.
// The shown one rolls up and out while the other rolls up from below (see .nav__brand in styles.css).
function wireBrandSwap() {
  const brand = document.querySelector(".nav__brand");
  const name = brand && brand.querySelector(".nav__brand-name");
  const title = brand && brand.querySelector(".nav__brand-title");
  if (!name || !title) return;
  const mobile = matchMedia("(max-width: 720px)");

  let shown = name;
  let waiting = title;
  const reset = () => {
    shown = name;
    waiting = title;
    name.dataset.state = "in";
    title.dataset.state = "below";
  };
  reset();

  setInterval(() => {
    if (!mobile.matches || document.hidden) return;
    const leaving = shown;
    leaving.dataset.state = "out";
    waiting.dataset.state = "below";
    void waiting.offsetWidth; // commit the "below" position before animating in
    waiting.dataset.state = "in";
    shown = waiting;
    waiting = leaving;
    // Once it has rolled out the top, park it back below, ready for next time.
    setTimeout(() => { if (leaving !== shown) leaving.dataset.state = "below"; }, 650);
  }, 6000);

  // Back on a larger screen, always show the name.
  mobile.addEventListener("change", (e) => !e.matches && reset());
}

// Card transitions. A card grows in two moves: first sideways to its target width (keeping its height
// and position), then up and down to its target height, its corners easing to the target's. Its text
// fades out as soon as it starts to move.
//  - Brand Collections cards grow to fill the window, then open the collection page.
//  - "More projects" cards (project page and modal) grow to fill the window, then open that project page.
//  - Home "Capabilities at glance" cards grow into the project modal (see wireProjectModal).
const ENTER_MS = 1000; // widen (first half), then grow tall (second half)
const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";

// A copy of the card pinned exactly over the original (which is hidden), so it reads as the card
// itself opening up. It must not carry the page-load fade-in, or it would fade in from nothing.
function liftCard(card) {
  const rect = card.getBoundingClientRect();
  const cs = getComputedStyle(card);
  const clone = card.cloneNode(true);
  clone.classList.remove("reveal-item");
  clone.style.removeProperty("--reveal-delay");
  clone.classList.add("card-enter");
  clone.removeAttribute("href");
  Object.assign(clone.style, {
    top: `${rect.top}px`,
    left: `${rect.left}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    borderRadius: cs.borderRadius,
    background: cs.backgroundColor,
    transform: "none",
    filter: "none",
    animation: "none",
    opacity: "1",
  });
  (card.closest("dialog") || document.body).appendChild(clone);
  card.style.visibility = "hidden";
  return { clone, rect, radius: cs.borderRadius, bg: cs.backgroundColor };
}

// Grow the lifted card to `to` ({top, left, width, height, radius}). Resolves when done.
function growCard({ clone, rect, radius }, to) {
  const px = (n) => `${n}px`;
  [...clone.children].forEach((child) =>
    child.classList.contains("panel__media") ? null :
    child.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ENTER_MS * 0.3, easing: "ease-out", fill: "forwards" })
  );
  return clone.animate(
    [
      { top: px(rect.top), left: px(rect.left), width: px(rect.width), height: px(rect.height), borderRadius: radius, easing: EASE },
      { offset: 0.5, top: px(rect.top), left: px(to.left), width: px(to.width), height: px(rect.height), borderRadius: radius, easing: EASE },
      { top: px(to.top), left: px(to.left), width: px(to.width), height: px(to.height), borderRadius: to.radius },
    ],
    { duration: ENTER_MS, fill: "forwards" }
  ).finished;
}

// Brand Collections cards and the brand rows at the bottom of collection pages → that collection;
// "More projects" cards → that project's page
// (from a project page or from inside the modal).
function wireCardEnter() {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

  document.addEventListener("click", (e) => {
    // Brand rows grow into the page only on collection pages (where the brand columns used to be).
    const card = e.target.closest("a.brand-card, a.more-project, body[data-page='collection'] a.brand-row");
    // Skip if something else (the password gate) has already taken this click.
    if (!card || e.defaultPrevented || reduceMotion.matches) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; // new tab etc.
    e.preventDefault();

    const lifted = liftCard(card);
    growCard(lifted, { top: 0, left: 0, width: innerWidth, height: innerHeight, radius: "0px" });
    try { sessionStorage.setItem("gv-enter", lifted.bg); } catch (err) {}
    setTimeout(() => { location.href = card.href; }, ENTER_MS);
  });

  // Coming back with the Back button can restore the page mid-transition; put it back to normal.
  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    document.querySelectorAll(".card-enter").forEach((el) => el.remove());
    document.querySelectorAll("a.panel, a.brand-card, a.brand-row, a.more-project").forEach((el) => (el.style.visibility = ""));
  });
}

// ---------- Project modal (Home) ----------
// Clicking a "Capabilities at glance" card opens that project in a modal instead of a new page.
// The case-study content is taken from project.html, so there is one copy of it to edit.
// The modal has a link (#brand-identity etc.) and the browser's Back button closes it.

let projectDocPromise;
const loadProjectDoc = () =>
  (projectDocPromise ||= fetch("project.html")
    .then((r) => r.text())
    .then((html) => new DOMParser().parseFromString(html, "text/html")));

// The project page's own furniture: everything else in <main> is the project's content, which is what
// goes in the modal (the modal adds its own More projects row). Listing the furniture rather than the
// content means any new kind of section a project uses comes along automatically.
const PAGE_CHROME = ".back-row, .more-projects, .brands";
const CONTENT_SECTIONS = `:not(${PAGE_CHROME})`;

// If project.html has <template id="case-{slug}">, its sections replace the placeholder ones
// (everything between the Back link and More projects).
function applyCaseTemplate(doc, slug) {
  const tpl = doc.getElementById(`case-${slug}`);
  const main = doc.querySelector("main");
  if (!tpl || !main) return;
  main.querySelectorAll(`:scope > ${CONTENT_SECTIONS}`).forEach((el) => el.remove());
  const anchor = main.querySelector(":scope > .back-row");
  const content = doc.importNode(tpl.content, true);
  if (anchor) anchor.after(content);
  else main.prepend(content);
}

async function buildProjectContent(project) {
  const doc = (await loadProjectDoc()).cloneNode(true); // a copy, so the cached page stays untouched
  applyCaseTemplate(doc, project.slug);
  const frag = document.createDocumentFragment();
  doc.querySelectorAll(`main > ${CONTENT_SECTIONS}`).forEach((el) => frag.appendChild(document.importNode(el, true)));
  const brand = brandBySlug(project.brand);
  frag.querySelectorAll("[data-brand-name]").forEach((n) => (n.textContent = brand.name));
  // The title inside the modal is the dialog's label.
  const h1 = frag.querySelector("h1");
  if (h1) h1.id = "pm-title";
  const more = document.createElement("nav");
  more.className = "more-projects";
  more.setAttribute("aria-label", "More projects");
  renderMoreProjects(more, project.slug, (p) => `project.html?p=${p.slug}`);
  frag.appendChild(more);
  return frag;
}

// Where the modal sits: inset from the window edges by the page gutter, at most 1280px wide.
function modalBox() {
  const g = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--gutter")) || 40;
  // The page's width without its scrollbar: the same area the modal is centred in.
  const vw = document.documentElement.clientWidth;
  const width = Math.min(1280, vw - 2 * g);
  return { top: g, left: (vw - width) / 2, width, height: innerHeight - 2 * g, radius: "32px" };
}

// After a card has grown into the modal: the card (its image, or just its colour) drops from filling
// the modal down to the project's first image, cross-fading into that image on the way. The title and
// details above it fade in as it uncovers them; everything below the image follows once it lands.
const SETTLE_MS = 900;
const HANDOFF_AT = 0.94; // share of the grow after which the drop takes over
// Picks up speed quickly (no long creep at the start), then settles gently onto the image.
const SETTLE_EASE = "cubic-bezier(0.4, 0, 0.2, 1)";
async function settleIntoHero(dialog, body, { bg, media, from: start }) {
  const hero = body.querySelector(".cs-hero > *");
  const sections = [...body.children];
  const heroSection = hero && hero.closest(".cs-hero");
  if (!hero || !heroSection) return;
  const above = sections.slice(0, sections.indexOf(heroSection));
  const below = sections.slice(sections.indexOf(heroSection) + 1);
  // The close button and scrollbar arrive with the rest of the page once the image lands.
  const chrome = dialog.querySelectorAll(".pm__close, .pm__bar");

  const box = dialog.getBoundingClientRect();
  const target = hero.getBoundingClientRect();
  const heroRadius = getComputedStyle(hero).borderRadius;
  const boxRadius = getComputedStyle(dialog).borderRadius;

  // A window the size of the modal (clipped to its rounded corners) holds the moving card.
  const stage = document.createElement("div");
  stage.className = "pm-stage";
  Object.assign(stage.style, { top: `${box.top}px`, left: `${box.left}px`, width: `${box.width}px`, height: `${box.height}px`, borderRadius: boxRadius });
  const mover = document.createElement("div");
  mover.className = "pm-stage__mover";
  mover.style.background = bg;
  if (media) {
    const img = media.cloneNode(true);
    // Keep its classes and inline background (tiled cards); just drop any hover zoom.
    img.classList.add("pm-stage__card");
    img.style.transform = "none";
    mover.appendChild(img);
  }
  // The real first image at its final size, centred in the mover, so it lines up exactly on landing.
  const final = hero.cloneNode(true);
  final.classList.add("pm-stage__final");
  Object.assign(final.style, { width: `${target.width}px`, height: `${target.height}px` });
  mover.appendChild(final);
  stage.appendChild(mover);
  dialog.appendChild(stage);

  hero.style.visibility = "hidden";
  const hide = (els) => els.forEach((el) => (el.style.opacity = "0"));
  hide([...above, ...below, ...chrome]);

  // Start exactly where the growing card is (it may be a few pixels short of the modal's edges).
  const from = start
    ? { top: start.top - box.top, left: start.left - box.left, width: start.width, height: start.height, borderRadius: boxRadius }
    : { top: 0, left: 0, width: box.width, height: box.height, borderRadius: boxRadius };
  const to = {
    top: target.top - box.top,
    left: target.left - box.left,
    width: target.width,
    height: target.height,
    borderRadius: heroRadius,
  };
  const px = (o) => ({ ...o, top: `${o.top}px`, left: `${o.left}px`, width: `${o.width}px`, height: `${o.height}px` });
  const travel = mover.animate([px(from), px(to)], { duration: SETTLE_MS, easing: SETTLE_EASE, fill: "forwards" });
  final.animate([{ opacity: 0 }, { opacity: 1 }], { duration: SETTLE_MS * 0.8, delay: SETTLE_MS * 0.1, easing: "ease-in-out", fill: "both" });

  // Text above the image appears top-down as the card slides off it.
  above.forEach((el, i) => {
    el.style.opacity = "";
    el.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], {
      duration: 600, delay: SETTLE_MS * 0.25 + i * 120, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "backwards",
    });
  });

  await travel.finished;
  hero.style.visibility = "";
  stage.remove();
  [...below, ...chrome].forEach((el) => {
    el.style.opacity = "";
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: "ease" });
  });
}

// Video heroes: a still with a play button; pressing it swaps in the YouTube film (privacy-enhanced
// player, so nothing loads from YouTube until then). Works on the project page and in the modal.
function wireVideoHeroes() {
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-youtube]");
    if (!btn) return;
    const frame = document.createElement("iframe");
    frame.className = btn.className;
    frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(btn.dataset.youtube)}?autoplay=1&rel=0&playsinline=1`;
    frame.title = btn.getAttribute("aria-label") || "Video";
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.allowFullscreen = true;
    btn.replaceWith(frame);
    frame.focus();
  });
}

// The modal's own scrollbar: a slim bar inset like the close button (16px from the right and bottom
// edges), starting level with the gap between the headline and the summary. Drag it or click its track.
const BAR_INSET = 16;
function wireModalScrollbar(dialog, body) {
  const bar = document.createElement("div");
  bar.className = "pm__bar";
  bar.setAttribute("aria-hidden", "true"); // the modal still scrolls by wheel, touch and keyboard
  bar.innerHTML = `<div class="pm__thumb"></div>`;
  dialog.appendChild(bar);
  const thumb = bar.firstElementChild;
  let start = 80; // where the bar starts, measured from the modal's top

  function measure() {
    const h1 = body.querySelector(".cs-title__h1");
    const next = h1 && h1.nextElementSibling;
    if (!h1 || !next) return;
    const d = dialog.getBoundingClientRect();
    const mid = (h1.getBoundingClientRect().bottom + next.getBoundingClientRect().top) / 2;
    start = mid - d.top + dialog.scrollTop;
  }

  function update() {
    if (!dialog.open) return;
    const d = dialog.getBoundingClientRect();
    const track = d.height - start - BAR_INSET;
    const max = dialog.scrollHeight - dialog.clientHeight;
    bar.hidden = max <= 0 || track < 40;
    if (bar.hidden) return;
    Object.assign(bar.style, { top: `${d.top + start}px`, left: `${d.right - BAR_INSET - bar.offsetWidth}px`, height: `${track}px` });
    const size = Math.max(40, (track * dialog.clientHeight) / dialog.scrollHeight);
    thumb.style.height = `${size}px`;
    thumb.style.transform = `translateY(${((track - size) * dialog.scrollTop) / max}px)`;
  }

  // Drag the thumb, or click the track to jump there.
  bar.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    const track = bar.clientHeight;
    const size = thumb.offsetHeight;
    const max = dialog.scrollHeight - dialog.clientHeight;
    const per = max / Math.max(1, track - size); // scroll pixels per bar pixel
    if (e.target !== thumb) {
      const y = e.clientY - bar.getBoundingClientRect().top - size / 2;
      dialog.scrollTop = y * per;
    }
    const y0 = e.clientY;
    const s0 = dialog.scrollTop;
    bar.setPointerCapture(e.pointerId);
    bar.classList.add("is-dragging");
    const move = (ev) => { dialog.scrollTop = s0 + (ev.clientY - y0) * per; };
    const up = () => {
      bar.classList.remove("is-dragging");
      bar.removeEventListener("pointermove", move);
      bar.removeEventListener("pointerup", up);
      bar.removeEventListener("pointercancel", up);
    };
    bar.addEventListener("pointermove", move);
    bar.addEventListener("pointerup", up);
    bar.addEventListener("pointercancel", up);
  });

  dialog.addEventListener("scroll", update, { passive: true });
  addEventListener("resize", () => { measure(); update(); });
  // Images loading change the content's height.
  body.addEventListener("load", update, true);
  return {
    refresh() { measure(); update(); },
  };
}

// The capability cards that open in the modal: Home's cards, and the About page's "Capabilities at glance"
// row. ("More projects" cards on project pages and inside the modal still open the full page.)
const MODAL_CARDS = "a.panel, [data-all-projects] a.more-project";

function wireProjectModal() {
  const cards = document.querySelectorAll(MODAL_CARDS);
  if (!cards.length) return;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

  const dialog = document.createElement("dialog");
  dialog.className = "pm";
  dialog.setAttribute("aria-labelledby", "pm-title");
  dialog.innerHTML = `
    <button class="pm__close" type="button" aria-label="Close project">
      <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>
    </button>
    <div class="pm__body"></div>
    <div class="pm__cover" aria-hidden="true"></div>`;
  document.body.appendChild(dialog);
  const body = dialog.querySelector(".pm__body");
  const cover = dialog.querySelector(".pm__cover");
  const scrollbar = wireModalScrollbar(dialog, body);

  let openCard = null; // the card the modal came from (hidden while open)
  let closing = false;

  const slugOf = (card) => new URL(card.href).searchParams.get("p");
  const cardFor = (slug) => [...cards].find((c) => slugOf(c) === slug);

  async function open(card, { animate = true, push = true } = {}) {
    const project = PROJECTS.find((p) => p.slug === slugOf(card));
    if (!project || dialog.open) return;
    openCard = card;
    dialog.dataset.case = project.slug; // project-specific colours, as on its page
    const content = buildProjectContent(project);
    let bg = getComputedStyle(card).backgroundColor;

    if (animate && !reduceMotion.matches) {
      // Dim the page while the card grows, then hand over to the dialog (its backdrop is the same tint).
      const shade = document.createElement("div");
      shade.className = "pm-shade";
      document.body.appendChild(shade);
      shade.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ENTER_MS, easing: "ease", fill: "forwards" });
      const lifted = liftCard(card);
      bg = lifted.bg;
      const grow = growCard(lifted, modalBox());
      // While the card grows: build the project and decode its first image, so the hand-off doesn't stall.
      // Capped, so a slow image (or a busy connection) can never hold the modal back.
      const ready = content.then(async (frag) => {
        const decoded = Promise.all([...frag.querySelectorAll(".cs-hero img")].map((img) => img.decode().catch(() => {})));
        await Promise.race([decoded, new Promise((r) => setTimeout(r, ENTER_MS))]);
        return frag;
      });
      // Hand over to the drop just before the grow fully settles, so the two read as one motion.
      await Promise.all([ready, new Promise((r) => setTimeout(r, ENTER_MS * HANDOFF_AT))]);
      const from = lifted.clone.getBoundingClientRect();
      body.replaceChildren(await ready);
      cover.style.background = "transparent";
      document.documentElement.classList.add("pm-open"); // before measuring, so the layout is final
      dialog.showModal();
      dialog.scrollTop = 0;
      const media = lifted.clone.querySelector(".panel__media");
      const stage = settleIntoHero(dialog, body, { bg, media, from });
      grow.catch(() => {});
      lifted.clone.remove();
      shade.remove();
      stage.catch(() => {}).then(() => scrollbar.refresh()); // re-measure once the text has settled
    } else {
      body.replaceChildren(await content);
      cover.style.background = "transparent";
      card.style.visibility = "hidden";
      dialog.showModal();
    }
    dialog.scrollTop = 0;
    document.documentElement.classList.add("pm-open");
    scrollbar.refresh();
    if (push) history.pushState({ pm: project.slug }, "", `#${project.slug}`);
  }

  async function close() {
    if (!dialog.open || closing) return;
    closing = true;
    dialog.querySelector(".pm__bar").hidden = true; // it's pinned to the window, so it wouldn't shrink with the modal
    if (!reduceMotion.matches) {
      await dialog.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(0.98)" }], {
        duration: 250, easing: "ease-in",
      }).finished;
    }
    dialog.close();
    document.documentElement.classList.remove("pm-open");
    if (openCard) openCard.style.visibility = "";
    openCard = null;
    delete dialog.dataset.case;
    closing = false;
    // Opened from a shared link: drop the #project from the address without leaving the page.
    if (location.hash && !(history.state && history.state.pm)) history.replaceState(null, "", location.pathname + location.search);
  }

  // Closing from the page (×, Esc, outside click) steps back through history so Back/Forward stay in sync.
  const requestClose = () => (history.state && history.state.pm ? history.back() : close());

  dialog.querySelector(".pm__close").addEventListener("click", requestClose);
  dialog.addEventListener("cancel", (e) => { e.preventDefault(); requestClose(); });
  dialog.addEventListener("click", (e) => {
    if (e.target !== dialog) return; // only clicks on the dimmed area around the modal
    const r = dialog.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) requestClose();
  });
  addEventListener("popstate", () => {
    const slug = history.state && history.state.pm;
    if (slug && !dialog.open) {
      const card = cardFor(slug);
      if (card) open(card, { animate: false, push: false });
    } else if (!slug && dialog.open) {
      close();
    }
  });

  document.addEventListener("click", (e) => {
    const card = e.target.closest(MODAL_CARDS);
    if (!card || e.defaultPrevented) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; // new tab → full page
    e.preventDefault();
    open(card);
  });

  // A shared link like index.html#ux-ui opens straight into that project.
  const linked = cardFor(location.hash.slice(1));
  if (linked) open(linked, { animate: false, push: false });
}

// Project page: if we arrived from a card, fade the card colour away and bring the page in.
function playCardArrival() {
  const root = document.documentElement;
  if (!root.classList.contains("is-entering")) return;
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("is-entered")));
  setTimeout(() => root.classList.remove("is-entering", "is-entered"), 1400);
}

// Page load: fade the main content in one block at a time, top to bottom.
const REVEAL_BLOCKS = {
  home: ".hero__title, .hero .btn-row, .top3 > .tag, .panel, .philosophy__head > *, .column > *, .brands__head, .brand-row",
  collections: ".brand-card",
  about: ".rec, .bio > *, .facts__col",
};
const REVEAL_STEP = 0.09; // seconds between blocks
const REVEAL_MAX = 1.4; // blocks far down the page don't wait longer than this

// Returns how long the fade-in lasts (seconds), so the nav's Say Hello can arrive after it.
function revealPage() {
  const root = document.documentElement;
  if (!root.classList.contains("will-reveal")) return 0;
  let lastDelay = 0;
  const selector = REVEAL_BLOCKS[document.body.dataset.page];
  // When the Home hero intro plays (playHeroIntro), it brings in the headline and cards itself.
  const skipHero = root.classList.contains("hero-intro");
  if (selector) {
    const blocks = [...document.querySelectorAll(selector)]
      .filter((el) => !(skipHero && el.closest(".intro")))
      .map((el) => {
        const r = el.getBoundingClientRect();
        // The hero row (name + cards) reads as one line: left to right, so the name comes first.
        const band = el.closest(".intro");
        return { el, r, line: band ? band.getBoundingClientRect().top : r.top };
      })
      // Reading order: top to bottom, then left to right on the same line.
      .sort((a, b) => Math.round(a.line - b.line) || a.r.left - b.r.left || a.r.top - b.r.top);
    blocks.forEach(({ el }, i) => {
      const delay = Math.min(i * REVEAL_STEP, REVEAL_MAX);
      lastDelay = Math.max(lastDelay, delay);
      el.style.setProperty("--reveal-delay", `${delay}s`);
      el.classList.add("reveal-item");
    });
  }
  root.classList.add("reveal-ready");
  return lastDelay + 0.8; // 0.8s = the fade length in .reveal-item
}

// Home, desktop: the hero's entrance, like a bungee cord. The three capability cards arrive stacked from
// off-screen right and slow as they near the left margin (the cord stretching), stopping short of it.
// Then they're pulled back to the right, picking up speed before easing into their row with a slight
// overshoot, fanning out as they go. The headline is uncovered left to right as they pull away, and
// the pill fades in last. Tablet, phone, reduced motion, a shared #project link or arriving through a
// card transition all skip it and keep the normal fade-in. Call before revealPage(), which then leaves
// the hero alone.
const HERO_INTRO_MS = 1800;
const HERO_STACK_PEEK = 14; // px each card behind the top one sticks out while stacked
const HERO_SLACK = 56; // how far short of the left margin the stack stops before being pulled back

function playHeroIntro() {
  const root = document.documentElement;
  const intro = document.querySelector(".intro");
  const title = intro && intro.querySelector(".hero__title");
  const tag = intro && intro.querySelector(".top3 > .tag");
  const cards = intro ? [...intro.querySelectorAll(".panel")] : [];
  if (!title || cards.length < 2) return false;
  if (!matchMedia("(min-width: 1281px)").matches) return false; // headline and cards side by side
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (location.hash || root.classList.contains("is-entering")) return false;

  root.classList.add("hero-intro");
  const margin = parseFloat(getComputedStyle(root).getPropertyValue("--gutter")) || 40;
  const D = HERO_INTRO_MS;
  const REACH = 0.42; // share of the run spent travelling in, until the cord is fully stretched

  root.style.overflowX = "clip"; // cards travelling in from off-screen mustn't add a scrollbar
  const runs = cards.map((card, i) => {
    const left = card.getBoundingClientRect().left;
    const nearMargin = margin + HERO_SLACK + i * HERO_STACK_PEEK - left; // stacked, just short of the margin
    const offScreen = innerWidth + 40 + i * HERO_STACK_PEEK - left; // stacked beyond the right edge
    card.style.position = "relative";
    card.style.zIndex = String(cards.length - i); // the first card on top of the stack
    return card.animate(
      [
        // In: fast at first, then slowing right down as the cord stretches.
        { transform: `translateX(${offScreen}px)`, easing: "cubic-bezier(0.25, 0.85, 0.35, 1)" },
        // Pulled back: a slow start, speeding up, then easing into place with a slight overshoot.
        { offset: REACH, transform: `translateX(${nearMargin}px)`, easing: "cubic-bezier(0.55, 0, 0.3, 1.12)" },
        { transform: "translateX(0)" }, // back out to its own place: the stack fans out
      ],
      { duration: D, fill: "backwards" }
    ).finished;
  });

  // The headline is uncovered from the left as the cards pull away to the right.
  const titleRun = title.animate(
    [{ clipPath: "inset(-10% 100% -10% 0)" }, { clipPath: "inset(-10% 0 -10% 0)" }],
    { duration: D * 0.42, delay: D * (REACH + 0.08), easing: "cubic-bezier(0.45, 0, 0.2, 1)", fill: "backwards" }
  ).finished;
  const tagRun = tag
    ? tag.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: D * 0.8, easing: "ease", fill: "backwards" }).finished
    : Promise.resolve();

  Promise.all([...runs, titleRun, tagRun]).finally(() => {
    root.style.overflowX = "";
    cards.forEach((card) => {
      card.style.position = "";
      card.style.zIndex = "";
    });
  });
  return true;
}

// The nav's "Say Hello" arrives last in the nav, with its squash-and-stretch entrance.
// It only animates on the first page of a visit (see the <head> script); after that the nav is static.
function showNavCta(afterSeconds) {
  const nav = document.querySelector(".nav");
  const cta = nav && nav.querySelector(".nav__cta");
  if (!cta) return;
  const show = () => {
    cta.classList.add("is-visible");
    nav.classList.add("has-cta");
  };
  // The inline script in <head> decides whether this is the first page of the visit.
  if (document.documentElement.classList.contains("nav-seen")) return show();
  setTimeout(show, afterSeconds * 1000);
}

// Back button on project pages: go back through history if the visitor came from this site,
// otherwise follow the link (Home for projects, Brand Collections for collections).
function wireBackButton() {
  const back = document.querySelector("[data-back]");
  if (!back) return;
  back.addEventListener("click", (e) => {
    let fromSite = false;
    try { fromSite = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (err) {}
    if (fromSite && history.length > 1) {
      e.preventDefault();
      history.back();
    }
  });
}

// Light / dark switch. The initial theme is set by the inline script in each page's <head>.
function wireThemeSwitch() {
  const root = document.documentElement;
  const switches = document.querySelectorAll("[data-theme-toggle]");
  const sync = () => switches.forEach((s) => s.setAttribute("aria-checked", String(root.dataset.theme === "dark")));

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  switches.forEach((s) =>
    s.addEventListener("click", () => {
      root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem("gv-theme", root.dataset.theme); } catch (e) {}
      sync();
      // The knob stretches as it slides across, then squashes and springs back round when it lands.
      const thumb = s.querySelector(".theme-switch__thumb");
      if (thumb && !reduceMotion.matches) {
        thumb.animate(
          [{ scale: "1 1" }, { scale: "1.3 0.88", offset: 0.35 }, { scale: "0.94 1.06", offset: 0.7 }, { scale: "1 1" }],
          { duration: 550, easing: "ease-out" }
        );
      }
    })
  );
  sync();
}

function wireContactLinks() {
  document.querySelectorAll("[data-contact='email']").forEach((a) => (a.href = `mailto:${CONTACT.email}`));
  document.querySelectorAll("[data-contact='linkedin']").forEach((a) => {
    a.href = CONTACT.linkedin;
    a.target = "_blank";
    a.rel = "noopener";
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  playCardArrival();
  wireNav();
  wireBackButton();
  wireNavReveals();
  wireBrandSwap();
  wireHeadlineRotator();
  wireCtaBlobs();
  wireThemeSwitch();

  // A locked collection page stays hidden (see .is-gated in styles.css) until the password is entered.
  if (document.body.dataset.page === "collection") {
    const brand = brandBySlug(param("brand")) || BRANDS[0];
    if (isLocked(brand) && !isUnlocked()) {
      const ok = await openGate(brand);
      if (!ok) {
        location.replace("index.html");
        return;
      }
    }
    document.documentElement.classList.remove("is-gated");
  }

  wireContactLinks();
  wireLockedLinks();

  const panels = document.querySelector("[data-panels]");
  if (panels) {
    renderPanels(panels);
    wireCardStack();
  }

  // About: all three projects in one row, as the next step after reading about Gabe.
  const allProjects = document.querySelector("[data-all-projects]");
  if (allProjects) renderMoreProjects(allProjects, null, (p) => `project.html?p=${p.slug}`, "Capabilities at glance", { asTag: true });

  // Home and About cards open their project in the modal. Wired before wireCardEnter, so the modal
  // takes the About cards' clicks instead of the full-page card transition.
  if (panels || allProjects) wireProjectModal();

  const brandCards = document.querySelector("[data-brand-cards]");
  if (brandCards) renderBrandCards(brandCards);

  // Must come after wireLockedLinks so a locked card's gate gets the click first.
  wireCardEnter();
  wireVideoHeroes();

  const rows = document.querySelector("[data-brand-rows]");
  if (rows) renderBrandRows(rows);

  const page = document.body.dataset.page;

  if (page === "project") {
    const idx = Math.max(0, PROJECTS.findIndex((p) => p.slug === param("p")));
    const project = PROJECTS[idx];
    applyCaseTemplate(document, project.slug);
    fillCaseStudy(brandBySlug(project.brand), `${project.name || projectTitle(project)} · ${brandBySlug(project.brand).name}`);

    const more = document.querySelector("[data-more-projects]");
    if (more) renderMoreProjects(more, project.slug, (p) => `project.html?p=${p.slug}`);
  }

  if (page === "collection") {
    const brand = brandBySlug(param("brand")) || BRANDS[0];
    fillCaseStudy(brand, `${brand.name} collection`);
    const rows = document.querySelector("[data-brand-rows]");
    if (rows) renderBrandRows(rows, brand.slug);
  }

  if (document.body.dataset.page === "home") playHeroIntro();
  revealPage();
  // Say Hello is the last thing to arrive in the nav: a beat after the nav itself, independent of the
  // page's fade-in. After a card transition it waits for the card colour (which covers the nav) to clear.
  showNavCta(document.documentElement.classList.contains("is-entering") ? 1.1 : 0.4);
});
