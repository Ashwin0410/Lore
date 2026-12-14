// sparkles, confetti and the star earned takeover

const Celebration = {
  colors: ["#F5D889", "#FFFDF9", "#F0A8B8", "#A8C8F0"],

  sparkleAt(el) {
    const r = el.getBoundingClientRect();
    const s = document.createElement("div");
    s.className = "sparkle";
    s.textContent = "✦";
    s.style.left = (r.left + r.width / 2 - 13) + "px";
    s.style.top = (r.top - 30) + "px";
    s.style.color = "#E3A818";
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 750);
  },

  confettiInto(container, n) {
    if (!container) return;
    const count = n || 26;
    let html = "";
    for (let i = 0; i < count; i++) {
      const c = this.colors[i % this.colors.length];
      const left = Math.random() * 100;
      const delay = Math.random() * 1.2;
      const dur = 2.2 + Math.random() * 1.8;
      const round = Math.random() < 0.3 ? " class='round'" : "";
      html += `<i${round} style="left:${left}%;background:${c};animation-duration:${dur}s;animation-delay:${delay}s"></i>`;
    }
    container.innerHTML = html;
  },

  starEarned(star, courseTitle, accent) {
    const overlay = document.getElementById("overlay");
    const div = document.createElement("div");
    div.className = "celebrate";
    div.style.background = accent;
    div.innerHTML = `
      <div class="confetti"></div>
      ${Store.mascot({ name: "", color: "#FFFDF9" }, 110, "cheer")}
      <span class="cb-title">Star ${star}!</span>
      <div style="display:flex;gap:6px">${[1,2,3,4,5].map(i => Store.starIcon(i <= star, 34)).join("")}</div>
      <span class="cb-sub">${Store.esc(courseTitle)} just got sharper. ${star === 5 ? "Permanent. That one can never be taken away." : "Keep practicing for the next one."}</span>
      <button class="cb-primary" style="color:${accent}">Keep going</button>`;
    overlay.appendChild(div);
    this.confettiInto(div.querySelector(".confetti"));
    div.querySelector(".cb-primary").onclick = () => div.remove();
    Store.log("star_earned_shown", { star });
  },
};