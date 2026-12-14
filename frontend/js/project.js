// guided project player: step by step drag and drop, assembles a real file you can export

const ProjectPlayer = {
  run(course) {
    const head = course.course;
    const proj = course.project;
    if (!proj || !proj.cards || !proj.cards.length) return;
    Store.setAccent(head.channel.color);
    const screen = document.getElementById("screen");
    screen.innerHTML = `<div class="feed" style="scroll-snap-type:none;overflow:hidden"></div>`;
    const feedEl = screen.querySelector(".feed");
    const self = this;
    let step = 0;
    const fileLines = [];

    function emittedLines(card) {
      if (card.type === "parsons") {
        return card.blocks.filter(b => b.slot !== null).sort((a, b) => a.slot - b.slot).map(b => b.text);
      }
      if (card.type === "fill_blank") {
        const chip = card.chips.find(c => c.correct);
        return [card.template.replace("{{1}}", chip ? chip.text : "")];
      }
      return [];
    }

    function showStep() {
      if (step >= proj.cards.length) return finishProject();
      const card = proj.cards[step];
      const div = document.createElement("div");
      div.className = "card";
      const ctx = {
        channel: head.channel,
        accent: head.channel.color,
        courseId: head.id,
        courseTitle: head.title,
        context: "project",
        hintAllowed: true,
        onAnswer(correct) {
          Store.log("card_answer", { card: card.id, correct, context: "project" });
          API.attempt(head.id, card.id, correct, "project").catch(() => {});
        },
        next() {
          fileLines.push(...emittedLines(card));
          step++;
          showStep();
        },
        celebrateSmall(el) { Celebration.sparkleAt(el); },
        finish() { App.showTab("path"); },
      };
      div.innerHTML = `<div class="card-head">
          ${Store.mascot(head.channel, 34)}
          <span class="head-title">${Store.esc(proj.title)}</span>
          <span class="head-count">step ${step + 1} of ${proj.cards.length}</span>
        </div>
        <div class="segments">${proj.cards.map((c, k) => `<span class="seg${k <= step ? " on" : ""}"></span>`).join("")}</div>` +
        Cards[card.type](card, ctx);
      feedEl.innerHTML = "";
      feedEl.appendChild(div);
      const r = Cards[card.type];
      if (r.mount) r.mount(div, card, ctx);
    }

    function finishProject() {
      const content = fileLines.join("\n") + "\n";
      API.saveProgress(head.id, { trophy: 1 }).catch(() => {});
      Store.log("project_complete", { course: head.id });
      const accent = head.channel.color;
      feedEl.innerHTML = `<div class="card" style="background:${accent};color:#fff;align-items:center;justify-content:center;gap:16px">
        <div class="confetti"></div>
        ${Store.mascot({ name: "", color: "#FFFDF9" }, 110, "cheer")}
        <span class="cb-title">You built it.</span>
        <span class="cb-sub">${Store.esc(proj.title)} is a real file now. Made entirely by you, entirely on a phone.</span>
        <div class="code-panel" style="width:100%;max-height:200px;overflow:auto;font-size:12.5px">${content.split("\n").map(l => `<div>${Store.hl(l)}</div>`).join("")}</div>
        <button class="cb-primary dl-btn" style="color:${accent}">Download ${Store.esc(proj.output_file || "project.py")}</button>
        <button class="cb-secondary back-btn">Back to your path</button>
      </div>`;
      Celebration.confettiInto(feedEl.querySelector(".confetti"));
      feedEl.querySelector(".dl-btn").onclick = () => {
        const blob = new Blob([content], { type: "text/x-python" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = proj.output_file || "project.py";
        a.click();
        URL.revokeObjectURL(a.href);
        Store.log("project_export", { course: head.id });
      };
      feedEl.querySelector(".back-btn").onclick = () => App.showTab("path");
    }

    Store.log("project_started", { course: head.id });
    showStep();
  },
};