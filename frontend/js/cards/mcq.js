// mcq card: one question, tap one answer, check.

window.Cards = window.Cards || {};

Cards.mcq = function (card, ctx) {
  const opts = Cards.shuffle(card.options).map(o =>
    `<button class="opt" data-id="${Store.esc(o.id)}">${o.code ? `<code>${Store.hl(o.text)}</code>` : Store.esc(o.text)}</button>`
  );
  return `<div class="card-mid">
      <span class="ex-title">${Store.esc(card.prompt)}</span>
      ${card.code ? `<div class="fixed-line">${Store.hl(card.code)}</div>` : ""}
      <div class="opts">${opts.join("")}</div>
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

Cards.mcq.mount = function (el, card, ctx) {
  const opts = [...el.querySelectorAll(".opt")];
  const btn = el.querySelector(".check-btn");
  const whyLine = el.querySelector(".why-line");
  const hintBtn = el.querySelector(".why-tap");
  let picked = null;
  let solved = false;
  let wrongTries = 0;

  opts.forEach(o => o.onclick = () => {
    if (solved) return;
    picked = o;
    opts.forEach(x => x.classList.remove("sel"));
    o.classList.add("sel");
    btn.disabled = false;
  });

  if (hintBtn && card.hint && ctx.hintAllowed !== false) {
    hintBtn.onclick = () => {
      whyLine.textContent = card.hint;
      whyLine.classList.remove("hidden");
      Store.log("hint_used", { card: card.id });
    };
  }

  function check() {
    if (solved || !picked) return;
    const good = picked.dataset.id === card.answer;
    ctx.onAnswer(good);
    if (good) {
      solved = true;
      picked.classList.remove("sel");
      picked.classList.add("good");
      whyLine.textContent = card.why || "";
      if (card.why) whyLine.classList.remove("hidden");
      btn.innerHTML = "Next";
      btn.onclick = () => ctx.next();
      el.querySelector(".swipe-note").textContent = "or swipe up for next";
      ctx.celebrateSmall(btn);
    } else {
      wrongTries++;
      picked.classList.add("bad");
      const was = picked;
      setTimeout(() => was.classList.remove("bad", "sel"), 700);
      picked = null;
      btn.disabled = true;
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