"use strict";

// The report provides the Chinese text, row order, direction and all plotted values.
// Each English finding reads its figures from the corresponding panel and row.
const copy = {
  g1: {
    tab: ["统一表示", "Formats"],
    switches: [["单价", "Unit price"], ["总值", "Total"], ["容量", "Capacity"]],
    title: "One product representation",
    question: "Can a shared table format preserve correct answers when choices swap places?",
    scope: "Three zero-shot models saw 400 retail pairs, three questions, four formats and two option orders.",
    finding: v => `For unit price, Qwen3-4B got both orders right ${v(0,2)} of the time across formats and ${v(0,3)} with tables. On capacity the figures were ${v(2,2)} and ${v(2,3)}. Llama 3.2 1B slipped from ${v(0,4)} to ${v(0,5)} on price.`,
    limit: "Only four known templates were parsed. Each pair reused two existing table predictions. New formats and multi-view training remain untested.",
    contexts: ["Higher price per unit", "Higher total value", "Higher feasible value under a capacity limit"],
    metrics: ["Correct in both orders", "Correct in both orders", "Correct in both orders"]
  },
  g2: {
    tab: ["模型融合", "Fusion"],
    switches: [["总体", "Overall"], ["按题面", "By format"], ["分歧与改选", "Disagreement"]],
    title: "A table model as tie-breaker",
    question: "Can TabPFN help when swapping options changes the language model’s choice?",
    scope: "Each of three seeds shared eight labeled examples across text, triples and rules for 400 Online Retail II capacity problems.",
    finding: v => `Fusion reached ${v(0,2)} accuracy versus ${v(0,1)} for TabPFN and ${v(0,3)} for Qwen with scores pooled across both orders. The 95% interval for the gain over pooled Qwen scores includes zero when resampling by date.`,
    limit: "The language model answered twice, while TabPFN received five numeric inputs. This replay used frozen outputs with unequal compute. Joint training remains untested.",
    contexts: ["Mean across three non-tabular formats", "Pooled language scores versus fusion", "Stable but conflicting choices, or a change after swapping"],
    metrics: ["Accuracy", "Accuracy", "Accuracy"]
  },
  g3: {
    tab: ["概率校准", "Calibration"],
    switches: [["错误代价", "Error costs"], ["人工上限", "Review cap"], ["概率误差", "Brier score"]],
    title: "Calibrating out-of-scope risk",
    question: "Does calibrating fixed Qwen3-4B scores on validation messages cut routing costs?",
    scope: "We fit a calibrator for each of three option orders on CLINC150 and scored the held-out test messages. Human review costs 0.25 per message.",
    finding: v => `With review capped at 10%, cost changed from ${v(0,0)} to ${v(0,1)} when false acceptance cost five times as much as false rejection. With equal costs it changed from ${v(0,2)} to ${v(0,3)}. Brier score changed from ${v(2,0)} to ${v(2,1)}.`,
    limit: "Out-of-scope prevalence differs between calibration and testing. No correction used the test prevalence. Costs are simulated and assume perfect human review.",
    contexts: ["False acceptance vs. false rejection cost with a 10% review cap", "Review caps with a 5 to 1 cost ratio", "Mean squared error of out-of-scope probabilities"],
    metrics: ["Cost per message", "Cost per message", "Brier score"]
  },
  g4: {
    tab: ["初解修复", "Repair"],
    switches: [["可行性", "Feasibility"], ["最优性", "Optimality"], ["最优差距", "Gap"]],
    title: "Repairing initial solutions",
    question: "With four candidate checks, does a model start reach the optimum more often than a greedy start?",
    scope: "384 three-variable quadratic problems. Each Qwen3 model saw three option orders. Greedy search and enumeration each ran once.",
    finding: v => `Checking single-variable flips raised Qwen3-4B’s feasible optimum rate from ${v(1,2)} to ${v(1,3)}. Repairing a greedy start reached ${v(1,4)}.`,
    limit: "Only the candidate checks during repair were matched. Enumeration checked all eight solutions. The tasks are small and synthetic. End-to-end time was unmeasured.",
    contexts: ["Solutions meeting the budget constraint", "Feasible solutions reaching the global optimum", "Distance to the optimum"],
    metrics: ["Feasibility rate", "Feasible optimum rate", "Mean normalized gap"]
  },
  g5: {
    tab: ["似然选择", "Likelihood"],
    switches: [["恢复误差", "Error"], ["覆盖偏差", "Coverage"], ["区间宽度", "Width"]],
    title: "Choosing a likelihood by residuals",
    question: "Can switching likelihoods help recover the initial state when the shift type is hidden?",
    scope: "384 coupled-ring cases across four equal groups. The gate sees 24 observations per case and selects from saved 64-step TTT outputs for three training seeds.",
    finding: v => `Mean RMSE fell from ${v(0,0)} under nominal Gaussian noise to ${v(0,4)} with routing. Only the noise mismatch group improved. Error rose slightly in the other three. The gate’s coverage missed 90% by ${v(1,4).slice(0,-1)} percentage points.`,
    limit: "Published results informed the gate. New shifts remain untested. The group oracle uses test truth. Timing estimates weight original batches by routing share and omit gate and scheduling overhead.",
    contexts: ["Initial state recovery with equal group weights", "Absolute distance from the 90% coverage target", "Read width alongside empirical coverage"],
    metrics: ["Mean per-case RMSE", "Absolute coverage error", "Mean 90% interval width"]
  },
  g6: {
    tab: ["执行反馈", "Execution"],
    switches: [["方案可行性", "Feasibility"], ["预期成本", "Cost"]],
    title: "Execution feedback for supply plans",
    question: "How many plans can a second candidate rescue when the first fails a check?",
    scope: "407 simulated supply graphs, each with eight primary and backup combinations. We replayed two Qwen3 models across three menu orders and tested random order.",
    finding: v => `Repair raised Qwen3-4B feasibility from ${v(0,4)} to ${v(0,5)} and lowered average cost from ${v(1,4)} to ${v(1,5)}. Repair with two random candidates achieved ${v(0,1)} feasibility.`,
    limit: "A feasible second plan replaces an invalid first choice. Violations cost 60, so the penalty affects savings. Model self-correction, spreadsheet execution and equal-time performance remain untested.",
    contexts: ["Plans satisfying stock and substitution constraints", "Expected cost including violation penalties"],
    metrics: ["Feasibility rate", "Mean cost"]
  }
};

const labels = {
  "语言合分": "Pooled LM", "语言双序分数合并": "Pooled LM scores",
  "原四格式": "all formats", "统一表格": "table", "换位改选时用表格模型": "TabPFN on switch",
  "文本": "Text", "三元组": "Triples", "条件规则": "Rules", "语言": "LM", "融合": "Fusion",
  "稳定分歧": "Conflict", "改选": "Switch", "表格": "Table", "原始": "Raw", "校准": "Calibrated",
  "初解": "start", "贪心修复": "Greedy + repair", "完整枚举": "Enumeration",
  "名义高斯": "Nominal Gaussian", "温度": "Temperature", "残差门控": "Residual gate",
  "已知分组择优": "Group oracle", "随机": "Random", "原选": "First", "修复": "Repaired"
};
const $ = id => document.getElementById(id);
const reports = window.DESIGN;
const currentReport = () => reports.find(r => "#" + r.id === location.hash) || reports[0];
let english = new URL(location.href).searchParams.get("lang") === "en";
let report = currentReport();
let panelIndex = 0;
const t = (zh, en) => english ? en : zh;
const set = (id, value) => { $(id).textContent = value; };

function format(panel, value) {
  return panel.unit === "%" ? (Math.round(value * 10000 + 1e-9) / 100).toFixed(2) + "%" : value.toFixed(4);
}

function rowElement({label, value}, panel, max) {
  const row = document.createElement("div");
  row.className = "series";
  row.setAttribute("role", "listitem");
  const name = document.createElement("span");
  name.className = "label";
  name.textContent = english ? label.split(" ").map(word => labels[word] || word).join(" ") : label;
  const rail = document.createElement("div");
  rail.className = "rail";
  rail.setAttribute("aria-hidden", "true");
  const bar = document.createElement("i");
  bar.style.width = (100 * value / max) + "%";
  rail.append(bar);
  const number = document.createElement("strong");
  number.textContent = format(panel, value);
  row.append(name, rail, number);
  return row;
}

function renderChart() {
  const panel = report.panels[panelIndex];
  const text = copy[report.id];
  for (const button of $("panels").children) {
    button.setAttribute("aria-pressed", Number(button.dataset.panel) === panelIndex);
  }
  set("metric", t(panel.metric, text.metrics[panelIndex]));
  set("context", t(panel.title, text.contexts[panelIndex]));
  const narrower = report.id === "g5" && panelIndex === 2;
  set("direction", panel.higher ? t("↑ 越高越好", "↑ Higher is better") :
    narrower ? t("↓ 越小越窄", "↓ Smaller is narrower") : t("↓ 越低越好", "↓ Lower is better"));
  const max = Math.max(panel.unit === "%" ? 1 : 0, ...panel.rows.map(r => r.value)) || 1;
  $("chart").replaceChildren(...panel.rows.map(row => rowElement(row, panel, max)));
}

function renderExperiment() {
  const text = copy[report.id];
  for (const tab of $("tabs").children) {
    tab.setAttribute("aria-pressed", tab.dataset.id === report.id);
  }
  set("code", report.id.toUpperCase());
  for (const id of ["title", "question", "scope", "limit"]) set(id, t(report[id], text[id]));
  const value = (p, r) => format(report.panels[p], report.panels[p].rows[r].value);
  set("finding", english ? text.finding(value) : report.finding);
  const training = $("training");
  training.hidden = !["g1", "g2", "g3"].includes(report.id);
  training.href = "../prototype/index.html" + t("", "?lang=en") + "#" + report.id;
  training.textContent = t("查看同一假设的训练实验 ↗", "Compare trained variants ↗");
  $("docs").href = "https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/docs/design/" + report.id + ".md";
  $("panels").replaceChildren(...report.panels.map((panel, index) => {
    const button = document.createElement("button");
    button.dataset.panel = index;
    button.textContent = t(...text.switches[index]);
    button.title = t(panel.title, text.contexts[index]);
    button.addEventListener("click", () => {
      panelIndex = index;
      renderChart();
    });
    return button;
  }));
  renderChart();
}

function selectReport(next) {
  report = next;
  panelIndex = 0;
  renderExperiment();
}

function render() {
  document.documentElement.lang = t("zh-CN", "en");
  set("lang", t("English", "中文"));
  $("lang").lang = t("en", "zh-CN");
  set("guide", t("研究导览", "Guide"));
  $("guide").href = "../guide/index.html" + t("", "?lang=en");
  set("heading", t("六项模型设计实验", "Six experiments in model design"));
  document.title = "KFM Benchmark · " + $("heading").textContent;
  set("intro", t("选择一项实验，切换指标查看同一批问题上的对照结果。各实验独立评分。", "Choose an experiment and switch views to compare methods on the same problems. Each experiment is scored separately."));
  set("resultTitle", t("主要发现", "Findings"));
  set("limitTitle", t("实验边界", "Limitations"));
  set("docs", t("方法与复现 ↗", "Methods (中文) ↗"));
  set("credit", "Built with PriorLabs-TabPFN. " + t("TabPFN 3.5 结果仅供非商业研究。", "TabPFN 3.5 results are for non-commercial research only. ") + "Built with Llama.");
  set("licenses", t("数据与许可 ↗", "Data and licenses ↗"));
  $("tabs").setAttribute("aria-label", t("选择实验", "Experiment"));
  $("panels").setAttribute("aria-label", t("选择对照图", "Comparison"));
  $("tabs").replaceChildren(...reports.map(item => {
    const button = document.createElement("button");
    button.dataset.id = item.id;
    const code = document.createElement("b");
    code.textContent = item.id.toUpperCase();
    button.append(code, t(...copy[item.id].tab));
    button.addEventListener("click", () => {
      location.hash = item.id;
      selectReport(item);
    });
    return button;
  }));
  renderExperiment();
}

window.addEventListener("hashchange", () => {
  const next = currentReport();
  if (next !== report) selectReport(next);
});
$("lang").addEventListener("click", () => {
  english = !english;
  if (location.protocol !== "file:") {
    const url = new URL(location.href);
    url.searchParams.set("lang", t("zh", "en"));
    history.replaceState(null, "", url);
  }
  render();
});
render();
