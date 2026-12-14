// type in card: the explainer. the only typing in the app. graded kindly by the API.

window.Cards = window.Cards || {};

Cards.type_in = function (card, ctx) {
  return `<div class="card-mid">
      <span class="ex-title">${Store.esc(card.prompt)}</span>
      <span class="ex-sub">Your own words. Like you're telling a friend. A few sentences is plenty.</span>
      <textarea class="typein" placeholder="write it here"></textarea>
      <div class="grade-box hidden"></div>
    </div>
    <div class="checkbar">
      <span class="swipe-note"></span>
      <button class="check-btn" disabled>Send
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg>
      </button>
    </div>`;
};

Cards.type_in.mount = function (el, card, ctx) {
  const ta = el.querySelector(".typein");
  const btn = el.querySelector(".check-btn");
  const box = el.querySelector(".grade-box");
  let solved = false;

  ta.addEventListener("input", () => { if (!solved) btn.disabled = ta.value.trim().length < 15; });

  async function submit() {
    if (solved || ta.value.trim().length < 15) return;
    btn.disabled = true;
    btn.textContent = "thinking";
    Store.log("explainer_submitted", { card: card.id, length: ta.value.length });
    let res;
    try {
      res = await API.grade(card.prompt, card.rubric || [], ta.value.trim());
    } catch (e) {
      res = { feedback: "Could not grade right now, but your explanation counts. Keep going.", score: null };
    }
    solved = true;
    box.innerHTML = `${Store.esc(res.feedback || "")}${res.score ? ` <span class="grade-score">${Store.esc(res.score)}/10</span>` : ""}`;
    box.classList.remove("hidden");
    ta.setAttribute("readonly", "readonly");
    ctx.onAnswer(true);
    btn.disabled = false;
    btn.innerHTML = "Next";
    btn.onclick = () => ctx.next();
    ctx.celebrateSmall(btn);
  }

  btn.onclick = submit;
  el._check = submit;
  el._solved = () => solved;
};