// parsons card: drag code blocks into slots. matches the V2 exercise artboard.

window.Cards = window.Cards || {};

Cards.grip = `<svg class="grip" width="10" height="14" viewBox="0 0 10 14" aria-hidden="true">
  <circle cx="2.5" cy="2.5" r="1.4" fill="#C9C1B2"/><circle cx="7.5" cy="2.5" r="1.4" fill="#C9C1B2"/>
  <circle cx="2.5" cy="7" r="1.4" fill="#C9C1B2"/><circle cx="7.5" cy="7" r="1.4" fill="#C9C1B2"/>
  <circle cx="2.5" cy="11.5" r="1.4" fill="#C9C1B2"/><circle cx="7.5" cy="11.5" r="1.4" fill="#C9C1B2"/>
</svg>`;

Cards.shuffle = function (arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

Cards.blockEl = function (text, id, mono) {
  const inner = mono === false ? Store.esc(text) : `<code>${Store.hl(text)}</code>`;
  return `<div class="block" data-id="${Store.esc(id)}">${Cards.grip}<span>${inner}</span></div>`;
};

Cards.parsons = function (card, ctx) {
  const slots = [];
  for (let i = 0; i < card.slots; i++) {
    slots.push(`<div class="slot" data-placeholder="drop line ${i + 1} here">drop line ${i + 1} here</div>`);
  }
  const blocks = Cards.shuffle(card.blocks).map((b, i) => Cards.blockEl(b.text, "b" + i + "_" + (b.slot === null ? "x" : b.slot)));
  const hasTrap = card.blocks.some(b => b.slot === null);

  return `<div class="card-mid">
      <span class="ex-title">${Store.esc(card.prompt)}</span>
      <span class="ex-sub">Drag the blocks into the right order.</span>
      <div class="slots">${slots.join("")}</div>
      <span class="tray-label">YOUR BLOCKS</span>
      <div class="tray">${blocks.join("")}</div>
      ${hasTrap ? `<span class="trap-hint">Careful: not every block belongs.</span>` : ""}
      <div class="why-line hidden"></div>
    </div>
    <div class="checkbar">
      <button class="why-tap">${card.hint && ctx.hintAllowed !== false ? "hint" : ""}</button>
      <span class="swipe-note">or swipe up to check</span>
      <button class="check-btn" disabled>Check
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg>
      </button>
    </div>`;
};

Cards.parsons.mount = function (el, card, ctx) {
  const tray = el.querySelector(".tray");
  const slotEls = [...el.querySelectorAll(".slot")];
  const btn = el.querySelector(".check-btn");
  const whyLine = el.querySelector(".why-line");
  const hintBtn = el.querySelector(".why-tap");
  let solved = false;
  let wrongTries = 0;

  const d = Drag.make({
    tray, slots: slotEls,
    onChange() { if (!solved) btn.disabled = !d.full(); },
  });

  if (hintBtn && card.hint && ctx.hintAllowed !== false) {
    hintBtn.onclick = () => {
      whyLine.textContent = card.hint;
      whyLine.classList.remove("hidden");
      Store.log("hint_used", { card: card.id });
    };
  }

  function check() {
    if (solved || !d.full()) return;
    const placement = d.placement();
    let allGood = true;
    slotEls.forEach((s, i) => {
      const id = placement[i] || "";
      const want = String(i + 1);
      const got = id.split("_")[1];
      const good = got === want;
      s.classList.toggle("good", good);
      s.classList.toggle("bad", !good);
      if (!good) allGood = false;
    });
    ctx.onAnswer(allGood);
    if (allGood) {
      solved = true;
      whyLine.textContent = card.why || "";
      if (card.why) whyLine.classList.remove("hidden");
      btn.innerHTML = "Next";
      btn.onclick = () => ctx.next();
      el.querySelector(".swipe-note").textContent = "or swipe up for next";
      ctx.celebrateSmall(btn);
    } else {
      wrongTries++;
      setTimeout(() => slotEls.forEach(s => s.classList.remove("bad")), 700);
      if (wrongTries >= 2 && card.hint && ctx.hintAllowed !== false) {
        whyLine.textContent = card.hint;
        whyLine.classList.remove("hidden");
      }
    }
  }

  btn.onclick = check;
  el._check = check;
  el._solved = () => solved;
};