/* Money Bloom v1. Dimuat setelah app.js. Data: localStorage "bloom_money" (ikut backup.js otomatis). */
(function () {
  var page = document.getElementById("page-money");
  if (!page) return;
  var KEY = "bloom_money";
  var CI = [["Salary", "💼"], ["Allowance", "🎀"], ["Freelance", "💻"], ["Gift", "🎁"], ["Investment", "📈"], ["Other Income", "✨"]];
  var CO = [["Food & Drinks", "🍜"], ["Transportation", "🚌"], ["Shopping", "🛍️"], ["Education", "📚"], ["Entertainment", "🎬"], ["Beauty & Self Care", "💅"], ["Health", "🩺"], ["Bills", "🧾"], ["Travel", "✈️"], ["Other", "🌸"]];
  var METH = ["Cash", "Debit card", "QRIS", "E-wallet", "Bank transfer"];
  var PAL = ["--primary", "--pink", "--mint", "--peach", "--yellow", "--sky"];
  var WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function ld() {
    try { var d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.tx) && Array.isArray(d.wallets)) { d.budgets = d.budgets || []; d.goals = d.goals || []; return d; } } catch (e) {}
    return { wallets: [{ id: 1, name: "Cash Wallet", emoji: "💵", start: 0 }, { id: 2, name: "Bank Account", emoji: "🏦", start: 0 }], tx: [], budgets: [], goals: [], hide: false };
  }
  var D = ld(), tab = "ov", per = "d", F = { q: "", type: "all", cat: "", month: "", sort: "new" };
  function commit() {
    try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { toast("Storage is full. Export a backup and delete something."); }
    render();
  }
  function E(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function Rp(n) { return (n < 0 ? "-" : "") + "Rp" + Math.abs(Math.round(n)).toLocaleString("id-ID"); }
  function M(n) { return D.hide ? "Rp ••••" : Rp(n); }
  function p2(n) { return (n < 10 ? "0" : "") + n; }
  function wib() { var s = new Date().toLocaleString("sv-SE", { timeZone: "Asia/Jakarta" }); return { d: s.slice(0, 10), t: s.slice(11, 16) }; }
  function addD(ds, n) { var d = new Date(ds + "T12:00:00"); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()); }
  function fd(ds) { var d = new Date(ds + "T12:00:00"); return WD[d.getDay()] + ", " + d.getDate() + " " + MON[d.getMonth()] + " " + d.getFullYear(); }
  function emo(c, ty) { var a = (ty === "in" ? CI : CO).filter(function (x) { return x[0] === c; })[0]; return a ? a[1] : "🌸"; }
  function wn(id) { var w = D.wallets.filter(function (x) { return x.id === id; })[0]; return w ? w.name : "Deleted wallet"; }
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
  function cats(p) {
    var m = {}; D.tx.forEach(function (t) { if (t.type === "out" && p(t)) m[t.cat] = (m[t.cat] || 0) + t.amt; });
    return Object.keys(m).map(function (k) { return [k, m[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
  }
  function spent(c, mo) { return sum("out", function (t) { return t.cat === c && t.date.slice(0, 7) === mo; }); }
  function bmsg(c, p) {
    if (p >= 100) return "Oops! Your " + c + " budget is over 💗 No stress, adjust next time.";
    if (p >= 90) return "Almost out! Only 10% of your " + c + " budget is left 🌷";
    if (p >= 75) return "Heads up: 75% of your " + c + " budget is used ✨";
    if (p >= 50) return "Halfway through your " + c + " budget 🌼";
    return "On track 🌿";
  }

  // ===== Kerangka halaman =====
  var h1 = page.querySelector("h1"), sub = page.querySelector(".subtitle");
  Array.prototype.slice.call(page.children).forEach(function (c) { if (c !== h1 && c !== sub) page.removeChild(c); });
  h1.textContent = "Money Bloom"; sub.textContent = "Your little money scrapbook ✿";
  var tabs = document.createElement("div"); tabs.className = "chips"; tabs.id = "mn-tabs";
  var body = document.createElement("div"); body.id = "mn-body";
  var fab = document.createElement("button"); fab.className = "mn-fab"; fab.textContent = "+"; fab.dataset.a = "qout"; fab.setAttribute("aria-label", "Add expense");
  [["ov", "Overview"], ["tx", "Transactions"], ["bd", "Budget"], ["sv", "Savings"], ["more", "More"]].forEach(function (t) {
    var b = document.createElement("button"); b.className = "chip"; b.textContent = t[1]; b.dataset.a = "tab"; b.dataset.t = t[0]; tabs.appendChild(b);
  });
  page.appendChild(tabs); page.appendChild(body); page.appendChild(fab);

  var st = document.createElement("style");
  st.textContent = `
  #mn-body { overflow-x: hidden; padding-bottom: 80px; }
  .mn-paper { position: relative; background: var(--surface); border: 2.5px solid var(--ink); border-radius: 18px; box-shadow: 0 4px 0 var(--ink); padding: 14px; margin: 0 2px 18px; }
  .r1 { transform: rotate(-.6deg); } .r2 { transform: rotate(.5deg); } .r3 { transform: rotate(-.3deg); }
  .mn-tape { position: absolute; top: -11px; left: 50%; width: 76px; height: 20px; margin-left: -38px; transform: rotate(-3deg);
    background: repeating-linear-gradient(45deg, rgba(255,224,138,.9) 0 6px, rgba(249,187,208,.9) 6px 12px); border: 1.5px solid rgba(74,53,80,.25); }
  .mn-st { position: absolute; font-size: 1.5rem; pointer-events: none; }
  .mn-lb { margin: 0 0 2px; font-size: .78rem; font-weight: 800; color: var(--text-2); }
  .mn-big { font-family: "Fredoka", sans-serif; font-weight: 700; font-size: 2rem; color: var(--primary); display: flex; align-items: center; gap: 8px; }
  .mn-eye { border: 2px solid var(--ink); border-radius: 50%; width: 32px; height: 32px; background: var(--yellow); font-size: .9rem; padding: 0; }
  .mn-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 10px 0; }
  .mn-sp { border: 2.5px solid var(--ink); border-radius: 14px; padding: 6px 8px; color: var(--on); min-width: 0; }
  .mn-sp small { display: block; font-weight: 800; font-size: .65rem; } .mn-sp b { font-size: .78rem; word-break: break-word; }
  .s1 { background: var(--mint); transform: rotate(-1.5deg); } .s2 { background: var(--pink); transform: rotate(1deg); } .s3 { background: var(--yellow); transform: rotate(-.5deg); }
  .mn-bar { height: 14px; border: 2.5px solid var(--ink); border-radius: 99px; background: var(--surface); overflow: hidden; }
  .mn-bar i { display: block; height: 100%; border-right: 2px solid var(--ink); }
  .mn-rc { margin: 8px 0 0; font-weight: 800; font-size: .85rem; }
  .mn-qa { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin: 0 2px 18px; }
  .mn-qa button { border: 2.5px solid var(--ink); background: var(--mint); color: var(--on); padding: 8px 2px; font-size: .62rem; font-weight: 800; box-shadow: 0 3px 0 var(--ink); line-height: 1.3; }
  .mn-qa span { display: block; font-size: 1.3rem; }
  .mn-qa button:nth-child(1) { border-radius: 50% 50% 14px 14px; } .mn-qa button:nth-child(2) { background: var(--pink); border-radius: 14px 14px 50% 50%; }
  .mn-qa button:nth-child(3) { background: var(--sky); border-radius: 22px 6px 22px 6px; } .mn-qa button:nth-child(4) { background: var(--yellow); border-radius: 6px 22px 6px 22px; }
  .mn-qa button:nth-child(5) { background: var(--peach); border-radius: 50%; }
  .mn-h { display: flex; justify-content: space-between; align-items: center; margin: 0 0 8px; font-family: "Fredoka", sans-serif; font-size: 1.1rem; }
  .mn-donut { display: flex; gap: 12px; align-items: center; } .mn-donut svg { width: 120px; flex: none; }
  .mn-leg { flex: 1; min-width: 0; font-size: .78rem; } .mn-leg div { display: flex; gap: 6px; align-items: center; margin: 3px 0; }
  .mn-leg i { width: 10px; height: 10px; border-radius: 3px; border: 1.5px solid var(--ink); flex: none; } .mn-leg span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .mn-row { display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px 0; background: none; border: none; border-top: 2px dashed var(--light-sage); text-align: left; color: var(--text); font-family: inherit; }
  .mn-row:first-child { border-top: none; }
  .mn-em { width: 38px; height: 38px; flex: none; display: flex; align-items: center; justify-content: center; border: 2px solid var(--ink); border-radius: 50%; background: var(--light-sage); font-size: 1.1rem; }
  .mn-tx { flex: 1; min-width: 0; } .mn-tx b { display: block; font-size: .9rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .mn-tx small { color: var(--text-2); font-size: .72rem; }
  .mn-am { font-weight: 800; font-size: .85rem; white-space: nowrap; } .mn-am.in { color: #2E9E6B; } .mn-am.out { color: var(--high); } .mn-am.tr { color: var(--primary); }
  .mn-dh { display: flex; justify-content: space-between; align-items: center; margin: 14px 0 2px; }
  .mn-dh span { background: var(--yellow); color: var(--on); border: 2px solid var(--ink); border-radius: 8px; padding: 1px 10px; font-family: "Fredoka", sans-serif; font-weight: 600; font-size: .85rem; transform: rotate(-1deg); }
  .mn-dh small { color: var(--text-2); font-weight: 800; }
  .mn-empty { text-align: center; padding: 22px 8px; color: var(--text-2); } .mn-empty b { display: block; font-size: 2.4rem; }
  .mn-f input, .mn-f select, .mn-f textarea { width: 100%; box-sizing: border-box; border: 2.5px solid var(--ink); border-radius: 12px; padding: 9px 11px; background: var(--surface); color: var(--text); font: inherit; margin-bottom: 8px; }
  .mn-two { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .mn-btn { display: block; width: 100%; margin: 6px 0; padding: 11px; border: 2.5px solid var(--ink); border-radius: 14px; background: var(--primary); color: #fff; font: inherit; font-weight: 800; box-shadow: 0 3px 0 var(--ink); }
  .mn-btn.soft { background: var(--light-sage); color: var(--text); }
  .mn-bd, .mn-gl { margin-bottom: 14px; } .mn-meta { display: flex; justify-content: space-between; font-size: .8rem; font-weight: 800; margin: 4px 0; }
  .mn-acts { display: flex; gap: 6px; margin-top: 8px; } .mn-acts button { flex: 1; padding: 7px 4px; border: 2.5px solid var(--ink); border-radius: 12px; background: var(--light-sage); color: var(--text); font: inherit; font-weight: 800; font-size: .78rem; }
  .mn-jar { font-size: 2.2rem; margin-right: 8px; }
  .mn-fab { position: fixed; right: 16px; bottom: 74px; z-index: 5; width: 50px; height: 50px; border-radius: 50%; border: 2.5px solid var(--ink); background: var(--peach); color: var(--on); font-size: 1.8rem; line-height: 1; box-shadow: 0 3px 0 var(--ink); }
  .mn-toast { position: fixed; left: 50%; bottom: 140px; z-index: 50; transform: translateX(-50%); max-width: 86vw; padding: 10px 16px; background: var(--surface); color: var(--text); border: 2.5px solid var(--ink); border-radius: 16px; box-shadow: 0 3px 0 var(--ink); font-weight: 800; font-size: .85rem; text-align: center; }
  .mn-cf { position: fixed; top: -30px; z-index: 50; font-size: 1.5rem; animation: mnfall 2.4s linear forwards; pointer-events: none; }
  @keyframes mnfall { to { transform: translateY(110vh) rotate(360deg); } }
  `;
  document.head.appendChild(st);

  // ===== Overlay form =====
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
    var e = ["🎉", "✨", "💗", "🌸", "⭐", "🍀"];
    for (var i = 0; i < 18; i++) { var c = document.createElement("span"); c.className = "mn-cf"; c.textContent = e[i % e.length]; c.style.left = Math.random() * 95 + "vw"; c.style.animationDelay = Math.random() * .8 + "s"; document.body.appendChild(c); setTimeout(function (x) { x.remove(); }.bind(null, c), 3500); }
  }
  function opts(arr, sel) { return arr.map(function (c) { return '<option value="' + E(c[0]) + '"' + (c[0] === sel ? " selected" : "") + ">" + c[1] + " " + E(c[0]) + "</option>"; }).join(""); }
  function wopts(sel) { return D.wallets.map(function (w) { return '<option value="' + w.id + '"' + (w.id === sel ? " selected" : "") + ">" + E(w.emoji) + " " + E(w.name) + "</option>"; }).join(""); }
  function btns(del) {
    return '<button class="mn-btn" data-s="save">Save</button>' + (del ? '<button class="mn-btn soft" data-s="del" style="color:var(--high)">Delete</button>' : "") + '<button class="mn-btn soft" data-s="x">Cancel</button>';
  }

  // ===== Form transaksi =====
  function txSheet(t0, type) {
    var t = Object.assign({ type: type || "out", name: "", amt: "", cat: "", date: wib().d, time: wib().t, wallet: D.wallets[0].id, method: "Cash", note: "", emoji: "" }, t0 || {});
    function snap() {
      if (!S.querySelector("#m-amt")) return;
      t.name = V("m-name"); t.amt = V("m-amt"); t.cat = V("m-cat"); t.wallet = +V("m-wal"); t.date = V("m-date");
      t.time = V("m-time"); t.method = V("m-met"); t.note = V("m-note"); t.emoji = V("m-em");
    }
    function draw() {
      var cs = t.type === "in" ? CI : CO;
      if (!cs.some(function (c) { return c[0] === t.cat; })) t.cat = cs[0][0];
      sheet('<h2>' + (t0 ? "Edit" : "New") + " transaction</h2>" +
        '<div class="chips"><button class="chip' + (t.type === "out" ? " active" : "") + '" data-s="ty" data-v="out">Expense</button><button class="chip' + (t.type === "in" ? " active" : "") + '" data-s="ty" data-v="in">Income</button></div>' +
        '<input id="m-name" placeholder="Name (e.g. Lunch with friends)" value="' + E(t.name) + '">' +
        '<input id="m-amt" type="number" inputmode="numeric" min="1" placeholder="Amount (Rp)" value="' + E(t.amt) + '">' +
        '<select id="m-cat">' + opts(cs, t.cat) + "</select>" +
        '<select id="m-wal">' + wopts(t.wallet) + "</select>" +
        '<div class="mn-two"><input id="m-date" type="date" value="' + E(t.date) + '"><input id="m-time" type="time" value="' + E(t.time) + '"></div>' +
        '<select id="m-met">' + METH.map(function (m) { return "<option" + (m === t.method ? " selected" : "") + ">" + m + "</option>"; }).join("") + "</select>" +
        '<input id="m-em" maxlength="4" placeholder="Emoji (optional)" value="' + E(t.emoji) + '">' +
        '<input id="m-note" placeholder="Note (optional)" value="' + E(t.note) + '">' + btns(!!t0), {
        ty: function (b) { snap(); t.type = b.dataset.v; t.cat = ""; draw(); },
        del: function () { if (confirm("Delete this transaction?")) { D.tx = D.tx.filter(function (x) { return x.id !== t0.id; }); O.hidden = true; commit(); } },
        save: function () {
          snap();
          var a = Math.round(+t.amt);
          if (!(a > 0)) return toast("Enter an amount above Rp0");
          if (!t.date) return toast("Pick a date");
          var o = { id: t0 ? t0.id : Date.now(), type: t.type, name: t.name.trim() || t.cat, amt: a, cat: t.cat, date: t.date, time: t.time, wallet: t.wallet, method: t.method, note: t.note.trim(), emoji: t.emoji.trim() || emo(t.cat, t.type) };
          var msg = "";
          if (o.type === "out" && !t0) {
            var bg = D.budgets.filter(function (b) { return b.cat === o.cat; })[0], mo = o.date.slice(0, 7);
            if (bg) {
              var after = spent(o.cat, mo) + a, before = after - a;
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
  function trSheet(t0) {
    var t = Object.assign({ amt: "", date: wib().d, wallet: D.wallets[0].id, to: (D.wallets[1] || D.wallets[0]).id, note: "" }, t0 || {});
    sheet("<h2>" + (t0 ? "Edit" : "New") + " transfer</h2><p class='small'>Transfers move money between wallets and don't count as income or expense.</p>" +
      '<select id="t-from">' + wopts(t.wallet) + '</select><select id="t-to">' + wopts(t.to) + "</select>" +
      '<input id="t-amt" type="number" inputmode="numeric" min="1" placeholder="Amount (Rp)" value="' + E(t.amt) + '"><input id="t-date" type="date" value="' + E(t.date) + '"><input id="t-note" placeholder="Note (optional)" value="' + E(t.note) + '">' + btns(!!t0), {
      del: function () { if (confirm("Delete this transfer?")) { D.tx = D.tx.filter(function (x) { return x.id !== t0.id; }); O.hidden = true; commit(); } },
      save: function () {
        var a = Math.round(+V("t-amt")), f = +V("t-from"), to = +V("t-to");
        if (!(a > 0)) return toast("Enter an amount above Rp0");
        if (f === to) return toast("Pick two different wallets");
        if (!V("t-date")) return toast("Pick a date");
        var o = { id: t0 ? t0.id : Date.now(), type: "tr", name: "Transfer", amt: a, wallet: f, to: to, date: V("t-date"), time: t0 ? t0.time : wib().t, note: V("t-note").trim(), emoji: "🔁" };
        if (t0) D.tx = D.tx.map(function (x) { return x.id === o.id ? o : x; }); else D.tx.push(o);
        O.hidden = true; commit();
      }
    });
  }
  function bdSheet(b0) {
    sheet("<h2>" + (b0 ? "Edit" : "New") + " budget</h2>" +
      '<select id="b-cat"' + (b0 ? " disabled" : "") + ">" + opts(CO.filter(function (c) { return b0 || !D.budgets.some(function (b) { return b.cat === c[0]; }); }), b0 && b0.cat) + "</select>" +
      '<input id="b-lim" type="number" inputmode="numeric" min="1" placeholder="Monthly limit (Rp)" value="' + (b0 ? b0.limit : "") + '">' + btns(!!b0), {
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
      '<input id="g-name" placeholder="Goal name (e.g. New Laptop)" value="' + E(g0 ? g0.name : "") + '"><input id="g-em" maxlength="4" placeholder="Emoji" value="' + E(g0 ? g0.emoji : "🐷") + '">' +
      '<input id="g-tgt" type="number" inputmode="numeric" min="1" placeholder="Target (Rp)" value="' + (g0 ? g0.target : "") + '"><input id="g-dl" type="date" value="' + E(g0 ? g0.deadline : "") + '">' +
      '<input id="g-ds" placeholder="Description (optional)" value="' + E(g0 ? g0.desc : "") + '">' + btns(!!g0), {
      del: function () { if (confirm("Delete this goal and its history?")) { D.goals = D.goals.filter(function (x) { return x.id !== g0.id; }); O.hidden = true; commit(); } },
      save: function () {
        var n = V("g-name").trim(), tg = Math.round(+V("g-tgt"));
        if (!n) return toast("Give your goal a name"); if (!(tg > 0)) return toast("Enter a target above Rp0");
        var o = { name: n, emoji: V("g-em").trim() || "🐷", target: tg, deadline: V("g-dl"), desc: V("g-ds").trim() };
        if (g0) D.goals.forEach(function (x) { if (x.id === g0.id) Object.assign(x, o); }); else D.goals.push(Object.assign({ id: Date.now(), saved: 0, log: [] }, o));
        O.hidden = true; commit();
      }
    });
  }
  function goalMoney(g, add) {
    sheet("<h2>" + (add ? "Add money to " : "Withdraw from ") + E(g.name) + "</h2><p class='small'>Saved so far: " + Rp(g.saved) + "</p>" +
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
  function walSheet(w0) {
    sheet("<h2>" + (w0 ? "Edit" : "New") + " wallet</h2>" +
      '<input id="w-name" placeholder="Wallet name" value="' + E(w0 ? w0.name : "") + '"><input id="w-em" maxlength="4" placeholder="Emoji" value="' + E(w0 ? w0.emoji : "👛") + '">' +
      '<input id="w-st" type="number" inputmode="numeric" placeholder="Starting balance (Rp)" value="' + (w0 ? w0.start : "") + '">' + btns(!!w0), {
      del: function () {
        if (D.wallets.length < 2) return toast("Keep at least one wallet");
        if (D.tx.some(function (t) { return t.wallet === w0.id || t.to === w0.id; })) return toast("Move or delete this wallet's transactions first");
        if (confirm("Delete this wallet?")) { D.wallets = D.wallets.filter(function (x) { return x.id !== w0.id; }); O.hidden = true; commit(); }
      },
      save: function () {
        var n = V("w-name").trim(); if (!n) return toast("Give your wallet a name");
        var o = { name: n, emoji: V("w-em").trim() || "👛", start: Math.round(+V("w-st")) || 0 };
        if (w0) D.wallets.forEach(function (x) { if (x.id === w0.id) Object.assign(x, o); }); else D.wallets.push(Object.assign({ id: Date.now() }, o));
        O.hidden = true; commit();
      }
    });
  }

  // ===== Tampilan =====
  function row(t) {
    var tr = t.type === "tr";
    return '<button class="mn-row" data-a="edit" data-id="' + t.id + '"><span class="mn-em">' + E(tr ? "🔁" : t.emoji) + '</span><span class="mn-tx"><b>' + E(t.name) + "</b><small>" +
      E(tr ? wn(t.wallet) + " → " + wn(t.to) : t.cat + " · " + wn(t.wallet)) + (t.time ? " · " + t.time : "") + '</small></span><span class="mn-am ' + t.type + '">' + (t.type === "in" ? "+" : t.type === "out" ? "-" : "") + Rp(t.amt) + "</span></button>";
  }
  function byNew(a, b) { return (b.date + (b.time || "") + b.id) > (a.date + (a.time || "") + a.id) ? 1 : -1; }
  function bk(l, p) { return { l: l, i: sum("in", p), e: sum("out", p) }; }
  function buckets() {
    var td = wib().d, o = [], i;
    if (per === "d") for (i = 6; i >= 0; i--) { (function (ds) { o.push(bk(WD[new Date(ds + "T12:00:00").getDay()], function (t) { return t.date === ds; })); })(addD(td, -i)); }
    else if (per === "w") for (i = 3; i >= 0; i--) { (function (e) { var s = addD(e, -6); o.push(bk(e.slice(8) + "/" + e.slice(5, 7), function (t) { return t.date >= s && t.date <= e; })); })(addD(td, -7 * i)); }
    else for (i = 5; i >= 0; i--) { var d = new Date(+td.slice(0, 4), +td.slice(5, 7) - 1 - i, 1), m = d.getFullYear() + "-" + p2(d.getMonth() + 1); o.push(bk(MON[d.getMonth()], function (t) { return t.date.slice(0, 7) === m; })); }
    return o;
  }
  function chart(b) {
    var W = 320, H = 130, mx = Math.max.apply(null, [1].concat(b.map(function (x) { return Math.max(x.i, x.e); }))), cw = W / b.length, bw = Math.min(18, cw / 2.6), s = "";
    b.forEach(function (x, i) {
      var cx = cw * i + cw / 2, hi = x.i / mx * (H - 30), he = x.e / mx * (H - 30);
      if (hi > 0) s += '<rect x="' + (cx - bw - 1) + '" y="' + (H - 18 - hi) + '" width="' + bw + '" height="' + hi + '" rx="4" fill="var(--mint)" stroke="var(--ink)" stroke-width="1.6"/>';
      if (he > 0) s += '<rect x="' + (cx + 1) + '" y="' + (H - 18 - he) + '" width="' + bw + '" height="' + he + '" rx="4" fill="var(--pink)" stroke="var(--ink)" stroke-width="1.6"/>';
      s += '<text x="' + cx + '" y="' + (H - 4) + '" text-anchor="middle" font-size="9" font-weight="700" fill="var(--text-2)">' + x.l + "</text>";
    });
    return '<svg viewBox="0 0 ' + W + " " + H + '" width="100%" role="img" aria-label="Income vs expense chart"><line x1="0" y1="' + (H - 18) + '" x2="' + W + '" y2="' + (H - 18) + '" stroke="var(--ink)" stroke-width="2"/>' + s + "</svg>";
  }
  function donut(list, total) {
    var off = 25, s = "";
    list.forEach(function (c, i) { var p = c[1] / total * 100; s += '<circle cx="21" cy="21" r="15.9155" fill="none" stroke="var(' + PAL[i % 6] + ')" stroke-width="7" stroke-dasharray="' + p + " " + (100 - p) + '" stroke-dashoffset="' + off + '"/>'; off -= p; });
    return '<svg viewBox="0 0 42 42" role="img" aria-label="Spending by category"><circle cx="21" cy="21" r="19.6" fill="none" stroke="var(--ink)" stroke-width="1"/>' + s + '<circle cx="21" cy="21" r="12" fill="none" stroke="var(--ink)" stroke-width="1"/></svg>';
  }
  function renderOv() {
    var n = wib(), mo = n.d.slice(0, 7), inc = sum("in", function (t) { return t.date.slice(0, 7) === mo; }), exp = sum("out", function (t) { return t.date.slice(0, 7) === mo; });
    var tot = D.wallets.reduce(function (a, w) { return a + bal(w); }, 0), pct = inc ? Math.round(exp / inc * 100) : 0;
    var cl = cats(function (t) { return t.date.slice(0, 7) === mo; }), h = +n.t.slice(0, 2);
    var g = h < 11 ? "Good morning" : h < 15 ? "Good afternoon" : h < 19 ? "Good evening" : "Good night";
    var rc = !D.tx.length ? "Add your first transaction to start your story 🌱" : !inc && !exp ? "A quiet month so far 🌿" : inc && exp > inc ? "You've spent more than you earned this month. It's okay, small steps 💗" : inc && pct <= 50 ? "You've only used " + pct + "% of your income. Yay! 💗" : inc ? "You've used " + pct + "% of your income this month ✨" : "You've spent " + Rp(exp) + " so far this month 🌸";
    var h2 = '<section class="mn-paper r1"><i class="mn-tape"></i><span class="mn-st" style="right:12px;top:10px">💰</span><span class="mn-st" style="right:56px;bottom:12px;font-size:1.1rem">✨</span>' +
      '<p class="mn-lb">' + g + "! Your total balance</p><div class=\"mn-big\">" + M(tot) + '<button class="mn-eye" data-a="eye" aria-label="Hide or show balance">' + (D.hide ? "🙈" : "👁️") + "</button></div>" +
      '<div class="mn-stats"><div class="mn-sp s1"><small>Income</small><b>' + M(inc) + '</b></div><div class="mn-sp s2"><small>Expenses</small><b>' + M(exp) + '</b></div><div class="mn-sp s3"><small>Left this month</small><b>' + M(inc - exp) + "</b></div></div>" +
      '<div class="mn-bar"><i style="width:' + Math.min(100, pct) + "%;background:" + (pct > 100 ? "var(--high)" : "var(--peach)") + '"></i></div><p class="small">' + (inc ? "Spent " + pct + "% of income" : "No income recorded this month yet") + '</p><p class="mn-rc">' + rc + "</p></section>" +
      '<div class="mn-qa"><button data-a="qin"><span>💚</span>Add Income</button><button data-a="qout"><span>🌸</span>Add Expense</button><button data-a="qtr"><span>🔁</span>Transfer</button><button data-a="qsv"><span>🐷</span>Add Savings</button><button data-a="qhist"><span>📖</span>Transactions</button></div>' +
      '<section class="mn-paper r2"><i class="mn-tape"></i><div class="mn-h">Income vs Expense</div><div class="chips">' +
      [["d", "Daily"], ["w", "Weekly"], ["m", "Monthly"]].map(function (p) { return '<button class="chip' + (per === p[0] ? " active" : "") + '" data-a="per" data-p="' + p[0] + '">' + p[1] + "</button>"; }).join("") + "</div>" + chart(buckets()) +
      '<p class="small">Mint bars = income · pink bars = expense</p></section>' +
      '<section class="mn-paper r3"><div class="mn-h">Spending this month</div>';
    if (!cl.length) h2 += '<div class="mn-empty"><b>🌱</b>No spending yet this month.</div>';
    else {
      h2 += '<p class="small" style="margin-bottom:6px">Your biggest spending category this month: <b>' + E(emo(cl[0][0], "out") + " " + cl[0][0]) + '</b></p><div class="mn-donut">' + donut(cl, exp) + '<div class="mn-leg">' +
        cl.map(function (c, i) { return '<div><i style="background:var(' + PAL[i % 6] + ')"></i><span>' + E(c[0]) + "</span><b>" + Math.round(c[1] / exp * 100) + "%</b></div>"; }).join("") + "</div></div>" +
        '<div style="margin-top:8px">' + cl.map(function (c) { return '<div class="mn-meta"><span>' + E(emo(c[0], "out") + " " + c[0]) + "</span><span>" + Rp(c[1]) + "</span></div>"; }).join("") + "</div>";
    }
    h2 += '</section><section class="mn-paper r1"><div class="mn-h">Recent <button class="linkbtn" data-a="qhist">See all →</button></div>';
    var rec = D.tx.slice().sort(byNew).slice(0, 5);
    h2 += rec.length ? rec.map(row).join("") : '<div class="mn-empty"><b>📒</b>No transactions yet.<button class="mn-btn" data-a="qout">+ Add expense</button></div>';
    return h2 + "</section>";
  }
  function renderTx() {
    var catAll = CI.concat(CO);
    return '<div class="mn-f"><input data-f="q" placeholder="🔍 Search transactions" value="' + E(F.q) + '"><div class="chips">' +
      [["all", "All"], ["in", "Income"], ["out", "Expense"], ["tr", "Transfer"]].map(function (p) { return '<button class="chip' + (F.type === p[0] ? " active" : "") + '" data-a="ftype" data-v="' + p[0] + '">' + p[1] + "</button>"; }).join("") +
      '</div><select data-f="cat"><option value="">All categories</option>' + catAll.map(function (c) { return '<option value="' + E(c[0]) + '"' + (F.cat === c[0] ? " selected" : "") + ">" + c[1] + " " + E(c[0]) + "</option>"; }).join("") + "</select>" +
      '<div class="mn-two"><input type="month" data-f="month" value="' + E(F.month) + '"><select data-f="sort">' + [["new", "Newest"], ["old", "Oldest"], ["high", "Highest"], ["low", "Lowest"]].map(function (s) { return '<option value="' + s[0] + '"' + (F.sort === s[0] ? " selected" : "") + ">" + s[1] + "</option>"; }).join("") + '</select></div></div><div id="mn-list"></div>';
  }
  function drawList() {
    var el = document.getElementById("mn-list"); if (!el) return;
    var q = F.q.trim().toLowerCase();
    var l = D.tx.filter(function (t) {
      return (F.type === "all" || t.type === F.type) && (!F.cat || t.cat === F.cat) && (!F.month || t.date.slice(0, 7) === F.month) &&
        (!q || (t.name + " " + (t.cat || "") + " " + (t.note || "")).toLowerCase().indexOf(q) !== -1);
    });
    if (!l.length) { el.innerHTML = '<div class="mn-empty"><b>📖</b>' + (D.tx.length ? "Nothing matches your filters." : "Your money diary is empty. Add your first page!") + '<button class="mn-btn" data-a="qout">+ Add transaction</button></div>'; return; }
    var h = '<section class="mn-paper r3">';
    if (F.sort === "high" || F.sort === "low") h += l.sort(function (a, b) { return F.sort === "high" ? b.amt - a.amt : a.amt - b.amt; }).map(row).join("");
    else {
      l.sort(function (a, b) { return F.sort === "old" ? -byNew(a, b) : byNew(a, b); });
      var last = "";
      l.forEach(function (t) {
        if (t.date !== last) { last = t.date; var dn = sum("in", function (x) { return x.date === last; }) - sum("out", function (x) { return x.date === last; }); h += '<div class="mn-dh"><span>' + fd(last) + "</span><small>" + (dn >= 0 ? "+" : "") + Rp(dn) + "</small></div>"; }
        h += row(t);
      });
    }
    el.innerHTML = h + "</section>";
  }
  function renderBd() {
    var mo = wib().d.slice(0, 7), tl = 0, ts = 0;
    var h = "";
    D.budgets.forEach(function (b) { tl += b.limit; ts += spent(b.cat, mo); });
    h += '<section class="mn-paper r1"><i class="mn-tape"></i><div class="mn-h">Monthly budget 🎯</div>';
    h += D.budgets.length ? '<div class="mn-meta"><span>Spent ' + Rp(ts) + "</span><span>of " + Rp(tl) + '</span></div><div class="mn-bar"><i style="width:' + Math.min(100, tl ? ts / tl * 100 : 0) + '%;background:var(--mint)"></i></div>' : '<p class="small">Set a limit per category and watch it fill up softly.</p>';
    h += '<button class="mn-btn" data-a="addbd" style="margin-top:10px">+ New budget</button></section>';
    D.budgets.forEach(function (b, i) {
      var s = spent(b.cat, mo), p = s / b.limit * 100, col = p >= 100 ? "var(--high)" : p >= 90 ? "var(--peach)" : p >= 75 ? "var(--yellow)" : "var(--mint)";
      h += '<section class="mn-paper mn-bd ' + (i % 2 ? "r2" : "r3") + '"><div class="mn-meta"><span>' + E(emo(b.cat, "out") + " " + b.cat) + "</span><span>" + Math.round(p) + '%</span></div><div class="mn-bar"><i style="width:' + Math.min(100, p) + "%;background:" + col + '"></i></div>' +
        '<div class="mn-meta"><span>' + Rp(s) + " of " + Rp(b.limit) + "</span><span>" + (b.limit - s >= 0 ? Rp(b.limit - s) + " left" : Rp(s - b.limit) + " over") + '</span></div><p class="small">' + bmsg(b.cat, p) + '</p><div class="mn-acts"><button data-a="editbd" data-id="' + b.id + '">✎ Edit</button></div></section>';
    });
    return h;
  }
  function renderSv() {
    var h = '<button class="mn-btn" data-a="addgoal">+ New savings goal</button>';
    if (!D.goals.length) h += '<div class="mn-empty"><b>🐷</b>No goals yet. What are you dreaming of?</div>';
    D.goals.forEach(function (g, i) {
      var p = Math.min(100, g.saved / g.target * 100), dl = "";
      if (g.deadline) { var dd = Math.ceil((new Date(g.deadline + "T12:00:00") - new Date(wib().d + "T12:00:00")) / 864e5); dl = dd >= 0 ? dd + " days left" : "Deadline passed"; }
      h += '<section class="mn-paper mn-gl ' + ["r1", "r2", "r3"][i % 3] + '"><i class="mn-tape"></i><div style="display:flex;align-items:center"><span class="mn-jar">' + E(g.emoji) + '</span><div style="min-width:0"><b>' + E(g.name) + "</b>" + (g.desc ? '<p class="small">' + E(g.desc) + "</p>" : "") + "</div></div>" +
        '<div class="mn-meta"><span>' + Rp(g.saved) + " of " + Rp(g.target) + "</span><span>" + Math.round(p) + '%</span></div><div class="mn-bar"><i style="width:' + p + "%;background:" + (p >= 100 ? "var(--mint)" : "var(--yellow)") + '"></i></div>' + (dl || p >= 100 ? '<p class="small">' + (p >= 100 ? "🎉 Goal reached! " : "") + dl + "</p>" : "") +
        (g.log.length ? '<p class="small">' + g.log.slice(0, 3).map(function (l) { return (l.a > 0 ? "+" : "-") + Rp(Math.abs(l.a)) + " (" + l.d.slice(5) + ")"; }).join(" · ") + "</p>" : "") +
        '<div class="mn-acts"><button data-a="gadd" data-id="' + g.id + '">+ Add</button><button data-a="gwd" data-id="' + g.id + '">− Withdraw</button><button data-a="editgoal" data-id="' + g.id + '">✎ Edit</button></div></section>';
    });
    return h;
  }
  function renderMore() {
    var h = '<section class="mn-paper r1"><i class="mn-tape"></i><div class="mn-h">Wallets 👛</div>';
    h += D.wallets.map(function (w) { return '<button class="mn-row" data-a="editwal" data-id="' + w.id + '"><span class="mn-em">' + E(w.emoji) + '</span><span class="mn-tx"><b>' + E(w.name) + '</b><small>Tap to edit</small></span><span class="mn-am tr">' + M(bal(w)) + "</span></button>"; }).join("");
    h += '<button class="mn-btn" data-a="addwal">+ New wallet</button><button class="mn-btn soft" data-a="qtr">🔁 Transfer between wallets</button></section>' +
      '<section class="mn-paper r2"><div class="mn-h">Backup & data 🔒</div><button class="mn-btn soft" data-a="csv">Export transactions (CSV)</button><button class="mn-btn soft" data-a="json">Export all Money data (JSON)</button><button class="mn-btn soft" data-a="imp">Import backup (JSON)</button>' +
      '<p class="small">Money data is also included in the Save backup button on the Myself page.</p></section>';
    return h;
  }
  function render() {
    Array.prototype.forEach.call(tabs.children, function (b) { b.classList.toggle("active", b.dataset.t === tab); });
    fab.hidden = tab === "bd" || tab === "sv" || tab === "more";
    body.innerHTML = tab === "ov" ? renderOv() : tab === "tx" ? renderTx() : tab === "bd" ? renderBd() : tab === "sv" ? renderSv() : renderMore();
    if (tab === "tx") drawList();
  }

  // ===== Aksi =====
  function dl(name, text, type) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function find(arr, id) { return arr.filter(function (x) { return x.id === id; })[0]; }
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
    tab: function (b) { tab = b.dataset.t; render(); window.scrollTo(0, 0); },
    eye: function () { D.hide = !D.hide; commit(); },
    per: function (b) { per = b.dataset.p; render(); },
    qin: function () { txSheet(null, "in"); }, qout: function () { txSheet(null, "out"); }, qtr: function () { trSheet(); },
    qsv: function () { tab = "sv"; render(); window.scrollTo(0, 0); }, qhist: function () { tab = "tx"; render(); window.scrollTo(0, 0); },
    ftype: function (b) { F.type = b.dataset.v; render(); },
    edit: function (b, id) { var t = find(D.tx, id); if (t) (t.type === "tr" ? trSheet(t) : txSheet(t)); },
    addbd: function () { if (D.budgets.length >= CO.length) return toast("Every category already has a budget"); bdSheet(); },
    editbd: function (b, id) { bdSheet(find(D.budgets, id)); },
    addgoal: function () { goalSheet(); }, editgoal: function (b, id) { goalSheet(find(D.goals, id)); },
    gadd: function (b, id) { goalMoney(find(D.goals, id), true); }, gwd: function (b, id) { goalMoney(find(D.goals, id), false); },
    addwal: function () { walSheet(); }, editwal: function (b, id) { walSheet(find(D.wallets, id)); },
    csv: function () {
      var q = function (s) { return '"' + String(s == null ? "" : s).replace(/"/g, '""') + '"'; };
      var rows = ["date,time,type,name,amount,category,wallet,to_wallet,method,note"].concat(D.tx.slice().sort(byNew).map(function (t) { return [t.date, t.time, t.type, t.name, t.amt, t.cat, wn(t.wallet), t.type === "tr" ? wn(t.to) : "", t.method, t.note].map(q).join(","); }));
      dl("bloom-money-" + wib().d + ".csv", "\ufeff" + rows.join("\n"), "text/csv"); toast("CSV exported");
    },
    json: function () { dl("bloom-money-" + wib().d + ".json", JSON.stringify(D, null, 2), "application/json"); toast("JSON exported"); },
    imp: function () { fileIn.click(); }
  };
  page.addEventListener("click", function (e) {
    var b = e.target.closest("[data-a]"); if (!b) return;
    var a = ACT[b.dataset.a]; if (a) a(b, +b.dataset.id);
  });
  function filt(e) { var k = e.target.dataset.f; if (!k) return; F[k] = e.target.value; drawList(); }
  page.addEventListener("input", filt); page.addEventListener("change", filt);
  var nb = document.querySelector('.nav button[data-page="money"]');
  if (nb) nb.addEventListener("click", render);
  render();
})();
