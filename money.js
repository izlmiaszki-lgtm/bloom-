/* Money Bloom (versi sederhana). Data: localStorage "bloom_money" (ikut backup di Myself). */
(function () {
  var page = document.getElementById("page-money");
  if (!page) return;
  var KEY = "bloom_money";
  var CI = [["Salary", "💼"], ["Allowance", "🎀"], ["Freelance", "💻"], ["Gift", "🎁"], ["Investment", "📈"], ["Other Income", "✨"]];
  var CO = [["Food & Drinks", "🍜"], ["Transportation", "🚌"], ["Shopping", "🛍️"], ["Education", "📚"], ["Entertainment", "🎬"], ["Beauty & Self Care", "💅"], ["Health", "🩺"], ["Bills", "🧾"], ["Travel", "✈️"], ["Other", "🌸"]];
  var WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function ld() {
    try { var d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.tx) && Array.isArray(d.wallets) && d.wallets.length) { d.budgets = d.budgets || []; d.goals = d.goals || []; return d; } } catch (e) {}
    return { wallets: [{ id: 1, name: "My Money", emoji: "💵", start: 0 }], tx: [], budgets: [], goals: [], hide: false };
  }
  var D = ld(), tab = "home", F = { q: "", type: "all" };
  function commit() {
    try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { toast("Storage is full. Export a backup first."); }
    render();
  }
  function E(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function Rp(n) { return (n < 0 ? "-" : "") + "Rp" + Math.abs(Math.round(n)).toLocaleString("id-ID"); }
  function M(n) { return D.hide ? "Rp ••••" : Rp(n); }
  function wib() { var s = new Date().toLocaleString("sv-SE", { timeZone: "Asia/Jakarta" }); return { d: s.slice(0, 10), t: s.slice(11, 16) }; }
  function fd(ds) { var d = new Date(ds + "T12:00:00"); return WD[d.getDay()] + ", " + d.getDate() + " " + MON[d.getMonth()] + " " + d.getFullYear(); }
  function emo(c, ty) { var a = (ty === "in" ? CI : CO).filter(function (x) { return x[0] === c; })[0]; return a ? a[1] : "🌸"; }
  function bal(w) {
    var b = +w.start || 0;
    D.tx.forEach(function (t) {
      if (t.type === "in" && t.wallet === w.id) b += t.amt;
      else if (t.type === "out" && t.wallet === w.id) b -= t.amt;
      else if (t.type === "tr") { if (t.wallet === w.id) b -= t.amt; if (t.to === w.id) b += t.amt; }
    });
    return b;
  }
  function sum(ty, p) { return D.tx.reduce(function (a, t) { return a + (t.type === ty && p(t) ? t.amt : 0); }, 0); }
  function spent(c, mo) { return sum("out", function (t) { return t.cat === c && t.date.slice(0, 7) === mo; }); }
  function bmsg(c, p) {
    if (p >= 100) return "Oops! Your " + c + " budget is over 💗 No stress, adjust next time.";
    if (p >= 90) return "Almost out! Only 10% of your " + c + " budget is left 🌷";
    if (p >= 75) return "Heads up: 75% of your " + c + " budget is used ✨";
    if (p >= 50) return "Halfway through your " + c + " budget 🌼";
    return "On track 🌿";
  }

  var h1 = page.querySelector("h1"), sub = page.querySelector(".subtitle");
  Array.prototype.slice.call(page.children).forEach(function (c) { if (c !== h1 && c !== sub) page.removeChild(c); });
  h1.textContent = "Money"; sub.textContent = "Simple, calm, and yours ✿";
  var tabs = document.createElement("div"); tabs.className = "chips";
  var body = document.createElement("div"); body.id = "mn-body";
  [["home", "Home"], ["hist", "History"], ["bd", "Budget"], ["sv", "Savings"]].forEach(function (t) {
    var b = document.createElement("button"); b.className = "chip"; b.textContent = t[1]; b.dataset.a = "tab"; b.dataset.t = t[0]; tabs.appendChild(b);
  });
  page.appendChild(tabs); page.appendChild(body);

  var st = document.createElement("style");
  st.textContent = `
  #mn-body { overflow-x: hidden; padding-bottom: 80px; }
  .mn-paper { position: relative; background: var(--surface); border: 2.5px solid var(--ink); border-radius: 18px; box-shadow: 0 4px 0 var(--ink); padding: 14px; margin: 0 2px 16px; }
  .mn-st { position: absolute; right: 12px; top: 10px; font-size: 1.6rem; pointer-events: none; }
  .mn-lb { margin: 0; font-size: .8rem; font-weight: 800; color: var(--text-2); }
  .mn-big { font-family: "Fredoka", sans-serif; font-weight: 700; font-size: 2rem; color: var(--primary); display: flex; align-items: center; gap: 8px; }
  .mn-eye { border: 2px solid var(--ink); border-radius: 50%; width: 32px; height: 32px; background: var(--yellow); font-size: .9rem; padding: 0; }
  .mn-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 10px 0 6px; }
  .mn-sp { border: 2.5px solid var(--ink); border-radius: 14px; padding: 6px 8px; color: var(--on); min-width: 0; }
  .mn-sp small { display: block; font-weight: 800; font-size: .65rem; } .mn-sp b { font-size: .8rem; word-break: break-word; }
  .s1 { background: var(--mint); } .s2 { background: var(--pink); } .s3 { background: var(--yellow); }
  .mn-rc { margin: 6px 0 0; font-weight: 800; font-size: .85rem; }
  .mn-two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 0 2px 16px; }
  .mn-btn { display: block; width: 100%; box-sizing: border-box; margin: 6px 0; padding: 12px; border: 2.5px solid var(--ink); border-radius: 14px; background: var(--primary); color: #fff; font: inherit; font-weight: 800; box-shadow: 0 3px 0 var(--ink); }
  .mn-two .mn-btn { margin: 0; background: var(--mint); color: var(--on); } .mn-two .mn-btn.pink { background: var(--pink); }
  .mn-btn.soft { background: var(--light-sage); color: var(--text); }
  .mn-h { display: flex; justify-content: space-between; align-items: center; margin: 0 0 8px; font-family: "Fredoka", sans-serif; font-size: 1.1rem; }
  .mn-bar { height: 14px; border: 2.5px solid var(--ink); border-radius: 99px; background: var(--surface); overflow: hidden; }
  .mn-bar i { display: block; height: 100%; border-right: 2px solid var(--ink); }
  .mn-meta { display: flex; justify-content: space-between; gap: 8px; font-size: .82rem; font-weight: 800; margin: 8px 0 3px; }
  .mn-row { display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px 0; background: none; border: none; border-top: 2px dashed var(--light-sage); text-align: left; color: var(--text); font-family: inherit; }
  .mn-row:first-child { border-top: none; }
  .mn-em { width: 38px; height: 38px; flex: none; display: flex; align-items: center; justify-content: center; border: 2px solid var(--ink); border-radius: 50%; background: var(--light-sage); font-size: 1.1rem; }
  .mn-tx { flex: 1; min-width: 0; } .mn-tx b { display: block; font-size: .9rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .mn-tx small { color: var(--text-2); font-size: .72rem; }
  .mn-am { font-weight: 800; font-size: .85rem; white-space: nowrap; } .mn-am.in { color: #2E9E6B; } .mn-am.out { color: var(--high); } .mn-am.tr { color: var(--primary); }
  .mn-dh { display: flex; justify-content: space-between; align-items: center; margin: 12px 0 2px; font-weight: 800; font-size: .85rem; }
  .mn-dh small { color: var(--text-2); }
  .mn-empty { text-align: center; padding: 20px 8px; color: var(--text-2); } .mn-empty b { display: block; font-size: 2.2rem; }
  .mn-f input, .mn-f select { width: 100%; box-sizing: border-box; border: 2.5px solid var(--ink); border-radius: 12px; padding: 10px 12px; background: var(--surface); color: var(--text); font: inherit; margin-bottom: 8px; }
  .mn-acts { display: flex; gap: 6px; margin-top: 8px; } .mn-acts button { flex: 1; padding: 8px 4px; border: 2.5px solid var(--ink); border-radius: 12px; background: var(--light-sage); color: var(--text); font: inherit; font-weight: 800; font-size: .8rem; }
  .mn-links { display: flex; flex-wrap: wrap; gap: 4px 16px; margin: 14px 2px; }
  .mn-toast { position: fixed; left: 50%; bottom: 110px; z-index: 50; transform: translateX(-50%); max-width: 86vw; padding: 10px 16px; background: var(--surface); color: var(--text); border: 2.5px solid var(--ink); border-radius: 16px; box-shadow: 0 3px 0 var(--ink); font-weight: 800; font-size: .85rem; text-align: center; }
  .mn-cf { position: fixed; top: -30px; z-index: 50; font-size: 1.5rem; animation: mnfall 2.4s linear forwards; pointer-events: none; }
  @keyframes mnfall { to { transform: translateY(110vh) rotate(360deg); } }
  `;
  document.head.appendChild(st);

  // ===== Form (sheet) =====
  var O = document.createElement("div"); O.className = "overlay"; O.hidden = true;
  var S = document.createElement("div"); S.className = "sheet mn-f"; O.appendChild(S); document.body.appendChild(O);
  var cur = null;
  function sheet(html, h) { cur = h; S.innerHTML = html; O.hidden = false; }
  function V(id) { return S.querySelector("#" + id).value; }
  O.addEventListener("click", function (e) {
    if (e.target === O) { O.hidden = true; return; }
    var b = e.target.closest("[data-s]"); if (!b) return;
    if (b.dataset.s === "x") O.hidden = true; else if (cur && cur[b.dataset.s]) cur[b.dataset.s](b);
  });
  function toast(m) {
    var t = document.createElement("div"); t.className = "mn-toast"; t.textContent = m; document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 3200);
  }
  function confetti() {
    var e = ["🎉", "✨", "💗", "🌸", "⭐"];
    for (var i = 0; i < 16; i++) { var c = document.createElement("span"); c.className = "mn-cf"; c.textContent = e[i % e.length]; c.style.left = Math.random() * 95 + "vw"; c.style.animationDelay = Math.random() * .8 + "s"; document.body.appendChild(c); setTimeout((function (x) { return function () { x.remove(); }; })(c), 3500); }
  }
  function opts(arr, sel) { return arr.map(function (c) { return '<option value="' + E(c[0]) + '"' + (c[0] === sel ? " selected" : "") + ">" + c[1] + " " + E(c[0]) + "</option>"; }).join(""); }
  function btns(del) { return '<button class="mn-btn" data-s="save">Save</button>' + (del ? '<button class="mn-btn soft" data-s="del" style="color:var(--high)">Delete</button>' : "") + '<button class="mn-btn soft" data-s="x">Cancel</button>'; }

  function txSheet(t0, type) {
    var t = Object.assign({ type: type || "out", name: "", amt: "", cat: "", date: wib().d }, t0 || {});
    function snap() { if (!S.querySelector("#m-amt")) return; t.amt = V("m-amt"); t.name = V("m-name"); t.cat = V("m-cat"); t.date = V("m-date"); }
    function draw() {
      var cs = t.type === "in" ? CI : CO;
      if (!cs.some(function (c) { return c[0] === t.cat; })) t.cat = cs[0][0];
      sheet("<h2>" + (t0 ? "Edit" : "New") + " transaction</h2>" +
        '<div class="chips"><button class="chip' + (t.type === "out" ? " active" : "") + '" data-s="ty" data-v="out">Expense</button><button class="chip' + (t.type === "in" ? " active" : "") + '" data-s="ty" data-v="in">Income</button></div>' +
        '<input id="m-amt" type="number" inputmode="numeric" min="1" placeholder="Amount (Rp)" value="' + E(t.amt) + '">' +
        '<select id="m-cat">' + opts(cs, t.cat) + "</select>" +
        '<input id="m-name" placeholder="Note (optional)" value="' + E(t.name) + '">' +
        '<input id="m-date" type="date" value="' + E(t.date) + '">' + btns(!!t0), {
        ty: function (b) { snap(); t.type = b.dataset.v; t.cat = ""; draw(); },
        del: function () { if (confirm("Delete this transaction?")) { D.tx = D.tx.filter(function (x) { return x.id !== t0.id; }); O.hidden = true; commit(); } },
        save: function () {
          snap();
          var a = Math.round(+t.amt);
          if (!(a > 0)) return toast("Enter an amount above Rp0");
          if (!t.date) return toast("Pick a date");
          var o = { id: t0 ? t0.id : Date.now(), type: t.type, name: t.name.trim() || t.cat, amt: a, cat: t.cat, date: t.date, time: t0 ? t0.time : wib().t, wallet: t0 ? t0.wallet : D.wallets[0].id, emoji: emo(t.cat, t.type) };
          var msg = "";
          if (o.type === "out" && !t0) {
            var bg = D.budgets.filter(function (b) { return b.cat === o.cat; })[0];
            if (bg) {
              var after = spent(o.cat, o.date.slice(0, 7)) + a, before = after - a;
              var th = [100, 90, 75, 50].filter(function (x) { return after / bg.limit * 100 >= x && before / bg.limit * 100 < x; })[0];
              if (th) msg = bmsg(o.cat, th);
            }
          }
          if (t0) D.tx = D.tx.map(function (x) { return x.id === o.id ? o : x; }); else D.tx.push(o);
          O.hidden = true; commit(); if (msg) toast(msg);
        }
      });
    }
    draw();
  }
  function startSheet() {
    sheet("<h2>Starting balance</h2><p class='small'>How much money do you have right now? Everything else is counted from here.</p>" +
      '<input id="s-v" type="number" inputmode="numeric" placeholder="Rp" value="' + (D.wallets[0].start || "") + '">' + btns(false), {
      save: function () { D.wallets[0].start = Math.round(+V("s-v")) || 0; O.hidden = true; commit(); }
    });
  }
  function bdSheet(b0) {
    sheet("<h2>" + (b0 ? "Edit" : "New") + " budget</h2>" +
      '<select id="b-cat"' + (b0 ? " disabled" : "") + ">" + opts(CO.filter(function (c) { return b0 || !D.budgets.some(function (b) { return b.cat === c[0]; }); }), b0 && b0.cat) + "</select>" +
      '<input id="b-lim" type="number" inputmode="numeric" min="1" placeholder="Limit per month (Rp)" value="' + (b0 ? b0.limit : "") + '">' + btns(!!b0), {
      del: function () { if (confirm("Delete this budget?")) { D.budgets = D.budgets.filter(function (x) { return x.id !== b0.id; }); O.hidden = true; commit(); } },
      save: function () {
        var l = Math.round(+V("b-lim")); if (!(l > 0)) return toast("Enter a limit above Rp0");
        if (b0) D.budgets.forEach(function (x) { if (x.id === b0.id) x.limit = l; }); else D.budgets.push({ id: Date.now(), cat: V("b-cat"), limit: l });
        O.hidden = true; commit();
      }
    });
  }
  function goalSheet(g0) {
    sheet("<h2>" + (g0 ? "Edit" : "New") + " savings goal</h2>" +
      '<input id="g-name" placeholder="What are you saving for?" value="' + E(g0 ? g0.name : "") + '"><input id="g-em" maxlength="4" placeholder="Emoji" value="' + E(g0 ? g0.emoji : "🐷") + '">' +
      '<input id="g-tgt" type="number" inputmode="numeric" min="1" placeholder="Target (Rp)" value="' + (g0 ? g0.target : "") + '">' + btns(!!g0), {
      del: function () { if (confirm("Delete this goal?")) { D.goals = D.goals.filter(function (x) { return x.id !== g0.id; }); O.hidden = true; commit(); } },
      save: function () {
        var n = V("g-name").trim(), tg = Math.round(+V("g-tgt"));
        if (!n) return toast("Give your goal a name"); if (!(tg > 0)) return toast("Enter a target above Rp0");
        var o = { name: n, emoji: V("g-em").trim() || "🐷", target: tg };
        if (g0) D.goals.forEach(function (x) { if (x.id === g0.id) Object.assign(x, o); }); else D.goals.push(Object.assign({ id: Date.now(), saved: 0, log: [], deadline: "", desc: "" }, o));
        O.hidden = true; commit();
      }
    });
  }
  function goalMoney(g, add) {
    sheet("<h2>" + (add ? "Add to " : "Withdraw from ") + E(g.name) + "</h2><p class='small'>Saved so far: " + Rp(g.saved) + "</p>" +
      '<input id="gm-amt" type="number" inputmode="numeric" min="1" placeholder="Amount (Rp)">' + btns(false), {
      save: function () {
        var a = Math.round(+V("gm-amt")); if (!(a > 0)) return toast("Enter an amount above Rp0");
        if (!add && a > g.saved) return toast("You only have " + Rp(g.saved) + " in this goal");
        var was = g.saved >= g.target;
        g.saved += add ? a : -a; g.log.unshift({ d: wib().d, a: add ? a : -a });
        O.hidden = true; commit();
        if (add && !was && g.saved >= g.target) { confetti(); toast("🎉 You did it! " + g.name + " is fully funded!"); }
      }
    });
  }

  // ===== Tampilan =====
  function row(t) {
    var tr = t.type === "tr";
    return '<button class="mn-row" data-a="edit" data-id="' + t.id + '"><span class="mn-em">' + E(tr ? "🔁" : t.emoji) + '</span><span class="mn-tx"><b>' + E(t.name) + "</b><small>" + E(tr ? "Transfer" : t.cat) + (t.time ? " · " + t.time : "") + '</small></span><span class="mn-am ' + t.type + '">' + (t.type === "in" ? "+" : t.type === "out" ? "-" : "") + Rp(t.amt) + "</span></button>";
  }
  function byNew(a, b) { return (b.date + (b.time || "") + b.id) > (a.date + (a.time || "") + a.id) ? 1 : -1; }
  function renderHome() {
    var mo = wib().d.slice(0, 7), inm = function (t) { return t.date.slice(0, 7) === mo; };
    var inc = sum("in", inm), exp = sum("out", inm), tot = D.wallets.reduce(function (a, w) { return a + bal(w); }, 0), pct = inc ? Math.round(exp / inc * 100) : 0;
    var m = {}; D.tx.forEach(function (t) { if (t.type === "out" && inm(t)) m[t.cat] = (m[t.cat] || 0) + t.amt; });
    var cl = Object.keys(m).map(function (k) { return [k, m[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 4);
    var rc = !D.tx.length ? "Add your first transaction to begin 🌱" : inc && exp > inc ? "You spent more than you earned this month. It's okay, small steps 💗" : inc && pct <= 50 ? "You've only used " + pct + "% of your income. Yay! 💗" : inc ? "You've used " + pct + "% of your income this month ✨" : "A quiet month so far 🌿";
    var h = '<section class="mn-paper"><span class="mn-st">💰</span><p class="mn-lb">Total balance</p><div class="mn-big">' + M(tot) + '<button class="mn-eye" data-a="eye" aria-label="Hide or show balance">' + (D.hide ? "🙈" : "👁️") + "</button></div>" +
      '<button class="linkbtn" data-a="start">✎ Set starting balance</button>' +
      '<div class="mn-stats"><div class="mn-sp s1"><small>Income</small><b>' + M(inc) + '</b></div><div class="mn-sp s2"><small>Spent</small><b>' + M(exp) + '</b></div><div class="mn-sp s3"><small>Left</small><b>' + M(inc - exp) + "</b></div></div>" +
      '<p class="mn-rc">' + rc + '</p></section><div class="mn-two"><button class="mn-btn" data-a="qin">+ Income</button><button class="mn-btn pink" data-a="qout">+ Expense</button></div>';
    if (cl.length) h += '<section class="mn-paper"><div class="mn-h">Where your money went</div>' + cl.map(function (c) { return '<div class="mn-meta"><span>' + E(emo(c[0], "out") + " " + c[0]) + "</span><span>" + Rp(c[1]) + '</span></div><div class="mn-bar"><i style="width:' + Math.round(c[1] / exp * 100) + '%;background:var(--pink)"></i></div>'; }).join("") + "</section>";
    var rec = D.tx.slice().sort(byNew).slice(0, 5);
    h += '<section class="mn-paper"><div class="mn-h">Recent <button class="linkbtn" data-a="tab" data-t="hist">See all →</button></div>' + (rec.length ? rec.map(row).join("") : '<div class="mn-empty"><b>📒</b>Nothing yet.</div>') + "</section>";
    return h;
  }
  function renderHist() {
    return '<button class="mn-btn" data-a="qout">+ Add transaction</button><div class="mn-f" style="margin-top:10px"><input data-f="q" placeholder="🔍 Search" value="' + E(F.q) + '"></div><div class="chips">' +
      [["all", "All"], ["in", "Income"], ["out", "Expense"]].map(function (p) { return '<button class="chip' + (F.type === p[0] ? " active" : "") + '" data-a="ftype" data-v="' + p[0] + '">' + p[1] + "</button>"; }).join("") +
      '</div><div id="mn-list"></div><div class="mn-links"><button class="linkbtn" data-a="csv">Export CSV</button><button class="linkbtn" data-a="json">Export backup</button><button class="linkbtn" data-a="imp">Import backup</button></div>';
  }
  function drawList() {
    var el = document.getElementById("mn-list"); if (!el) return;
    var q = F.q.trim().toLowerCase();
    var l = D.tx.filter(function (t) { return (F.type === "all" || t.type === F.type) && (!q || (t.name + " " + (t.cat || "")).toLowerCase().indexOf(q) !== -1); }).sort(byNew);
    if (!l.length) { el.innerHTML = '<div class="mn-empty"><b>📖</b>' + (D.tx.length ? "Nothing matches." : "Your money diary is empty.") + "</div>"; return; }
    var h = '<section class="mn-paper">', last = "";
    l.forEach(function (t) {
      if (t.date !== last) { last = t.date; var dn = sum("in", function (x) { return x.date === last; }) - sum("out", function (x) { return x.date === last; }); h += '<div class="mn-dh"><span>' + fd(last) + "</span><small>" + (dn >= 0 ? "+" : "") + Rp(dn) + "</small></div>"; }
      h += row(t);
    });
    el.innerHTML = h + "</section>";
  }
  function renderBd() {
    var mo = wib().d.slice(0, 7), h = '<button class="mn-btn" data-a="addbd">+ New budget</button>';
    if (!D.budgets.length) h += '<div class="mn-empty"><b>🎯</b>Set a monthly limit for a category and watch it fill up softly.</div>';
    D.budgets.forEach(function (b) {
      var s = spent(b.cat, mo), p = s / b.limit * 100, col = p >= 100 ? "var(--high)" : p >= 90 ? "var(--peach)" : p >= 75 ? "var(--yellow)" : "var(--mint)";
      h += '<section class="mn-paper"><div class="mn-meta" style="margin-top:0"><span>' + E(emo(b.cat, "out") + " " + b.cat) + "</span><span>" + Math.round(p) + '%</span></div><div class="mn-bar"><i style="width:' + Math.min(100, p) + "%;background:" + col + '"></i></div>' +
        '<div class="mn-meta"><span>' + Rp(s) + " of " + Rp(b.limit) + "</span><span>" + (b.limit >= s ? Rp(b.limit - s) + " left" : Rp(s - b.limit) + " over") + '</span></div><p class="small">' + bmsg(b.cat, p) + '</p><div class="mn-acts"><button data-a="editbd" data-id="' + b.id + '">✎ Edit</button></div></section>';
    });
    return h;
  }
  function renderSv() {
    var h = '<button class="mn-btn" data-a="addgoal">+ New savings goal</button>';
    if (!D.goals.length) h += '<div class="mn-empty"><b>🐷</b>No goals yet. What are you dreaming of?</div>';
    D.goals.forEach(function (g) {
      var p = Math.min(100, g.saved / g.target * 100);
      h += '<section class="mn-paper"><div style="display:flex;align-items:center;gap:10px"><span style="font-size:2rem">' + E(g.emoji) + "</span><b>" + E(g.name) + '</b></div><div class="mn-meta"><span>' + Rp(g.saved) + " of " + Rp(g.target) + "</span><span>" + Math.round(p) + '%</span></div><div class="mn-bar"><i style="width:' + p + "%;background:" + (p >= 100 ? "var(--mint)" : "var(--yellow)") + '"></i></div>' + (p >= 100 ? '<p class="small">🎉 Goal reached!</p>' : "") +
        '<div class="mn-acts"><button data-a="gadd" data-id="' + g.id + '">+ Add</button><button data-a="gwd" data-id="' + g.id + '">− Withdraw</button><button data-a="editgoal" data-id="' + g.id + '">✎ Edit</button></div></section>';
    });
    return h;
  }
  function render() {
    Array.prototype.forEach.call(tabs.children, function (b) { b.classList.toggle("active", b.dataset.t === tab); });
    body.innerHTML = tab === "home" ? renderHome() : tab === "hist" ? renderHist() : tab === "bd" ? renderBd() : renderSv();
    if (tab === "hist") drawList();
  }

  // ===== Aksi =====
  function dl(name, text, type) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function find(arr, id) { return arr.filter(function (x) { return x.id === id; })[0]; }
  function go(t) { tab = t; render(); window.scrollTo(0, 0); }
  var fileIn = document.createElement("input"); fileIn.type = "file"; fileIn.accept = "application/json,.json"; fileIn.hidden = true; document.body.appendChild(fileIn);
  fileIn.addEventListener("change", function () {
    var f = fileIn.files && fileIn.files[0]; fileIn.value = ""; if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var d = JSON.parse(r.result);
        var ok = d && Array.isArray(d.wallets) && d.wallets.length && Array.isArray(d.tx) && d.tx.every(function (t) { return t && typeof t.amt === "number" && typeof t.date === "string" && /^(in|out|tr)$/.test(t.type); });
        if (!ok) throw 0;
        if (!confirm("Replace ALL current Money data with this backup (" + d.tx.length + " transactions)?")) return;
        d.budgets = d.budgets || []; d.goals = d.goals || []; D = d; commit(); toast("Backup restored ✿");
      } catch (e) { toast("That file isn't a valid Money backup"); }
    };
    r.readAsText(f);
  });
  var ACT = {
    tab: function (b) { go(b.dataset.t); },
    eye: function () { D.hide = !D.hide; commit(); },
    start: function () { startSheet(); },
    qin: function () { txSheet(null, "in"); }, qout: function () { txSheet(null, "out"); },
    ftype: function (b) { F.type = b.dataset.v; render(); },
    edit: function (b, id) {
      var t = find(D.tx, id); if (!t) return;
      if (t.type === "tr") { if (confirm("This is an old wallet transfer. Delete it?")) { D.tx = D.tx.filter(function (x) { return x.id !== id; }); commit(); } } else txSheet(t);
    },
    addbd: function () { if (D.budgets.length >= CO.length) return toast("Every category already has a budget"); bdSheet(); },
    editbd: function (b, id) { bdSheet(find(D.budgets, id)); },
    addgoal: function () { goalSheet(); }, editgoal: function (b, id) { goalSheet(find(D.goals, id)); },
    gadd: function (b, id) { goalMoney(find(D.goals, id), true); }, gwd: function (b, id) { goalMoney(find(D.goals, id), false); },
    csv: function () {
      var q = function (s) { return '"' + String(s == null ? "" : s).replace(/"/g, '""') + '"'; };
      var rows = ["date,time,type,note,amount,category"].concat(D.tx.slice().sort(byNew).map(function (t) { return [t.date, t.time, t.type, t.name, t.amt, t.cat].map(q).join(","); }));
      dl("bloom-money-" + wib().d + ".csv", "\ufeff" + rows.join("\n"), "text/csv"); toast("CSV exported");
    },
    json: function () { dl("bloom-money-" + wib().d + ".json", JSON.stringify(D, null, 2), "application/json"); toast("Backup exported"); },
    imp: function () { fileIn.click(); }
  };
  page.addEventListener("click", function (e) {
    var b = e.target.closest("[data-a]"); if (!b) return;
    var a = ACT[b.dataset.a]; if (a) a(b, +b.dataset.id);
  });
  page.addEventListener("input", function (e) { if (e.target.dataset.f) { F.q = e.target.value; drawList(); } });
  var nb = document.querySelector('.nav button[data-page="money"]');
  if (nb) nb.addEventListener("click", render);
  render();
})();
