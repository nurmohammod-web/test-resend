// Property Scanner landing page behaviour

// ---------- Scroll reveal ----------
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const noAnim = new URLSearchParams(location.search).has("noanim");

if (noAnim) {
  document.documentElement.style.scrollBehavior = "auto";
  const style = document.createElement("style");
  style.textContent = ".hero { min-height: 900px !important; }";
  document.head.appendChild(style);
  if (location.hash) {
    const target = document.querySelector(location.hash);
    if (target) target.scrollIntoView();
  }
}

if (!reduceMotion && !noAnim && "IntersectionObserver" in window) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.2 }
  );
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
} else {
  document.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-visible"));
}

// ---------- Form tabs ----------
const tabs = document.querySelectorAll(".form-tab");
const panels = {
  "tab-mover": document.getElementById("form-mover"),
  "tab-agent": document.getElementById("form-agent"),
};

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((t) => {
      const active = t === tab;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", String(active));
      panels[t.id].hidden = !active;
      panels[t.id].classList.toggle("is-active", active);
    });
  });
});

// ---------- Form submission ----------
// Submissions are emailed to the team via Resend (see /api/subscribe.js).
const ENDPOINT = "/api/subscribe";

function validate(form) {
  let ok = true;
  form.querySelectorAll("input[required]").forEach((input) => {
    const field = input.closest(".field");
    const error = field.querySelector(".field-error");
    const valid =
      input.type === "email"
        ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim())
        : input.value.trim().length > 1;
    field.classList.toggle("has-error", !valid);
    if (error) error.hidden = valid;
    if (!valid) ok = false;
  });
  return ok;
}

document.querySelectorAll(".capture-form").forEach((form) => {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!validate(form)) return;

    const data = Object.fromEntries(new FormData(form).entries());
    data.audience = form.id === "form-agent" ? "agent" : "mover";

    const button = form.querySelector("button[type=submit]");
    button.disabled = true;
    button.textContent = "One moment";

    try {
      if (ENDPOINT) {
        const res = await fetch(ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          throw new Error(payload.error || "Request failed");
        }
      }
      document.querySelectorAll(".capture-form").forEach((f) => (f.hidden = true));
      document.querySelector(".form-tabs").hidden = true;
      document.querySelector(".form-success").hidden = false;
    } catch (err) {
      button.disabled = false;
      button.textContent = form.id === "form-agent" ? "Register my agency" : "Claim my founding place";
      const note = form.querySelector(".form-note");
      note.textContent = err.message || "Something went wrong. Please try again.";
      note.style.color = "#ff8a7a";
    }
  });
});
