// me tab: streak, badges, stars, trophies, cheat sheets, logout

const Profile = {
  async show() {
    const screen = document.getElementById("screen");
    screen.innerHTML = `<div class="screen"><span class="pr-sub">loading...</span></div>`;
    const me = await API.me();
    Store.user = me;
    if (!Store.courses.length) Store.courses = await API.courses();
    const byId = {};
    Store.courses.forEach(c => byId[c.id] = c);

    const totalStars = Object.values(me.stars || {}).reduce((a, b) => a + b, 0);
    const trophies = Object.keys(me.trophies || {}).length;

    const badges = (me.badges || []).map(id => {
      const c = byId[id];
      if (!c) return "";
      return `<div class="badge-item">${Cards.badgeSeal(c.channel.color, c.title, 80)}<span>${Store.esc(c.title)}</span></div>`;
    }).join("");

    const sheets = (me.sheets || []).map(id => {
      const c = byId[id];
      if (!c) return "";
      return `<button class="sheet-item" data-id="${id}">${Store.mascot(c.channel, 28)} ${Store.esc(c.title)} cheat sheet</button>`;
    }).join("");

    screen.innerHTML = `<div class="screen">
      <div class="me-head">
        <span class="me-name">${Store.esc(me.name || "you")}</span>
        <span class="me-sub">${Store.esc(me.email)}</span>
      </div>
      <div class="me-stats">
        <div class="me-stat"><b>${me.streak}</b><span>day streak</span></div>
        <div class="me-stat"><b>${me.courses_done}</b><span>badges</span></div>
        <div class="me-stat"><b>${totalStars}</b><span>stars</span></div>
        <div class="me-stat"><b>${trophies}</b><span>trophies</span></div>
      </div>
      <span class="me-section">BADGES</span>
      ${badges ? `<div class="badge-grid">${badges}</div>` : `<span class="pr-sub">Finish your first course and it lands here.</span>`}
      <span class="me-section">CHEAT SHEETS</span>
      ${sheets || `<span class="pr-sub">One per finished course. Your pocket notes.</span>`}
      <button class="logout">log out</button>
    </div>`;

    screen.querySelectorAll(".sheet-item[data-id]").forEach(b => b.onclick = async () => {
      const course = await API.course(b.dataset.id);
      Cheatsheet.show(course);
    });
    screen.querySelector(".logout").onclick = () => {
      Store.flush(true);
      API.setToken("");
      location.reload();
    };
  },
};