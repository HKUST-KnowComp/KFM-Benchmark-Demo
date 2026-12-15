window.KFM_MAP = [
  {
    "id": "predict-table",
    "status": "measured",
    "title": [
      "分类与回归",
      "Classification & regression"
    ],
    "evidence": [
      "筛选主包覆盖 13 个来源、15 项任务。256 行支持集下，七个模型共同完成的 6 项分类中，TabICLv2 平均名次 1.50。6 项共同回归中，TabPFN v3.5 为 1.83。",
      "The screened release has 15 tasks from 13 sources. At 256 support rows, TabICLv2 averaged rank 1.50 on six shared classification tasks. TabPFN v3.5 averaged 1.83 on six shared regressions."
    ],
    "gap": [
      "固定样本和字段，比较表格模型与读入序列化表格的语言模型。",
      "Compare tabular models with language models reading the same rows and fields as text."
    ],
    "metrics": "AUC · Accuracy · RMSE",
    "docs": [
      "real-results",
      "real-model-audit"
    ],
    "view": "real/index.html#leaderboard",
    "llm": ""
  },
  {
    "id": "predict-text",
    "status": "measured",
    "title": [
      "意图与相关性",
      "Intent & relevance"
    ],
    "evidence": [
      "Jev 公开来源有 4 个任务。固定字符特征下，CatBoost 在 BANKING77 的准确率为 67.10%。已测词面表示，原始文本 LLM 对照待补。来源存在家族级训练暴露。",
      "Four tasks use public sources associated with Jev. CatBoost reached 67.10% on BANKING77 with fixed character features. These are exposure-flagged reference tasks. Raw-text LLM comparisons are pending."
    ],
    "gap": [
      "对齐 BANKING77、CLINC150 和 ESCI 的原文与数值输入，保持相同样本和标签。",
      "Pair raw text and numerical views of BANKING77, CLINC150 and ESCI with identical examples and labels."
    ],
    "metrics": "Accuracy · Log loss",
    "docs": [
      "extension-reference",
      "jev-extension"
    ],
    "view": "extension/index.html#reference",
    "llm": ""
  },
  {
    "id": "predict-kg",
    "status": "partial",
    "title": [
      "链接预测",
      "Link prediction"
    ],
    "evidence": [
      "WikiKG2 已完成 598,543 条测试关系的双向候选评分及频次基线核验。成对查询有信息泄漏风险，当前证据限于协议兼容性。",
      "WikiKG2 has bidirectional candidate scoring for 598,543 test relations and a frequency baseline. Paired queries pose a leakage risk, so the evidence supports protocol compatibility only."
    ],
    "gap": [
      "隔离同一事实的两个查询方向，再比较图模型和文本化三元组模型。",
      "Isolate the two directions of each fact before comparing graph models and verbalized triples."
    ],
    "metrics": "MRR · Hits@K",
    "docs": [
      "expansion-round3",
      "unified-delivery"
    ],
    "view": "",
    "llm": ""
  },
  {
    "id": "predict-rules",
    "status": "planned",
    "title": [
      "违规风险预测",
      "Violation risk"
    ],
    "evidence": [
      "已能核对求解结果是否可行。尚未在执行前预测候选违反规则的风险。",
      "Solvers check feasibility after the fact. There is no benchmark for predicting violations before execution."
    ],
    "gap": [
      "按规则族留出，隐藏验证器输出，比较风险排序与校准。",
      "Hold out rule families, hide validator outputs and test risk ranking and calibration."
    ],
    "metrics": "PR-AUC · Brier score",
    "docs": [
      "learning-solvers"
    ],
    "view": "",
    "llm": ""
  },
  {
    "id": "infer-table",
    "status": "measured",
    "title": [
      "本体映射与编辑",
      "Mapping & editing"
    ],
    "evidence": [
      "OurAirports 联合映射器在完整三表上 24 组全对。SpreadsheetBench 另测 398 题，Qwen3-1.7B 单步提案重算后答对 4/397 道编辑题。136 题受参考公式解析限制。",
      "Joint mapping solved all 24 intact OurAirports table sets. In a separate study of 398 workbooks, single-step Qwen3-1.7B solved 4/397 edit tasks after recalculation. Unresolved references preclude full credit on 136 tasks."
    ],
    "gap": [
      "把相同表格表达成关系和文本，再测同一道题的答案一致性。工作簿还需分离生成、编辑器与工具的贡献。",
      "Re-express the same table as relations and text. Measure paired answer consistency and separate generation, editor and tool effects."
    ],
    "metrics": "Mapping accuracy · Edit exact",
    "docs": [
      "knowledge-results",
      "extension-sheet",
      "beyond-results"
    ],
    "view": "beyond/index.html#workbook",
    "llm": "Qwen3-1.7B"
  },
  {
    "id": "infer-text",
    "status": "measured",
    "title": [
      "结构化标注",
      "Structured tagging"
    ],
    "evidence": [
      "UD English EWT 的 2,077 句共用测试划分。神经 CRF 加 Beam 的可行词准确率为 93.33%，换用表格模型打分后为 76.18%。训练量和表示不同。",
      "Across 2,077 UD English EWT sentences, neural CRF with beam search reached 93.33% feasibility-adjusted token accuracy. A tabular scorer with beam reached 76.18%. Supervision and representations differ."
    ],
    "gap": [
      "固定候选标签、规则与解码预算，分开测试语言模型打分和自由生成。",
      "Fix labels, rules and decoding budgets. Test LLM scoring separately from free generation."
    ],
    "metrics": "Feasible token accuracy",
    "docs": [
      "beyond-results",
      "real-nlp-search"
    ],
    "view": "beyond/index.html#compare",
    "llm": ""
  },
  {
    "id": "infer-kg",
    "status": "measured",
    "title": [
      "多跳图查询",
      "Multi-hop queries"
    ],
    "evidence": [
      "OurAirports 共计 7,812 个查询，覆盖完整图、缺边和错边。3,090 个非空题上，证据投票的完全匹配率为 61.72%。",
      "OurAirports covers 7,812 queries on intact, missing-edge and corrupted graphs. Evidence voting achieved 61.72% exact match on the 3,090 non-empty cases."
    ],
    "gap": [
      "在相同子图上比较符号查询、图模型和 LLM。单独核对答案与证据路径。",
      "Compare symbolic queries, graph models and LLMs on identical subgraphs. Check answers and paths separately."
    ],
    "metrics": "Exact match · Set F1 · MAE",
    "docs": [
      "knowledge-results",
      "ontology-graph"
    ],
    "view": "knowledge/index.html#graph",
    "llm": ""
  },
  {
    "id": "infer-rules",
    "status": "measured",
    "title": [
      "受限生成与后验",
      "Constraints & posteriors"
    ],
    "evidence": [
      "630 组 E2E 餐厅属性上，Qwen3-1.7B 加词法约束与一步前瞻的可行率为 82.86%。另有独立的非线性后验评测，比较归一化流、采样和 TTT。",
      "Qwen3-1.7B with lexical constraints and one-step lookahead achieved 82.86% feasibility on 630 E2E inputs. A separate nonlinear posterior study compares normalizing flows, sampling and TTT."
    ],
    "gap": [
      "控制生成预算，测试全新规则组合。后验任务单独检验似然失配时的真值覆盖率。",
      "Test unseen rule combinations at a fixed decoding budget. Evaluate posterior coverage under likelihood mismatch separately."
    ],
    "metrics": "Feasibility · ROUGE-L · SWD",
    "docs": [
      "extension-lexical",
      "beyond-results",
      "extension-robust"
    ],
    "view": "extension/index.html#lexical",
    "llm": "Qwen3-1.7B"
  },
  {
    "id": "optimize-table",
    "status": "planned",
    "title": [
      "表格资源分配",
      "Resource allocation"
    ],
    "evidence": [
      "已有表格预测和数值求解实验，尚未把真实表格中的供需与成本交给学习优化器分配。",
      "Tabular prediction and numerical solving exist separately. Learned allocation from real supply, demand and cost tables has not been tested."
    ],
    "gap": [
      "给定库存和需求表，提交可执行分配方案，与相同截止时间下的精确或近似求解器比较。",
      "Submit allocations from inventory and demand tables. Compare with solvers under matched deadlines."
    ],
    "metrics": "Feasibility · Objective gap",
    "docs": [
      "solver-time-budget"
    ],
    "view": "",
    "llm": ""
  },
  {
    "id": "optimize-text",
    "status": "planned",
    "title": [
      "文本建模求解",
      "Text to optimization"
    ],
    "evidence": [
      "词法约束生成已有结果。把自然语言任务转成变量、目标与约束，再求解的全流程尚未评测。",
      "Lexically constrained generation has results. Translating language into variables, objectives and constraints and then solving remains open."
    ],
    "gap": [
      "将 LLM 写出的规划模型交给固定求解器，按原题核验可行性和最优差距。",
      "Run LLM-authored programs with a fixed solver and verify feasibility and gaps against the original problem."
    ],
    "metrics": "Validity · Gap · Time",
    "docs": [
      "extension-lexical",
      "modern-solvers"
    ],
    "view": "",
    "llm": ""
  },
  {
    "id": "optimize-kg",
    "status": "partial",
    "title": [
      "图组合优化",
      "Graph optimization"
    ],
    "evidence": [
      "已在合成图及 28 条 PACE 记录上评测独立集，涉及 GNN、扩散和 SCIP。普通图节点与边没有知识图谱的关系类型和语义约束。",
      "Independent set experiments include synthetic graphs and 28 PACE records with GNNs, diffusion and SCIP. These graphs lack the typed predicates and semantics of a knowledge graph."
    ],
    "gap": [
      "加入带类型的实体、关系和业务约束，验证所选子图的可行性与效用。",
      "Add typed entities, predicates and domain constraints. Measure feasibility and utility of the chosen subgraph."
    ],
    "metrics": "Feasibility · Gap · Time",
    "docs": [
      "modern-solvers",
      "modern-solver-methods"
    ],
    "view": "",
    "llm": ""
  },
  {
    "id": "optimize-rules",
    "status": "measured",
    "title": [
      "学习优化器",
      "Learned optimizers"
    ],
    "evidence": [
      "已测学习更新、热启动和经典算法。原版 Box-QP 分布变化划分，8 次 FISTA 更新后，TabPFN v3.5 热启动的达标率为 45.2%，GRU 为 85.4%。",
      "Learned updates, warm starts and classical algorithms have been evaluated. On the original shifted Box-QP split after eight FISTA updates, the TabPFN v3.5 warm start reached 45.2% success versus 85.4% for GRU."
    ],
    "gap": [
      "在同一求解器上比较不同初始化和更新规则，分别报告等步数与等墙钟结果。",
      "Compare initializers and update rules using the same solver. Separate equal-step and equal-time results."
    ],
    "metrics": "Success@budget · Gap · Time",
    "docs": [
      "tabpfn-solver-baselines",
      "solver-time-budget",
      "modern-solvers"
    ],
    "view": "",
    "llm": ""
  },
  {
    "id": "decide-table",
    "status": "partial",
    "title": [
      "干预与推荐",
      "Intervention & ranking"
    ],
    "evidence": [
      "Criteo 已在 2,795,733 条测试记录上评估增量排序。Open Bandit 已测给定曝光下的点击率预测。两者都不足以证明部署新策略后的收益。",
      "Criteo evaluates uplift ranking on 2,795,733 test records. Open Bandit measures conditional clicks. Neither result establishes the value of deploying a new policy."
    ],
    "gap": [
      "锁定动作、成本和预算。仅对倾向概率和动作支持充分的数据估计离线策略价值。",
      "Fix actions, costs and budgets. Estimate policy value only with adequate action support and propensity information."
    ],
    "metrics": "Policy value · Regret",
    "docs": [
      "extension-uplift",
      "unified-entry"
    ],
    "view": "extension/index.html#uplift",
    "llm": ""
  },
  {
    "id": "decide-text",
    "status": "planned",
    "title": [
      "Jev 文本决策",
      "Jev text decisions"
    ],
    "evidence": [
      "已有公开来源的意图分类和域外检测。还未用真实测试标签评估自动受理、拒识和转人工之间的取舍。没有使用 Jev 私有测试。",
      "Intent classification and out-of-scope detection use public sources. Accept, reject and escalate decisions have not yet been scored against held-out labels. No private Jev test is used."
    ],
    "gap": [
      "先在 CLINC150 上固定错误成本与人工名额，再比较规则、文本分类器、LLM 及混合策略。代价是模拟设定。",
      "Start with CLINC150. Freeze simulated costs and review capacity, then compare rules, classifiers, LLMs and hybrid policies."
    ],
    "metrics": "Mean cost · Risk–coverage",
    "docs": [
      "jev-extension",
      "extension-reference"
    ],
    "view": "",
    "llm": ""
  },
  {
    "id": "decide-kg",
    "status": "partial",
    "title": [
      "图上行动规划",
      "Graph-based planning"
    ],
    "evidence": [
      "跨载体采购原型会沿替代和供货关系查找候选，用库存与规则过滤。当前为受控案例，未测学习策略在新图上的长期收益。",
      "A controlled procurement demo follows substitution and supply links, then filters by stock and rules. Long-term policy value on unseen graphs remains untested."
    ],
    "gap": [
      "留出新供应网络和中断事件，比较规则与学习规划策略的可行性、成本及恢复能力。",
      "Hold out supply networks and disruptions. Compare rule-based and learned planners on cost, feasibility and recovery."
    ],
    "metrics": "Cost · Recovery rate",
    "docs": [
      "unified-delivery",
      "unified-representation"
    ],
    "view": "",
    "llm": ""
  },
  {
    "id": "decide-rules",
    "status": "partial",
    "title": [
      "规则变化下的行动",
      "Decisions under updates"
    ],
    "evidence": [
      "已有 600 个受控情景的组合与更新实验。完整表示和完整文本的严格正确率都为 1.0，冻结初始状态为 0.8375。该实验验证信息更新，未测学习策略效用。",
      "Across 600 controlled episodes, full representation and full text both achieved strict accuracy 1.0, versus 0.8375 with frozen state. This checks updates, not learned policy utility."
    ],
    "gap": [
      "改变偏好、例外和可用预算，测试策略能否调整行动并保持合规。",
      "Vary preferences, exceptions and budgets. Check policy adaptation and compliance."
    ],
    "metrics": "Utility · Violation rate",
    "docs": [
      "unified-delivery",
      "unified-representation"
    ],
    "view": "",
    "llm": ""
  }
];
