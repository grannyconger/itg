(function () {
  const L = window.LESSON, Store = window.Store;
  const app = document.getElementById("app"), nav = document.getElementById("nav");
  const S = { cc: null, name: null, k: null, rec: {}, score: {}, state: { unlocked: [] }, phase: null, seen: null, offs: [] };
  const banner = document.getElementById("banner");
  Store.onSaveStatus(({ pending, failed }) => {
    const el = document.getElementById("save");
    el.textContent = failed ? "Not saved, check your connection" : pending ? "Saving..." : "Saved";
    el.classList.toggle("bad", failed);
  });

  // ---------- helpers ----------
  const { h, icon, garden, plan, remaining, clock } = window.UI;
  const money = (n) => (n < 0 ? "-$" : "$") + Math.abs(Math.round(n)).toLocaleString();
  const norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
  const get = (path, dflt) => path.split(".").reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), S.rec) ?? dflt;
  function setPath(obj, path, val) { const ks = path.split("."); let o = obj; ks.slice(0, -1).forEach((k) => { o[k] = o[k] || {}; o = o[k]; }); o[ks[ks.length - 1]] = val; }
  function save(path, val) {
    setPath(S.rec, path, val);
    const top = path.split(".")[0];
    if (!L.saved.includes(top) && top !== "hook") { keepLocal(); if (S.state) renderNav(); return; }   // stays on this computer
    setPath(pending, path, val); if (L.saved.includes(top)) pending.phase = top;
    keepPending();
    if (!flushTimer) flushTimer = setTimeout(flushQuiet, 20000);
    if (S.state) renderNav();
  }
  function errNode() { return h("div", { class: "err", role: "alert" }); }

  // ---------- shuffle: same order every time for one student, different between students ----------
  function shuffled(n, seed) {
    let x = 2166136261;
    for (const c of seed) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); }
    const rand = () => { x = (x + 0x6d2b79f5) | 0; let y = Math.imul(x ^ (x >>> 15), 1 | x); y = (y + Math.imul(y ^ (y >>> 7), 61 | y)) ^ y; return ((y ^ (y >>> 14)) >>> 0) / 4294967296; };
    const a = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // ---------- drafts: on this computer right away, in the cloud every 20 seconds ----------
  const draftKey = (id) => `itg-draft:${L.id}:${S.cc}:${S.k}:${id}`;
  const dirty = {};
  let flushTimer = null;
  function getDraft(id) {
    try { const d = JSON.parse(localStorage.getItem(draftKey(id))); if (d) return d; } catch (e) {}
    return get("drafts." + id, null) || {};
  }
  function setDraft(id, val) {
    try { localStorage.setItem(draftKey(id), JSON.stringify(val)); } catch (e) {}
    dirty[id] = val; setPath(S.rec, "drafts." + id, val);
    if (!flushTimer) flushTimer = setTimeout(flushQuiet, 20000);
  }
  // Everything a student does goes out in one save, at most every 20 seconds, so a busy lab
  // cannot use up the day's database writes. A copy stays on this computer until it is saved.
  let pending = {};
  // Sections that are not saved (table, lab) live only in this browser, so a reload keeps the place.
  const localKey = () => `itg-local:${L.id}:${S.cc}:${S.k}`;
  function keepLocal() { try { localStorage.setItem(localKey(), JSON.stringify({ table: S.rec.table, lab: S.rec.lab, review: S.rec.review, done: S.rec.done })); } catch (e) {} }
  const pendKey = () => `itg-pend:${L.id}:${S.cc}:${S.k}`;
  function keepPending() { try { localStorage.setItem(pendKey(), JSON.stringify(pending)); } catch (e) {} }
  const isMap = (x) => x && typeof x === "object" && !Array.isArray(x);
  const deep = (a, b) => { const o = Object.assign({}, a); for (const k in b) o[k] = isMap(b[k]) && isMap(o[k]) ? deep(o[k], b[k]) : b[k]; return o; };
  function flushDrafts() {
    clearTimeout(flushTimer); flushTimer = null;
    if (!S.k || (!Object.keys(dirty).length && !Object.keys(pending).length)) return Promise.resolve();
    const drafts = Object.assign({}, dirty), mine = pending, key = pendKey(), k = S.k;
    Object.keys(dirty).forEach((d) => delete dirty[d]); pending = {};
    const patch = Object.assign({}, mine, Object.keys(drafts).length ? { drafts } : {});
    return Store.saveStudent(S.cc, S.k, patch).then(() => {
      try { if (S.k !== k || !Object.keys(pending).length) localStorage.removeItem(key); } catch (e) {}
    }, (e) => {
      if (S.k === k) { Object.keys(drafts).forEach((d) => { if (!(d in dirty)) dirty[d] = drafts[d]; }); pending = deep(mine, pending); keepPending(); if (!flushTimer) flushTimer = setTimeout(flushQuiet, 20000); }
      throw e;
    });
  }
  const flushQuiet = () => flushDrafts().catch(() => {});
  document.addEventListener("visibilitychange", () => { if (document.hidden) flushQuiet(); });
  window.addEventListener("pagehide", flushQuiet);

  // ---------- sign in ----------
  function signIn(message) {
    nav.classList.add("hidden"); banner.classList.add("hidden");
    S.offs.forEach((f) => f()); S.offs = []; S.k = null; S.phase = null; S.seen = null; S.state = { unlocked: [] }; S.welcome = null; S.sortRound = null;
    document.getElementById("note").classList.add("hidden");
    document.getElementById("who").replaceChildren();
    const q = new URLSearchParams(location.search), codes = q.get("cc") === "TEST" ? ["TEST"] : L.classCodes;
    const name = h("input", { type: "text", id: "nm", placeholder: "First name and last initial", maxlength: 30, autocomplete: "off" });
    const sel = h("select", { id: "cls" }, h("option", { value: "" }, "Pick your class"), codes.map((c) => h("option", { value: c }, c)));
    const err = errNode(); if (message) err.textContent = message;
    const btn = h("button", { class: "btn", onclick: async () => {
      if (Store.key(name.value).length < 2) { err.textContent = "Enter your first name and last initial"; return; }
      if (!sel.value) { err.textContent = "Pick your class"; return; }
      btn.disabled = true; btn.textContent = "Signing in...";
      await start(name.value.trim().replace(/\s+/g, " "), sel.value, (m) => { err.textContent = m; btn.disabled = false; btn.textContent = "Start"; });
    } }, "Start");
    [name, sel].forEach((x) => { x.addEventListener("input", () => (err.textContent = "")); x.addEventListener("keydown", (e) => { if (e.key === "Enter") btn.click(); }); });
    const want = codes.find((c) => c === q.get("cc")); if (want) sel.value = want;
    app.replaceChildren(h("div", { class: "entry" }, h("div", { class: "art" }, plan()), h("div", { class: "form" },
      h("h2", {}, "Sign in"),
      h("p", { class: "muted" }, "Use the same name every time so your work comes back."),
      h("label", { for: "nm" }, "Name"), name,
      h("label", { for: "cls" }, "Class"), sel, err, btn)));
    tickClock(); drawEyes();
  }

  async function start(name, cc, fail) {
    // The key ignores case, spaces, and punctuation, so "ana  b" finds the record saved as "Ana B".
    const k = Store.key(name);
    let rec, back = false;
    try {
      const uid = await Store.signInStudent();
      rec = await Store.loadStudent(cc, k);
      back = !!(rec && rec.name);
      const base = { name: (rec && rec.name) || name, joinedAt: (rec && rec.joinedAt) || Date.now() };
      if (!rec || rec.ownerUid !== uid || !rec.name) await Store.saveStudent(cc, k, base);
      rec = Object.assign({}, rec, base);
    } catch (e) {
      console.warn(e);
      return fail(e.code === "permission-denied" ? "That name is in use on another computer. If it is yours, ask your teacher to release it. If not, add more of your last name." : "Cannot reach the server. Check the Wi-Fi and try again.");
    }
    Object.assign(S, { name: rec.name, cc, k, rec, phase: null, seen: null, hookErr: "", welcome: back ? "Welcome back, " + rec.name : null, cryptoSeen: null, labSeen: null }); hookPick = undefined;
    pending = {}; Object.keys(dirty).forEach((d) => delete dirty[d]);
    try { S.rec = deep(S.rec, JSON.parse(localStorage.getItem(localKey())) || {}); } catch (e) {}
    try { const p = JSON.parse(localStorage.getItem(pendKey())); if (p) { pending = Object.fromEntries(Object.entries(p).filter(([x]) => L.saved.includes(x) || x === "hook" || x === "phase")); S.rec = deep(S.rec, p); flushQuiet(); } } catch (e) {}
    try { localStorage.setItem("itg-me", JSON.stringify({ name: S.name, cc })); } catch (e) {}
    document.getElementById("who").replaceChildren(h("span", {}, `${S.name}, ${cc} `), h("button", { class: "link", onclick: () => { flushQuiet(); try { localStorage.removeItem("itg-me"); } catch (e) {} signIn(); } }, "Sign out"));
    S.offs.push(Store.subscribeState(cc, (st) => {
      const shown = S.seen && S.state.hookReveal;
      S.state = st || { unlocked: [] };
      const reveal = S.seen && !shown && S.state.hookReveal && isOpen("hook"), rehook = !!shown !== !!S.state.hookReveal;
      const cr = JSON.stringify(S.state.cryptoReveal || null), recrypto = S.cryptoSeen !== null && S.cryptoSeen !== cr; S.cryptoSeen = cr;
      const ls = JSON.stringify(S.state.labStats || null), relab = S.labSeen != null && S.labSeen !== ls; S.labSeen = ls;
      tickClock(); drawEyes(); drawNote();
      const open = S.state.unlocked || [], fresh = S.seen ? open.filter((x) => !S.seen.includes(x)) : [];
      S.seen = open.slice();
      if (reveal && S.phase !== "hook" && S.state.phase === "hook") goPhase("hook");   // the reveal shows on everyone's screen
      else if (!S.phase || !isOpen(S.phase)) { S.phase = lastOpen(); hideBanner(); render(); }
      else if (rehook && S.phase === "hook") render();
      else if (recrypto && S.phase === "crypto") render();
      else if (relab && S.phase === "review") render();
      else {
        renderNav();
        const next = L.phases.filter((p) => fresh.includes(p.id) && p.id !== S.phase).pop();
        if (next) showBanner(next);
        else if (S.bannerFor && !isOpen(S.bannerFor)) hideBanner();
      }
    }, (e) => console.warn(e)));
    S.offs.push(Store.subscribeScore(cc, k, (sc) => {
      const test = S.phase === "pre" || S.phase === "post";
      const was = JSON.stringify(S.score), slot = test && slotFor(S.phase); S.score = sc;
      if (test && was !== JSON.stringify(sc) && (isSubmitted(S.phase) || slotFor(S.phase) !== slot)) renderMain();
    }));
  }
  function goPhase(id) { S.phase = id; hideBanner(); render(); }
  function showBanner(p) {
    S.bannerFor = p.id;
    banner.replaceChildren(h("span", {}, "Next section is open: " + p.name), h("button", { class: "btn", onclick: () => goPhase(p.id) }, "Go there"));
    banner.classList.remove("hidden");
  }
  function hideBanner() { S.bannerFor = null; banner.classList.add("hidden"); }
  const isOpen = (id) => (S.state.unlocked || []).includes(id);
  const lastOpen = () => { const open = L.phases.filter((p) => isOpen(p.id)); return open.length ? open[open.length - 1].id : null; };

  function render() {
    renderNav();
    renderMain();
  }
  // ---------- clock, eyes up, teacher note ----------
  function tickClock() {
    const el = document.getElementById("clock"), r = S.k && S.state ? remaining(S.state) : null;
    // the clock belongs to the section the class is on
    const show = r != null && window.UI.current(L, S.state) === S.phase;
    el.textContent = show ? (r > 0 ? clock(r) + " left" : "Time is up") : "";
    el.classList.toggle("over", show && r <= 0);
  }
  setInterval(tickClock, 1000);
  function drawEyes() {
    const on = !!(S.k && S.state && S.state.eyes), el = document.getElementById("eyes");
    if (on && document.activeElement) document.activeElement.blur();
    el.classList.toggle("hidden", !on);
    [app, nav, banner, document.querySelector("header.top")].forEach((x) => (x.inert = on));
  }
  function drawNote() {
    const el = document.getElementById("note"), m = (S.state && S.state.message) || "";
    el.textContent = m; el.classList.toggle("hidden", !m);
  }
  // CER practice and the sorter were also done on day 1, so their old done flag does not count today.
  function finished(id) {
    if (id === "cer") return L.cer.items.filter((x) => L.cer.required.includes(x.id)).every(itemDone);
    if (id === "sort") return [...L.sorter.round1, ...L.sorter.round2.filter((s) => L.sorter.required2.includes(s.id))].every((s) => !!get("sort." + s.id + ".label"));
    return !!get(id + ".done");
  }
  function renderNav() {
    nav.classList.remove("hidden");
    const at = L.phases.findIndex((p) => p.id === S.phase);
    let on;
    const cells = L.phases.map((p, i) => {
      const fin = finished(p.id), b = h("button", { class: S.phase === p.id ? "on" : "", "aria-current": S.phase === p.id ? "step" : false, disabled: !isOpen(p.id), onclick: () => goPhase(p.id) },
        p.name, fin ? [" ", icon("check"), h("span", { class: "sr" }, "finished")] : null);
      if (S.phase === p.id) on = b;
      return b;
    });
    const keep = nav.scrollLeft;
    nav.replaceChildren(h("div", { class: "path" }, garden(L.phases.length, at, .5, { H: 24, done: (i) => finished(L.phases[i].id) }), h("div", { class: "cells" }, cells)));
    nav.scrollLeft = keep;
    if (on && S.navAt !== S.phase) { S.navAt = S.phase; nav.scrollLeft = on.offsetLeft - nav.clientWidth / 2 + on.offsetWidth / 2; }
  }
  function renderMain() {
    app.dataset.phase = S.phase || "";
    if (!S.phase) { app.replaceChildren(h("div", { class: "card locked" }, h("h2", {}, "Hang tight"), h("p", { class: "muted" }, "Your teacher will open the first section in a moment."))); return; }
    const fn = { pre: () => test("pre"), hook, crypto, review, table, lab, cer, sort, post: () => test("post"), done }[S.phase];
    app.replaceChildren(...(S.welcome ? [h("p", { class: "welcome", role: "status" }, S.welcome)] : []), fn());
    S.welcome = null;
    window.scrollTo(0, 0); tickClock();
  }

  // ---------- CER parts. Each one is shown as the question it answers. Plain text, so nothing looks like a button ----------
  const part = (k, ...kids) => h("div", { class: "part" }, h("p", { class: "part-q" }, h("b", {}, L.cer.parts[k].name + ": "), L.cer.parts[k].q), ...kids);
  const opener = (ta, o) => h("button", { type: "button", onclick: () => { ta.value = (ta.value ? ta.value.trim() + " " : "") + o.replace(/\.\.\.$/, " "); ta.focus(); ta.dispatchEvent(new Event("input")); } }, o);

  // ---------- reusable CER writer ----------
  function cerWriter(existing, changed) {
    const box = h("div", {});
    const fields = {};
    ["C", "E", "R"].forEach((k) => {
      const P = L.cer.parts[k], ta = h("textarea", { placeholder: P.help });
      ta.value = (existing && existing[k]) || "";
      ta.setAttribute("aria-label", `${P.name}: ${P.q}`); ta.maxLength = 1400;
      ta.addEventListener("input", changed);
      fields[k] = ta;
      box.append(part(k, h("div", { class: "openers" }, L.cer.openers[k].map((o) => opener(ta, o))), ta));
    });
    return { el: box, val: () => ({ C: fields.C.value.trim(), E: fields.E.value.trim(), R: fields.R.value.trim() }), fields };
  }

  // ---------- PRE / POST TEST ----------
  // Post-test attempts are a1, a2... The teacher opens attempt 2 after office hours.
  const allowed = () => Number(S.score.allowed) || 1;
  function slotFor(kind) {
    if (kind === "pre") return "pre";
    let n = 1;
    while (n < allowed() && (get("submit.a" + n) || S.score["a" + n])) n++;
    return "a" + n;
  }
  const isSubmitted = (kind) => { const s = slotFor(kind); return !!(get("submit." + s) || S.score[s]); };
  const scoring = {};
  async function requestScore(kind, tries) {
    const slot = slotFor(kind);
    if (scoring[slot] && !tries) return;
    scoring[slot] = true;
    try { await Store.score(S.cc, S.k, kind); } catch (e) {
      console.warn("score", e);
      if ((tries || 0) < 4) return setTimeout(() => requestScore(kind, (tries || 0) + 1), 6000 * ((tries || 0) + 1));
    }
    scoring[slot] = false;
  }

  function test(kind) {
    const T = L[kind], slot = slotFor(kind);
    const wrap = h("div", {});
    wrap.append(h("h2", {}, kind === "pre" ? "Pre-test" : "Post-test" + (slot === "a1" ? "" : ", attempt " + slot.slice(1))),
      h("p", { class: "muted" }, kind === "pre" ? "This is NOT graded. Answer what you think right now. It's fine to guess." : "This is graded. Use your notes sheet for numbers."));

    if (isSubmitted(kind)) {
      wrap.append(result(kind, T));
      if (!S.score[slot] || S.score[slot].cerScore == null) requestScore(kind);
      return wrap;
    }

    const draft = Object.assign({ mc: {}, cer: {} }, getDraft(slot));
    const answers = Object.assign({}, draft.mc);
    const left = h("span", { class: "muted" });
    const count = () => { const v = cw.val(), d = T.mc.filter((q) => answers[q.id] !== undefined).length + ["C", "E", "R"].filter((k) => v[k]).length, n = T.mc.length + 3; left.textContent = d === n ? "Everything is filled in" : `${d} of ${n} parts filled in`; };
    const keep = () => { setDraft(slot, { mc: Object.assign({}, answers), cer: cw.val() }); count(); };
    T.mc.forEach((q, i) => {
      const order = shuffled(q.choices.length, S.k + S.cc + slot + q.id);
      const btns = order.map((ci, pos) => h("button", { type: "button", class: "choice" + (answers[q.id] === ci ? " sel" : ""), "aria-pressed": String(answers[q.id] === ci), onclick: () => {
        answers[q.id] = ci;
        btns.forEach((b, bi) => { b.classList.toggle("sel", bi === pos); b.setAttribute("aria-pressed", String(bi === pos)); });
        keep();
      } }, String.fromCharCode(65 + pos) + ". " + q.choices[ci]));
      wrap.append(h("div", { class: "card" }, h("h3", {}, `${i + 1}. ${q.q}`), h("div", { class: "choices" }, btns)));
    });
    const cw = cerWriter(draft.cer, () => keep());
    const cerCard = h("div", { class: "card" }, h("h3", {}, `${T.mc.length + 1}. ${T.cer.prompt}`));
    const facts = T.cer.factBox ? T.cer.factBox.concat(kind === "post" ? labLines() : []) : null;
    if (facts) cerCard.append(h("div", { class: "fb info" }, h("b", {}, "Facts you can use"), h("ul", { style: "margin:6px 0 0" }, facts.map((f) => h("li", {}, f)))));
    cerCard.append(cw.el);
    wrap.append(cerCard);
    const err = errNode();
    const btn = h("button", { class: "btn", onclick: async () => {
      const missing = T.mc.filter((q) => answers[q.id] === undefined).length;
      const v = cw.val();
      if (missing) { err.textContent = `Answer all multiple-choice questions first (${missing} left)`; return; }
      if (!v.C || !v.E || !v.R) { err.textContent = "Write all three parts: Claim, Evidence, and Reasoning"; return; }
      err.textContent = ""; btn.disabled = true; btn.textContent = "Submitting...";
      const rec = { mc: answers, cer: v, at: Date.now() };
      try {
        await Promise.race([Store.saveStudent(S.cc, S.k, { submit: { [slot]: rec }, [kind]: { done: true }, phase: S.phase }), new Promise((_, r) => setTimeout(() => r(new Error("slow")), 12000))]);
      } catch (e) {
        err.textContent = "Not submitted yet. Your answers are kept on this computer. Check the Wi-Fi and tap Submit again.";
        btn.disabled = false; btn.textContent = "Submit"; return;
      }
      setPath(S.rec, "submit." + slot, rec); setPath(S.rec, kind + ".done", true);
      if (pending.phase) pending.phase = kind;   // a batched save sent later must not move "last saved" back
      try { localStorage.removeItem(draftKey(slot)); } catch (e) {}
      delete dirty[slot];
      if (S.phase === kind) render();
    } }, "Submit");
    count();
    wrap.append(h("div", { class: "submitbar" }, err, btn, left));
    return wrap;
  }

  function result(kind, T) {
    const card = h("div", { class: "card" }, h("h3", {}, "Submitted"));
    if (kind === "pre") { card.append(h("p", { class: "muted" }, "Your answers are in. Wait for your teacher to open the next section.")); return card; }
    const f = S.score.published;
    if (f) {
      card.append(h("h3", {}, "Final score, reviewed by your teacher"),
        h("p", { class: "big" }, `Multiple choice: ${f.mc} out of ${T.mc.length}`), h("p", { class: "big" }, `CER: ${f.cer} out of 4`));
      if (f.note) card.append(h("div", { class: "fb info" }, f.note));
    }
    for (let n = allowed(); n >= 1; n--) {
      const a = S.score["a" + n], sub = get("submit.a" + n);
      if (!a && !sub) continue;
      if (f && f.attempt === n) { if (a && a.feedback) card.append(h("div", { class: "fb info" }, h("b", {}, "Think about this: "), a.feedback)); continue; }
      const head = h("h3", {}, (n > 1 || allowed() > 1 ? `Attempt ${n}: ` : "") + "Preliminary score, under review");
      if (!a || a.cerScore == null) card.append(head, h("p", { class: "muted" }, "Scoring your work. You do not need to resubmit."));
      else card.append(head, h("p", { class: "big" }, `Multiple choice: ${a.mcScore} out of ${T.mc.length}`), h("p", { class: "big" }, `CER: ${a.cerScore} out of 4`),
        h("p", { class: "muted" }, "This is not your grade yet. Your teacher will review it first."),
        h("div", { class: "fb info" }, h("b", {}, "Think about this: "), a.feedback || ""));
    }
    return card;
  }

  // ---------- HOOK ----------
  // Pick, then confirm. The answer stays hidden until the teacher reveals it.
  let hookPick;
  function hook() {
    const Hk = L.hook, sent = get("hook.choice"), show = !!S.state.hookReveal;
    const wrap = h("div", {}, h("h2", {}, "Question of the day"));
    const fb = h("div", { role: "status" });
    const sel = () => (sent !== undefined ? sent : hookPick);
    const paint = () => btns.forEach((b, i) => { b.classList.toggle("sel", !show && sel() === i); b.setAttribute("aria-pressed", String(sel() === i)); });
    const btns = Hk.choices.map((c, i) => h("button", { type: "button", class: "choice", disabled: show || sent !== undefined, onclick: () => { hookPick = i; go.disabled = false; paint(); } }, c));
    const go = h("button", { class: "btn", disabled: hookPick === undefined, onclick: async () => {
      if (hookPick === undefined) return;
      go.disabled = true; go.textContent = "Sending...";
      const choice = hookPick;
      save("hook", { choice, done: true });
      try { await Promise.race([flushDrafts(), new Promise((_, r) => setTimeout(() => r(new Error("slow")), 12000))]); S.hookErr = ""; }
      catch (e) { S.hookErr = "Your guess is kept on this computer and will send when the connection is back."; }
      hookPick = undefined;
      if (S.phase === "hook") render();
    } }, "Confirm my guess");
    paint();
    if (show) {
      btns.forEach((b, i) => { if (i === Hk.answer) b.classList.add("right"); else if (i === sent) b.classList.add("wrong"); });
      fb.append(h("div", { class: "fb " + (sent === Hk.answer ? "ok" : "info") }, Hk.reveal), h("p", { class: "small muted" }, "Write $109 billion on your notes sheet."));
    } else if (sent !== undefined) fb.append(h("div", { class: "fb info" }, S.hookErr || "Your guess is in. Your teacher will reveal the answer."));
    wrap.append(h("div", { class: "card" }, h("h3", {}, Hk.q), h("div", { class: "choices" }, btns), show || sent !== undefined ? null : h("div", { style: "margin-top:16px" }, go), fb));
    return wrap;
  }

  // ---------- DAY 2 QUESTION OF THE DAY ----------
  // Guess, wait, then the teacher reveals the live price on every screen.
  const dollars = (s) => { const n = Number(String(s).replace(/[$,\s]/g, "")); return Number.isFinite(n) ? n : NaN; };
  function crypto() {
    const C = L.crypto, guess = get("crypto.guess"), rv = S.state.cryptoReveal;
    const wrap = h("div", {}, h("h2", {}, "Question of the day"));
    const card = h("div", { class: "card" }, h("h3", {}, C.q));
    wrap.append(card);
    if (guess === undefined && !rv) {
      const inp = h("input", { type: "text", inputmode: "decimal", id: "guess", placeholder: "Your guess in dollars", "aria-label": "Your guess in dollars", autocomplete: "off", style: "max-width:320px" });
      const err = errNode();
      const go = h("button", { class: "btn", onclick: async () => {
        const n = dollars(inp.value);
        if (!(n > 0)) { err.textContent = "Enter a dollar amount greater than 0"; return; }
        go.disabled = true; go.textContent = "Sending...";
        save("crypto.guess", Math.round(n)); save("crypto.at", Date.now());
        try { await Promise.race([flushDrafts(), new Promise((_, r) => setTimeout(() => r(new Error("slow")), 12000))]); S.cryptoErr = ""; }
        catch (e) { S.cryptoErr = "Your guess is kept on this computer and will send when the connection is back."; }
        if (S.phase === "crypto") render();
      } }, "Send my guess");
      inp.addEventListener("input", () => (err.textContent = ""));
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") go.click(); });
      card.append(h("label", { for: "guess" }, "Your guess"), h("div", { class: "row", style: "margin-top:6px" }, h("span", { class: "big" }, "$"), inp, go), err);
      return wrap;
    }
    if (guess !== undefined) card.append(h("p", { class: "big" }, "Your guess: " + money(guess)));
    if (!rv) { card.append(h("div", { class: "fb info", role: "status" }, S.cryptoErr || "Waiting for your teacher to reveal.")); return wrap; }
    const off = guess === undefined ? null : guess - rv.value;
    card.append(h("div", { class: "fb ok", role: "status" },
      h("p", { class: "big", style: "margin:0" }, `1 BTC = ${money2(rv.price)} today × ${C.coins.toLocaleString()} = ${money(rv.value)}`),
      h("p", { class: "small", style: "margin:4px 0 0" }, "Price checked at " + new Date(rv.fetchedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + (rv.source ? ", from " + rv.source : ""))),
      off == null ? h("p", { class: "muted" }, "You did not send a guess.") : h("p", { class: "big" }, off === 0 ? "Exactly right." : `You were off by ${money(Math.abs(off))}, ${off < 0 ? "too low" : "too high"}.`));
    const ta = h("textarea", { id: "feel", "aria-label": C.followUp, maxlength: 300, style: "min-height:52px" });
    ta.value = (getDraft("feel").text ?? get("crypto.feel", ""));
    ta.addEventListener("input", () => setDraft("feel", { text: ta.value }));
    const fb = h("div", { role: "status" }), err = errNode();
    const keep = h("button", { class: "btn", style: "margin-top:8px", onclick: () => {
      const t = ta.value.trim();
      if (!t) { err.textContent = "Write a few words first"; return; }
      err.textContent = ""; save("crypto.feel", t); save("crypto.done", true); flushQuiet();
      fb.replaceChildren(h("div", { class: "fb ok" }, "Saved."));
    } }, "Save");
    wrap.append(h("div", { class: "card" }, h("label", { for: "feel" }, C.followUp), ta, keep, err, fb));
    return wrap;
  }
  const money2 = (n) => "$" + Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // ---------- DAY 2 REVIEW ----------
  // Class lab results come from the teacher page, which can read every student's saved lab.
  function labLines() {
    const D = L.review.labDefaults, x = S.state.labStats;
    if (!x || !x.n) return [`Our class lab: Casey's 10-year result was ${D.casey}`, `Our class lab: Jordan ended with ${D.jordan}`];
    return [`Our class lab: Casey's average 10-year result was ${money(x.casey)}`, `Our class lab: Jordan's median final value was ${money(x.jordan)}, from $36,000 put in`];
  }
  function review() {
    const R = L.review, x = S.state.labStats, D = R.labDefaults, has = !!(x && x.n);
    if (!get("review.done")) save("review.done", true);
    const wrap = h("div", {}, h("h2", {}, "Three ways to grow money"));
    wrap.append(h("div", { class: "card scroll" }, h("table", { class: "t" },
      h("tr", {}, h("th", {}, ""), h("th", {}, h("span", { class: "tag t-investing" }, "Investing")), h("th", {}, h("span", { class: "tag t-trading" }, "Trading")), h("th", {}, h("span", { class: "tag t-gambling" }, "Gambling"))),
      R.rows.map((r) => h("tr", {}, h("th", {}, r.label), h("td", {}, r.investing), h("td", {}, r.trading), h("td", {}, r.gambling))))));
    wrap.append(h("div", { class: "card" }, h("h3", {}, "Key numbers"), h("div", { class: "nums" }, R.numbers.map((n) => h("div", {}, h("b", {}, n.value), h("span", {}, n.label))))));
    wrap.append(h("div", { class: "card" }, h("h3", {}, "Our class lab results"),
      h("div", { class: "nums" },
        h("div", {}, h("b", {}, has ? money(x.casey) : D.casey), h("span", {}, has ? "Casey's average 10-year result, across all runs" : "Casey's 10-year betting result")),
        h("div", {}, h("b", {}, has ? money(x.jordan) : D.jordan), h("span", {}, has ? "Jordan's median final value, from $36,000 put in" : "Jordan's index fund result")),
        has ? h("div", {}, h("b", {}, String(x.n)), h("span", {}, x.n === 1 ? "student saved lab results" : "students saved lab results")) : null)));
    wrap.append(h("div", { class: "fb info" }, R.note));
    return wrap;
  }

  // ---------- TABLE ----------
  function table() {
    const T = L.table;
    const wrap = h("div", {}, h("h2", {}, "Three ways to grow money"), h("p", { class: "muted" }, "Watch the video, then use this table to fill in your notes sheet."));
    wrap.append(h("div", { class: "card scroll" }, h("table", { class: "t" },
      h("tr", {}, h("th", {}, ""), h("th", {}, h("span", { class: "tag t-investing" }, "Investing")), h("th", {}, h("span", { class: "tag t-trading" }, "Trading")), h("th", {}, h("span", { class: "tag t-gambling" }, "Gambling"))),
      T.rows.map((r) => h("tr", {}, h("th", {}, r.label), h("td", {}, r.investing), h("td", {}, r.trading), h("td", {}, r.gambling))))));
    const card = h("div", { class: "card" }, h("h3", {}, "Quick check"));
    T.blanks.forEach((b) => {
      const inp = h("input", { type: "text", style: "max-width:220px", "aria-label": b.text.replace("____", "blank") }); inp.value = get("table." + b.id, "");
      const fb = h("span", { class: "small" });
      const check = () => {
        const ok = b.answers.includes(norm(inp.value));
        fb.textContent = ok ? " Correct" : " Try again"; fb.style.color = ok ? "var(--ok)" : "var(--bad)";
        save("table." + b.id, inp.value);
        if (T.blanks.every((x) => x.answers.includes(norm(get("table." + x.id))))) save("table.done", true);
      };
      inp.addEventListener("change", check);
      card.append(h("p", {}, b.text), h("div", { class: "row" }, inp, h("button", { class: "btn ghost", onclick: check }, "Check"), fb));
    });
    wrap.append(card);
    return wrap;
  }

  // ---------- LAB ----------
  function lab() {
    const J = L.lab.jordan, C = L.lab.casey;
    const wrap = h("div", {}, h("h2", {}, "Simulation lab: Jordan vs. Casey"),
      h("p", {}, "Jordan and Casey are both 28. Each has $300 a month. Jordan invests it in an S&P 500 index fund. Casey bets $10 a day on sports. What happens over 10 years?"));

    // Jordan
    const fin = h("input", { type: "number", placeholder: "Final portfolio value", "aria-label": "Final portfolio value", style: "max-width:260px" });
    fin.value = get("lab.jordanFinal", "");
    const jOut = h("div", {});
    const jErr = errNode();
    const showJ = () => {
      const v = Number(get("lab.jordanFinal"));
      jOut.replaceChildren();
      if (v) jOut.append(h("div", { class: "grid3", style: "margin-top:10px" },
        h("div", { class: "stat" }, h("div", { class: "k" }, "Put in"), h("div", { class: "v" }, money(J.invested))),
        h("div", { class: "stat" }, h("div", { class: "k" }, "Ended with"), h("div", { class: "v" }, money(v))),
        h("div", { class: "stat" }, h("div", { class: "k" }, "Profit"), h("div", { class: "v", style: "color:var(--ok)" }, money(v - J.invested)))));
    };
    wrap.append(h("div", { class: "card" },
      h("h3", {}, h("span", { class: "tag t-investing" }, "Jordan"), " invests $300 a month"),
      h("ol", {}, J.steps.map((s) => h("li", {}, s))),
      h("button", { class: "btn ghost", onclick: () => window.open(J.url, "_blank", "noopener") }, "Open the S&P 500 calculator"),
      h("div", { style: "height:12px" }),
      h("div", { class: "row" }, fin, h("button", { class: "btn", onclick: () => {
        const v = Number(fin.value);
        if (!v || v < 1000) { jErr.textContent = "Type the final value from the calculator, for example 95000"; return; }
        jErr.textContent = ""; save("lab.jordanFinal", Math.round(v)); showJ(); checkLab();
      } }, "Save")), jErr, jOut));
    showJ();

    // Casey
    const runs = get("lab.caseyRuns", []);
    const cOut = h("div", {});
    const drawCasey = () => {
      const rs = get("lab.caseyRuns", []);
      cOut.replaceChildren();
      if (!rs.length) return;
      cOut.append(h("table", { class: "t", style: "margin-top:10px" },
        h("tr", {}, h("th", {}, "Run"), h("th", {}, "Profit or loss"), h("th", {}, "% of months with a profit"), h("th", {}, "Profitable years (of 10)")),
        rs.map((r, i) => h("tr", {}, h("td", {}, i + 1), h("td", { style: "color:" + (r.total < 0 ? "var(--bad)" : "var(--ok)") }, money(r.total)), h("td", {}, r.pctMonthsUp + "%"), h("td", {}, r.yearsUp)))));
      if (rs.length >= C.runs) {
        const avg = rs.reduce((a, r) => a + r.total, 0) / rs.length;
        const losses = rs.filter((r) => r.total < 0).length;
        cOut.append(h("div", { class: "fb info" }, `Average result: ${money(avg)}. Casey lost money in ${losses} out of ${rs.length} runs. Write these on your notes sheet.`));
      }
    };
    const runBtn = h("button", { class: "btn", onclick: () => {
      const rs = get("lab.caseyRuns", []).slice();
      if (rs.length >= C.runs) return;
      const r = window.Sims.casey(C);
      rs.push({ total: r.total, pctMonthsUp: r.pctMonthsUp, yearsUp: r.yearsUp });
      save("lab.caseyRuns", rs);
      drawCasey(); runBtn.textContent = rs.length >= C.runs ? "All 5 runs done" : `Run 10 years again (${rs.length}/${C.runs})`;
      checkLab();
    } }, runs.length >= C.runs ? "All 5 runs done" : runs.length ? `Run 10 years again (${runs.length}/${C.runs})` : "Run 10 years of betting");
    wrap.append(h("div", { class: "card" },
      h("h3", {}, h("span", { class: "tag t-gambling" }, "Casey"), " bets $10 a day"),
      h("p", {}, "If Casey wins a bet, he gets $9. If he loses, he loses $10. He wins about half his bets. The missing dollar is the ", h("b", {}, "house edge"), ": the sportsbook's built-in cut."),
      h("p", { class: "small muted" }, "Top professional bettors win about 53-55% of the time. Casey needs about 53% just to break even."),
      runBtn, cOut));
    drawCasey();

    // Jordan and Casey side by side
    const vs = h("div", {});
    const drawVs = () => {
      const j = Number(get("lab.jordanFinal")), rs = get("lab.caseyRuns", []);
      vs.replaceChildren();
      if (!j || rs.length < C.runs) return;
      const c = J.invested + rs.reduce((a, r) => a + r.total, 0) / rs.length, top = Math.max(j, c, 1);
      const line = (who, cls, v, note) => h("div", { class: "vs" }, h("div", { class: "row" }, h("span", { class: "tag " + cls }, who), h("b", { class: "vsv" }, money(v))),
        h("div", { class: "vsbar" }, h("i", { class: cls, style: `width:${Math.max(2, (v / top) * 100)}%` })), h("div", { class: "small muted" }, note));
      const diff = (v) => (v >= J.invested ? "Gained " : "Lost ") + money(Math.abs(v - J.invested)) + " on " + money(J.invested);
      vs.append(h("div", { class: "card" }, h("h3", {}, "Ending balances after 10 years"),
        line("Jordan", "t-investing", j, diff(j)), line("Casey (average of 5 runs)", "t-gambling", c, diff(c)),
        h("div", { class: "fb info" }, `Both started with the same $300 a month. The gap is ${money(Math.abs(j - c))}. What was Jordan's money doing that Casey's was not?`)));
    };
    wrap.append(vs);

    // Powerball
    const pick = get("lab.pbPick", null);
    const inputs = [...Array(6)].map((_, i) => h("input", { type: "number", min: 1, max: i < 5 ? 69 : 26, class: i === 5 ? "pb" : "", placeholder: i < 5 ? "1-69" : "PB", "aria-label": i < 5 ? "White ball " + (i + 1) : "Powerball" }));
    if (pick) { pick.white.forEach((n, i) => (inputs[i].value = n)); inputs[5].value = pick.pb; }
    const pbErr = errNode(), pbOut = h("div", {});
    const readPick = () => {
      const w = inputs.slice(0, 5).map((x) => Number(x.value)), pb = Number(inputs[5].value);
      if (w.some((n) => !Number.isInteger(n) || n < 1 || n > 69)) return "White balls must be whole numbers from 1 to 69";
      if (new Set(w).size < 5) return "No repeats in the white balls";
      if (!Number.isInteger(pb) || pb < 1 || pb > 26) return "Powerball must be 1 to 26";
      return { white: w, pb };
    };
    const drawPB = () => {
      const t = get("lab.pb", null); pbOut.replaceChildren();
      if (!t) return;
      pbOut.append(h("div", { class: "grid3", style: "margin-top:10px" },
        h("div", { class: "stat" }, h("div", { class: "k" }, `Spent (${t.tickets.toLocaleString()} tickets)`), h("div", { class: "v" }, money(t.spent))),
        h("div", { class: "stat" }, h("div", { class: "k" }, `Won (${t.wins} small prizes)`), h("div", { class: "v" }, money(t.won))),
        h("div", { class: "stat" }, h("div", { class: "k" }, "Net"), h("div", { class: "v", style: "color:" + (t.won - t.spent < 0 ? "var(--bad)" : "var(--ok)") }, money(t.won - t.spent)))),
        h("p", { class: "small muted" }, `Biggest single prize: ${money(t.biggest)}. Jackpot: ${t.jackpot ? "YES (1 in 292 million!)" : "no"}.`));
    };
    const play = (budget) => {
      const p = readPick(); if (typeof p === "string") { pbErr.textContent = p; return; }
      pbErr.textContent = ""; save("lab.pbPick", p);
      const r = window.Sims.powerball(p, budget / L.lab.powerball.ticket);
      const prev = get("lab.pb", { tickets: 0, spent: 0, won: 0, wins: 0, biggest: 0, jackpot: false });
      save("lab.pb", { tickets: prev.tickets + r.tickets, spent: prev.spent + r.spent, won: prev.won + r.won, wins: prev.wins + r.wins, biggest: Math.max(prev.biggest, r.biggest), jackpot: prev.jackpot || r.jackpot });
      drawPB(); checkLab();
    };
    wrap.append(h("div", { class: "card" },
      h("h3", {}, h("span", { class: "tag t-gambling" }, "Bonus"), " Win the Powerball?"),
      h("p", {}, "Pick 5 white balls (1-69) and 1 red Powerball (1-26). Each ticket costs $2."),
      h("div", { class: "balls" }, inputs, h("button", { class: "btn ghost", onclick: () => { const d = window.Sims.draw(); d.white.forEach((n, i) => (inputs[i].value = n)); inputs[5].value = d.pb; } }, "Quick pick")),
      pbErr, h("div", { class: "row", style: "margin-top:10px" }, L.lab.powerball.budgets.map((b) => h("button", { class: "btn", onclick: () => play(b) }, `Spend ${money(b)}`))),
      h("p", { class: "small muted" }, "Odds of winning ANY prize: about 1 in 25 (most are $4). Odds of the jackpot: about 1 in 292 million."),
      pbOut));
    drawPB();
    drawVs();
    function checkLab() {
      drawVs();
      if (get("lab.jordanFinal") && get("lab.caseyRuns", []).length >= C.runs) !get("lab.done") && save("lab.done", true); }
    return wrap;
  }

  // ---------- one at a time ----------
  // items: [{ el, done() }]. Remembers the place on this page load. Every item stays in the page, so nothing typed is lost.
  const places = {};
  function stepper(id, items, label) {
    const firstOpen = items.findIndex((x) => !x.done());
    let at = places[id] !== undefined ? places[id] : Math.max(0, firstOpen);
    const dots = h("div", { class: "steps", role: "group", "aria-label": label }), back = h("button", { class: "btn ghost", onclick: () => go(at - 1) }, "Back"), next = h("button", { class: "btn ghost", onclick: () => go(at + 1) }, "Next one", icon("next"));
    const box = h("div", {}, dots, items.map((x) => x.el), h("div", { class: "stepnav" }, back, next));
    function go(n) { at = places[id] = n; draw(); const t = box.getBoundingClientRect().top; if (t < 0) box.scrollIntoView(); }
    function draw() {
      items.forEach((x, i) => x.el.classList.toggle("hidden", i !== at));
      dots.replaceChildren(...items.map((x, i) => h("button", { type: "button", class: (i === at ? "on " : "") + (x.done() ? "done" : ""), "aria-current": i === at ? "step" : false, "aria-label": `${label} ${i + 1}${x.done() ? ", finished" : ""}`, onclick: () => go(i) }, String(i + 1))));
      back.disabled = at === 0; next.disabled = at === items.length - 1;
    }
    draw();
    box.refresh = draw;
    box.addEventListener("click", () => setTimeout(() => { if (box.contains(document.activeElement) && dots.contains(document.activeElement)) return; draw(); }, 0));
    return box;
  }

  // ---------- CER PRACTICE ----------
  function cer() {
    const P = L.cer;
    const wrap = h("div", {}, h("h2", {}, "A CER answers three questions"));
    wrap.append(h("div", { class: "card" }, ["C", "E", "R"].map((k) => part(k, h("p", { class: "muted", style: "margin:2px 0 0" }, P.parts[k].help))),
      h("p", { style: "margin:14px 0 0" }, P.detective)));
    const one = (d) => h("div", { class: "example" }, h("h4", {}, d.topic), ["C", "E", "R"].map((k) => part(k, h("p", { class: "ans" }, d[k]))));
    wrap.append(h("div", { class: "card" }, h("h3", {}, "You already do this every day"), one(P.dailyLife[0]), one(P.dailyLife[4]),
      h("details", {}, h("summary", {}, `${P.dailyLife.length - 2} more examples`), P.dailyLife.filter((x, i) => i !== 0 && i !== 4).map(one)),
      h("details", {}, h("summary", {}, "Sentence starters"), ["C", "E", "R"].map((k) => h("div", { style: "margin-top:10px" }, h("b", {}, P.parts[k].name), h("ul", { class: "small", style: "padding-left:18px;margin:4px 0" }, P.openers[k].map((o) => h("li", {}, o))))))));
    const req = P.items.filter((it) => P.required.includes(it.id)), bonus = P.items.filter((it) => !P.required.includes(it.id));
    const step = (id, list) => stepper(id, list.map((it, i) => ({ el: practiceItem(it, i), done: () => itemDone(it) })), "Item");
    wrap.append(h("h2", {}, `Practice: finish these ${req.length}`), step("cer", req));
    // Bonus opens only after the required items, so there is one task on screen at a time
    const box = h("div", {}), fill = () => box.replaceChildren(...(finished("cer") ? [h("h2", { style: "margin-top:32px" }, "Bonus"), h("p", { class: "muted" }, "Done with the required items. Try these if you have time."), step("cerBonus", bonus)] : [h("p", { class: "muted", style: "margin-top:24px" }, "Bonus items open when you finish these.")]));
    S.onBonus = () => { if (S.phase === "cer" && finished("cer") && !box.querySelector(".steps")) fill(); };
    fill(); wrap.append(box);
    return wrap;
  }
  const itemDone = (x) => !!(get("cer.items." + x.id + ".correct") || (x.type === "short" && get("cer.items." + x.id)));
  function checkCer() { if (L.cer.items.filter((x) => L.cer.required.includes(x.id)).every(itemDone) && !get("cer.done")) save("cer.done", true); if (S.onBonus) S.onBonus(); }

  function record(id, correct) {
    const prev = get("cer.items." + id, null);
    const rec = prev ? Object.assign({}, prev, { attempts: prev.attempts + 1, correct: prev.correct || correct }) : { attempts: 1, firstTry: correct, correct };
    save("cer.items." + id, rec);
    checkCer();
  }

  function practiceItem(it, i) {
    const card = h("div", { class: "card" }, h("h3", {}, `${i + 1}. ${it.title}`), h("p", { style: "white-space:pre-line" }, it.prompt));
    const fb = h("div", { role: "status" });
    const say = (ok, msg) => fb.replaceChildren(h("div", { class: "fb " + (ok ? "ok" : "no") }, msg));
    if (it.type === "match" || it.type === "label") {
      const picks = {};
      it.sentences.forEach((s, si) => {
        let ctl;
        if (it.type === "match") {
          ctl = h("select", { style: "max-width:200px", "aria-label": "Which question does it answer?" }, h("option", { value: "" }, "Choose..."), ["C", "E", "R"].map((k) => h("option", { value: k }, L.cer.parts[k].name)));
          ctl.addEventListener("change", () => (picks[si] = ctl.value));
        } else {
          const bs = ["C", "E", "R"].map((k) => h("button", { type: "button", "aria-pressed": "false", onclick: () => { picks[si] = k; bs.forEach((b, bi) => { b.classList.toggle("sel", bi === "CER".indexOf(k)); b.setAttribute("aria-pressed", String(bi === "CER".indexOf(k))); }); } }, L.cer.parts[k].name));
          ctl = h("span", { class: "lbl-btns plain" }, bs);
        }
        card.append(h("div", { class: "sent" }, h("span", {}, s.text), ctl));
      });
      card.append(h("button", { class: "btn", style: "margin-top:10px", onclick: () => {
        if (Object.keys(picks).filter((k) => picks[k]).length < it.sentences.length) { say(false, "Label every sentence first"); return; }
        const wrong = it.sentences.filter((s, si) => picks[si] !== s.answer).length;
        record(it.id, wrong === 0);
        say(wrong === 0, wrong === 0 ? "All correct. Evidence is proof you can point to. Reasoning explains why the proof backs up the answer." : `${wrong} not right yet. For each sentence ask: Is it the answer (Claim)? Is it proof I can point to (Evidence)? Does it explain why (Reasoning)?`);
      } }, "Check"));
    } else if (it.type === "mc") {
      const btns = it.choices.map((c, ci) => h("button", { type: "button", class: "choice", onclick: () => {
        btns.forEach((b) => b.classList.remove("right", "wrong"));
        const ok = ci === it.answer; btns[ci].classList.add(ok ? "right" : "wrong");
        record(it.id, ok); say(ok, (ok ? "Yes. " : "Not quite. ") + it.explain);
      } }, String.fromCharCode(65 + ci) + ". " + c));
      card.append(h("div", { class: "choices" }, btns));
    } else if (it.type === "fill") {
      const inp = h("input", { type: "text", style: "max-width:260px", "aria-label": "Your answer" });
      card.append(h("div", { class: "row" }, inp, h("button", { class: "btn", onclick: () => {
        if (!inp.value.trim()) { say(false, "Type an answer first"); return; }
        const ok = it.answers.includes(norm(inp.value)); record(it.id, ok);
        say(ok, ok ? "Correct. " + it.explain : it.hint || "Not quite. Try again.");
      } }, "Check")));
    } else if (it.type === "short") {
      const ta = h("textarea", { placeholder: "This shows... because...", "aria-label": "Your Reasoning sentence" });
      ta.value = get("cer.items." + it.id + ".text", "");
      card.append(h("div", { class: "openers" }, L.cer.openers.R.map((o) => opener(ta, o))), ta,
        h("button", { class: "btn", style: "margin-top:8px", onclick: () => {
          const t = ta.value.trim();
          if (t.split(/\s+/).length < 6) { say(false, "Write a full sentence, at least 6 words"); return; }
          const hasWhy = it.keywords.some((k) => new RegExp("\\b" + k + "\\b", "i").test(t));
          const prev = get("cer.items." + it.id, null);
          save("cer.items." + it.id, { attempts: (prev ? prev.attempts : 0) + 1, firstTry: prev ? prev.firstTry : hasWhy, correct: hasWhy, text: t });
          checkCer();
          fb.replaceChildren(h("div", { class: "fb " + (hasWhy ? "ok" : "no") }, hasWhy ? "Good, you explained why. Compare yours to this one:" : "Your sentence needs a why word like because, so, or this means. Compare to this one:", h("p", { class: "ans", style: "margin:6px 0 0" }, it.model)));
        } }, "Check"));
    }
    card.append(fb);
    return card;
  }

  // ---------- SORTER ----------
  const LABELS = ["investing", "trading", "gambling"];
  function sort() {
    const SO = L.sorter;
    // One round on screen at a time. Round 2 opens by itself once round 1 is done.
    const r1done = () => SO.round1.every((s) => get("sort." + s.id + ".label"));
    if (!S.sortRound) S.sortRound = r1done() ? 2 : 1;
    const go = (n) => { S.sortRound = n; render(); };
    const tabs = h("div", { class: "seg rounds", role: "group", "aria-label": "Round" }, [[1, "Round 1: pick the label"], [2, "Round 2: write a CER"]].map(([n, t]) =>
      h("button", { class: "btn " + (S.sortRound === n ? "" : "ghost"), "aria-pressed": String(S.sortRound === n), onclick: () => go(n) }, t)));
    const wrap = h("div", {}, h("h2", {}, "Scenario sorter"), tabs);
    if (S.sortRound === 2) {
      const round2 = (id, list) => { const box = stepper(id, list.map((s) => ({ el: sorterCER(s, SO.round1.length + SO.round2.indexOf(s) + 1, () => box.refresh()), done: () => !!get("sort." + s.id + ".label") })), "Scenario"); return box; };
      wrap.append(h("p", {}, "Pick the label. That is your Claim. Then write your Evidence and Reasoning. The coach asks you a question to help you revise."),
        round2("r2", SO.round2.filter((s) => SO.required2.includes(s.id))));
      const box = h("div", {}), fill = () => box.replaceChildren(...(finished("sort") ? [h("h3", { style: "margin-top:32px" }, "Bonus"), h("p", { class: "muted" }, "Done with the required scenarios. Try these if you have time."), round2("r2Bonus", SO.round2.filter((s) => !SO.required2.includes(s.id)))] : [h("p", { class: "muted", style: "margin-top:24px" }, "Bonus scenarios open when you finish these three.")]));
      S.onBonus = () => { if (S.phase === "sort" && S.sortRound === 2 && finished("sort") && !box.querySelector(".steps")) fill(); };
      fill(); wrap.append(box);
      return wrap;
    }
    wrap.append(h("p", {}, "Pick investing, trading, or gambling for each one."));
    wrap.append(stepper("r1", SO.round1.map((s, i) => {
      const prev = get("sort." + s.id + ".label");
      const fb = h("div", { role: "status" });
      const bs = LABELS.map((lb) => h("button", { type: "button", class: lb + (prev === lb ? " sel" : ""), onclick: () => {
        bs.forEach((b) => b.classList.toggle("sel", b.textContent === lb));
        const ok = lb === s.answer;
        if (!get("sort." + s.id)) save("sort." + s.id, { label: lb, correct: ok, firstTry: ok });
        else save("sort." + s.id + ".label", lb);
        fb.replaceChildren(h("div", { class: "fb " + (ok ? "ok" : "no") }, ok ? "Yes. " + s.why : "Look again. How long is the money in? Who sets the odds? What would have to happen for this person to come out ahead?"));
        checkSort();
        if (r1done()) fb.append(h("div", { class: "row", style: "margin-top:12px" }, h("span", {}, "Round 1 is done."), h("button", { class: "btn", onclick: () => { go(2); window.scrollTo(0, 0); } }, "Go to round 2", icon("next"))));
      } }, lb));
      return { el: h("div", { class: "card" }, h("p", { class: "big", style: "margin-top:0;font-weight:500" }, `${i + 1}. ${s.text}`), h("span", { class: "lbl-btns" }, bs), fb), done: () => !!get("sort." + s.id + ".label") };
    }), "Scenario"));
    return wrap;
  }
  // Round 1 and the required round 2 scenarios
  function checkSort() {
    const SO = L.sorter;
    if ([...SO.round1, ...SO.round2.filter((s) => SO.required2.includes(s.id))].every((s) => get("sort." + s.id + ".label")) && !get("sort.done")) save("sort.done", true);
    if (S.onBonus) S.onBonus();
  }

  function sorterCER(s, n, changed) {
    const prev = get("sort." + s.id, {});
    const dr = Object.assign({ label: prev.label || null, evidence: prev.evidence || "", reasoning: prev.reasoning || "" }, getDraft(s.id));
    let label = dr.label;
    const keep = () => setDraft(s.id, { label, evidence: ev.ta.value, reasoning: rs.ta.value });
    const bs = LABELS.map((lb) => h("button", { type: "button", class: lb + (label === lb ? " sel" : ""), onclick: () => { label = lb; bs.forEach((b) => b.classList.toggle("sel", b.textContent === lb)); keep(); } }, lb));
    const mk = (k, ph) => {
      const ta = h("textarea", { placeholder: ph, style: "min-height:52px" }); ta.value = dr[k] || ""; ta.maxLength = 1400; ta.addEventListener("input", () => keep()); ta.setAttribute("aria-label", k);
      const K = k === "evidence" ? "E" : "R";
      ta.setAttribute("aria-label", `${L.cer.parts[K].name}: ${L.cer.parts[K].q}`);
      return { ta, el: part(K, h("div", { class: "openers" }, L.cer.openers[K].slice(0, 5).map((o) => opener(ta, o))), ta) };
    };
    const ev = mk("evidence", "What detail in the scenario can you point to?"), rs = mk("reasoning", "Why does that detail make it investing, trading, or gambling?");
    const fb = h("div", { role: "status" });
    if (prev.ai) fb.append(aiFb(prev.ai));
    const err = errNode();
    const btn = h("button", { class: "btn", style: "margin-top:8px", onclick: async () => {
      if (!label) { err.textContent = "Pick a label first"; return; }
      if (!ev.ta.value.trim() || !rs.ta.value.trim()) { err.textContent = "Write both your Evidence and your Reasoning"; return; }
      err.textContent = ""; btn.disabled = true; btn.textContent = "Coach is reading...";
      let ai;
      try { ai = await Store.coach(S.cc, S.k, { sid: s.id, label, evidence: ev.ta.value.trim(), reasoning: rs.ta.value.trim() }); }
      catch (e) {
        console.warn("coach", e);
        ai = { score: null, unavailable: true, feedback: "Your answer is saved. The coach is not available right now. Ask yourself: can I point to my evidence in the scenario? Does my reasoning say why it matters?" };
      }
      const attempts = (prev.attempts || 0) + 1;
      const rec = { label, evidence: ev.ta.value.trim(), reasoning: rs.ta.value.trim(), ai, attempts, correct: (s.accept || [s.answer]).includes(label) };
      if (!prev.first && !ai.unavailable) rec.first = { label, score: ai.score, mixedUp: !!ai.mixedUp };
      if (prev.firstTry === undefined) rec.firstTry = rec.correct;
      save("sort." + s.id, Object.assign({}, prev, rec)); Object.assign(prev, rec);
      fb.replaceChildren(aiFb(ai)); changed();
      btn.disabled = false; btn.textContent = "Revise and get feedback again";
      checkSort();
    } }, prev.ai ? "Revise and get feedback again" : "Get feedback");
    return h("div", { class: "card" }, h("p", { style: "margin-top:0" }, `${n}. ${s.text}`),
      part("C", h("p", { class: "muted", style: "margin:2px 0 6px" }, "Pick one."), h("span", { class: "lbl-btns" }, bs)), ev.el, rs.el, btn, err, fb);
  }
  function aiFb(ai) {
    if (ai.unavailable) return h("div", { class: "fb info" }, ai.feedback);
    const good = ai.score >= 3;
    return h("div", { class: "fb " + (good ? "ok" : "info") }, h("b", {}, `Coach score: ${ai.score || "?"} / 4. `), ai.feedback || "", ai.mixedUp ? h("div", { class: "small", style: "margin-top:4px" }, "Which of your two sentences can you point to in the scenario? Which one answers why?") : null);
  }

  // ---------- WRAP ----------
  function done() {
    if (!get("done.done")) save("done.done", true);
    return h("div", { class: "card", style: "text-align:center" }, h("h2", {}, "Nice work today"),
      h("p", {}, "Investing = long term, you own something that can grow. Trading = short term, you're guessing price swings. Gambling = the house has the edge."),
      h("p", { class: "muted" }, "Next week: why Jordan's money grew so fast. Simple vs. compound interest."));
  }

  // ---------- boot ----------
  let me = null; try { me = JSON.parse(localStorage.getItem("itg-me")); } catch (e) {}
  const q0 = new URLSearchParams(location.search);
  if (me && me.name && me.cc && !q0.has("new") && !(q0.get("cc") === "TEST" && me.cc !== "TEST")) {
    app.replaceChildren(h("div", { class: "card locked" }, "Loading your work..."));
    start(me.name, me.cc, (m) => signIn(m));
  } else signIn();
})();
