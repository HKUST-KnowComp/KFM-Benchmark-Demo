# Beyond Tables · 超越表格

Open [index.html](index.html) directly in a modern browser. Keep the adjacent files together. No server, network connection or model is required. The initial language follows the browser. Use **EN** or **中文**, or add `?lang=zh` or `?lang=en` before the page fragment.

用浏览器直接打开 [index.html](index.html)，保持同目录文件齐全。页面离线读取 [data.js](data.js) 中已发布的实验汇总，不执行模型。默认跟随浏览器语言，可在右上角切换中英文。

| View | What to inspect | 查看内容 |
| --- | --- | --- |
| [Five comparisons](index.html#compare) | Compare historical baselines and TabPFN v3.5 on the same test cases. Expand any pair to open the corresponding method. | 在相同测试题上对照历史基线和 TabPFN v3.5。展开各行查看对应方法。 |
| [Task matrix](index.html#matrix) | Select a method for its per-seed scores and times. Darker cells indicate a better result within one column. | 选择方法核对每个种子的得分和耗时。颜色仅在同一列内比较。 |
| [Search replay](index.html#search) | Step through decoder averages. Each tick marks unconstrained Viterbi. | 逐步比较解码方法的汇总结果。竖线标出无约束 Viterbi。 |
| [Symbolic corrections](index.html#corrections) | Compare tag repairs with newly introduced errors, or inspect generation before and after guidance. | 查看标注修正和新增错误，或比较生成引导前后的变化。 |
| [Posterior](index.html#posterior) | Select a metric and switch between matched marginal samples, joint samples and Metropolis–Hastings refinements. | 按指标比较边缘抽样、联合抽样和不同步数的后验细化。 |
| [Spreadsheets](index.html#workbook) | Compare exact source matches with recalculation on the same edits. Both use a fixed target range and edit partition. | 在相同目标区和编辑划分上，对比静态原文匹配与重算结果。 |
| [Context & cost](index.html#context) | Distinguish the requested budget from observed rows. One budget supports comparisons across seeds only. | 区分请求预算和实际行数。仅有一档预算时只能比较种子，无法推断规模趋势。 |

## Reading the results · 结果口径

The five opening comparisons cover beam search, neural A*-inspired lookahead, integer programming, amortized inference and workbook editing. The first three reuse the UD English EWT test set. The posterior comparison averages SWD over four equally weighted splits without MH refinement. The workbook comparison scores exact edits after recalculation without the tool agent. Supervision and other system components differ, so score differences cannot establish a causal effect of TabPFN alone.

首页五项对照涵盖束搜索、借鉴神经 A* 的前瞻搜索、整数规划、摊销推断和工作簿编辑。前三行复用 UD English EWT 测试集。后验对照采用不含 MH 细化的四组等权平均 SWD，工作簿对照采用无工具代理的重算编辑题全对率。监督量与其他组件存在差异，分差无法单独归因于 TabPFN。

Means weight recorded seeds equally. Seeds reuse the same test cases. Records can repeat a run for several splits or scoring rules. In particular, inference timings and acceptance rates cover the full batch, and static and execution workbook scores share prediction costs. Never add these repeated measurements. A warm time covers a complete repeated batch. Preparation and fitting boundaries vary by task. These are independent KFM evaluations, including an unofficial adaptation of SpreadsheetBench Verified.

各方法按所记录的种子等权平均。种子复用相同测试集。后验任务的计时和接受率覆盖全部分组，工作簿的静态和执行评分复用同一预测成本，重复记录不能相加。预热后耗时对应整批重复运行。离线准备与拟合的计时边界随任务而异。所有结果均来自 KFM 独立评测，工作簿任务为 SpreadsheetBench Verified 的非官方改编。

The PFN configuration identifies a comparison group. The generation baselines run Qwen3 alone. The two hybrid strategies add PFN guidance or reranking. Workbook contexts use stratified random sampling. Hybrid workbook totals include the archived Qwen3 proposal times.

PFN 配置用于标识对比组。生成基线仅运行 Qwen3，两种混合方法加入 PFN 引导或重排。工作簿支持集按层随机抽取，混合方法的总耗时包含归档的 Qwen3 提案生成时间。

Playback advances through recorded method aggregates. The published interface uses no individual predictions, search traces, source sentences or workbook cells.

回放按方法依次展示实测汇总。页面不使用逐条预测、搜索轨迹、原文或工作簿单元格。

**Built with PriorLabs-TabPFN.** TabPFN v3.5 results are restricted to noncommercial research. TabPFN v3.5 结果仅供非商业研究使用。 See [data and model notes](https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/docs/beyond-audit.md), [UD English EWT](../../licenses/UD-English-EWT-NOTICE.md), [E2E NLG](https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/docs/beyond-audit.md), [KAKA22/SpreadsheetBench](../../licenses/SpreadsheetBench-NOTICE.md) and [CC BY-SA 4.0](../../licenses/CC-BY-SA-4.0.txt).

## Browser check · 浏览器检查

With Playwright and Chromium already available, run the following from the repository root. 在已配置 Playwright 和 Chromium 的环境中，从仓库根目录执行以下命令。使用本机 Chrome 时可设置 `KFM_BROWSER=chrome`。

```sh
node scripts/check_beyond_demo.cjs
```

The check loads the local files, switches language, exercises controls and checks five screen widths for overflow. It flags HTTP requests, load failures and JavaScript errors.

检查脚本会加载本地文件、切换语言、操作控件并在五种宽度下检查页面溢出。网络请求、资源加载失败和脚本异常均会报错。
