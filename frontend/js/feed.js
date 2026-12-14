// the scroll engine. builds the course feed, snaps card by card,
// locks the scroll on unsolved exercises, saves position after every card.

const Feed = {
  el: null,
  course: null,
  cards: [],
  idx: 0,
  saveTimer: null,

  async openDefault() {
    if (!Store.courses.length) Store.courses = await API.courses();
    const current = Store.courses.find(c => !c.completed) || Store.courses[0];
    if (current) await this.open(current.id);
  },

  async open(courseId) {
    const screen = document.getElementById("screen");
    screen.innerHTML = `<div class="screen"><span class="pr-sub">loading...</span></div>`;
    this.course = await API.course(courseId);
    Store.course = this.course;
    const head = this.course.course;
    const accent = head.channel.color;
    Store.setAccent(accent);

    const mine = Store.courses.find(c => c.id === courseId);
    const startAt = Math.min(mine ? mine.card_index : 0, this.course.feed.length - 1);

    this.cards = this.course.feed;
    this.groups = this.groupCounts();

    screen.innerHTML = `<div class="feed"></div>`;
    this.el = screen.querySelector(".feed");

    const frag = document.createDocumentFragment();
    this.cards.forEach((card, i) => {
      const div = document.createElement("div");
      div.className = "card";
      div.dataset.i = i;
      div.innerHTML = this.header(card, i) + this.renderCard(card, i);
      frag.appendChild(div);
    });
    this.el.appendChild(frag);

    // mount interactive cards
    this.cards.forEach((card, i) => {
      const renderer = Cards[card.type];
      if (renderer && renderer.mount) renderer.mount(this.el.children[i], card, this.ctx(card, i));
    });

    this.idx = startAt;
    this.el.scrollTop = startAt * this.el.clientHeight;
    this.el.addEventListener("scroll", () => this.onScroll(), { passive: true });
    this.wireSwipeCheck();
    Store.log("course_opened", { course: courseId, at: startAt });
  },

  // segments and counts are per concept group
  groupCounts() {
    const groups = {};
    this.cards.forEach((c, i) => {
      const key = c.concept || "end";
      if (!groups[key]) groups[key] = [];
      groups[key].push(i);
    });
    return groups;
  },

  header(card, i) {
    if (card.type === "result") return "";
    const head = this.course.course;
    const group = this.groups[card.concept || "end"] || [i];
    const pos = group.indexOf(i);
    const isLesson = card.type === "lesson";
    const label = isLesson ? `lesson ${pos + 1} of ${group.length}` : `${pos + 1} of ${group.length}`;
    const segs = group.map((gi, k) => `<span class="seg${k <= pos ? " on" : ""}"></span>`).join("");
    const conceptName = (head.concepts.find(c => c.id === card.concept) || {}).name;
    const title = conceptName ? `${head.title} · ${conceptName}` : head.title;
    return `<div class="card-head">${Store.mascot(head.channel, 34)}<span class="head-title">${Store.esc(title)}</span><span class="head-count">${label}</span></div>
      <div class="segments">${segs}</div>`;
  },

  renderCard(card, i) {
    const renderer = Cards[card.type];
    if (!renderer) return `<div class="card-mid"><span class="lesson-body">unknown card type: ${Store.esc(card.type)}</span></div>`;
    return renderer(card, this.ctx(card, i));
  },

  ctx(card, i) {
    const head = this.course.course;
    const self = this;
    return {
      channel: head.channel,
      accent: head.channel.color,
      courseId: head.id,
      courseTitle: head.title,
      context: "feed",
      hintAllowed: true,
      hint: this.hintFor(i),
      onAnswer(correct) {
        Store.log("card_answer", { card: card.id, correct, context: "feed" });
        API.attempt(head.id, card.id, correct, "feed").catch(() => {});
      },
      next() { self.scrollToCard(i + 1); },
      celebrateSmall(el) { Celebration.sparkleAt(el); },
      finish() { self.finishCourse(); },
    };
  },

  hintFor(i) {
    const next = this.cards[i + 1];
    if (!next) return "that's the course";
    if (next.type === "lesson") return "swipe to keep going";
    if (next.type === "result") return "swipe: the finish line";
    if (next.type === "type_in") return "swipe: say it in your words";
    return "swipe: now you try it";
  },

  isExercise(card) {
    return ["parsons", "mcq", "fill_blank", "order_steps", "type_in"].includes(card.type);
  },

  firstUnsolved() {
    for (let i = 0; i < this.cards.length; i++) {
      if (!this.isExercise(this.cards[i])) continue;
      const el = this.el.children[i];
      if (el && el._solved && !el._solved()) return i;
    }
    return this.cards.length;
  },

  onScroll() {
    const h = this.el.clientHeight;
    const i = Math.round(this.el.scrollTop / h);
    // lock: cannot pass an unsolved exercise
    const limit = this.firstUnsolved();
    if (i > limit) {
      this.el.scrollTo({ top: limit * h, behavior: "smooth" });
      return;
    }
    if (i !== this.idx && this.cards[i]) {
      this.idx = i;
      Store.log("card_view", { card: this.cards[i].id, i });
      this.saveSoon(i);
      if (this.cards[i].type === "result") this.courseDone();
    }
  },

  scrollToCard(i) {
    this.el.scrollTo({ top: i * this.el.clientHeight, behavior: "smooth" });
  },

  saveSoon(i) {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      API.saveProgress(this.course.course.id, { card_index: i }).catch(() => {});
      const mine = Store.courses.find(c => c.id === this.course.course.id);
      if (mine) mine.card_index = Math.max(mine.card_index, i);
    }, 600);
  },

  // swipe up on an unsolved exercise = check it
  wireSwipeCheck() {
    let y0 = null;
    this.el.addEventListener("touchstart", (e) => { y0 = e.touches[0].clientY; }, { passive: true });
    this.el.addEventListener("touchend", (e) => {
      if (y0 === null) return;
      const dy = e.changedTouches[0].clientY - y0;
      y0 = null;
      if (dy < -55) {
        const el = this.el.children[this.idx];
        if (el && el._check && el._solved && !el._solved()) el._check();
      }
    }, { passive: true });
  },

  async courseDone() {
    const id = this.course.course.id;
    try {
      const res = await API.saveProgress(id, { card_index: this.cards.length - 1, completed: true });
      if (res && res.newly_completed) {
        Store.log("course_complete", { course: id });
        const mine = Store.courses.find(c => c.id === id);
        if (mine) mine.completed = true;
      }
    } catch (e) {}
  },

  finishCourse() {
    Store.courses = [];
    App.showTab("path");
  },
};