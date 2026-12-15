# Beyond Tables · 从表格打分到复杂决策

**KFM Benchmark · TabPFN v3.5 · 02:00**

Built with PriorLabs-TabPFN. TabPFN v3.5 results are for noncommercial research only.
TabPFN v3.5 结果仅供非商业研究使用。

English synthetic narration and bilingual captions. The diagrams illustrate methods. All reported measurements are three-seed means.
英文合成旁白配中英双语字幕。图解展示方法，实测结果是三个种子的平均值。

## 00:00  Study design · 研究设计

**00:00**  What happens after TabPFN scores a row? Follow version three point five through four decisions.

TabPFN 给一行数据打分后会发生什么？来看 3.5 版如何参与四类决策。

**00:06**  Across four tasks, we fix the support budget at 256 and average over three random seeds.

四项任务的支持集预算均为 256，结果取三个随机种子的平均值。

## 00:13  Sequence tagging · 序列标注

**00:13**  First, TabPFN scores possible parts of speech. Six decoders share those same token scores.

先用 TabPFN 给候选词性打分，再让六种解码器共用这些分数。

**00:19**  Viterbi keeps the best path ending in each tag. Beam search keeps up to eight paths.

维特比算法为每种终止标签保留最优路径，束搜索则最多保留八条候选路径。

**00:24**  Some rules connect distant words. An integer program enforces all the constraints together.

有些规则关联相距很远的词。整数规划会同时满足全部约束。

**00:30**  A correct tag earns credit only when the entire sentence satisfies the rules.

只有整句满足全部规则，其中标对的词才计分。

**00:35**  Compare the integer program with unrestricted decoding. Count both the tags it fixes and the ones it breaks.

对比整数规划与无约束解码，分别统计改对和改错的标签。

## 00:41  Constrained generation · 约束生成

**00:41**  Next, Qwen3 writes restaurant descriptions. Each description must satisfy a set of wording constraints.

接下来，Qwen3 生成餐厅描述，每段文字都要满足一组措辞约束。

**00:48**  At steps four and sixteen, we keep the leading prefix. TabPFN can choose between two alternatives.

在第 4 步和第 16 步，保留领先前缀，TabPFN 可从另外两个前缀中择一。

**00:55**  That choice changes what the model can write next. A separate experiment reranks finished candidates.

前缀的选择会影响后续生成。另一项实验只对最终候选重新排序。

**01:00**  We measure overlap with reference descriptions. Unfinished outputs and constraint violations score zero.

我们衡量输出与参考描述的重合度，未完成或违反约束的输出计零分。

## 01:07  Posterior inference · 后验推断

**01:07**  Now we infer eight hidden quantities from noisy observations. We want their joint distribution.

现在要从含噪观测推断八个隐变量，目标是估计它们的联合分布。

**01:13**  Shuffle each coordinate separately. Its values stay the same, but the relationships between coordinates can change.

分别打乱各维样本，每维取值保持不变，维度间的依赖关系却可能改变。

**01:19**  Starting from joint samples, we try four or sixteen steps of Metropolis–Hastings refinement.

从联合样本出发，我们尝试用 Metropolis–Hastings 方法再更新 4 步或 16 步。

**01:25**  We check distance to the reference posterior, then ask how often the intervals contain the truth.

先衡量与参考后验的距离，再看区间覆盖真值的频率。

## 01:30  Workbook editing · 工作簿编辑

**01:30**  Finally, a spreadsheet editor decides which cells to keep, clear, fill, or change by rule.

最后，表格编辑器要决定哪些单元格该保留、清空、填充或按规则修改。

**01:36**  The hybrid editor also considers saved Qwen3 proposals. A tool can select among existing edits.

混合编辑器还会考虑已保存的 Qwen3 提案，工具可从已有编辑方案中选择。

**01:42**  We score each edit twice. First compare formula text, then recalculate and compare the resulting values.

同一份编辑评分两次，先对比公式原文，再重算并比较结果值。

**01:49**  For an editing task to count as correct, every target cell must match.

一道编辑题要得分，所有目标单元格都必须正确。

## 01:53  Reading the results · 结果解读

**01:53**  Follow the score through each decision. Compare methods within a task, using the same inputs and rules.

从分数追踪到最终决策，在同一任务、相同输入和规则下比较方法。

## Measurements · 实测结果

TabPFN v3.5 uses random support selection, a requested budget of 256 rows and seeds 7, 17 and 29. Each task has its own support pool. The workbook budget applies separately to each classifier and uses stratified random selection.
各项结果使用 TabPFN v3.5，随机抽取支持样本，预算为 256 行，种子为 7、17、29。各任务使用各自的支持样本池，表格任务按分类器分配预算并分层随机抽样。

### UD English EWT · 英语词性标注

All six decoders use the same token scores on 2,077 test sentences. Feasible accuracy gives zero credit to every token in a sentence with a rule violation. Warm times cover the full batch of token scoring and decoding.
六种解码器使用相同词性分数，测试集有 2,077 句。若一句违反任何规则，该句所有词在可行准确率中均不得分。预热后耗时包括全批次词性打分及解码。

| Decoder · 解码器 | Token accuracy · 词准确率 | Feasible accuracy · 可行准确率 | Warm batch · 预热后全批次 |
| --- | ---: | ---: | ---: |
| Unrestricted DP | 73.950% | 69.629% | 3.327 s |
| Viterbi · local rules | 74.107% | 70.135% | 3.484 s |
| Beam · width 8 | 76.239% | 76.176% | 3.991 s |
| Beam + lookahead | 74.596% | 74.596% | 4.390 s |
| Beam + learned ranker | 75.629% | 75.577% | 6.621 s |
| Integer program | 74.678% | 74.678% | 9.685 s |

Compared with unrestricted Viterbi, integer programming changed 311.33 tags on average. It corrected 199.00, introduced 16.33 errors and left 96.00 tags incorrect after a change.
相比无约束维特比算法，整数规划平均改动 311.33 个标签，改对 199.00 个，新增错误 16.33 个，改动后仍错误 96.00 个。

### E2E · 约束生成

Qwen3-1.7B generates candidate restaurant descriptions on 630 test inputs. Each TabPFN intervention is paired with the Qwen3 policy immediately above it. At steps 4 and 16 the guide can score two distinct unfinished alternatives while preserving the leader. The terminal reranker acts only on distinct feasible endings. Both final-ranking policies include two Qwen3 passes in the time estimate. Feasible ROUGE-L assigns zero to incomplete or invalid outputs.
Qwen3-1.7B 在 630 个测试输入上生成餐厅描述。每个 TabPFN 方案与上一行的 Qwen3 基线配对。第 4 步和第 16 步保留领先项，并可给两个不同的未完成前缀打分。最终重排只比较不同的可行终稿。两种最终排序策略的计时均包括两次 Qwen3 生成。未完成或违反约束的输出在可行 ROUGE-L 中计零分。

| Policy · 策略 | Feasibility · 可行率 | Feasible ROUGE-L · 可行分数 | Warm batch · 预热后全批次 |
| --- | ---: | ---: | ---: |
| Qwen3 constrained | 79.841% | 45.981% | 44.329 s |
| Qwen3 lookahead | 83.333% | 46.848% | 56.385 s |
| + TabPFN at steps 4, 16 | 82.910% | 46.762% | 57.879 s |
| Qwen3 feasible ranking | 87.196% | 49.997% | 100.766 s |
| + TabPFN final rerank | 87.196% | 49.961% | 100.901 s |

### Nonlinear posterior · 非线性后验推断

Each condition contains 96 simulated cases. A shared regressor estimates eight coordinates. Separate calibration simulations support joint sampling. The shuffled control preserves empirical marginals. MH denotes Metropolis–Hastings. Lower sliced Wasserstein distance (SWD) means closer agreement with the numerical reference under the assumed model. Central 90% interval coverage should be near 90%.
每组有 96 个模拟案例。共享回归器估计八维坐标，独立校准模拟用于联合抽样。打乱顺序的对照保留各维的经验边缘分布。MH 表示 Metropolis–Hastings。切片 Wasserstein 距离越小，越接近假定模型下的数值参考后验。中央 90% 区间的实际覆盖率应接近 90%。

| Condition · 条件 | Method · 方法 | SWD · 距离 | Coverage · 覆盖率 |
| --- | ---: | ---: | ---: |
| ID · 分布内 | Shuffled coordinates | 0.12996 | 86.632% |
| ID · 分布内 | Joint draws | 0.13132 | 86.632% |
| ID · 分布内 | Joint + 4 MH steps | 0.11185 | 89.410% |
| ID · 分布内 | Joint + 16 MH steps | 0.08078 | 90.582% |
| Hard · 高难度 | Shuffled coordinates | 0.20097 | 80.512% |
| Hard · 高难度 | Joint draws | 0.20386 | 80.512% |
| Hard · 高难度 | Joint + 4 MH steps | 0.18371 | 83.420% |
| Hard · 高难度 | Joint + 16 MH steps | 0.14564 | 86.372% |
| OOD · 分布外 | Shuffled coordinates | 0.21848 | 71.398% |
| OOD · 分布外 | Joint draws | 0.21901 | 71.398% |
| OOD · 分布外 | Joint + 4 MH steps | 0.18855 | 76.953% |
| OOD · 分布外 | Joint + 16 MH steps | 0.12977 | 83.160% |
| Mismatch · 失配 | Shuffled coordinates | 0.17480 | 70.703% |
| Mismatch · 失配 | Joint draws | 0.17614 | 70.703% |
| Mismatch · 失配 | Joint + 4 MH steps | 0.15247 | 73.003% |
| Mismatch · 失配 | Joint + 16 MH steps | 0.11345 | 71.875% |

### SpreadsheetBench Verified V1 · 工作簿编辑

The same predictions are scored twice across 398 tasks. Exact edit accuracy requires all target cells to match on tasks needing edits, with 397 such tasks under static scoring and 397 after recalculation. Changed-cell accuracy is measured for each edit task, then averaged across tasks. Hybrid methods use saved Qwen3-1.7B proposals. The tool may select only existing edits.
同一组预测在 398 道题中评分两次。编辑题全对率要求全部目标单元格匹配，静态评分有 397 道需修改的题，重算后有 397 道。修改格准确率先逐题计算，再跨编辑题平均。混合方法使用已保存的 Qwen3-1.7B 提案，工具只能选择已有编辑方案。

| Editor · 编辑器 | Static exact · 静态全对率 | Recalculated exact · 重算全对率 | Changed cells per task · 重算后逐题修改格准确率 |
| --- | ---: | ---: | ---: |
| TabPFN | 0.756% | 0.840% | 12.492% |
| Qwen3 + TabPFN | 1.008% | 1.931% | 13.146% |
| Qwen3 + TabPFN + tools | 1.008% | 1.931% | 14.254% |

| Editor · 编辑器 | Changed cells · 修改格准确率 | Preserved cells · 保留格准确率 | Exact edits · 重算全对率 |
| --- | ---: | ---: | ---: |
| TabPFN | 11.527% | 82.439% | 0.840% |
| Qwen3 + TabPFN | 60.322% | 73.723% | 1.931% |
| Qwen3 + TabPFN + tools | 60.553% | 79.430% | 1.931% |

The second table aggregates individual cells across 298,297 targets after recalculation. Changed and preserved cells have separate denominators.
第二张表在重算后汇总 298,297 个目标格，修改格与保留格分别计算准确率。

### Reproduction · 复现

Aggregate input demo/beyond/data.js

SHA-256 `bac7af3fac25ad765534113892f406c5328e325169382aa8fed2633df7420f00`

Narration generated locally with Kokoro ONNX and the af_heart voice. No source records, hidden labels, generated text, workbook contents or sample-level traces are displayed.
旁白由本地 Kokoro ONNX 的 af_heart 音色合成。影片仅展示汇总结果和方法示意图。

### Sources · 数据来源

KFM independently evaluates adapted tasks. Seeds reuse the same test cases. The support budget excludes auxiliary training statistics and separate calibration data.
KFM 独立评测改编任务。三个种子复用相同的测试集。支持集预算不含辅助训练统计和独立校准数据。

- [UD English EWT r2.16 contributors](https://github.com/UniversalDependencies/UD_English-EWT/tree/r2.16) · POS tagging with added constraints. Annotations © 2013–2021 The Board of Trustees of The Leland Stanford Junior University.
- [E2E NLG, Novikova, Dušek and Rieser](https://github.com/tuetschek/e2e-dataset/tree/ab0d967dd5729ce455ef14ba9ffafc456a335264) · Constrained generation.
- [SpreadsheetBench Verified V1, Ma et al.](https://huggingface.co/datasets/KAKA22/SpreadsheetBench/tree/ab0b742b0fc95b946f212d80ac7771b5531272e4) · Unofficial static and recalculated evaluation after two exclusions.
- [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) applies to the three source datasets as described in their notices. The film presents aggregate measurements only.
- KFM nonlinear coupled-ring simulator v1 · Synthetic observations and posterior references.
