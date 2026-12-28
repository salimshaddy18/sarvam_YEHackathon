// Each section arrives once, as it comes into view. Without this script, or for
// people who ask for less motion, everything is simply there.
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const parts = document.querySelectorAll("main > section, footer");
  const watcher = new IntersectionObserver(
    (seen) => {
      for (const { target, isIntersecting } of seen)
        if (isIntersecting) {
          target.classList.add("here");
          watcher.unobserve(target);
        }
    },
    { rootMargin: "0px 0px -25% 0px" },
  );
  for (const part of parts) {
    part.classList.add("arrives");
    watcher.observe(part);
  }
  // The credits sit at the very end, so they cannot come up any further.
  addEventListener("scroll", () => {
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 40)
      for (const part of parts) part.classList.add("here");
  }, { passive: true });
}

// The headline in the language they pick.
const line = document.querySelector(".tongues .line");
const picks = document.querySelectorAll(".langs button");
for (const pick of picks)
  pick.addEventListener("click", () => {
    line.textContent = pick.dataset.line;
    line.lang = pick.lang;
    for (const each of picks)
      each.setAttribute("aria-pressed", String(each === pick));
  });

// Until bookedin.apk is in this folder, say so instead of a broken download.
fetch("bookedin.apk", { method: "HEAD" })
  .then(({ status }) => {
    if (status !== 404) return;
    const [top, below] = document.querySelectorAll("[data-apk]");
    top.removeAttribute("download");
    top.href = "#get";
    below.removeAttribute("href");
    below.setAttribute("aria-disabled", "true");
    document.querySelector("[data-apk-note]").textContent =
      "The APK is on its way. Until then, open the live app in Chrome and choose Add to Home screen from its menu.";
  })
  .catch(() => {});

// Counts the visit on our own server. The browser is only a random number there.
if (location.protocol === "https:" && !navigator.webdriver)
  try {
    const visitor = localStorage.getItem("visitor") ?? crypto.randomUUID();
    localStorage.setItem("visitor", visitor);
    navigator.sendBeacon("https://bookedin-reads.vercel.app/api/visit", visitor);
  } catch {
    // The browser keeps nothing for us, so this visit goes uncounted.
  }
