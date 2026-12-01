// Projector for the whole lesson. PIN gated like the teacher page, because the question of the day shows first names.
// It follows the Run class controls: sign in, clock, class results, eyes up, and the note to the class.
(function () {
  const L = window.LESSON, Store = window.Store, { h, remaining, clock, current, plan, BEDS } = window.UI;
  const app = document.getElementById("app");
  const codes = [...L.classCodes, "TEST"];
  const P = { cc: null, st: null, recs: {}, offs: [], err: "" };
  const money = (n) => "$" + Math.round(n).toLocaleString();
  const first = (s) => String(s.name || s._id).trim().split(/\s+/)[0];

  function gate(msg) {
    const inp = h("input", { type: "password", id: "pin", autocomplete: "off", "aria-label": "PIN" }), err = h("div", { class: "err", role: "alert" }, msg || "");
    const go = async () => {
      err.textContent = "Checking...";
      try { await Store.signInTeacher(inp.value.trim()); err.textContent = ""; pick(); } catch (e) { err.textContent = e.message; }
    };
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
    app.replaceChildren(h("div", { class: "p-gate" }, h("h1", {}, "Projector sign in"), h("label", { for: "pin" }, "Teacher PIN"), inp, err, h("button", { class: "btn", onclick: go }, "Open projector")));
    inp.focus();
  }
  function pick() {
    const want = new URLSearchParams(location.search).get("cc");
    if (codes.includes(want)) return open(want);
    const sel = h("select", { id: "cc", "aria-label": "Class" }, codes.map((c) => h("option", { value: c }, "Class " + c)));
    app.replaceChildren(h("div", { class: "p-gate" }, h("h1", {}, "Pick a class"), sel, h("button", { class: "btn", onclick: () => open(sel.value) }, "Show this class")));
  }
  function open(cc) {
    P.offs.forEach((f) => f());
    Object.assign(P, { cc, st: null, recs: {}, err: "" });
    const q = new URLSearchParams(location.search); q.set("cc", cc); history.replaceState(null, "", "?" + q);
    draw();
    const fail = (e) => { console.warn(e); P.err = "Connection lost. Refresh this page."; draw(); };
    P.offs = [
      Store.subscribeState(cc, (x) => { P.st = x; P.err = ""; draw(); }, fail),
      Store.subscribeAll(cc, "students", (m) => { P.recs = m; draw(); }, fail)
    ];
  }

  // What the teacher picked under "On the projector" decides the view. Eyes up wins over everything.
  // While the question of the day is open, the clock view shows the crypto question instead.
  // Every view keeps the same frame: section name and clock on top, one block of content below.
  function draw() {
    if (!P.cc) return;
    if (!P.st) { app.replaceChildren(h("div", { class: "p-main" }, h("p", { class: "p-count" }, P.err || "Connecting..."))); return; }
    const id = current(L, P.st), ph = L.phases.find((p) => p.id === id), sc = P.st.screen || {};
    const view = P.st.eyes ? "eyes" : sc.view === "join" || !P.st.startedAt ? "join" : sc.view === "results" ? "results" : id === "crypto" ? "crypto" : "now";
    const main = { eyes: eyesView, join: joinView, results: () => resultsView(sc), crypto: () => cryptoView(id), now: () => nowView(id) }[view]();
    const top = ph ? h("header", { class: "p-top" }, h("h1", { class: "p-name" }, ph.name), h("div", { class: "p-clock", id: "clk" })) : null;
    app.replaceChildren(...[top, main, P.st.message ? h("div", { class: "s-msg p-msg", role: "status" }, P.st.message) : null, P.err ? h("div", { class: "s-err" }, P.err) : null].filter(Boolean));
    tick();
  }
  const steps = (id) => h("ul", { class: "p-steps" }, ((L.projectorSteps || {})[id] || []).map((x) => h("li", {}, x)));
  const eyesView = () => h("div", { class: "p-main p-center" }, h("p", { class: "p-eyes" }, "Eyes up here"));
  function joinView() {
    const url = location.host + location.pathname.replace(/projector(\.html)?$/, "");
    return h("div", { class: "p-main s-join" }, h("div", { style: "display:grid;gap:3vh" }, h("h2", { class: "p-q" }, L.title), h("p", { class: "s-sub" }, "Go to"), h("p", { class: "s-url" }, url),
      h("p", { class: "s-sub" }, `Sign in with your first name, last initial, and class ${P.cc}. Use the same name as last time.`)), h("div", { class: "art" }, plan()));
  }
  function resultsView(sc) {
    const rows = sc.rows || [];
    return h("div", { class: "p-main p-results" }, h("h2", { class: "p-q" }, sc.title || "Class results"), sc.sub ? h("p", { class: "s-sub" }, sc.sub) : null,
      sc.kind === "nums" ? h("div", { class: "s-nums" }, rows.map((r) => h("div", {}, h("b", {}, r.value), h("span", {}, r.label)))) :
      h("div", { class: "s-bars" }, rows.map((r, n) => h("div", { class: "s-bar" + (r.right ? " right" : "") }, h("span", {}, r.label), h("b", {}, r.value), h("div", { class: "track" }, h("i", { style: `width:${Math.round((r.frac || 0) * 100)}%;background:${BEDS[n % 8]}` }))))));
  }
  const nowView = (id) => h("div", { class: "p-main" }, id ? steps(id) : h("p", { class: "p-eyes" }, "Hang tight"));
  function cryptoView(id) {
    const C = L.crypto, rv = P.st.cryptoReveal;
    const all = Object.keys(P.recs).map((k) => Object.assign({ _id: k }, P.recs[k]));
    const said = all.filter((s) => s.crypto && typeof s.crypto.guess === "number");
    if (!rv) return h("div", { class: "p-main" }, h("h2", { class: "p-q" }, C.q), steps(id), h("p", { class: "p-count", role: "status" }, h("b", {}, String(said.length)), ` of ${all.length} guesses in`));
    // After the reveal the room already knows the question, so the answer takes the space
    const main = h("div", { class: "p-main" }, h("h2", { class: "p-q" }, `${C.coins.toLocaleString()} Bitcoin today`));
    const close = said.map((s) => ({ s, off: Math.abs(s.crypto.guess - rv.value) })).sort((a, b) => a.off - b.off).slice(0, 3);
    main.append(h("p", { class: "p-math" }, `1 BTC = $${rv.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} × ${C.coins.toLocaleString()}`),
      h("p", { class: "p-value" }, money(rv.value)),
      close.length ? h("div", { class: "p-close" }, h("h3", {}, "Closest guesses"), close.map((x) => h("div", {}, h("b", {}, first(x.s)), h("span", {}, money(x.s.crypto.guess))))) : null);
    return main;
  }
  // Paused shows the frozen time with the word Paused, so the room is never left guessing.
  function tick() {
    const el = document.getElementById("clk"); if (!el || !P.st) return;
    const r = current(L, P.st) ? remaining(P.st) : null, paused = typeof P.st.left === "number";
    el.replaceChildren(r == null ? "" : r > 0 ? clock(r) : "Time", r > 0 && paused ? h("span", { class: "p-paused" }, "Paused") : "");
    el.classList.toggle("over", r != null && r <= 0);
  }
  setInterval(tick, 1000);
  document.addEventListener("dblclick", () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); });

  Store.authReady().then(async (u) => { if (u && (await Store.isTeacher().catch(() => false))) pick(); else gate(); });
})();
