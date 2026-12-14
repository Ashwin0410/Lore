// renders a lesson card's middle area, matching the V2 lesson artboard

window.Cards = window.Cards || {};

Cards.lesson = function (card, ctx) {
  const parts = [];

  parts.push(`<span class="lesson-title">${Store.esc(card.title || "")}</span>`);

  if (card.body) parts.push(`<span class="lesson-body">${Store.esc(card.body)}</span>`);

  if (card.bubble) {
    parts.push(`
      <div class="bubble-row">
        ${Store.mascot(ctx.channel, 56, "speak")}
        <div class="bubble">${Store.esc(card.bubble)}</div>
      </div>`);
  }

  if (card.code) {
    const lines = String(card.code).split("\n").map(l => `<div>${Store.hl(l)}</div>`).join("");
    const out = card.output !== undefined && card.output !== null
      ? `<div class="out-row"><span class="out-label">output  </span><span class="out-val">${Store.esc(card.output)}</span></div>`
      : "";
    parts.push(`<div class="code-panel">${lines}${out}</div>`);
  }

  if (card.steps && card.steps.length) {
    const rows = card.steps.map(s => `<div class="mstep">${Store.esc(s)}</div>`).join("");
    parts.push(`<div class="steps-panel">${rows}</div>`);
  }

  if (card.note) parts.push(`<span class="lesson-note">${Store.esc(card.note)}</span>`);
  if (card.more) parts.push(`<span class="lesson-more">${Store.esc(card.more)}</span>`);

  return `<div class="card-mid">${parts.join("")}</div>
    <div class="swipe-hint">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke-width="2.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M18 15l-6-6-6 6"/></svg>
      <span>${Store.esc(ctx.hint || "swipe to keep going")}</span>
    </div>`;
};