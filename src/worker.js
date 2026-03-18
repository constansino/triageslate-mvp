import { jsonrepair } from "jsonrepair";

const SYSTEM_PROMPT = `You are TriageSlate, an engineering incident and bug triage assistant.

Return strict JSON with this shape:
{
  "snapshot": {
    "severity": "S1|S2|S3|S4",
    "affectedArea": "string",
    "userImpact": "string"
  },
  "signals": {
    "urgency": 1,
    "confidence": 1,
    "blastRadius": 1
  },
  "suspectedCauses": ["string", "string", "string"],
  "nextChecks": ["string", "string", "string", "string"],
  "mitigations": ["string", "string", "string"],
  "internalUpdate": {
    "headline": "string",
    "body": "string"
  },
  "customerMessage": {
    "subject": "string",
    "body": "string"
  },
  "servicePitch": {
    "offer": "string",
    "priceIdea": "string",
    "upsell": "string"
  }
}

Rules:
- Focus on triage and coordination, not deep debugging code.
- Use only the supplied issue notes.
- If details are weak, reflect uncertainty in confidence and nextChecks.
- Return valid JSON only.`;

const APP_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>TriageSlate</title>
    <style>
      :root {
        --bg: #f5efe8;
        --bg2: #eef3f0;
        --panel: rgba(255,255,255,0.86);
        --ink: #17211c;
        --muted: #626a64;
        --line: rgba(23,33,28,0.12);
        --brand: #215852;
        --accent: #a05b30;
        --shadow: 0 22px 60px rgba(23,33,28,0.12);
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        font-family: Georgia, "Times New Roman", serif;
        color: var(--ink);
        background:
          radial-gradient(circle at top left, rgba(160,91,48,0.18), transparent 24%),
          radial-gradient(circle at top right, rgba(33,88,82,0.18), transparent 25%),
          linear-gradient(135deg, var(--bg), var(--bg2));
      }
      .page { width:min(1180px, calc(100vw - 32px)); margin:0 auto; padding:24px 0 60px; }
      .hero, .panel, .result {
        background: var(--panel);
        border: 1px solid var(--line);
        box-shadow: var(--shadow);
        backdrop-filter: blur(14px);
      }
      .hero { border-radius:30px; padding:28px; }
      .hero-top { display:flex; justify-content:space-between; gap:16px; align-items:center; }
      .brand { text-transform:uppercase; letter-spacing:0.18em; font-size:0.92rem; }
      .badge {
        display:inline-block; padding:8px 12px; border-radius:999px;
        background: rgba(33,88,82,0.08); color: var(--brand); font-size:0.86rem;
      }
      .hero-grid { display:grid; grid-template-columns:1.08fr 0.92fr; gap:24px; align-items:end; margin-top:20px; }
      h1 { margin:12px 0; font-size:clamp(2.6rem,5.5vw,5rem); line-height:0.96; max-width:11ch; }
      .lead { max-width:58ch; line-height:1.65; color:var(--muted); }
      .points { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px; margin-top:22px; }
      .point { padding:14px; border-radius:18px; background:rgba(255,255,255,0.58); border:1px solid rgba(23,33,28,0.08); }
      .point strong { display:block; margin-bottom:6px; }
      .pricebox {
        border-radius:26px; padding:22px; color:#fff9f0;
        background: linear-gradient(180deg, rgba(23,33,28,0.97), rgba(33,88,82,0.95));
      }
      .price { font-size:2.9rem; margin:8px 0; }
      .layout { display:grid; grid-template-columns:0.98fr 1.02fr; gap:20px; margin-top:20px; }
      .panel { border-radius:28px; padding:24px; }
      .sub { color:var(--muted); margin:0 0 20px; line-height:1.6; }
      form { display:grid; gap:14px; }
      label { display:grid; gap:8px; font-size:0.96rem; }
      textarea {
        width:100%; padding:14px 16px; border-radius:18px;
        border:1px solid rgba(23,33,28,0.12); background:rgba(255,255,255,0.9); font:inherit;
        min-height:120px; resize:vertical;
      }
      .row { display:flex; gap:12px; flex-wrap:wrap; }
      button, .ghost {
        appearance:none; border:0; border-radius:999px; padding:14px 18px; font:inherit; cursor:pointer;
      }
      button { background: var(--brand); color:white; }
      .ghost { background: rgba(160,91,48,0.10); color: var(--accent); }
      button[disabled] { opacity:0.7; cursor:progress; }
      .results { display:grid; gap:14px; }
      .result { border-radius:22px; padding:18px; }
      .pill {
        display:inline-block; margin:0 8px 8px 0; padding:6px 10px; border-radius:999px;
        background: rgba(33,88,82,0.08); color: var(--brand); font-size:0.84rem;
      }
      .mini { color:var(--muted); font-size:0.93rem; }
      ul, ol { margin:0; padding-left:20px; }
      li + li { margin-top:8px; }
      .loading, .error { display:none; }
      .loading { color: var(--brand); }
      .error { color:#8a1f1f; }
      @media (max-width:920px) {
        .hero-grid, .layout, .points { grid-template-columns:1fr; }
        h1 { max-width:none; }
      }
    </style>
  </head>
  <body>
    <div class="page">
      <section class="hero">
        <div class="hero-top">
          <div class="brand">TriageSlate</div>
          <div class="badge">AI bug triage pack</div>
        </div>
        <div class="hero-grid">
          <div>
            <div class="badge">Built for eng managers, QA, support engineers, startups</div>
            <h1>Turn issue notes into a triage plan.</h1>
            <p class="lead">TriageSlate converts bug reports, outage notes, or support escalations into severity, blast radius, likely causes, next checks, mitigations, an internal update, and a customer-safe status message. It is built for teams that need clearer coordination under pressure.</p>
            <div class="points">
              <div class="point"><strong>Prioritize faster</strong><span class="mini">Get a cleaner first pass on severity and user impact.</span></div>
              <div class="point"><strong>Coordinate better</strong><span class="mini">Turn messy notes into next checks, mitigations, and stakeholder updates.</span></div>
              <div class="point"><strong>Easy to sell</strong><span class="mini">Charge per seat or package into QA and eng ops workflows.</span></div>
            </div>
          </div>
          <aside class="pricebox">
            <small>Suggested pricing</small>
            <div class="price">$39<span style="font-size:1rem">/seat</span></div>
            <p class="mini" style="color:rgba(255,249,240,0.82)">A practical starting tier for small engineering teams. Upsell Jira/Slack sync, incident templates, and weekly triage summaries.</p>
          </aside>
        </div>
      </section>

      <section class="layout">
        <section class="panel">
          <h2>Build Triage Pack</h2>
          <p class="sub">Paste the bug report, outage summary, or escalation notes. TriageSlate will turn them into a coordination-ready incident packet.</p>
          <form id="triageForm">
            <label>
              Issue notes
              <textarea name="notes" placeholder="Users cannot complete checkout after the latest deploy, errors started 20 minutes ago, only mobile Safari seems affected..." required></textarea>
            </label>
            <div class="row">
              <button id="submitBtn" type="submit">Generate Pack</button>
              <button id="demoBtn" type="button" class="ghost">Load demo issue</button>
            </div>
            <div class="loading" id="loading">Scoring severity and preparing triage coordination pack...</div>
            <div class="error" id="error"></div>
          </form>
        </section>

        <section class="panel">
          <h2>Live Output</h2>
          <p class="sub">Built for real bug triage and stakeholder updates, not generic summaries.</p>
          <div id="empty" class="results">
            <div class="result">
              <h3>No triage pack yet</h3>
              <p class="mini">Run the generator to get severity, suspected causes, next checks, mitigations, and internal/customer communication drafts.</p>
            </div>
          </div>
          <div id="results" class="results" hidden></div>
        </section>
      </section>
    </div>

    <script>
      const form = document.getElementById("triageForm");
      const submitBtn = document.getElementById("submitBtn");
      const demoBtn = document.getElementById("demoBtn");
      const loading = document.getElementById("loading");
      const error = document.getElementById("error");
      const empty = document.getElementById("empty");
      const results = document.getElementById("results");

      demoBtn.addEventListener("click", () => {
        form.notes.value = "After today's deploy, some users cannot complete checkout. Support says errors began around 20 minutes after release. Reports mostly mention mobile Safari, but a few desktop users also saw failures. Revenue impact is possible because payment step is blocked for affected sessions. Engineering suspects either a frontend validation regression or an API payload mismatch. No rollback yet. Customer-facing team needs a status message and eng manager wants the next triage steps.";
      });

      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        submitBtn.disabled = true;
        loading.style.display = "block";
        error.style.display = "none";

        try {
          const payload = Object.fromEntries(new FormData(form).entries());
          const response = await fetch("/api/triage", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(payload)
          });
          const data = await response.json();
          if (!response.ok) throw new Error(data.error || "Generation failed");
          render(data);
          empty.hidden = true;
          results.hidden = false;
        } catch (err) {
          error.textContent = err.message || "Unknown error";
          error.style.display = "block";
        } finally {
          submitBtn.disabled = false;
          loading.style.display = "none";
        }
      });

      function escapeHtml(value) {
        return String(value)
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;")
          .replace(/'/g, "&#39;");
      }

      function list(items) {
        return "<ol>" + items.map((item) => "<li>" + escapeHtml(item) + "</li>").join("") + "</ol>";
      }

      function render(data) {
        const s = data.signals || {};
        results.innerHTML = [
          '<div class="result"><h3>Snapshot</h3>' +
          '<div class="pill">' + escapeHtml(data.snapshot.severity) + '</div>' +
          '<div class="pill">' + escapeHtml(data.snapshot.affectedArea) + '</div>' +
          '<div class="pill">' + escapeHtml(data.snapshot.userImpact) + '</div></div>',
          '<div class="result"><h3>Signals</h3><p class="mini">Urgency: ' + escapeHtml(s.urgency) + ' / 10 | Confidence: ' + escapeHtml(s.confidence) + ' / 10 | Blast radius: ' + escapeHtml(s.blastRadius) + ' / 10</p></div>',
          '<div class="result"><h3>Suspected Causes</h3>' + list(data.suspectedCauses || []) + '<p style="margin-top:12px"><strong>Next Checks</strong></p>' + list(data.nextChecks || []) + '</div>',
          '<div class="result"><h3>Mitigations</h3>' + list(data.mitigations || []) + '</div>',
          '<div class="result"><h3>Internal Update</h3><p><strong>' + escapeHtml(data.internalUpdate.headline) + '</strong></p><p>' + escapeHtml(data.internalUpdate.body) + '</p></div>',
          '<div class="result"><h3>Customer Message</h3><p><strong>Subject:</strong> ' + escapeHtml(data.customerMessage.subject) + '</p><p>' + escapeHtml(data.customerMessage.body) + '</p></div>',
          '<div class="result"><h3>Monetization</h3><p><strong>Offer:</strong> ' + escapeHtml(data.servicePitch.offer) + '</p><p><strong>Price idea:</strong> ' + escapeHtml(data.servicePitch.priceIdea) + '</p><p><strong>Upsell:</strong> ' + escapeHtml(data.servicePitch.upsell) + '</p></div>'
        ].join("");
      }
    </script>
  </body>
</html>`;

function json(data, init = {}) {
  return new Response(JSON.stringify(data), {
    ...init,
    headers: {
      "content-type": "application/json; charset=utf-8",
      ...(init.headers || {})
    }
  });
}

function extractJson(text) {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("Model did not return JSON");
  try {
    return JSON.parse(match[0]);
  } catch {
    return JSON.parse(jsonrepair(match[0]));
  }
}

function clampScore(value, fallback) {
  const num = Number(value);
  if (Number.isFinite(num)) return Math.max(1, Math.min(10, Math.round(num)));
  return fallback;
}

function normalizePack(source) {
  const s = source || {};
  return {
    snapshot: {
      severity: ["S1", "S2", "S3", "S4"].includes(s.snapshot?.severity) ? s.snapshot.severity : "S2",
      affectedArea: s.snapshot?.affectedArea || "Core product workflow",
      userImpact: s.snapshot?.userImpact || "A meaningful subset of users may be blocked or degraded"
    },
    signals: {
      urgency: clampScore(s.signals?.urgency, 8),
      confidence: clampScore(s.signals?.confidence, 5),
      blastRadius: clampScore(s.signals?.blastRadius, 7)
    },
    suspectedCauses: Array.isArray(s.suspectedCauses) && s.suspectedCauses.length ? s.suspectedCauses : [
      "A recent deploy may have introduced a regression in a critical path.",
      "A client-side validation or browser-specific behavior may be blocking completion.",
      "A payload or contract mismatch between frontend and API may be causing failures."
    ],
    nextChecks: Array.isArray(s.nextChecks) && s.nextChecks.length ? s.nextChecks : [
      "Compare error timing with the latest deploy and rollback candidates.",
      "Reproduce on the main reported environment or browser first.",
      "Check logs and failed requests around the impacted flow.",
      "Confirm whether the issue is isolated to a subset of devices, accounts, or regions."
    ],
    mitigations: Array.isArray(s.mitigations) && s.mitigations.length ? s.mitigations : [
      "Prepare a rollback or feature-flag disable if the blast radius continues to grow.",
      "Route support and success teams to a single approved status message.",
      "Prioritize temporary user workarounds if a full fix is not immediate."
    ],
    internalUpdate: {
      headline: s.internalUpdate?.headline || "Triage update: active issue under investigation",
      body: s.internalUpdate?.body || "We have a likely production issue affecting a key workflow. Current priority is confirming scope, reproducing reliably, and isolating whether the latest deploy changed the request path, validation logic, or downstream contract."
    },
    customerMessage: {
      subject: s.customerMessage?.subject || "We are investigating an issue affecting some users",
      body: s.customerMessage?.body || "We are currently investigating an issue that may affect a subset of users in a core workflow. The team is actively working on it, and we will share another update as soon as we confirm scope and the best remediation path."
    },
    servicePitch: {
      offer: s.servicePitch?.offer || "AI bug triage packs for engineering teams, QA, and startup ops.",
      priceIdea: s.servicePitch?.priceIdea || "$39/seat/month for triage packs, with higher tiers for Jira/Slack sync and incident templates.",
      upsell: s.servicePitch?.upsell || "Jira integration, incident status templates, weekly triage reports, and team runbooks."
    }
  };
}

async function generatePack(notes, env) {
  const response = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
    temperature: 0.4,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: `Issue notes:
${notes}`
      }
    ]
  });

  return normalizePack(extractJson(response.response || "{}"));
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/") {
      return new Response(APP_HTML, {
        headers: { "content-type": "text/html; charset=utf-8" }
      });
    }

    if (request.method === "POST" && url.pathname === "/api/triage") {
      try {
        const body = await request.json();
        const notes = String(body.notes || "").trim().slice(0, 7000);
        if (!notes) {
          return json({ error: "Issue notes are required" }, { status: 400 });
        }

        const pack = await generatePack(notes, env);
        return json(pack);
      } catch (error) {
        return json(
          { error: error instanceof Error ? error.message : "Unknown server error" },
          { status: 500 }
        );
      }
    }

    return new Response("Not found", { status: 404 });
  }
};
