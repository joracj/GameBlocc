// ---- CONFIG ----
const SITE_NAME = "Playhub";
const SERVER = "https://gms.parcoil.com"; // where the game files are hosted (from the native template)
// ----------------
const $ = (s) => document.querySelector(s);
const page = document.body.dataset.page;
const LS = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
document.documentElement.style.setProperty("--accent", LS.get("accent", "#4b87f7"));

const CATS = {
  Driving: /car|drift|drive|driving|race|racing|moto|bike|truck|parking|rider|road|traffic|kart|rally/i,
  Strategy: /tower|defen|war|empire|chess|kingdom|battle|army|tycoon|builder|civiliz|2048|puzzle|sudoku|checkers|fort/i,
  Casual: /clicker|idle|cookie|flappy|run|jump|ball|bubble|snake|pong|stack|cube|tetris|candy|fruit|piano|dance|quiz/i,
};
const catOf = (n) => Object.keys(CATS).find((c) => CATS[c].test(n)) || "Action";
const cardHTML = (g) => `<div class="card" data-u="${g.url}"><img loading="lazy" src="${SERVER}/${g.url}/${g.image}" alt="" onerror="this.outerHTML='<div class=ph>${g.name[0]}</div>'"><p>${g.name}</p></div>`;
const play = (u) => (location.href = `play.html?gameurl=${encodeURIComponent(u)}`);

// header / footer / nav
const links = [["index.html", "Home", "home"], ["new.html", "New", "new"], ["trending.html", "Trending", "trending"], ["recent.html", "Recent", "recent"], ["settings.html", "Settings", "settings"]];
if ($("header")) {
  $("header").innerHTML = `<a class="logo" href="index.html">${SITE_NAME}</a><button id="menu">☰</button><nav>${links.map((l) => `<a href="${l[0]}" class="${l[2] === page ? "on" : ""}">${l[1]}</a>`).join("")}</nav>`;
  $("#menu").onclick = () => $("nav").classList.toggle("open");
  $("footer").innerHTML = `© ${new Date().getFullYear()} ${SITE_NAME}. All rights reserved.<br>a site by <a href="https://dsc.gg/parcoil">parcoil network</a>`;
  document.title = `${document.title} | ${SITE_NAME}`;
}

if (page === "settings") {
  $("#main").innerHTML = `<div class="panel"><h2>Settings</h2>
  <label>Accent color <input type="color" id="acc" value="${LS.get("accent", "#4b87f7")}"></label>
  <label>Recently played <button id="clr">Clear</button></label></div>`;
  $("#acc").oninput = (e) => { LS.set("accent", e.target.value); document.documentElement.style.setProperty("--accent", e.target.value); };
  $("#clr").onclick = () => { LS.set("recent", []); LS.set("plays", {}); $("#clr").textContent = "Cleared"; };
} else if ($("#grid")) {
  fetch("config/games.json").then((r) => r.json()).then((all) => {
    all.forEach((g) => (g.cat = catOf(g.name)));
    const plays = LS.get("plays", {}), recent = LS.get("recent", []);
    let base = all;
    if (page === "new") { base = all.filter((g) => g.new); if (!base.length) base = all.slice(-30).reverse(); }
    if (page === "trending") base = [...all].sort((a, b) => (plays[b.url] || 0) - (plays[a.url] || 0)).slice(0, 60);
    if (page === "recent") base = recent.map((u) => all.find((g) => g.url === u)).filter(Boolean);
    const f = $("#filter");
    if (f) {
      const cats = ["All", ...Object.keys(CATS), "Action"];
      f.innerHTML = cats.map((c) => `<option value="${c}">${c} (${c === "All" ? base.length : base.filter((g) => g.cat === c).length})</option>`).join("");
    }
    const draw = () => {
      const q = ($("#q")?.value || "").toLowerCase(), c = f?.value || "All", s = $("#sort")?.value || "name";
      let list = base.filter((g) => g.name.toLowerCase().includes(q) && (c === "All" || g.cat === c));
      if (s === "name") list = [...list].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
      if (s === "category") list = [...list].sort((a, b) => a.cat.localeCompare(b.cat) || a.name.localeCompare(b.name));
      $("#grid").innerHTML = list.length ? list.map(cardHTML).join("") : `<div class="empty">${page === "recent" ? "Nothing played yet." : "No games found."}</div>`;
    };
    $("#grid").onclick = (e) => { const c = e.target.closest(".card"); if (c) play(c.dataset.u); };
    ["#q", "#sort", "#filter"].forEach((s) => $(s) && $(s).addEventListener("input", draw));
    $("#dice") && ($("#dice").onclick = () => play(all[Math.floor(Math.random() * all.length)].url));
    $("#trash") && ($("#trash").onclick = () => { LS.set("recent", []); base = []; draw(); });
    draw();
  }).catch(() => ($("#grid").innerHTML = `<div class="empty">Couldn't load games.json. Serve this folder over http (e.g. GitHub Pages) instead of opening the file directly.</div>`));
  window.onscroll = () => ($("#top").style.display = scrollY > 400 ? "block" : "none");
  $("#top").onclick = () => scrollTo({ top: 0, behavior: "smooth" });
}

if (page === "play") {
  const u = new URLSearchParams(location.search).get("gameurl");
  if (!u) location.href = "index.html";
  else {
    $("#frame").src = `${SERVER}/${u}/`;
    fetch("config/games.json").then((r) => r.json()).then((all) => {
      const g = all.find((x) => x.url === u); if (g) { $("#title").textContent = g.name; document.title = g.name + " | " + SITE_NAME; }
    });
    LS.set("recent", [u, ...LS.get("recent", []).filter((x) => x !== u)].slice(0, 40));
    const p = LS.get("plays", {}); p[u] = (p[u] || 0) + 1; LS.set("plays", p);
    $("#full").onclick = () => $("#frame").requestFullscreen?.();
    $("#reload").onclick = () => ($("#frame").src = $("#frame").src);
  }
}
