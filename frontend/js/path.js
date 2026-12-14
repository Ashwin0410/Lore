// the path tab: episode style channel rows, exactly like the V2 path artboard

const PathTab = {
  async show() {
    const screen = document.getElementById("screen");
    if (!Store.courses.length) Store.courses = await API.courses();
    const courses = Store.courses;
    const total = courses.length;
    const done = courses.filter(c => c.completed).length;
    const stars = courses.reduce((a, c) => a + c.stars, 0);
    const current = courses.find(c => !c.completed);

    // group courses by channel, keep curriculum order
    const channels = [];
    const byName = {};
    courses.forEach(c => {
      const key = c.channel.name;
      if (!byName[key]) { byName[key] = { name: key, channel: c.channel, courses: [] }; channels.push(byName[key]); }
      byName[key].courses.push(c);
    });

    const currentChannel = current ? current.channel.name : null;
    let passedCurrent = false;

    const rows = channels.map(ch => {
      const color = ch.channel.color;
      const chDone = ch.courses.every(c => c.completed);
      const chStars = ch.courses.reduce((a, c) => a + c.stars, 0);
      const isCurrent = ch.name === currentChannel;
      if (isCurrent) passedCurrent = true;

      if (isCurrent) {
        const cur = ch.courses.find(c => !c.completed);
        const pct = cur.total_cards ? Math.round(100 * cur.card_index / cur.total_cards) : 0;
        return `<div class="path-row current" data-id="${cur.id}">
          ${Store.mascot(ch.channel, 44)}
          <div class="pr-mid">
            <div style="display:flex;align-items:baseline;gap:8px">
              <span class="pr-name">${Store.esc(ch.name)}</span>
              <span class="pr-meta" style="color:${color}">${Store.esc(cur.title)} · you are here</span>
            </div>
            <div style="height:7px;width:170px;border-radius:4px;background:#E3DCCE"><div style="height:7px;width:${pct}%;border-radius:4px;background:${color}"></div></div>
          </div>
          <button class="resume-chip" style="background:${color}">Resume</button>
        </div>`;
      }

      if (!passedCurrent || chDone) {
        const segs = ch.courses.map(c =>
          `<span><i style="background:${c.completed ? color : "transparent"};width:${c.total_cards ? Math.round(100 * c.card_index / c.total_cards) : 0}%"></i></span>`
        ).join("");
        const meta = `${ch.courses.length} course${ch.courses.length > 1 ? "s" : ""} · ${ch.courses.filter(c => c.completed).length} badges · ${chStars} stars`;
        return `<div class="path-row" data-id="${ch.courses[0].id}">
          ${Store.mascot(ch.channel, 44)}
          <div class="pr-mid">
            <div style="display:flex;align-items:baseline;gap:8px">
              <span class="pr-name">${Store.esc(ch.name)}</span>
              <span class="pr-meta">${meta}</span>
            </div>
            <div class="course-segs">${segs}</div>
          </div>
          ${chDone ? `<span class="done-tag" style="color:${color}">done</span>` : ""}
        </div>`;
      }

      // locked future channel
      return `<div class="path-row locked">
        <span class="lock-box"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span>
        <div style="display:flex;flex-direction:column">
          <span class="pr-name">${Store.esc(ch.name)}</span>
          <span class="pr-meta" style="color:var(--gray-3)">${ch.courses.length} course${ch.courses.length > 1 ? "s" : ""} · unlocks ahead</span>
        </div>
      </div>`;
    }).join("");

    screen.innerHTML = `<div class="screen">
      <div class="path-head">
        <span class="path-title">Your path: Zero to ML</span>
        <span class="path-stats">${done} of ${total} courses · ${done} badges · ${stars} stars</span>
        <div class="path-bar"><div style="width:${total ? Math.round(100 * done / total) : 0}%"></div></div>
      </div>
      <div class="path-list">${rows}</div>
    </div>`;

    screen.querySelectorAll(".path-row[data-id]").forEach(row => {
      row.onclick = () => CourseScreen.show(row.dataset.id);
    });
    screen.querySelectorAll(".resume-chip").forEach(b => b.onclick = (e) => {
      e.stopPropagation();
      App.showTab("feed", e.target.closest(".path-row").dataset.id);
    });
  },
};