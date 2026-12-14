// boot, auth screen, tab switching. ties everything together.

const App = {
  icons: {
    feed: `<svg viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>`,
    path: `<svg viewBox="0 0 24 24"><path d="M1 6v16l7-4 8 4 7-4V2l-7 4-8-4-7 4z"/><path d="M8 2v16"/><path d="M16 6v16"/></svg>`,
    practice: `<svg viewBox="0 0 24 24"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>`,
    me: `<svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
  },

  async boot() {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
    document.querySelectorAll(".nav-btn").forEach(b => {
      b.querySelector(".nav-ico").outerHTML = this.icons[b.dataset.tab];
      b.onclick = () => this.showTab(b.dataset.tab);
    });
    if (API.token) {
      try {
        Store.user = await API.me();
        this.enter();
        return;
      } catch (e) { API.setToken(""); }
    }
    this.authScreen("signup");
  },

  enter() {
    document.getElementById("auth").classList.add("hidden");
    document.getElementById("app").classList.remove("hidden");
    Store.log("session_start", {});
    this.showTab("feed");
  },

  async showTab(tab, courseId) {
    Store.tab = tab;
    document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
    Store.log("tab_view", { tab });
    if (tab === "feed") {
      if (courseId) await Feed.open(courseId);
      else await Feed.openDefault();
    }
    if (tab === "path") await PathTab.show();
    if (tab === "practice") await Practice.show();
    if (tab === "me") await Profile.show();
  },

  authScreen(mode) {
    const auth = document.getElementById("auth");
    auth.classList.remove("hidden");
    document.getElementById("app").classList.add("hidden");
    const isSignup = mode === "signup";
    auth.innerHTML = `<div class="auth-box">
      <div class="auth-logo">Lore</div>
      <div class="auth-tag">make every scroll count</div>
      <div class="auth-err"></div>
      ${isSignup ? `<input class="a-name" placeholder="what should we call you" autocomplete="name">` : ""}
      <input class="a-email" type="email" placeholder="email" autocomplete="email">
      <input class="a-pass" type="password" placeholder="password (8+ characters)" autocomplete="${isSignup ? "new-password" : "current-password"}">
      <button class="auth-btn">${isSignup ? "Start scrolling" : "Log in"}</button>
      <div class="auth-alt">${isSignup ? "already have an account? <b>log in</b>" : "new here? <b>sign up</b>"}</div>
    </div>`;

    const err = auth.querySelector(".auth-err");
    const btn = auth.querySelector(".auth-btn");
    btn.onclick = async () => {
      const email = auth.querySelector(".a-email").value.trim();
      const pass = auth.querySelector(".a-pass").value;
      const name = isSignup ? auth.querySelector(".a-name").value.trim() : "";
      err.textContent = "";
      btn.disabled = true;
      try {
        const res = isSignup ? await API.signup(email, pass, name) : await API.login(email, pass);
        API.setToken(res.token);
        Store.user = null;
        this.enter();
      } catch (e) {
        err.textContent = e.message;
        btn.disabled = false;
      }
    };
    auth.querySelector(".auth-alt b").onclick = () => this.authScreen(isSignup ? "login" : "signup");
  },
};

window.addEventListener("DOMContentLoaded", () => App.boot());