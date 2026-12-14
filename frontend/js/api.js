// talks to the backend. token lives in localStorage.

const API = {
  token: localStorage.getItem("lore_token") || "",

  setToken(t) {
    this.token = t || "";
    if (t) localStorage.setItem("lore_token", t);
    else localStorage.removeItem("lore_token");
  },

  async call(method, path, body) {
    const res = await fetch(path, {
      method,
      headers: {
        "Content-Type": "application/json",
        "Authorization": this.token ? "Bearer " + this.token : "",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (res.status === 401 && !path.startsWith("/auth")) {
      this.setToken("");
      location.reload();
      return null;
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.detail || "something went wrong");
    return data;
  },

  signup(email, password, name) { return this.call("POST", "/auth/signup", { email, password, name }); },
  login(email, password) { return this.call("POST", "/auth/login", { email, password }); },
  courses() { return this.call("GET", "/api/courses"); },
  course(id) { return this.call("GET", "/api/courses/" + id); },
  me() { return this.call("GET", "/api/me"); },
  saveProgress(courseId, body) { return this.call("PUT", "/api/progress/" + courseId, body); },
  attempt(courseId, cardId, correct, context) {
    return this.call("POST", "/api/attempt", { course_id: courseId, card_id: cardId, correct, context: context || "feed" });
  },
  sendEvents(events) { return this.call("POST", "/api/events", events); },
  grade(prompt, rubric, answer) { return this.call("POST", "/api/grade", { prompt, rubric, answer }); },
};