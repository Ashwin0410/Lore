// result card: the full screen celebration at the end of a course or section.

window.Cards = window.Cards || {};

Cards.badgeSeal = function (accent, label, size) {
  const s = size || 112;
  return `<svg viewBox="0 0 120 120" width="${s}" height="${s}" role="img" aria-label="${Store.esc(label)} badge">
    <circle cx="60" cy="60" r="54" fill="#FFFDF9"/>
    <circle cx="60" cy="60" r="46" fill="none" stroke="${accent}" stroke-width="2.5" stroke-dasharray="4 5"/>
    <path d="M60 30 l7 14 15 2 -11 11 3 15 -14 -7 -14 7 3 -15 -11 -11 15 -2 Z" fill="#E3A818"/>
    <text x="60" y="96" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="800" font-size="13" fill="#26231E">${Store.esc(label.toUpperCase())}</text>
  </svg>`;
};

Cards.result = function (card, ctx) {
  const accent = ctx.accent;
  const isCourse = card.kind === "course_complete";
  const title = isCourse ? "Course complete!" : card.kind === "section_complete" ? "Section done!" : "Nice work!";
  const badge = isCourse && card.award && card.award.startsWith("badge:")
    ? `<div style="display:flex;flex-direction:column;align-items:center;gap:8px;padding:6px 0">
         ${Cards.badgeSeal(accent, ctx.courseTitle)}
         <span class="cb-label">badge earned · practice for stars</span>
       </div>`
    : "";
  return `<div class="celebrate" style="position:relative;inset:auto;height:100%;background:${accent};margin:-18px -24px -22px -24px;width:auto">
      <div class="confetti"></div>
      ${Store.mascot({ name: "", color: "#FFFDF9" }, 120, "cheer")}
      <span class="cb-title">${Store.esc(title)}</span>
      <span class="cb-sub">${Store.esc(card.message || "")}</span>
      ${badge}
      <div style="display:flex;flex-direction:column;gap:10px;width:100%;max-width:300px;padding-top:4px">
        ${isCourse ? `<button class="cb-primary share-btn" style="color:${accent}">Share your badge</button>` : ""}
        <button class="cb-secondary go-btn">${Store.esc(card.next_label || "Keep scrolling")}</button>
      </div>
    </div>`;
};

Cards.result.mount = function (el, card, ctx) {
  Celebration.confettiInto(el.querySelector(".confetti"));
  const share = el.querySelector(".share-btn");
  if (share) {
    share.onclick = async () => {
      Store.log("share_tapped", { card: card.id });
      const text = `I just finished ${ctx.courseTitle} on Lore. Make every scroll count.`;
      if (navigator.share) { try { await navigator.share({ text }); } catch (e) {} }
      else { share.textContent = "Sharing images coming soon"; }
    };
  }
  el.querySelector(".go-btn").onclick = () => ctx.finish();
  el._solved = () => true;
};