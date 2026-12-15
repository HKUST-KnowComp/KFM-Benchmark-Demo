/* Each page keeps its own denominator, comparison and time scope. */
"use strict";

const methodNames = {
  dummy: "Training prior", catboost: "CatBoost", "tabpfn-v2": "TabPFN v2", "tabicl-v2": "TabICLv2",
  beam: "Beam", constrained: "Constrained", lookahead: "Lookahead",
  copy: "Keep original", qwen3: "Qwen3", "tool-agent": "Tool agent",
  lexical: "Header match", forest: "Extra Trees", joint: "Joint mapper",
  nominal: "Nominal", "temperature-2": "Temperature 2", "temperature-4": "Temperature 4", "student-t4": "Student t · 4 df",
};

// Direction is +1 for a quantity to maximize, -1 to minimize, 0 for context, or a target.
const metrics = {
  roc_auc: ["ROC AUC", 1, 5], average_precision: ["Average precision", 1, 6],
  log_loss: ["Log loss", -1, 5], rmse: ["RMSE", -1, 5], mae: ["MAE", -1, 5], r2: ["R²", 1, 5],
  accuracy: ["Accuracy", 1, "%"], macro_f1: ["Macro F1", 1, "%"],
  query_macro_accuracy: ["Query-macro accuracy", 1, "%"],
  ipw_qini: ["IPW Qini (bp)", 1, "bp"], ipw_auuc: ["IPW AUUC (bp)", 1, "bp"],
  feasible_rouge_l: ["Feasible ROUGE-L", 1, "%"], rouge_l: ["ROUGE-L", 1, "%"],
  feasible_rate: ["Feasible outputs", 1, "%"], clause_rate: ["Clauses satisfied", 1, "%"],
  completion_rate: ["Completion rate", 1, "%"], lexical_rate: ["Every clause met", 1, "%"],
  edit_exact: ["Exact on edits", 1, "%"], macro_changed: ["Mean per edit task", 1, "%"],
  changed_accuracy: ["Changed cells", 1, "%"], preserved_accuracy: ["Preserved cells", 1, "%"],
  edit_f1: ["Edit F1", 1, "%"], exact: ["Exact match", 1, "%"],
  positive_exact: ["Exact on nonempty queries", 1, "%"], exact_mapping: ["Exact mapping", 1, "%"],
  exact_panel: ["All queries correct", 1, "%"], mapping_accuracy: ["Role accuracy", 1, "%"],
  visible_exact: ["Exact on visible data", 1, "%"], count_mae: ["Count MAE", -1, 4], count_exact: ["Exact count", 1, "%"],
  sites_f1: ["Site F1", 1, "%"], regions_f1: ["Region F1", 1, "%"],
  theta_rmse: ["Initial state RMSE", -1, 5], central90_coverage: ["Coverage", 0.9, "%"],
  width90: ["90% interval width", 0, 5], swd: ["SWD to nominal", -1, 5],
  marginal_crps: ["Marginal CRPS", -1, 5], energy_score: ["Energy score", -1, 5],
};

const clocks = {
  end_to_end: ["Fit + stream", r => r.fit_seconds + r.stream_seconds],
  total: ["Fit + predict", r => r.fit_seconds + r.predict_seconds],
  first_batch: ["First batch", r => r.first_seconds],
  warm_batch: ["Warm batch", r => r.warm_seconds],
  online_ms: ["Online per case", r => r.online_seconds / 384],
  replay_ms: ["Replay per case", r => r.warm_seconds / 384],
  fit_seconds: ["Fit or load"], first_seconds: ["First pass"], warm_seconds: ["Warm pass"],
  activate_seconds: ["Fit + first batch"], predict_seconds: ["Model prediction"],
  recalc_seconds: ["Output recalculation"], stream_seconds: ["Full stream"], scoring_seconds: ["Scoring"], offline_seconds: ["Training"],
  setup_seconds: ["Optimizer setup"], activation_seconds: ["Model activation"], online_seconds: ["Online batch"],
};

const modelClocks = ["fit_seconds", "activate_seconds", "first_batch", "warm_batch", "predict_seconds"];
const streamClocks = ["end_to_end", ...modelClocks, "stream_seconds", "scoring_seconds"];
const binary = ["roc_auc", "average_precision", "log_loss"];
const regression = ["rmse", "mae", "r2"];
const classification = ["log_loss", "accuracy", "macro_f1"];
const batchNote = "First and warm repeat one batch. Check its row count before comparing latency. External pretraining time is unknown.";
const streamNote = "Fit + stream covers fitting, input encoding, prediction, reuse and writing. Scoring and warm replay are separate. " + batchNote;

const studies = {
  feedback: {
    title: "Does more history help?", label: "Feedback",
    subtitle: "Compare 256 and 2,048 training rows on the same held-out interactions. Supports are redrawn at each size. Multiple targets can share test rows.",
    taskLabel: "Source and target", tasks: {
      "dense-long-watch": "KuaiRec · Long watch", "dense-watch-ratio": "KuaiRec · Watch ratio",
      "random-is_click": "KuaiRand-27K · Click", "random-is_like": "KuaiRand-27K · Like",
      "random-long_view": "KuaiRand-27K · Long view",
      "bts-all-click": "Open Bandit · BTS · All", "bts-men-click": "Open Bandit · BTS · Men",
      "bts-women-click": "Open Bandit · BTS · Women", "random-all-click": "Open Bandit · Random · All",
      "random-men-click": "Open Bandit · Random · Men", "random-women-click": "Open Bandit · Random · Women",
    },
    metrics: task => task === "dense-watch-ratio" ? regression : binary,
    left: "256", right: "2048", pair: ["256 rows", "2,048 rows"], defaultMethod: "tabpfn-v2",
    clocks: streamClocks,
    time: streamNote + " The 256-row timings come from the earlier study. Shared server load can vary between runs.",
    note: task => task.startsWith("dense") ?
      "KuaiRec holds out user–video pairs. Watch ratios may exceed one. User and video IDs absent from support share the code −1 within each field. RecBase used this source in training. CC BY-SA 4.0." :
      task.includes("_") ? "KuaiRand-27K trains on standard-policy history and tests on later random exposures. IDs absent from support receive −1. FedPA used a related subset. CC BY-SA 4.0." :
      "Open Bandit predicts clicks on a later period within each policy and audience. Rare clicks leave few positives in small supports. These scores cannot estimate the value of a logging policy. Exposure review is incomplete. CC BY 4.0.",
  },
  reference: {
    title: "How do models transfer?", label: "Reference",
    subtitle: "Fit on at most 1,024 rows. LargeST traffic forecasting and the four public text tasks follow separate protocols.",
    taskLabel: "Reference task", tasks: {
      "largest-sd64-next-hour": "LargeST · Next hour",
      "banking77-intent": "BANKING77 · Intent", "clinc150-intent-oos": "CLINC · Intent + OOS",
      "clinc150-oos-detection": "CLINC · OOS detection", "esci-us-query-product": "ESCI · Relevance",
    },
    metrics: task => task.startsWith("largest") ? regression : task.includes("detection") ?
      [...binary, "accuracy", "macro_f1"] : task.startsWith("esci") ? [...classification, "query_macro_accuracy"] : classification,
    baseline: "dummy", defaultMethod: "tabpfn-v2",
    clocks: ["total", ...modelClocks],
    time: "Fit + predict includes one model fit and a full prediction pass. " + batchNote,
    note: task => task.startsWith("largest") ?
      "LargeST uses historical observations from 64 known sensors. The task predicts the next hour after a chronological split and a purge at label boundaries. OpenCity training used other districts. Exposure of these weights to the test rows is unknown. CC BY-NC 4.0. Keep this score separate." :
      "The Jev public reference uses character n-gram hashes. These source families have confirmed training exposure. The text tasks sit outside the screened suite and the official Jev protocol. " +
      (task.startsWith("esci") ? "ESCI is a four-way classification task. Query-macro accuracy weights each query equally. Apache 2.0." :
       (task.includes("detection") ? "The out-of-scope task is binary. " :
       "The two foundation models multiply digit probabilities and renormalize across valid class IDs. ") +
       (task.startsWith("banking") ? "CC BY 4.0." : "CC BY 3.0.")),
  },
  uplift: {
    title: "Who benefits from treatment?", label: "Uplift",
    subtitle: "Fit a separate model on 2,048 rows per arm. Inverse propensity weighting uses the treatment rate in the full training partition.",
    taskLabel: "Criteo outcome", tasks: {"visit-uplift": "Visits", "conversion-uplift": "Conversions"},
    metrics: () => ["ipw_qini", "ipw_auuc"], baseline: "dummy", defaultMethod: "tabicl-v2",
    clocks: streamClocks,
    time: "Fit + stream covers both fits, input encoding, predictions from both arms for every batch and writing. Scoring and warm replay are separate. " + batchNote,
    note: () => "Criteo Uplift v2.1 describes a selected population. Qini subtracts the area under a random ranking from AUUC. Tied scores enter together. IPW ATE describes the test population and is shared by all methods. Exposure review is incomplete. CC BY-NC-SA 4.0.",
  },
  lexical: {
    title: "Can search enforce the brief?", label: "Generation",
    subtitle: "Decode E2E restaurant descriptions with Qwen3-1.7B. Feasible ROUGE-L gives zero credit to unfinished outputs and those that violate a lexical clause.",
    tasks: {e2e: "E2E restaurant descriptions"}, metrics: () => ["feasible_rouge_l", "feasible_rate", "rouge_l", "clause_rate", "lexical_rate", "completion_rate"],
    baseline: "beam", defaultMethod: "lookahead",
    clocks: ["first_seconds", "warm_seconds", "fit_seconds", "scoring_seconds"],
    time: "Each pass covers the full test set. Methods share one model load per seed. External pretraining time is unknown.",
    note: () => "ROUGE-L uses the best matching reference. A feasible description ends at EOS and satisfies every clause. Surface rules alone cannot establish factual accuracy or fluency. Seeds shuffle input slots. The E2E family appears in FLAN instruction training. Qwen3 exposure is unknown. E2E uses CC BY-SA 4.0.",
  },
  sheet: {
    title: "Do the formulas agree?", label: "Workbooks",
    subtitle: "Score the same SpreadsheetBench edits twice. Compare literal formulas and typed values with the results of restricted recalculation.",
    tasks: {verified: "SpreadsheetBench Verified"}, metrics: () => ["edit_exact", "macro_changed", "changed_accuracy", "preserved_accuracy", "edit_f1", "exact"],
    left: "static", right: "recalculated", pair: ["Static", "Recomputed"], defaultMethod: "tool-agent",
    clocks: ["activation_seconds", "online_seconds", "offline_seconds", "recalc_seconds", "scoring_seconds"],
    clockLabels: {offline_seconds: "Preparation", activation_seconds: "First pass", online_seconds: "Warm pass"},
    time: "Both rules share one prediction pass, including generation where used. Scoring covers output recalculation and both comparisons. Preparation covers model loading. External pretraining time is unknown.",
    note: () => "Ma et al., SpreadsheetBench Verified, CC BY-SA 4.0. The official exclusions leave 398 tasks. One needs only formatting. Edit metrics keep the original change mask and count unresolved cells as failures. ProCUA-SFT used this source family. The tool agent inspects each proposed edit and can preview a formula or retry with rules. These scores cannot substitute for official XLSX evaluation.",
  },
  airports: {
    title: "What breaks when keys go missing?", label: "Airports",
    subtitle: "Remove foreign keys from the input tables, then map their columns and answer the same two-hop questions against the original answers.",
    taskLabel: "Headers", tasks: {all: "All headers", clean: "Original", alias: "Aliases", opaque: "Anonymous"},
    conditionLabel: "Missing keys", conditions: {both_missing: "Both levels", site_missing: "Site → region", region_missing: "Region → country"},
    metrics: () => ["positive_exact", "exact_mapping", "exact_panel", "exact", "mapping_accuracy", "sites_f1", "regions_f1", "count_mae", "count_exact", "visible_exact"],
    left: "original", pair: ["Complete", "Missing keys"], defaultMethod: "joint",
    clocks: ["first_seconds", "warm_seconds", "fit_seconds"],
    time: "Each pass covers all 72 inputs in one condition. Header filters change the quality measures only. Each condition has its own fit.",
    note: () => "OurAirports supplies public-domain tables. Each header style repeats the same 2,604 questions. Nonempty queries have a nonempty answer set or a positive count. Each selected key column loses about 25% of entries. Only “Exact on visible data” scores against the damaged tables. External training exposure is unknown. For research only. Never use for navigation.",
  },
  robust: {
    title: "Can adaptation recover the state?", label: "Robust TTT",
    subtitle: "Compare observation models at a fixed update budget. Recovery uses the true initial state. SWD measures distance to a nominal posterior.",
    taskLabel: "Test split", tasks: {mismatch: "Noise mismatch", id: "In distribution", hard: "Hard", ood: "Prior shift"},
    conditionLabel: "Update steps", conditions: {"1": "1 step", "4": "4 steps", "16": "16 steps", "64": "64 steps"},
    initialCondition: "64", baseline: "nominal", defaultMethod: "student-t4",
    metrics: () => ["theta_rmse", "central90_coverage", "width90", "marginal_crps", "energy_score", "swd"],
    clocks: ["online_ms", "replay_ms", "offline_seconds", "activation_seconds", "setup_seconds", "online_seconds", "warm_seconds"],
    time: "Per-case time divides the joint 384-case batch by 384. Each point includes all preceding steps. Never sum times over steps or splits. Training, model activation and optimizer setup are shared per seed.",
    note: () => "KFM synthetic coupled ring. All training seeds use the same test observations and nominal reference chains. Temperature and heavy tails change the target posterior. Interpret coverage alongside interval width and initial state RMSE. The calibration target is 90%. KFM releases its synthetic instances and reference under CC0 1.0.",
  },
};
