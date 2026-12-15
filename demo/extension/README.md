# KFM 扩展实验交互图

在仓库中直接打开 [index.html](index.html)。七个页面都读取本地聚合结果，无需启动服务器、加载模型或联网。复制页面地址可以保留方法、指标、计时、种子及条件。跨设备分享时只复制从 `#` 开始的部分，接到对方的本地页面路径后。

**Built with PriorLabs-TabPFN.** 仅供非商业研究。各来源独立报告，均不计入共同主榜。[许可、来源署名及训练暴露](https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/docs/extension-audit.md) 按来源家族列出证据。家族命中无法证明本次权重见过具体测试行。

## 读图

空心圆表示参照，实心圆表示当前测量，差值列用实心圆分数减去空心圆分数。纵向比较同页各方法，横向圆点轴按当前分数范围缩放。向上箭头表示越高越好，向下箭头表示越低越好。区间覆盖率看与 90% 目标的距离，宽度单独展示。百分比相减的单位为百分点（pp）。差值使用舍入前的数值，青色数字表示指标朝目标方向变化。数值差异本身不能证明统计显著。

蓝色条从零起，表示实心圆对应的耗时。点击方法行，查看三种子两侧的分数、耗时和分母。顶部可切换单个种子或三个种子的算术平均。各任务共用固定测试分区，支持集、训练或呈现次序可因种子而变。模型性能、受限工具覆盖和硬件成本需分别解释。

| 页面 | 可复查的对照 |
|---|---|
| [Feedback](index.html#feedback) | 在 [KuaiRec、KuaiRand-27K 随机曝光、Open Bandit](https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/docs/extension-feedback.md) 比较 256 与 2,048 行。每个预算按原协议重新抽样，按同一种子配对。多个目标可能共享测试交互。底表按当前指标列出兼容任务，点击任务即可切换。|
| [Reference](index.html#reference) | [LargeST 与 Jev](https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/docs/extension-reference.md) 分开解释。查看 BANKING77、CLINC 意图上的十进制概率分解，以及 ESCI 的逐查询等权准确率。|
| [Uplift](index.html#uplift) | 在 [Criteo](https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/docs/extension-uplift.md) 发布的抽样总体上分开看访问和转化。两臂各 2,048 行，IPW 使用训练总体处理频率。Qini 与 AUUC 越大越好，ATE 由测试总体决定。图中 1 基点（bp）对应 CSV 原值 0.0001。|
| [Generation](index.html#lexical) | 在 [E2E](https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/docs/extension-lexical.md) 餐厅描述上，区分词法覆盖、是否正常终止、可行 ROUGE-L 及原始 ROUGE-L。下表专门统计一步前瞻相对受约束束搜索改变了多少条结果，以及可行性的得失。|
| [Workbooks](index.html#sheet) | 对相同 [SpreadsheetBench](https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/docs/extension-sheet.md) 补丁比较静态和重算。未解析的格子按失败计，保留全部分母。另列公式任务、无法解析的参考和工具回退。|
| [Airports](index.html#airports) | 对 [OurAirports](https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/docs/extension-airports.md) 的同一组表和问题，切换三种表头、两级外键的三种缺失条件。主指标用原始答案，可见表指标只检查残缺表仍能提供的信息。|
| [Robust TTT](index.html#robust) | [耦合环](https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/docs/extension-robust.md) 在同一步数内对照观测似然。点击预算行，分别查看真值恢复、区间覆盖和宽度、与名义后验的距离及在线成本。|

## 文件和验收

**Download CSV** 下载当前研究的完整逐种子结果，包含未选中的方法和条件。原始比例为 0 至 1，计时字段单位为秒。CSV 和 [results.js](results.js) 均由七份 [JSON 报告](https://github.com/HKUST-KnowComp/KFM-Benchmark/tree/main/reports/extension/) 的数值白名单生成。页末可核对每份报告的 SHA-256，还可查看[静态图和作图用数值](https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/reports/extension/figures/)。汇总一致性检查不执行原始预测重放，完整独立复算见各研究说明。

- 反馈和增量效果的完整流程为 `fit_seconds + stream_seconds`，参考表格为 `fit_seconds + predict_seconds`。首次与常驻重放同一批，行数可变。外部预训练耗时未知时留空。
- 工作簿两种评分口径共用预测和计时，评分耗时包括提交补丁重算与双评分。OurAirports 在全表头和各表头行中重复列出同一条件的全量时间。两项的 CSV 行数都多于实际运行数。
- 鲁棒 TTT 以 384 题整批的时间除以 384 得到摊销耗时。训练、加载和优化器初始化按种子共用，分组重复同一批时间，检查点为截至该步的累计测量。不能跨组或跨步累加。

在仓库根目录，Python 3.11 及以上版本只需标准库。首条命令只检查。确认新的七份报告各自通过完整验收后，第二条命令重新生成数据和 CSV。浏览器测试另需本地的 Node.js、Playwright 和 Chromium，使用已安装的 Chrome 时可设置 `KFM_BROWSER=chrome`。

```bash
python demo/extension/build.py --check
python demo/extension/build.py
node scripts/check_extension_demo.cjs
```

验收覆盖数据完整性、种子与方法配对、指标方向、计时换算、CSV 一致性、四种屏宽、离线深链接和网络请求。原始记录、逐行预测、提示、模型输出和权重不进入图表。
