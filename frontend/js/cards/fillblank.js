// fill blank card: a code line with one hole, drag or tap a chip into it.

window.Cards = window.Cards || {};

Cards.fill_blank = function (card, ctx) {
  const tpl = Store.esc(card.template).replace("{{1}}", `<span class="blank-gap" data-placeholder=""></span>`);
  const chips = Cards.shuffle(card.chips).map((c, i) =>
    `<div class="block" data-id="c${i}_${c.correct ? "1" : "0"}"><code>${Store.hl(c.text)}</code></div>`
  );
  return `<div class="card-mid">
      <span class="ex-title">${Store.esc(card.prompt)}</span>
      <span class="ex-sub">Drag the right piece into the gap, or tap it.</span>
      <div class="template-line">${tpl}</div>
      <span class="tray-label">YOUR PIECES</span>
      <div class="tray">${chips.join("")}</div>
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

Cards.fill_blank.mount = function (el, card, ctx) {
  const tray = el.querySelector(".tray");
  const gap = el.querySelector(".blank-gap");
  const btn = el.querySelector(".check-btn");
  const whyLine = el.querySelector(".why-line");
  const hintBtn = el.querySelector(".why-tap");
  let solved = false;
  let wrongTries = 0;

  const d = Drag.make({
    tray, slots: [gap],
    onChange() {
      gap.classList.toggle("filled", !!gap.querySelector(".block"));
      if (!solved) btn.disabled = !gap.querySelector(".block");
    },
  });

  if (hintBtn && card.hint && ctx.hintAllowed !== false) {
    hintBtn.onclick = () => {
      whyLine.textContent = card.hint;
      whyLine.classList.remove("hidden");
      Store.log("hint_used", { card: card.id });
    };
  }

  function check() {
    const block = gap.querySelector(".block");
    if (solved || !block) return;
    const good = block.dataset.id.endsWith("_1");
    ctx.onAnswer(good);
    if (good) {
      solved = true;
      gap.classList.add("good");
      whyLine.textContent = card.why || "";
      if (card.why) whyLine.classList.remove("hidden");
      btn.innerHTML = "Next";
      btn.onclick = () => ctx.next();
      el.querySelector(".swipe-note").textContent = "or swipe up for next";
      ctx.celebrateSmall(btn);
    } else {
      wrongTries++;
      gap.classList.add("bad");
      setTimeout(() => {
        gap.classList.remove("bad", "filled");
        tray.appendChild(block);
        btn.disabled = true;
      }, 700);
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