/* Each pair comes from the published historical comparison table. */
(() => {
  "use strict";
  const {L,esc,avg,format,metric,direction,empty,note,records,renderers}=window.Beyond;
  const rows=window.KFM_BEYOND?.comparisons || [];
  const keys={acc:"feasible_token_accuracy",swd:"swd",edit:"edit_exact"};
  function fields() {
    return {
      search:["搜索学习","神经 CRF + 束搜索","TabPFN + 束搜索","search","beam",
        L("Both systems use beam search. A neural CRF provides the historical scores. TabPFN scores candidate tags using a 256-token context, alongside statistics from the training corpus. The separate learned prefix ranker is excluded.",
          "两套系统都用束搜索。历史方案由神经 CRF 打分。TabPFN 方案使用 256 个词的上下文和训练语料的统计信息，为候选词性打分。本行不含单独训练的前缀排序器。")],
      astar:["神经 A* 与前瞻搜索","神经 CRF + 前瞻束搜索","TabPFN + 前瞻束搜索","search","lookahead",
        L("Both systems use lookahead beam search. A remaining-score estimate helps choose prefixes, but the beam can discard the optimal path. This approximation draws on neural A* ideas and carries no exact-search guarantee.",
          "两套方案都用前瞻束搜索，估计剩余得分来筛选前缀。有限束宽可能丢弃最优路径。这一做法借鉴神经 A* 的思路，不保证精确最优。")],
      ilp:["自然语言处理与整数规划","计数模型 + HiGHS","TabPFN + HiGHS","search","ilp",
        L("HiGHS solves the integer program in both systems. The historical pipeline uses count-based scores. TabPFN supplies learned tag scores to the same type of symbolic solver. The hybrid system includes a neural model.",
          "两套方案都由 HiGHS 求解整数规划。历史方案以计数模型提供分数，整个过程不依赖神经模型。混合方案改用 TabPFN 提供词性分数，保留符号求解器。")],
      posterior:["摊销后验推断","归一化流","TabPFN + 联合残差","posterior","joint",
        L("Compare a normalizing flow with TabPFN regression and jointly sampled calibration residuals. This pair uses no Metropolis–Hastings refinement. Sliced Wasserstein distance to the reference posterior weights all four splits equally. Lower is better.",
          "归一化流与 TabPFN 回归加联合残差抽样对照。本行不含 Metropolis–Hastings 细化。到参考后验的切片 Wasserstein 距离按四个分组等权平均，越低越好。")],
      sheet:["工作簿编辑","Qwen3 单步提案","Qwen3 + TabPFN 排序","workbook","qwen3-pfn",
        L("Compare the one-step Qwen3 proposal with TabPFN ranking candidate edits, including the Qwen3 proposal. No tool agent is used. After recalculation, all target cells must match for an edit task to count. The denominator is 397 tasks requiring edits.",
          "历史方案使用 Qwen3 单步提案，混合方案由 TabPFN 给包含 Qwen3 提案的候选编辑排序。本行不使用工具代理。在 397 道需编辑任务中，重算后所有目标单元格都匹配才计整题正确。")]
    };
  }
  function generation() {
    const rows=records.filter(r=>r.track==="generation" && r.split==="test" &&
      r.model==="tabpfn-v35" && r.size===256 && r.mode==="random");
    const scores=["lookahead","lazy_lookahead"].map(m=>avg(rows.filter(r=>r.method===m),"feasible_rouge_l"));
    if (!scores.every(Number.isFinite)) return "";
    return `<p>${L("Separate E2E generation experiment · feasible ROUGE-L","另看同轮 E2E 生成实验 · 可行 ROUGE-L")}　
      Qwen3 ${format("feasible_rouge_l",scores[0])} → Qwen3 + TabPFN ${format("feasible_rouge_l",scores[1])}　
      <a href="#corrections" data-focus="generation">${L("Inspect guidance","查看生成引导")} →</a></p>`;
  }
  function pair(r,i,meta) {
    const [field,base,challenger,view,focus,description]=meta;
    const k=keys[r.metric], distance=k==="swd";
    const delta=r.b-r.a;
    const benefit=distance?-delta:delta;
    const diff=(delta>0?"+":"")+(distance ? delta.toFixed(5) : (delta*100).toFixed(3)+L(" pp"," 个百分点"));
    const outcome=benefit>0?L("Higher quality","表现提升"):benefit<0?L("Lower quality","表现下降"):L("Tied","持平");
    const track=distance ? L("Nonlinear ring","非线性环") : r.metric==="edit" ? L("Workbook editing","SpreadsheetBench") : "UD EWT";
    const line=(model,v,cls)=>`<span class="pair-score ${cls}">
      <span>${esc(model)}</span><b>${format(k,v)}</b>
      <span class="track" aria-hidden="true"><i style="width:${Math.max(r.a,r.b)>0?100*v/Math.max(r.a,r.b):0}%"></i></span>
    </span>`;
    const scope=r.metric==="acc"?L("UD English EWT · 2,077 sentences. A rule violation forfeits credit for every token in that sentence.","UD English EWT 共 2,077 句。违反任一规则时，整句的词均不得分。"):"";
    return `<details data-comparison="${r.id}">
      <summary class="compare-grid">
        <span class="field"><small>0${i+1}　${esc(L(track,r.field))}</small><strong>${esc(L(r.field,field))}${r.id==="astar"?L(" · lookahead",""):""}</strong>
          <span>${distance?"SWD":r.metric==="edit"?L("Exact on edits · execution","重算编辑题全对率"):metric(k)}${direction(k)}</span></span>
        ${line(L(r.base,base),r.a,"historical")}${line(L(r.challenger,challenger),r.b,"with-pfn")}
        <span class="difference ${benefit>0?"gain":benefit<0?"loss":""}"><b>${diff}</b><span>${outcome}</span></span>
        <span aria-hidden="true" class="expand">+</span>
      </summary>
      <div class="explanation"><p>${description} ${scope}</p>
        ${r.id==="astar"?generation():""}
        <a href="#${view}" data-focus="${focus}">${L("Explore the TabPFN runs","探索 TabPFN 实测记录")} →</a>
      </div></details>`;
  }
  renderers.compare=()=>{
    if(!rows.length) return empty();
    const meta=fields();
    const data=rows.filter(r=>Object.hasOwn(meta,r.id));
    return `<section class="panel comparisons">
      <div class="compare-grid compare-head">
        <span>${L("Research area · metric","研究方向 · 指标")}</span>
        <span>${L("Historical baseline","历史基线")}</span>
        <span>${L("With TabPFN v3.5","引入 TabPFN v3.5")}</span>
        <span>${L("Score change","分数变化")}</span>
      </div>${data.map((r,i)=>pair(r,i,meta[r.id])).join("")}
      ${note(L("Three-seed means. Each row scales its bars from zero to the larger score. Changes equal TabPFN minus baseline, in percentage points or SWD units. The first three comparisons share a test set. Training supervision and other components differ, so these gaps cannot isolate TabPFN’s effect.",
        "各项取三个种子的均值。每行条形从零到该行较大值，差值为 TabPFN 方案减去历史基线，单位是百分点或 SWD 原值。前三行共用同一测试集。监督量和其他组件也有差异，无法将分差单独归因于 TabPFN。"))}
      </section>`;
  };
})();
