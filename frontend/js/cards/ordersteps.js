// order steps card: drag step tiles into order. the math workhorse.

window.Cards = window.Cards || {};

Cards.order_steps = function (card, ctx) {
  const n = card.tiles.filter(t => t.position !== null).length;
  const slots = [];
  for (let i = 0; i < n; i++) {
    slots.push(`<div class="slot" data-placeholder="step ${i + 1}">step ${i + 1}</div>`);
  }
  const tiles = Cards.shuffle(card.tiles).map((t, i) =>
    `<div class="block" data-id="t${i}_${t.position === null ? "x" : t.position}"><span style="font-family: Georgia, serif; font-size: 16px">${Store.esc(t.text)}</span></div>`
  );
  const hasTrap = card.tiles.some(t => t.position === null);

  return `<div class="card-mid">
      <span class="ex-title">${Store.esc(card.prompt)}</span>
      <span class="ex-sub">Drag the steps into order, one move at a time.</span>
      <div class="slots">${slots.join("")}</div>
      <span class="tray-label">YOUR STEPS</span>
      <div class="tray">${tiles.join("")}</div>
      ${hasTrap ? `<span class="trap-hint">Careful: not every step belongs.</span>` : ""}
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

Cards.order_steps.mount = function (el, card, ctx) {
  // identical logic to parsons: slot i wants position i+1
  Cards.parsons.mount(el, { ...card, blocks: card.tiles.map(t => ({ text: t.text, slot: t.position })), slots: card.tiles.filter(t => t.position !== null).length }, ctx);
};