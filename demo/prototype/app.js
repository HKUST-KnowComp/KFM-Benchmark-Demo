"use strict";

const {retail, routing} = window.PROTOTYPE;
const $ = id => document.getElementById(id);
const put = (id, text) => { $(id).textContent = text; };
const tabs = {
  g1: ["跨格式对齐", "View alignment", "aligned", "cross"],
  g2: ["双路交互", "Cross-attention", "cross", "late"],
  g3: ["风险与分流", "Routing costs", "risk", "retrieve"]
};
const methods = {
  text: ["仅文本", "Text only"], structure: ["仅结构", "Structure only"],
  late: ["后期融合", "Late fusion"], cross: ["交叉注意力", "Cross-attention"],
  aligned: ["交互＋对齐", "Cross + alignment"], trees: ["树模型 · 种子 7", "Trees · seed 7"],
  arithmetic: ["精确计算", "Exact arithmetic"], ce: ["交叉熵", "Cross-entropy"],
  retrieve: ["检索", "Retrieval"], brier: ["检索＋Brier", "Retrieval + Brier"],
  risk: ["检索＋Brier＋风险", "Retrieval + Brier + risk"]
};
const retailOptions = {
  split: {unseen: ["留出规则", "Held-out rules"], seen: ["已见格式", "Seen formats"]},
  task: {all: ["全部问题", "All questions"], price: ["单价", "Unit price"], value: ["总值", "Total value"], capacity: ["容量限制", "Capacity"]},
  metric: {both: ["双序均正确率", "Both correct"], accuracy: ["准确率", "Accuracy"], flip: ["换位改选率", "Switch rate"], brier: ["Brier 分数", "Brier score"]},
  methods: ["text", "structure", "late", "cross", "aligned", "trees", "arithmetic"]
};
const routingOptions = {
  split: {calibrated: ["校准概率", "Calibrated"], raw: ["原始概率", "Raw"]},
  task: {
    default: ["5∶1 · 最多 10%", "5∶1 · up to 10%"], symmetric: ["1∶1 · 最多 10%", "1∶1 · up to 10%"],
    no_review: ["5∶1 · 无人工", "5∶1 · no review"], fixed: ["5∶1 · 固定 550 条", "5∶1 · exactly 550"]
  },
  metric: {cost: ["每条消息成本", "Mean cost"], review: ["人工审核量", "Reviews"], false_accept: ["误受理数", "False accepts"], false_reject: ["误拒数", "False rejects"]},
  methods: ["ce", "retrieve", "brier", "risk"]
};
const currentTab = () => Object.hasOwn(tabs, location.hash.slice(1)) ? location.hash.slice(1) : "g1";
let tab = currentTab();
let english = new URL(location.href).searchParams.get("lang") === "en";
const t = (zh, en) => english ? en : zh;
const isRouting = () => tab === "g3";
const options = () => isRouting() ? routingOptions : retailOptions;
const model = method => t(...methods[method]);
const percent = x => (Math.round(x * 10000 + 1e-9) / 100).toFixed(2) + "%";

function signed(value, digits) {
  const rounded = value.toFixed(digits);
  if (+rounded === 0) return (0).toFixed(digits);
  return +rounded > 0 ? "+" + rounded : rounded;
}

function result(method, seed) {
  if (seed === "mean") return (isRouting() ? routing : retail).means[method];
  if (isRouting()) return routing.trials.find(x => x.method === method && x.seed === +seed);
  const trials = retail.trials[method];
  // Trees and arithmetic are single fixed controls in every seed view.
  return (trials.length === 1 ? trials[0] : trials.find(x => x.seed === +seed)).metrics;
}

function element(tag, text, className) {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function stat(label, value) {
  const line = element("div", null, "stat");
  line.append(element("span", label), element("strong", value));
  return line;
}

function bar(method, value, maximum, display, role) {
  const row = element("div", null, "series " + role);
  row.setAttribute("role", "listitem");
  row.dataset.method = method;
  const track = element("div", null, "rail");
  track.setAttribute("aria-hidden", "true");
  const fill = element("i");
  fill.style.width = 100 * value / maximum + "%";
  track.append(fill);
  row.append(element("span", model(method), "label"), track, element("strong", display));
  return row;
}

function retailDetail(primary, baseline) {
  const paired = retail.paired[primary + "_minus_" + baseline];
  const rows = Object.entries(retailOptions.split).map(([key, name]) => {
    const {delta, lo, hi} = paired[key];
    const pp = x => signed(x * 100, 2);
    return stat(t(...name), pp(delta) + " [" + pp(lo) + ", " + pp(hi) + "]");
  });
  $("detail").replaceChildren(
    element("h4", t("主对照 · 双序均正确率差", "Primary result · both correct")),
    ...rows,
    element("p", t(
      `全部问题、三种子均值，单位为百分点。按 ${retail.n_days} 个测试日配对重抽样，括号内为 95% 区间。`,
      `All tasks and three seeds, in percentage points. Brackets give 95% paired bootstrap intervals across ${retail.n_days} test days.`))
  );
}

function routingDetail(split, seed) {
  const score = method => result(method, seed)[split].brier.toFixed(4);
  const intent = result("retrieve", seed).intent_accuracy;
  const pair = routing.paired.risk_minus_retrieve;
  $("detail").replaceChildren(
    element("h4", t("域外概率 · Brier 分数 ↓", "Out-of-scope Brier score ↓")),
    ...routingOptions.methods.map(m => stat(model(m), score(m))),
    element("p", t(
      `检索的域内意图准确率为 ${percent(intent)}。默认策略下，校准后三种子平均成本差为 ${signed(pair.delta, 4)}，给定分流结果的配对标准误为 ${pair.se.toFixed(4)}。`,
      `Retrieval accuracy on in-scope intents is ${percent(intent)}. Under the default calibrated policy, the three-seed cost difference is ${signed(pair.delta, 4)} (paired SE ${pair.se.toFixed(4)} conditional on these decisions).`))
  );
}

function describe(split, task, metric) {
  const notes = {
    both: t("同一商品对在两种顺序下都选对，才算成功。", "A pair counts only if both orders are correct."),
    accuracy: t("每种顺序单独计分，再取平均。", "Each order contributes a separate answer."),
    flip: t("交换位置后改选另一批商品。稳定选错也会降低改选率。", "A switch means picking the other lot after reordering. A consistently wrong choice also avoids a switch."),
    brier: t("第二批商品胜出的预测概率与实际标签之间的均方误差。", "Mean squared error of the probability that the second lot wins.")
  };
  if (!isRouting()) {
    const view = split === "unseen" ? t("条件规则题面从未参与训练。", "Rule prompts were excluded from training. ") :
      t("训练见过表格、文本、三元组格式，测试使用新的商品对。", "New test pairs use familiar tables, text and triples. ");
    return view + notes[metric];
  }
  const policy = {
    default: t("误受理代价是误拒的五倍，人工审核最多 10%。", "False acceptance costs five times as much as false rejection. At most 10% can be reviewed. "),
    symmetric: t("两类错误同价，人工审核最多 10%。", "Both errors cost the same. At most 10% can be reviewed. "),
    no_review: t("误受理代价是误拒的五倍，无人工审核。", "False acceptance costs five times as much as false rejection. No human review is available. "),
    fixed: t("误受理代价是误拒的五倍，必须用完 550 个审核名额。", "False acceptance costs five times as much as false rejection. All 550 review slots must be used. ")
  };
  return policy[task] + t("误拒每条计 1，人工每条计 0.25。", "A false rejection costs 1 and each review costs 0.25.");
}

function draw() {
  const split = $("split").querySelector('[aria-pressed="true"]').dataset.value;
  const task = $("task").value, metric = $("metric").value, seed = $("seed").value;
  const [, , primary, baseline] = tabs[tab];
  const spec = options();
  const values = Object.fromEntries(spec.methods.map(m => [m, result(m, seed)[split][task][metric]]));
  const ratio = ["accuracy", "both", "flip"].includes(metric);
  const digits = ratio ? 2 : ["cost", "brier"].includes(metric) ? 4 : 1;
  const max = ratio ? 1 : Math.max(...Object.values(values)) || 1;
  const direction = {
    review: t("审核条数", "Review count"), flip: t("↓ 越低越稳定", "↓ Fewer switches"),
    both: t("↑ 越高越好", "↑ Higher is better"), accuracy: t("↑ 越高越好", "↑ Higher is better")
  };
  put("metricName", t(...spec.metric[metric]));
  put("direction", direction[metric] || t("↓ 越低越好", "↓ Lower is better"));
  $("chart").replaceChildren(...spec.methods.map(method => {
    const value = values[method];
    return bar(method, value, max, ratio ? percent(value) : value.toFixed(digits),
      method === primary ? "primary" : method === baseline ? "baseline" : "");
  }));
  put("explain", describe(split, task, metric));
  put("contrast", model(primary) + " − " + model(baseline));
  put("delta", signed((values[primary] - values[baseline]) * (ratio ? 100 : 1), digits));
  put("units", ratio ? t("个百分点", "percentage points") : digits === 1 ? t("条", "messages") :
    metric === "cost" ? t("成本 / 条", "cost per message") : t("分", "Brier points"));
  put("reading", [t(...spec.split[split]), t(...spec.task[task]), t(...spec.metric[metric]),
    $("seed").selectedOptions[0].textContent].join(" · "));
  if (isRouting()) routingDetail(split, seed);
  else retailDetail(primary, baseline);
}

function selectOptions(id, entries, previous) {
  $(id).replaceChildren(...entries.map(([value, label]) => new Option(label, value)));
  if (previous) $(id).value = previous;
}

function selectSplit(value) {
  for (const button of $("split").children) button.setAttribute("aria-pressed", button.dataset.value === value);
  draw();
}

function showExperiment(previous = {}) {
  const spec = options();
  $("history").href = "../design/index.html" + t("", "?lang=en") + "#" + tab;
  for (const button of $("tabs").children) button.setAttribute("aria-pressed", button.dataset.id === tab);
  const questions = {
    g1: t("训练时对齐同一事实的不同表达，能提高留出规则题的正确率吗？", "Does aligning views of the same facts help on held-out rules?"),
    g2: t("让文本和结构互相传递信息，比最后合并分数更准吗？", "Does cross-attention beat averaging two independent scores?"),
    g3: t("加入检索和风险损失后，分流成本会降低吗？", "Do retrieval and risk-aware training reduce routing cost?")
  };
  put("question", questions[tab]);
  const nTest = routing.test_n.toLocaleString("en-US");
  const nOutside = routing.test_oos.toLocaleString("en-US");
  put("scope", isRouting() ?
    t(`CLINC150 · 用 ${routing.validation_n.toLocaleString("en-US")} 条验证消息校准，测试 ${nTest} 条，其中 ${nOutside} 条属于域外请求。`,
      `CLINC150 · ${routing.validation_n.toLocaleString("en-US")} messages for calibration and ${nTest} for testing, including ${nOutside} out-of-scope requests.`) :
    t(`Online Retail II · 按时间划分，1,480 对商品用于训练，${retail.n_pairs} 对用于测试。每对交换顺序再测一次。`,
      `Online Retail II · A chronological split gives 1,480 training pairs and ${retail.n_pairs} test pairs. Each test pair appears in both orders.`));
  $("task").className = isRouting() ? "policy" : "";
  put("taskLabel", isRouting() ? t("错误代价比与人工额度", "Error costs and review limit") : t("问题", "Question"));
  put("metricLabel", t("指标", "Metric"));
  put("seedLabel", t("训练种子", "Training seed"));
  put("limitTitle", t("如何解读", "Interpretation"));
  const limits = {
    g1: t("对齐训练只约束同一事实的三种已见表达。结构分支仍能直接读取属性和约束，留出的只是规则题面。精确计算使用已知公式。",
      "Alignment uses three views of the same facts. Only the rule prompt is held out. The structured branch still receives attributes and constraints. Arithmetic uses the known formula."),
    g2: t("后期融合分别计算两路分数再取平均。交叉注意力使用相同数量的参数，让两路在评分前交换信息。两种方法都能直接读取结构字段。",
      "Late fusion averages separate text and structure scores. Cross-attention exchanges information before scoring with the same parameter count. Both have direct access to structured fields."),
    g3: t("三种检索方法共享意图投票。风险训练在 Brier 损失上再加入错误代价。模拟成本假设人工无误，仅计域内外分流，未计意图分错或运行开销。",
      "The three retrieval methods share the same intent vote. Risk training adds an error penalty to Brier training. Costs assume perfect review and cover routing only, excluding intent mistakes and runtime.")
  };
  put("limit", limits[tab]);
  $("split").setAttribute("aria-label", isRouting() ? t("概率校准", "Calibration") : t("测试题面", "Test format"));
  $("split").replaceChildren(...Object.entries(spec.split).map(([value, label]) => {
    const button = element("button", t(...label));
    button.dataset.value = value;
    button.addEventListener("click", () => selectSplit(value));
    return button;
  }));
  for (const id of ["task", "metric"]) {
    selectOptions(id, Object.entries(spec[id]).map(([value, label]) => [value, t(...label)]), previous[id]);
  }
  selectOptions("seed", [["mean", t("三次均值", "Mean of 3")], ["7", "7"], ["17", "17"], ["29", "29"]], previous.seed);
  selectSplit(previous.split || Object.keys(spec.split)[0]);
}

function render(previous) {
  document.documentElement.lang = t("zh-CN", "en");
  put("lang", t("English", "中文"));
  $("lang").lang = t("en", "zh-CN");
  put("heading", t("模型训练实验", "Model training experiments"));
  document.title = "KFM Benchmark · " + $("heading").textContent;
  put("docs", t("方法与复现 ↗", "Methods (中文) ↗"));
  put("history", t("历史回放", "Replays"));
  $("tabs").setAttribute("aria-label", t("实验", "Experiments"));
  $("tabs").replaceChildren(...Object.entries(tabs).map(([id, label]) => {
    const button = element("button");
    button.append(element("b", id.toUpperCase()), t(...label));
    button.dataset.id = id;
    button.addEventListener("click", () => {
      tab = id;
      location.hash = id;
      showExperiment();
    });
    return button;
  }));
  showExperiment(previous);
}

for (const id of ["task", "metric", "seed"]) $(id).addEventListener("change", draw);
window.addEventListener("hashchange", () => {
  const next = currentTab();
  if (next !== tab) {
    tab = next;
    showExperiment();
  }
});
$("lang").addEventListener("click", () => {
  english = !english;
  if (location.protocol !== "file:") {
    const url = new URL(location.href);
    url.searchParams.set("lang", t("zh", "en"));
    history.replaceState(null, "", url);
  }
  render({
    split: $("split").querySelector('[aria-pressed="true"]').dataset.value,
    task: $("task").value, metric: $("metric").value, seed: $("seed").value
  });
});
render();
