/* Offline replays. Every frame corresponds to a recorded event or budget. */
(() => {
  "use strict";
  const esc = text => String(text).replace(/[&<>"']/g, c =>
    ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);
  const fmt = (x, places = 2) => x.toFixed(places);
  const sum = (items, render) => items.map(render).join("");
  const options = entries => sum(entries, ([value, label]) =>
    `<option value="${esc(value)}">${esc(label)}</option>`);
  const stat = (name, value) => `<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`;
  let stop = () => {};

  function player(root, length, draw, describe) {
    const controls = root.querySelector(".rp-player");
    controls.innerHTML = `
      <button type="button" class="rp-play">Play</button>
      <button type="button" class="rp-prev">Back</button>
      <button type="button" class="rp-next">Step</button>
      <button type="button" class="rp-replay">Replay</button>
      <input type="range" min="0" step="1" aria-label="Seek recorded frame">
      <output aria-live="polite"></output>
      <select aria-label="Playback speed"><option value="2400">0.5×</option>
        <option value="1200" selected>1×</option><option value="600">2×</option></select>`;
    const [play, prev, next, replay] = controls.querySelectorAll("button");
    const slider = controls.querySelector("input");
    const speed = controls.querySelector("select");
    let index = 0, timer;
    function pause() {
      clearInterval(timer);
      timer = null;
      play.textContent = "Play";
    }
    function seek(n, manual = true) {
      const last = length() - 1;
      index = Math.max(0, Math.min(n, last));
      if (manual || index === last) pause();
      play.disabled = last === 0;
      prev.disabled = index === 0;
      next.disabled = index === last;
      slider.max = last;
      slider.value = index;
      const label = describe(index);
      slider.setAttribute("aria-valuetext", label);
      controls.querySelector("output").textContent = label;
      draw(index);
    }
    function start() {
      pause();
      if (index === length() - 1) seek(0);
      if (length() === 1) return;
      play.textContent = "Pause";
      timer = setInterval(() => {
        if (!root.isConnected || root.closest("[hidden]") || !root.getClientRects().length) pause();
        else seek(index + 1, false);
      }, Number(speed.value));
    }
    stop = pause;
    play.onclick = () => timer ? pause() : start();
    prev.onclick = () => seek(index - 1);
    next.onclick = () => seek(index + 1);
    replay.onclick = () => { seek(0); start(); };
    slider.oninput = () => seek(Number(slider.value));
    speed.onchange = () => { if (timer) start(); };
    return {seek, pause, current: () => index};
  }

  const decoders = {
    viterbi: ["Viterbi DP", "Keep the best path ending in each allowed tag. Global rules are checked after decoding."],
    beam: ["Beam", "Rank prefixes by their running score. Reject a broken rule when its last word is reached."],
    lookahead: ["A*-style beam", "Rank by prefix score plus an optimistic suffix bound. The beam has limited width, so it can discard the optimal path."],
    ilp: ["ILP", "Use dynamic programming between constrained words, then solve the remaining integer program with HiGHS."]
  };

  function ruleStatus({constraints: c, labels, tokens}, path) {
    const word = i => `“${tokens[i]}” (${i + 1})`;
    const check = (text, ok, pending) => {
      const status = ok ? "Met" : pending ? "Open" : "Broken";
      return `<li><strong class="rp-${status}">${status}</strong><span>${esc(text)}</span></li>`;
    };
    const rules = [];
    c.allowed.forEach((allowed, i) => {
      if (allowed.length < labels.length) rules.push(check(
        `${word(i)} must be ${allowed.map(t => labels[t]).join(" or ")}.`,
        allowed.includes(path[i]), path[i] == null));
    });
    for (const [i, j] of c.equal) {
      const pending = path[i] == null || path[j] == null;
      rules.push(check(`${word(i)} and ${word(j)} need the same tag.`, !pending && path[i] === path[j], pending));
    }
    for (const clause of c.required) {
      const groups = new Map();
      for (const [i, t] of clause) {
        if (!groups.has(i)) groups.set(i, []);
        groups.get(i).push(labels[t]);
      }
      const words = [...groups.keys()].map(word);
      const tags = [...groups.values()].map(group => group.join(" / "));
      const text = new Set(tags).size === 1
        ? `${words.join(" or ")} must be ${tags[0]}.`
        : words.map((w, j) => `${w} = ${tags[j]}`).join(" or ");
      rules.push(check(text, clause.some(([i, t]) => path[i] === t), clause.some(([i]) => path[i] == null)));
    }
    return `<h3>Rules on this path</h3><ul class="rp-rules">${rules.join("") || "No restrictions."}</ul>`;
  }

  // Reconstruct DP paths from recorded backpointers. Beam states already carry their prefixes.
  function layersFor(result) {
    const layers = [];
    for (const step of result.trace) {
      const before = layers.at(-1);
      const layer = step.states.map(s => {
        const parent = before && before.find(p => s.tags
          ? p.tags.every((t, i) => s.tags[i] === t)
          : p.tags.at(-1) === s.parent);
        return {...s, parent, tags: s.tags || [...(parent?.tags || []), s.tag]};
      });
      layer.sort((a, b) => (b.rank_score ?? b.score) - (a.rank_score ?? a.score));
      layers.push(layer);
    }
    return layers;
  }

  function trellis({tokens, labels}, layers, pos, chosen) {
    const route = new Set();
    for (let p = chosen; p; p = p.parent) route.add(p);
    const width = window.matchMedia("(max-width: 470px)").matches ? 3 : 4;
    const start = Math.max(0, pos + 1 - width);
    const columns = tokens.slice(start, start + width).map((token, j) => {
      const layer = start + j <= pos ? layers[start + j] : [];
      const active = layer.find(s => route.has(s));
      const shown = layer.slice(0, 5);
      if (active && !shown.includes(active)) shown[4] = active;
      return {token, layer, shown};
    });
    const edges = [], nodes = [];
    columns.forEach(({token, layer, shown}, j) => {
      const x = j * 135 + 67;
      nodes.push(`<text x="${x}" y="19" class="rp-word">${esc(token.length > 10 ? token.slice(0, 9) + "…" : token)}</text>`);
      shown.forEach((s, row) => {
        const y = 52 + 39 * row, on = route.has(s);
        const parent = j ? columns[j - 1].shown.indexOf(s.parent) : -1;
        if (parent >= 0) {
          const y0 = 52 + 39 * parent;
          const link = `<path class="${on ? "rp-route" : ""}" d="M${x - 86},${y0} C${x - 62},${y0} ${x - 72},${y} ${x - 49},${y}"/>`;
          if (on) edges.push(link);
          else edges.unshift(link);
        }
        const rank = layer.indexOf(s) + 1;
        nodes.push(`<g class="${on ? "rp-on" : ""}">
          <title>Rank ${rank} · prefix score ${fmt(s.score, 4)}</title>
          <rect x="${x - 49}" y="${y - 15}" width="98" height="30" rx="6"/>
          <text x="${x}" y="${y + 5}">${rank} · ${esc(labels[s.tags.at(-1)])}</text>
        </g>`);
      });
    });
    return `<svg viewBox="0 0 ${columns.length * 135} 230" role="img"
      aria-label="Retained paths ranked by decoder score. Highlighted tags ${esc(chosen.tags.map(t => labels[t]).join(", "))}"
      class="rp-tree">${edges.join("")}${nodes.join("")}</svg>`;
  }

  function search(root, data) {
    const example = data.instance;
    const {tokens, labels, gold} = example;
    let modelName = "neural", method = "lookahead", layers;
    const model = () => data.models[modelName];
    const result = () => model().decoders[method];
    const frameName = i => method === "ilp"
      ? ["1 · Formulate", "2 · Solve", "3 · Recover"][i]
      : `Word ${i + 1} / ${tokens.length}`;
    root.innerHTML = `
      <div class="rp-header">
        <label>Scoring model<select>${options([["neural", "Neural"], ["search_aware", "Search-aware neural"], ["classical", "Classical"]])}</select></label>
        <p>One recorded UD English EWT test sentence · seed ${esc(data.seed)}<br>
        Compare search traces within a scorer. On the full test, 30 of 2,077 gold sequences violate the heuristic rules. See the leaderboard for accuracy.</p>
      </div>
      <div class="rp-decoders"></div>
      <div class="rp-panel">
        <p class="rp-intro"></p>
        <div class="rp-player"></div>
        <div class="rp-frame"></div>
      </div>
      <p class="rp-note">Words and tags adapted from
        <a href="https://github.com/UniversalDependencies/UD_English-EWT/tree/r2.16">UD English EWT r2.16 contributors</a>.
        Word and tag extraction with predicted labels shared under
        <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p>`;
    const frame = root.querySelector(".rp-frame");
    const picks = root.querySelector(".rp-decoders");

    function draw(pos, rank = 0) {
      const r = result(), step = r.trace[pos];
      const layer = layers?.[pos], selected = layer?.[rank];
      let path = selected?.tags || [], chart, summary;
      if (method === "ilp") {
        const [form, solve] = r.trace;
        if (pos === 1) form.anchors.forEach((p, i) => { path[p] = solve.tags[i]; });
        if (pos === 2) path = step.tags;
        chart = `<ol class="rp-stages">${sum([
          ["Formulate", `${form.anchors.length} anchors · ${form.variables} variables · ${form.constraints} constraints`],
          ["Solve", pos >= 1 ? `${solve.nodes} nodes · ${fmt(100 * solve.gap)}% gap · score ${fmt(solve.score)}` : "Choose the anchor tags."],
          ["Recover", pos === 2 ? `${path.length} words tagged · score ${fmt(r.score)}` : "Fill the remaining words with Viterbi DP."]
        ], ([title, description], i) => `<li class="${pos === i ? "rp-active" : ""}"><b>${i + 1}. ${title}</b> ${esc(description)}</li>`)}</ol>`;
        summary = "Anchors are words connected by global rules. The replay shows three recorded solver events.";
      } else if (!selected) {
        path = r.tags;
        chart = "<h3>Empty beam</h3>";
        summary = "No extension survived. The runner returned the masked Viterbi path shown above.";
      } else {
        const tag = selected.tags.at(-1), prev = selected.tags.at(-2);
        chart = `<div class="rp-frontier">
          <h3>${layer.length} retained${method !== "viterbi" ? ` of ${step.expanded} extensions` : " states"}</h3>
          <label>Inspect rank<select class="rp-rank">${options(layer.map((s, i) =>
            [i, `${i + 1} · ${labels[s.tags.at(-1)]} · ${fmt(s.rank_score ?? s.score)}`]))}</select></label>
          </div>${trellis(example, layers, pos, selected)}
          <dl class="rp-stats">${stat("Previous", fmt(selected.parent?.score ?? 0))}
          ${stat("Word", fmt(model().unary[pos][tag]))}
          ${stat("Transition", fmt(pos ? model().transition[prev][tag] : 0))}
          ${stat("Prefix", fmt(selected.score))}
          ${method === "lookahead" ? stat("Bound", fmt(selected.heuristic)) + stat("Rank score", fmt(selected.rank_score)) : ""}</dl>`;
        summary = "The highlighted path leads to the inspected state. Up to five states per word are shown, including that path. Prefix = previous + word + transition.";
      }
      frame.innerHTML = `
        <div class="rp-words">${sum(tokens, (token, i) => {
          const tag = path[i], wrong = tag != null && tag !== gold[i];
          const marked = method === "ilp" ? r.trace[0].anchors.includes(i) : i === pos;
          return `<div class="${marked ? "rp-active" : ""}">
            <b>${i + 1} · ${esc(token)}</b><span class="${wrong ? "rp-Broken" : ""}">${tag == null ? "—" : esc(labels[tag])}${wrong ? " ≠" : ""}</span>
            <small>${esc(labels[gold[i]])}</small></div>`;
        })}</div>
        <p class="rp-note">Top to bottom · word, inspected tag, gold tag. ≠ marks a mismatch.
        ${method === "ilp" ? "Outlined words are anchors." : "The outline marks the current word."}</p>
        <div class="rp-grid">
          <div>${chart}<p class="rp-note">${summary}</p></div>
          <div>${ruleStatus(example, path)}
            <p class="rp-note">A broken rule gives the entire sentence zero credit under feasibility-adjusted accuracy.</p></div>
        </div>`;
      const inspect = frame.querySelector(".rp-rank");
      if (inspect) {
        inspect.value = rank;
        inspect.onfocus = clock.pause;
        inspect.onchange = () => {
          clock.pause();
          draw(pos, Number(inspect.value));
          frame.querySelector(".rp-rank").focus({preventScroll: true});
        };
      }
    }
    const clock = player(root, () => result().trace.length, draw, frameName);
    function choose(next, position) {
      method = next;
      layers = method === "ilp" ? null : layersFor(result());
      picks.innerHTML = sum(Object.entries(decoders), ([id, [title]]) => {
        const r = model().decoders[id], hits = r.tags.filter((t, i) => gold[i] === t).length;
        return `<button type="button" data-decoder="${id}" aria-pressed="${method === id}">
          <strong>${title}</strong><span>${hits}/${gold.length} correct · ${r.evaluation.feasible ? "feasible" : "infeasible"}</span>
          <span>Score ${fmt(r.score)}${r.fallback ? " · fallback" : ""}</span></button>`;
      });
      root.querySelector(".rp-intro").textContent = decoders[method][1] +
        (result().beam_size != null && ["lookahead", "beam"].includes(method) ? ` Width ${result().beam_size}.` : "");
      clock.seek(position);
    }
    picks.onclick = e => {
      const id = e.target.closest("button")?.dataset.decoder;
      if (!id) return;
      choose(id, [method, id].includes("ilp") ? 0 : clock.current());
      picks.querySelector('[aria-pressed="true"]').focus({preventScroll: true});
    };
    root.querySelector(".rp-header select").onchange = e => {
      modelName = e.target.value;
      choose(method, clock.current());
    };
    choose(method, Math.min(3, tokens.length - 1));
  }

  const methods = [
    ["amortized", "Frozen", "#6752a2", "updates"],
    ["semi-amortized", "Semi-amortized", "#007768", "updates"],
    ["ttt", "Test-time training", "#b65723", "updates"],
    ["hmc", "HMC", "#385cb6", "transitions"],
    ["smc", "SMC", "#a53167", "levels"]
  ];
  const metrics = {
    swd: ["Sliced W₂", "Distance to the reference across 32 fixed projections."],
    mean_rmse: ["Mean RMSE", "Error of the posterior mean relative to the reference mean."],
    theta_rmse: ["Latent RMSE", "Error of the posterior mean relative to the true latent state."]
  };
  const splitNames = {id: "In distribution", hard: "Hard", ood: "Out of distribution", mismatch: "Sensor mismatch"};

  function scatter(item, a, b) {
    // All methods and frames share an extent. Leave the axes fixed while stepping.
    const all = [item.z, ...item.reference, ...item.predictions.flatMap(p => p.samples)];
    function extent(i) {
      const values = all.map(s => s[i]);
      const low = Math.min(...values), high = Math.max(...values);
      return [(low + high) / 2, high - low];
    }
    const [cx, dx] = extent(a), [cy, dy] = extent(b), scale = 160 / Math.max(dx, dy, 0.00001);
    const x = s => fmt(100 + (s[a] - cx) * scale, 1);
    const y = s => fmt(94 - (s[b] - cy) * scale, 1);
    const dots = samples => sum(samples, s => `<circle cx="${x(s)}" cy="${y(s)}" r="2.2"/>`);
    const reference = dots(item.reference);
    const ticks = `<g font-size="12" fill="#586a72">
      <text x="32" y="178">${fmt(cx - 90 / scale, 1)}</text>
      <text text-anchor="end" x="190" y="178">${fmt(cx + 90 / scale, 1)}</text>
      <text x="28" y="10" text-anchor="end">${fmt(cy + 90 / scale, 1)}</text>
      <text x="28" y="161" text-anchor="end">${fmt(cy - 90 / scale, 1)}</text></g>`;
    return (p, label, color) => `<svg viewBox="0 0 200 188" role="img"
        aria-label="${label} draws against reference for latent coordinates ${a + 1} and ${b + 1}">
      ${ticks}
      <g transform="translate(24 0) scale(.87)">
      <path d="M10 4V184H190" stroke="#bccaca" fill="none"/>
      <g fill="#4a5967" fill-opacity=".29">${reference}</g>
      <g fill="${color}" fill-opacity=".53">${p ? dots(p.samples) : ""}</g>
      <path d="M-6 0H6M0 -6V6" transform="translate(${x(item.z)} ${y(item.z)})" stroke="white" stroke-width="5"/>
      <path d="M-6 0H6M0 -6V6" transform="translate(${x(item.z)} ${y(item.z)})" stroke="#162d36" stroke-width="2.6"/>
    </g></svg>`;
  }

  function convergence(series, budgets, metric, frame) {
    const ceiling = Math.max(...series.flat().map(p => p[metric]), 1e-6) * 1.08;
    const x = step => 64 + 434 * budgets.indexOf(step) / Math.max(budgets.length - 1, 1);
    const y = value => 185 - 164 * value / ceiling;
    return `<svg class="rp-curve" viewBox="0 0 520 230" role="img" aria-label="${metrics[metric][0]} at recorded step counts">
      ${sum([0, .25, .5, .75, 1], f => `<path d="M55 ${y(f * ceiling)}H508" stroke="#dce4e4"/>
        <text x="49" y="${y(f * ceiling) + 5}" text-anchor="end">${fmt(f * ceiling, 3)}</text>`)}
      ${sum(budgets, step => `<text x="${x(step)}" y="209" text-anchor="middle">${step}</text>`)}
      <path d="M${x(frame)} 12V185" stroke="#667b7c" stroke-dasharray="4 4"/>
      ${sum(series, (run, i) => {
        const points = run.filter(p => p.steps <= frame);
        if (!points.length) return "";
        return `<g stroke="${methods[i][2]}" fill="${methods[i][2]}">
          <polyline points="${points.map(p => x(p.steps) + "," + y(p[metric])).join(" ")}" fill="none" stroke-width="2"/>
          ${sum(points, p => `<circle cx="${x(p.steps)}" cy="${y(p[metric])}" r="5" stroke="white">
            <title>${methods[i][1]} · step ${p.steps} · ${fmt(p[metric], 5)}</title></circle>`)}
        </g>`;
      })}</svg>`;
  }

  function posterior(root, data) {
    const coords = options(data.cases[0].z.map((_, i) => [i, "z" + (i + 1)]));
    root.innerHTML = `
      <div class="rp-header">
        <label>Recorded observation<select class="rp-case">${options(data.cases.map((c, i) =>
          [i, `${splitNames[c.split] || c.split} · case ${c.index}`]))}</select></label>
        <label>Horizontal<select class="rp-x">${coords}</select></label>
        <label>Vertical<select class="rp-y">${coords}</select></label>
        <label>Convergence metric<select class="rp-metric">${options(Object.entries(metrics).map(([m, [label]]) => [m, label]))}</select></label>
        <p>Seed ${esc(data.seed)} · ${esc(data.profile)} run</p>
      </div>
      <div class="rp-panel">
        <div class="rp-player"></div>
        <p class="rp-intro">Each method holds its last recorded checkpoint until the next one is available. Step counts use different units and do not imply equal compute.</p>
        <div class="rp-frame"></div>
        <details class="rp-guide">
          <summary>What changes at each checkpoint?</summary>
          <p>Each case has 24 sensor readings from a nonlinear system with eight hidden coordinates.
          The frozen flow predicts their distribution in one pass. Semi-amortized inference adjusts the
          flow outputs for that observation. Test-time training (TTT) adjusts a local copy of the adapter weights.</p>
          <p>Hamiltonian Monte Carlo (HMC) advances parallel chains. Sequential Monte Carlo (SMC)
          moves particles through tempering levels. Separate HMC runs supply the reference distribution.</p>
        </details>
      </div>`;
    const [caseChoice, horiz, vert, measure] = root.querySelectorAll(".rp-header select");
    vert.value = "1";
    const view = root.querySelector(".rp-frame");
    let item, series, budgets, plot;
    function draw(index) {
      const budget = budgets[index], metric = measure.value;
      const active = series.map(run => run.filter(p => p.steps <= budget).at(-1));
      const rows = sum(methods, ([, label, color, unit], i) => {
        const p = active[i];
        return `<article style="--series:${color}" class="${p?.steps === budget ? "rp-fresh" : ""}">
          <h3>${label}</h3>
          <div>${p ? p.steps + " " + (p.steps === 1 ? unit.slice(0, -1) : unit) : "Awaiting checkpoint"}</div>
          ${plot(p, label, color)}
          <div>${metrics[metric][0]} <strong>${p ? fmt(p[metric], 4) : "—"}</strong></div>
        </article>`;
      });
      view.innerHTML = `
        <div class="rp-clouds">${rows}</div>
        <p class="rp-note">Colored dots show method draws. An outline marks each new checkpoint. Gray dots show ${item.reference.length} reference draws from HMC.
        The cross marks the true latent state. All panels use the same axes and scale.</p>
        <div class="rp-grid">
          <div>
            <h3>${metrics[metric][0]} by checkpoint</h3>
            <p class="rp-note">${metrics[metric][1]} Lower is better.</p>
            ${convergence(series, budgets, metric, budget)}
            <p class="rp-note">Recorded step counts, spaced evenly. Scores use all ${item.z.length} dimensions and ${data.reference_count} reference draws. Changing axes only changes the projection.</p>
          </div>
          <div>
            <h3>Current estimates</h3>
            <table class="rp-estimates">
            <thead><tr><th>Method</th><th>Step</th><th>90% cover</th><th>Time, ms</th></tr></thead>
            <tbody>${sum(methods, ([, label, color], i) => {
              const p = active[i];
              return `<tr><th style="--series:${color}">${label}</th><td>${p?.steps ?? "—"}</td>
                <td>${p ? fmt(p.central90_coverage * 100, 1) + "%" : "—"}</td>
                <td>${p ? Number((p.online_seconds * 1000).toPrecision(3)) : "—"}</td></tr>`;
            })}</tbody></table>
            <p class="rp-note">Coverage counts the fraction of true coordinates inside the central 90% interval. Online time is the batch average per case.</p>
          </div>
        </div>`;
    }
    const clock = player(root, () => budgets.length, draw, i => `Step ≤ ${budgets[i]}`);
    function project() {
      plot = scatter(item, Number(horiz.value), Number(vert.value));
    }
    function load() {
      item = data.cases[caseChoice.value];
      series = methods.map(([name]) => item.predictions.filter(p => p.method === name).sort((a, b) => a.steps - b.steps));
      budgets = [...new Set(item.predictions.map(p => p.steps))].sort((a, b) => a - b);
      project();
      clock.seek(budgets.length - 1);
    }
    caseChoice.onchange = load;
    measure.onchange = () => clock.seek(clock.current());
    for (const [axis, other] of [[horiz, vert], [vert, horiz]]) {
      axis.onchange = () => {
        if (other.value === axis.value) other.value = (Number(axis.value) + 1) % item.z.length;
        project();
        clock.seek(clock.current());
      };
    }
    load();
  }

  window.KFMReplays = {
    render(root, name, data) {
      stop();
      if (!data) {
        root.innerHTML = '<p class="panel empty">No recorded replay in this build.</p>';
        return;
      }
      if (name === "search") search(root, data);
      else if (name === "posterior") posterior(root, data);
    }
  };
})();
