# Knowledge Foundation Model Benchmark

[Complementary Multi-Representation](demo/complementary/index.html?lang=en) · [互补考题演示](demo/complementary/index.html)

八家承运商，哪家卸货最省？切换费表、临时通知或线路图，查看最优路线。隐藏任一项，比较所有可见信息相同的情形。这个独立合成示例不含评测样本。

Choose the cheapest carrier across 512 equally weighted dispatch scenarios. With only the visible evidence from a single case and no side information, any missing source caps accuracy at 12.5%. All three together determine one answer. This is a synthetic illustration of an information bound. Run `node demo/complementary/check.cjs` to verify every combination.

[Three-minute research guide](demo/guide/index.html?lang=en) · [三分钟研究导览](demo/guide/index.html) · [Matched eight-shot comparison](demo/guide/index.html?lang=en#experiment) · [Technical overview](https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/REPORT.md)

[Training experiments](demo/prototype/index.html?lang=en) · [G1–G3 训练实验](demo/prototype/index.html) · [Protocol and results](https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/docs/prototype/README.md)

Compare nine variants trained from scratch across three seeds. On held-out rule prompts, structured features alone reached 99.08% correct in both orders. In [message routing](demo/prototype/index.html?lang=en#g3), compare retrieval and risk-aware training under a fixed review budget.

[Six design experiments](demo/design/index.html?lang=en) · [六项设计实验](demo/design/index.html) · [Methods and data](https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/docs/design/README.md)

Explore 17 comparisons across representation, model fusion, calibration, optimization, adaptation and execution feedback. In [message routing](demo/design/index.html?lang=en#g3), calibration cuts costs when human review is available and raises costs when it is disabled under the same 5-to-1 error costs.

[Same facts, four formats](demo/paired/index.html?lang=en) compares three language models on 400 retail pairs and two numeric models with labelled support. Inspect changes caused by format, option order and capacity. [Study and data credits](https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/docs/paired.md). Built with Llama. Built with PriorLabs-TabPFN. Non-commercial research only for TabPFN 3.5 results.

[Explore the 4 × 4 matrix](https://hkust-knowcomp.github.io/KFM-Benchmark-Demo/?lang=en#taxonomy) · [中文交互矩阵](https://hkust-knowcomp.github.io/KFM-Benchmark-Demo/#taxonomy) · [Evidence and scope](https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/docs/knowledge-map.md)

The 16 representative tasks each compare a task-specific reference with Qwen3-1.7B and Qwen3-4B. Select a cell, switch the detail metric or inspect one of three option orders. The [nine newly measured directions](https://hkust-knowcomp.github.io/KFM-Benchmark-Demo/?show=newer&lang=en#taxonomy) include text routing, constrained planning and policy evaluation. Read the [full results](https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/docs/matrix-results.md) and [protocol, credits and limits](https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/docs/matrix-protocol.md). The new panel uses restricted candidate sets and leaves prior native studies separate. The [machine-readable catalog](https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/catalog/knowledge-map.json) in the benchmark repository is the source for this view.

The [seven extension studies](demo/extension/index.html) include Jev reference tasks, feedback, uplift, lexical constraints, workbook recalculation, missing keys and robust inference. Classification and uplift results alone do not establish deployed policy value.

**[Open the live demo](https://hkust-knowcomp.github.io/KFM-Benchmark-Demo/)** · **[Watch Beyond Tables](https://hkust-knowcomp.github.io/KFM-Benchmark-Demo/#beyond)** · **[Explore in English](https://hkust-knowcomp.github.io/KFM-Benchmark-Demo/demo/beyond/index.html?lang=en)** · **[中文交互视图](https://hkust-knowcomp.github.io/KFM-Benchmark-Demo/demo/beyond/index.html?lang=zh)**

## Beyond Tables

Watch the [latest two-minute film](media/beyond.mp4) with six chapters, English narration and bilingual subtitles. Download the [subtitles](media/beyond.srt) or read the [transcript](media/beyond.md). The [study report](https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/docs/beyond-results.md) and four-task figure ([PNG](reports/beyond/beyond.png), [SVG](reports/beyond/beyond.svg), [PDF](reports/beyond/beyond.pdf)) accompany the film.

[Five baseline comparisons](https://hkust-knowcomp.github.io/KFM-Benchmark-Demo/demo/beyond/index.html?lang=en#compare) open the interactive study. Seven bilingual views compare sequence tagging, constrained generation, posterior inference and workbook editing. The search animation steps through aggregate results for six decoders. Workbook scores compare source edits and recalculated values for the same patches. The experiment uses one support budget and three random seeds, so it cannot establish a scaling trend. The browser only reads recorded aggregates.

Built with PriorLabs-TabPFN. TabPFN v3.5 results are for **noncommercial research only**. TabPFN v3.5 结果仅供非商业研究使用。

## Research overview and knowledge lab

- [Explore all interactive research views](https://hkust-knowcomp.github.io/KFM-Benchmark-Demo/#research) or [open the figure gallery](https://hkust-knowcomp.github.io/KFM-Benchmark-Demo/#figures).
- Watch the [earlier research overview](https://hkust-knowcomp.github.io/KFM-Benchmark-Demo/#walkthrough) ([MP4](media/kfm-research-en.mp4)) with English narration, bilingual captions, nine chapters and a [transcript with papers](media/research-transcript.md). The [original Chinese walkthrough](media/kfm-walkthrough-zh.mp4) remains available.
- Change order constraints and supplier notices to recompute a procurement decision.
- Inspect typed knowledge units, links, and native evidence.
- Explore PDF/OCR regions and controlled composition results.
- Compare measured shared-encoder retrieval and frozen BIRD schema retrieval results.

The earlier research overview uses captured browser states and charts of verified results. The films use synthesized narration. The [research film credits](media/research-transcript.md#methods-and-scope) cover masked replays and third-party results.

The procurement scenario is authored demonstration data. Benchmark panels report aggregate measurements and their limitations. The trained encoder shows negative transfer on BIRD schema retrieval. The study measures retrieval separately from text-to-SQL execution. The browser procurement task uses declared rules and mappings.

The original tabular and knowledge views use recorded measurements and selected illustrative replays from KFM-Benchmark revision `8f07555`. The table-to-query examples were selected after scoring to show how errors propagate. The earlier workbook view compares static edits only. The site includes no raw workbooks, original sentence text, model weights, private research documents or full test sets.

## Local preview

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000/`. Python serves static files. All demo interactions run in the browser. To test video chapter seeking locally, use a static server with HTTP Range support (the standard Python server does not support byte ranges). The deployed GitHub Pages site supports seeking.

The `.nojekyll` file enables direct static serving through GitHub Pages. GitHub Pages publishes the repository root on `main`.

## License

Original website code and documentation are distributed under the [MIT License](LICENSE).

The explorers retain the [KFM software license](licenses/KFM-MIT.txt). Built with PriorLabs-TabPFN. TabPFN v3.5 results and aggregates containing them are for noncommercial research only. For tabular data credits, open **Report provenance & data credits** below the [leaderboard](https://hkust-knowcomp.github.io/KFM-Benchmark-Demo/demo/real/index.html#leaderboard).

- Beyond Tables uses aggregate measurements. The [study audit](https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/docs/beyond-audit.md) covers the data sources, including E2E NLG by Novikova, Dušek and Rieser, UD English EWT and SpreadsheetBench.
- Masked [UD English EWT](licenses/UD-English-EWT-NOTICE.md) annotation replays and masked [SpreadsheetBench](licenses/SpreadsheetBench-NOTICE.md) examples are KFM adaptations under [CC BY-SA 4.0](licenses/CC-BY-SA-4.0.txt).
- [OurAirports](licenses/OurAirports-NOTICE.md) examples use public-domain data for research only. Do not use for navigation. The [nonlinear inference](licenses/KFM-Nonlinear-NOTICE.md) workload uses CC0.
- Feedback source notices cover [Open Bandit](licenses/OpenBandit-NOTICE.md), [KuaiRec](licenses/KuaiRec-NOTICE.md) and [KuaiRand-27K](licenses/KuaiRand-27K-NOTICE.md). Each dataset retains its own terms.
