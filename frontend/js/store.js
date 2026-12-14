// app state, event queue, and small shared helpers

const Store = {
  user: null,          // {name, email, streak, badges, stars, trophies}
  courses: [],         // course list with progress merged
  course: null,        // full JSON of the open course
  tab: "feed",

  // ---- channel look ----
  channelColor(name) {
    const map = {
      "python": "#2E7D5B", "numpy": "#4668C8", "pandas": "#5A7DE0",
      "numbers": "#EF6C45", "derivatives": "#0EA5E9", "algebra": "#F59E0B",
      "linear algebra": "#F59E0B", "ml": "#14B8A6", "machine learning": "#14B8A6",
      "dl": "#8B5CF6", "deep learning": "#8B5CF6",
    };
    return map[(name || "").toLowerCase()] || "#2E7D5B";
  },

  setAccent(color) {
    document.documentElement.style.setProperty("--accent", color);
  },

  // ---- mascots, drawn from the locked artboards ----
  mascot(channel, size, mood) {
    const color = typeof channel === "object" ? channel.color : this.channelColor(channel);
    const name = (typeof channel === "object" ? channel.name : channel) || "";
    const square = ["numpy", "pandas"].includes(name.toLowerCase());
    const dark = square ? "#13204A" : "#122B20";
    const s = size || 34;
    const body = square
      ? `<rect x="10" y="12" width="44" height="44" rx="14" fill="${color}"/>`
      : `<path d="M32 6 C14 6 8 20 8 34 C8 50 18 58 32 58 C46 58 56 50 56 34 C56 20 50 6 32 6 Z" fill="${color}"/>`;
    let face;
    if (mood === "cheer") {
      face = `<path d="M20 29 Q24 25 28 29" stroke="${dark}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <path d="M36 29 Q40 25 44 29" stroke="${dark}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <ellipse cx="32" cy="42" rx="7" ry="8" fill="${dark}"/>
        <ellipse cx="32" cy="46" rx="4" ry="3.5" fill="#D86558"/>`;
    } else if (mood === "speak") {
      face = `<circle cx="24" cy="30" r="4.5" fill="#fff"/><circle cx="40" cy="30" r="4.5" fill="#fff"/>
        <circle cx="25" cy="31" r="2.2" fill="${dark}"/><circle cx="41" cy="31" r="2.2" fill="${dark}"/>
        <ellipse cx="32" cy="43" rx="5" ry="6" fill="${dark}"/>`;
    } else {
      face = `<circle cx="${square ? 25 : 24}" cy="${square ? 31 : 30}" r="4.5" fill="#fff"/><circle cx="${square ? 39 : 40}" cy="${square ? 31 : 30}" r="4.5" fill="#fff"/>
        <circle cx="${square ? 26 : 25}" cy="${square ? 32 : 31}" r="2.2" fill="${dark}"/><circle cx="${square ? 40 : 41}" cy="${square ? 32 : 31}" r="2.2" fill="${dark}"/>
        <path d="M${square ? 27 : 26} ${square ? 42 : 41} Q32 46 ${square ? 37 : 38} ${square ? 42 : 41}" stroke="${dark}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
    }
    return `<svg class="mascot" viewBox="0 0 64 64" width="${s}" height="${s}" aria-hidden="true">${body}${face}</svg>`;
  },

  starIcon(filled, size) {
    const s = size || 26;
    const fill = filled ? "#E3A818" : "none";
    const stroke = filled ? "#E3A818" : "#D8D1C4";
    return `<svg class="star-ico" width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8-6.1-3.5-6.1 3.5 1.4-6.8L2.2 9.1l6.9-.8z"/></svg>`;
  },

  // ---- tiny python highlighter -> spans with tk-* classes ----
  esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  },

  hl(code) {
    const kw = new Set(["def", "return", "if", "elif", "else", "for", "while", "in", "import", "from", "as", "class", "True", "False", "None", "and", "or", "not", "break", "continue", "pass", "with", "try", "except", "lambda"]);
    const fns = new Set(["print", "len", "range", "input", "int", "str", "float", "list", "dict", "set", "type", "sum", "min", "max", "sorted", "round", "abs", "greet"]);
    let out = "";
    const parts = String(code).split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|#[^\n]*)/g);
    for (const part of parts) {
      if (!part) continue;
      if (part[0] === '"' || part[0] === "'") { out += `<span class="tk-s">${this.esc(part)}</span>`; continue; }
      if (part[0] === "#") { out += `<span class="tk-c">${this.esc(part)}</span>`; continue; }
      out += this.esc(part).replace(/[A-Za-z_][A-Za-z_0-9]*|\d+\.?\d*/g, (w) => {
        if (kw.has(w)) return `<span class="tk-k">${w}</span>`;
        if (fns.has(w)) return `<span class="tk-f">${w}</span>`;
        if (/^\d/.test(w)) return `<span class="tk-n">${w}</span>`;
        return `<span class="tk-v">${w}</span>`;
      }).replace(/([()\[\]{}=+\-*/,:.<>%]+)/g, `<span class="tk-p">$1</span>`);
    }
    return out;
  },

  // ---- event queue, batched so we never spam the server ----
  _queue: [],
  log(type, payload) {
    this._queue.push({ type, payload: payload || {} });
    if (this._queue.length >= 15) this.flush();
  },
  async flush(keepalive) {
    if (!this._queue.length || !API.token) return;
    const batch = this._queue.splice(0, 100);
    try {
      await fetch("/api/events", {
        method: "POST",
        keepalive: !!keepalive,
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + API.token },
        body: JSON.stringify(batch),
      });
    } catch (e) {
      this._queue.unshift(...batch);
    }
  },
};

setInterval(() => Store.flush(), 12000);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") {
    Store.log("session_end", {});
    Store.flush(true);
  } else {
    Store.log("session_start", {});
  }
});