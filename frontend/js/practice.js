// practice tab: pick a course, run star sessions from its question pool

const Practice = {
  async show() {
    const screen = document.getElementById("screen");
    if (!Store.courses.length) Store.courses = await API.courses();
    const started = Store.courses.filter(c => c.card_index > 0 || c.completed || c.stars > 0);
    const rows = started.map(c => {
      const color = c.channel.color;
      const next = c.stars >= 5 ? "all 5 stars earned" : `practicing for star ${c.stars + 1}`;
      return `<div class="pr-course" data-id="${c.id}">
        ${Store.mascot(c.channel, 44)}
        <div>
          <div class="pc-name">${Store.esc(c.title)}</div>
          <div style="display:flex;gap:3px;padding:3px 0">${[1,2,3,4,5].map(i => Store.starIcon(i <= c.stars, 18)).join("")}</div>
          <div class="pc-meta">${next}</div>
        </div>
        <button class="pr-start" style="background:${color}" ${c.stars >= 5 ? "disabled" : ""}>Practice</button>
      </div>`;
    }).join("");

    screen.innerHTML = `<div class="screen">
      <div class="pr-head">
        <span class="pr-title">Practice</span>
        <span class="pr-sub">Stars are earned here, and only here. No penalties, ever.</span>
      </div>
      ${rows || `<span class="pr-sub">Start a course in the feed first, then come back to sharpen it.</span>`}
    </div>`;

    screen.querySelectorAll(".pr-start").forEach(b => b.onclick = (e) => {
      const id = e.target.closest(".pr-course").dataset.id;
      this.run(id);
    });
  },

  async run(courseId) {
    const course = await API.course(courseId);
    const head = course.course;
    const mine = Store.courses.find(c => c.id === courseId) || { stars: 0 };
    let nextStar = Math.min((mine.stars || 0) + 1, 5);
    Store.setAccent(head.channel.color);

    let pool = course.practice.filter(c => (c.star || 1) === nextStar);
    if (!pool.length) pool = course.practice.slice();
    let queue = Cards.shuffle(pool);
    let qi = 0;
    let progress = { correct: 0, target: 0, days: 0 };

    const screen = document.getElementById("screen");
    screen.innerHTML = `<div class="feed" style="scroll-snap-type:none;overflow:hidden"></div>`;
    const feedEl = screen.querySelector(".feed");
    const self = this;

    function headerHtml() {
      const need = progress.target ? `${progress.correct} of ${progress.target} correct` : `star ${nextStar} run`;
      const dayNote = nextStar === 5 ? ` · day ${Math.max(progress.days, 1)} of 3+` : "";
      return `<div class="card-head">
          ${Store.mascot(head.channel, 34)}
          <span class="head-title">${Store.esc(head.title)} practice</span>
          <span class="head-count">${need}${dayNote}</span>
        </div>
        <div class="segments">${[1,2,3,4,5].map(i => `<span class="seg${i <= (mine.stars || 0) ? " on" : ""}"></span>`).join("")}</div>`;
    }

    function nextCard() {
      if (!queue.length) queue = Cards.shuffle(pool);
      if (qi >= queue.length) { queue = Cards.shuffle(pool); qi = 0; }
      const card = queue[qi++];
      const div = document.createElement("div");
      div.className = "card";
      const ctx = {
        channel: head.channel,
        accent: head.channel.color,
        courseId: head.id,
        courseTitle: head.title,
        context: "practice",
        hintAllowed: nextStar < 5,
        onAnswer(correct) {
          Store.log("card_answer", { card: card.id, correct, context: "practice" });
          API.attempt(head.id, card.id, correct, "practice").then(res => {
            if (!res) return;
            progress = { correct: res.star_correct, target: res.star_target, days: res.star_days };
            div.querySelector(".head-count").textContent =
              `${res.star_correct} of ${res.star_target} correct` + (nextStar === 5 ? ` · day ${Math.max(res.star_days, 1)} of 3+` : "");
            if (res.star_earned) {
              mine.stars = res.star_earned;
              Celebration.starEarned(res.star_earned, head.title, head.channel.color);
              nextStar = Math.min(mine.stars + 1, 5);
              pool = course.practice.filter(c => (c.star || 1) === nextStar);
              if (!pool.length) pool = course.practice.slice();
              queue = Cards.shuffle(pool); qi = 0;
            }
          }).catch(() => {});
          if (!correct) {
            // the same concept returns later in the round
            queue.splice(Math.min(qi + 2 + Math.floor(Math.random() * 3), queue.length), 0, card);
          }
        },
        next() { nextCard(); },
        celebrateSmall(el) { Celebration.sparkleAt(el); },
        finish() { self.show(); },
      };
      div.innerHTML = headerHtml() +
        `<button class="why-tap" style="align-self:flex-start;padding-top:6px">exit practice</button>` +
        Cards[card.type](card, ctx);
      feedEl.innerHTML = "";
      feedEl.appendChild(div);
      div.querySelector(".why-tap").onclick = () => self.show();
      const r = Cards[card.type];
      if (r.mount) r.mount(div, card, ctx);
    }

    Store.log("practice_started", { course: courseId, star: nextStar });
    nextCard();
  },
};