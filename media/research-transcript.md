# KFM Benchmark · Where does an answer go wrong?

[Watch the film](https://hkust-knowcomp.github.io/KFM-Benchmark-Demo/#walkthrough) · [Research views](https://hkust-knowcomp.github.io/KFM-Benchmark-Demo/#research) · [Figures and data](https://hkust-knowcomp.github.io/KFM-Benchmark-Demo/#figures)

The 120-second cut uses actual browser states captured from the nine KFM explorers. Playback speed illustrates recorded decisions. The timing charts use measured wall time. English narration was synthesized locally with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M). Both English and Chinese subtitles are visible in the video.

## 00:00 · Where does an answer go wrong?

Where does a wrong answer begin? Sometimes, two columns have simply traded places.

一个答案从哪里开始出错？有时，原因只是两列被认反了。

## 00:05 · One question, three headers

In this airport database, keep every value fixed. Change only the column names.

在这组机场表里，所有值保持原样，只改列名。

## 00:10 · Follow the keys

The forest swaps the site and region keys. Twenty-six answers change from right to wrong.

树模型把场站和行政区的键对调，26 道题从正确变成错误。

## 00:16 · From cells to evidence

KFM links table cells to graph facts. Follow each edge back to its source.

KFM 把表格单元格连到图谱事实，每条边都可以追溯到来源。

## 00:22 · What survives a missing edge?

A second experiment removes or corrupts links. Can the system still find the right sites?

另一项实验会删除或篡改关系。系统还能找到正确的场站吗？

## 00:28 · Compare on common ground

On the leaderboard, compare models on the same eligible tasks, across three seeds.

排行榜只在共同适用的任务上比较模型，并汇总三个种子。

## 00:34 · Change the support set

Choose a task, then vary how many training examples the model gets.

选定一项任务，再改变提供给模型的训练样本数。

## 00:38 · What does accuracy cost?

The Pareto view shows what each gain in accuracy costs in time.

帕累托图展示提升精度需要付出多少时间。

## 00:42 · Can search learn?

Now take English part-of-speech tagging. Dynamic programming finds the best path under local rules.

再看英语词性标注。动态规划在局部规则下找到最优路径。

## 00:49 · Train through the beam

Inspired by Dyer and colleagues, we train with a smooth approximation to beam search.

借鉴 Dyer 等人的方法，我们用束搜索的连续近似参与训练。

## 00:55 · Look ahead before pruning

A second decoder looks ahead before pruning. Here we adapt that idea to tagging.

另一个解码器会先看后续代价，再裁剪候选。这里将前瞻思想用于标注。

## 01:00 · Enforce rules jointly

Following Roth and Yih, integer programming enforces global rules. Count scores give a fully non-neural baseline.

借鉴 Roth 与 Yih 的全局推断，用计数打分搭配整数规划，构成纯非神经基线。

## 01:08 · A near tie on 2,077 sentences

With the same neural scorer, all three constrained decoders score about ninety-three percent. Their runtimes differ.

固定神经打分器后，三种约束解码器的可行词准确率都约为 93%，耗时却不同。

## 01:15 · Recover a hidden state

Next, infer a hidden state from noisy observations. A frozen network gives an immediate estimate.

接下来从含噪观测反推隐状态。冻结网络一步就能给出估计。

## 01:22 · What changes at test time?

Local refinement adjusts distribution parameters. Test-time training updates network weights for each observation set.

局部精炼调整分布参数，测试时训练则针对每组观测更新网络权重。

## 01:30 · When the noise model is wrong

With the wrong noise model, more training brings the estimate closer to the assumed posterior.

噪声模型有误时，增加训练步数能让估计更接近假定的后验。

## 01:36 · Closer to the model, still miscalibrated

Yet a ninety percent interval covers the truth only about sixty-four percent of the time.

但标称 90% 的区间，实际只覆盖了约 64% 的真值。

## 01:42 · Which cells should change?

In spreadsheets, we score both the cells that need edits and the ones that must stay intact.

在电子表格中，我们既评价应修改的单元格，也评价应该保留的内容。

## 01:47 · Check the entire edit

This test compares values and formula text. It does not recalculate formulas.

这一版比较单元格值和公式文本，尚未对公式执行重算。

## 01:53 · Explore the evidence

Explore all nine views, replay individual decisions, and download the figures behind the results.

打开九个交互视图，回放单次决策，下载对应的科研图表。

## Methods and scope

- The opening uses the [OurAirports](../licenses/OurAirports-NOTICE.md) case 31 replay, Extra Trees, seed 7. It was chosen after scoring to illustrate a key swap. The 26 errors belong to that case.
- Built with PriorLabs-TabPFN. TabPFN v3.5 results and aggregates including them are for noncommercial research only. The support size example uses TabPFN v2 on a single task. The [leaderboard](https://hkust-knowcomp.github.io/KFM-Benchmark-Demo/demo/real/index.html#leaderboard) lists the contributing datasets.
- The [tagging experiment](../reports/real-figures/nlp.csv) adapts [Goyal, Dyer and Berg-Kirkpatrick](https://aclanthology.org/N19-1171/), [Lu et al.](https://aclanthology.org/2022.naacl-main.57/) and [Roth and Yih](https://aclanthology.org/W04-2401/). Lookahead applies to tags here. The original NeuroLogic A*esque paper studies constrained text generation. The count-based ILP replay is fully non-neural. The timing chart compares all three decoders with the same neural CRF. A token counts towards feasible accuracy only if the sentence satisfies every rule.
- The [amortized inference review](https://arxiv.org/abs/2404.12484v4) motivates KFM's own [nonlinear inference study](../reports/real-figures/posterior.csv). At 64 TTT steps, the assumed posterior is better approximated than at four steps. The 90% interval covers 63.93% of true coordinates under sensor mismatch. This is a three-seed mean across 96 cases.
- Masked [UD English EWT](../licenses/UD-English-EWT-NOTICE.md) annotations and [SpreadsheetBench](../licenses/SpreadsheetBench-NOTICE.md) examples are adapted under [CC BY-SA 4.0](../licenses/CC-BY-SA-4.0.txt). The spreadsheet replay compares static content. No original workbook or sentence text is shown.

KFM contributors, December 2026. The masked replay adaptations retain CC BY-SA 4.0. Underlying materials retain their own terms, including the noncommercial research limitation for TabPFN v3.5 results.
