// Cadence — ConusAI observability starter demo.
// A single-file Node.js app: mock revenue-analytics dashboard with a
// "Simulate a user journey" action that emits structured JSON logs and
// feeds the in-memory funnel the dashboard renders.
// © Conus AI, UAB. Part of the ConusAI Cloud template catalog.

const http = require("http");
const { randomUUID } = require("crypto");

const PORT = process.env.PORT || 3000;
const START = Date.now();

// In-memory demo state (reset on restart — this is a demo).
const state = {
  visits: 0,
  signups: 0,
  subscriptions: 0,
  revenueCents: 0,
  events: [], // ring buffer of recent activity
};

const PLANS = [900, 1900, 4900];
const STEPS = ["visit", "signup", "subscribe"];

function log(level, message, fields = {}) {
  // Structured JSON logs — visible in the ConusAI project log viewer.
  console.log(
    JSON.stringify({ ts: new Date().toISOString(), level, message, ...fields })
  );
}

function pushEvent(kind, detail) {
  state.events.unshift({ at: Date.now(), kind, detail });
  if (state.events.length > 30) state.events.pop();
}

function simulateJourney() {
  const journeyId = randomUUID().slice(0, 8);
  state.visits += 1;
  pushEvent("visit", `visitor ${journeyId} landed`);
  log("info", "journey.visit", { journeyId });

  let outcome = "bounced";
  if (Math.random() < 0.65) {
    state.signups += 1;
    outcome = "signed up";
    pushEvent("signup", `visitor ${journeyId} created an account`);
    log("info", "journey.signup", { journeyId });

    if (Math.random() < 0.45) {
      const plan = PLANS[Math.floor(Math.random() * PLANS.length)];
      state.subscriptions += 1;
      state.revenueCents += plan;
      outcome = `subscribed ($${(plan / 100).toFixed(2)}/mo)`;
      pushEvent("subscribe", `visitor ${journeyId} subscribed at $${(plan / 100).toFixed(2)}/mo`);
      log("info", "journey.subscribe", { journeyId, planCents: plan });
    }
  } else {
    log("info", "journey.bounce", { journeyId });
  }
  return { journeyId, outcome };
}

function funnel() {
  return STEPS.map((step, i) => {
    const count = [state.visits, state.signups, state.subscriptions][i];
    return { step, count };
  });
}

function json(res, code, body) {
  res.writeHead(code, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

const page = () => `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Cadence — ConusAI demo</title>
<style>
  :root{--bg:#0a0f0e;--panel:#111917;--line:#1f2b28;--text:#e8f0ee;--dim:#95ada8;--teal:#80cdc6}
  *{box-sizing:border-box;margin:0}
  body{background:var(--bg);color:var(--text);font:15px/1.6 ui-sans-serif,system-ui,sans-serif;padding:32px 20px;max-width:820px;margin:0 auto}
  h1{font-size:26px;letter-spacing:-.02em} h1 em{color:var(--teal);font-style:normal}
  .sub{color:var(--dim);margin:6px 0 26px}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:14px;margin-bottom:22px}
  .card{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:16px}
  .card .k{color:var(--dim);font-size:12px;text-transform:uppercase;letter-spacing:.08em}
  .card .v{font-size:26px;font-weight:700;margin-top:4px}
  button{background:var(--teal);color:#06302b;border:0;border-radius:9px;padding:11px 18px;font-weight:700;font-size:14px;cursor:pointer}
  button:hover{filter:brightness(1.08)}
  .bar{height:10px;background:#0c1413;border-radius:99px;overflow:hidden;margin:4px 0 10px}
  .bar i{display:block;height:100%;background:var(--teal)}
  .feed{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:16px;margin-top:22px;min-height:120px}
  .feed div{color:var(--dim);font-size:13px;padding:3px 0;border-bottom:1px solid var(--line)}
  .feed div:last-child{border:0}
  .foot{color:var(--dim);font-size:12px;margin-top:26px}
</style></head><body>
<h1>Cadence <em>· revenue analytics demo</em></h1>
<p class="sub">A mock SaaS deployed from the ConusAI template catalog. Press Simulate to run
user journeys through the visit → signup → subscribe funnel.</p>
<div class="grid" id="stats"></div>
<div class="card"><div class="k">Funnel</div><div id="funnel" style="margin-top:10px"></div></div>
<p style="margin-top:22px"><button onclick="simulate()">Simulate a user journey</button>
<button onclick="simulate(10)" style="background:#1f2b28;color:var(--text)">×10</button></p>
<div class="feed" id="feed"><div>No activity yet — press Simulate.</div></div>
<p class="foot">Cadence is a demo app. Uptime <span id="up"></span> · logs are structured JSON — open this project's Logs tab in ConusAI.</p>
<script>
async function refresh(){
  const r = await fetch('/api/stats'); const s = await r.json();
  document.getElementById('stats').innerHTML =
    card('Visitors', s.visits) + card('Signups', s.signups) +
    card('Subscriptions', s.subscriptions) + card('MRR', '$'+(s.revenueCents/100).toFixed(2));
  const max = Math.max(1, s.funnel[0].count);
  document.getElementById('funnel').innerHTML = s.funnel.map(f =>
    '<div style="color:var(--dim);font-size:13px">'+f.step+' — '+f.count+'</div>'+
    '<div class="bar"><i style="width:'+(100*f.count/max)+'%"></i></div>').join('');
  document.getElementById('feed').innerHTML = (s.events.length ? s.events.map(e =>
    '<div>'+new Date(e.at).toLocaleTimeString()+' · '+e.detail+'</div>').join('')
    : '<div>No activity yet — press Simulate.</div>');
  document.getElementById('up').textContent = s.uptimeSec+'s';
}
function card(k,v){return '<div class="card"><div class="k">'+k+'</div><div class="v">'+v+'</div></div>'}
async function simulate(n){
  n = n || 1;
  await fetch('/api/simulate?n='+n, {method:'POST'});
  refresh();
}
refresh(); setInterval(refresh, 5000);
</script></body></html>`;

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  if (url.pathname === "/healthz") return json(res, 200, { ok: true });
  if (url.pathname === "/api/stats")
    return json(res, 200, {
      ...state,
      funnel: funnel(),
      uptimeSec: Math.floor((Date.now() - START) / 1000),
    });
  if (url.pathname === "/api/simulate" && req.method === "POST") {
    const n = Math.min(50, Math.max(1, parseInt(url.searchParams.get("n") || "1", 10) || 1));
    const results = Array.from({ length: n }, simulateJourney);
    return json(res, 200, { simulated: n, results });
  }
  if (url.pathname === "/") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    return res.end(page());
  }
  json(res, 404, { error: "not found" });
});

server.listen(PORT, () => log("info", "cadence.started", { port: Number(PORT) }));
process.on("SIGINT", () => { log("info", "cadence.stopping"); server.close(() => process.exit(0)); });
process.on("SIGTERM", () => { log("info", "cadence.stopping"); server.close(() => process.exit(0)); });
