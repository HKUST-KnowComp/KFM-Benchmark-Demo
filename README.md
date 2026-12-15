# KFM Unified Knowledge Lab

Interactive demo of unified knowledge representation across graphs, tables, relational databases, Markdown, JSON, PDF, and image text.

**[Open the live demo](https://hkust-knowcomp.github.io/KFM-Benchmark-Demo/)** · **[Watch the 2-minute walkthrough](https://hkust-knowcomp.github.io/KFM-Benchmark-Demo/#walkthrough)**

- [Explore nine interactive research views](https://hkust-knowcomp.github.io/KFM-Benchmark-Demo/#research) or [open the eleven figure sets](https://hkust-knowcomp.github.io/KFM-Benchmark-Demo/#figures).
- Watch a 2:12 narrated walkthrough with Chinese captions, nine chapters, a transcript and MP4 download.
- Change order constraints and supplier notices to recompute a procurement decision.
- Inspect typed knowledge units, links, and native evidence.
- Explore PDF/OCR regions and controlled composition results.
- Compare measured shared-encoder retrieval and frozen BIRD schema retrieval results.

The video combines actual browser interactions with workflow diagrams and previously verified benchmark summaries. Narration is synthesized in Chinese.

The procurement scenario is authored demonstration data. Benchmark panels report aggregate measurements and their limitations. The trained encoder shows negative transfer on BIRD schema retrieval; this is not official text-to-SQL execution accuracy. The browser procurement task uses declared rules and mappings.

The benchmark explorers use recorded measurements and selected illustrative replays from KFM-Benchmark revision `8f07555`. The table-to-query examples were selected after scoring to show how errors propagate. The workbook study compares static edits and does not execute formulas. The site includes no raw workbooks, original sentence text, model weights, private research documents or full test sets.

## Local preview

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000/`. Python is needed only to serve static files; all demo interactions run in the browser. To test video chapter seeking locally, use a static server with HTTP Range support (the standard Python server does not support byte ranges). The deployed GitHub Pages site supports seeking.

The `.nojekyll` file enables direct static serving through GitHub Pages. Publishing source: `main`, repository root.

## License

Original website code and documentation are distributed under the [MIT License](LICENSE).

The explorers retain the [KFM software license](licenses/KFM-MIT.txt). Built with PriorLabs-TabPFN. TabPFN v3.5 results and aggregates containing them are for noncommercial research only. For tabular data credits, open **Report provenance & data credits** below the [leaderboard](https://hkust-knowcomp.github.io/KFM-Benchmark-Demo/demo/real/index.html#leaderboard).

- Masked [UD English EWT](licenses/UD-English-EWT-NOTICE.md) annotation replays and masked [SpreadsheetBench](licenses/SpreadsheetBench-NOTICE.md) examples are KFM adaptations under [CC BY-SA 4.0](licenses/CC-BY-SA-4.0.txt).
- [OurAirports](licenses/OurAirports-NOTICE.md) examples use public-domain data for research only. Do not use for navigation. The [nonlinear inference](licenses/KFM-Nonlinear-NOTICE.md) workload uses CC0.
- Feedback source notices cover [Open Bandit](licenses/OpenBandit-NOTICE.md), [KuaiRec](licenses/KuaiRec-NOTICE.md) and [KuaiRand-27K](licenses/KuaiRand-27K-NOTICE.md). Each dataset retains its own terms.
