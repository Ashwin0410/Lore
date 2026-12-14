// course overview screen: concepts, progress, start or resume, cheat sheet when earned

const CourseScreen = {
  async show(courseId) {
    const screen = document.getElementById("screen");
    screen.innerHTML = `<div class="screen"><span class="pr-sub">loading...</span></div>`;
    const course = await API.course(courseId);
    const head = course.course;
    const color = head.channel.color;
    Store.setAccent(color);
    const mine = Store.courses.find(c => c.id === courseId) || { card_index: 0, completed: false, stars: 0 };

    // which concept is the learner inside right now
    const currentConcept = (course.feed[Math.min(mine.card_index, course.feed.length - 1)] || {}).concept;
    let reached = true;
    const concepts = head.concepts.map(c => {
      const isCurrent = c.id === currentConcept;
      if (isCurrent) reached = false;
      const done = mine.completed || (reached && !isCurrent);
      return `<div class="co-concept${done ? " done" : ""}"><span class="dot"></span>${Store.esc(c.name)}${isCurrent && !mine.completed ? ` <span style="color:${color};font-size:12px;font-weight:800">· you are here</span>` : ""}</div>`;
    }).join("");

    const exercises = course.feed.filter(c => ["parsons", "mcq", "fill_blank", "order_steps"].includes(c.type)).length;

    screen.innerHTML = `<div class="screen">
      <div class="co-head">
        ${Store.mascot(head.channel, 52)}
        <div>
          <div class="co-title">${Store.esc(head.title)}</div>
          <div class="co-meta">${Store.esc(head.tag)} · around ${head.minutes} min · ${head.concepts.length} concepts · ${exercises} exercises</div>
        </div>
      </div>
      <div style="display:flex;gap:3px">${[1,2,3,4,5].map(i => Store.starIcon(i <= mine.stars, 22)).join("")}</div>
      ${mine.completed ? `<div style="display:flex;align-items:center;gap:12px">${Cards.badgeSeal(color, head.title, 72)}<span class="co-meta">badge earned</span></div>` : ""}
      <span class="me-section">WHAT YOU WILL LEARN</span>
      <div class="co-concepts">${concepts}</div>
      ${course.project && course.project.title ? `<span class="me-section">PROJECT</span><span class="co-desc">${Store.esc(course.project.title)} · built by drag and drop, exported as a real file</span>` : ""}
      ${mine.completed ? `<button class="sheet-item cheat-open">Open the ${Store.esc(head.title)} cheat sheet</button>` : ""}
      ${mine.completed && course.project && course.project.cards && course.project.cards.length ? `<button class="co-start project-go" style="background:#26231E">Build the project${mine.trophy > 0 ? " again" : ""}</button>` : ""}
      <button class="co-start" style="background:${color}">${mine.card_index > 0 && !mine.completed ? "Resume" : mine.completed ? "Scroll it again" : "Start scrolling"}</button>
    </div>`;

    screen.querySelector(".co-start:not(.project-go)").onclick = () => App.showTab("feed", courseId);
    const proj = screen.querySelector(".project-go");
    if (proj) proj.onclick = () => ProjectPlayer.run(course);
    const sheet = screen.querySelector(".cheat-open");
    if (sheet) sheet.onclick = () => Cheatsheet.show(course);
  },
};