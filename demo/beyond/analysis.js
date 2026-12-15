/* Aggregate-only diagnostics. Every mark is derived from the selected rows. */
(() => {
  "use strict";
  const {L,esc,number,fixed,time,name,format,avg,mean,method,groups,select,facets,groupLabel,panel,controls,note,
    stats,empty,records,renderers,playback,unique,values,metric,direction,sense,targets,clockNote,qwenOnly} = window.Beyond;
  const infer=records.filter(r=>r.track==="inference"), books=records.filter(r=>r.track==="workbook");
  function bars(items,lim,cls="") {
    const limit=lim || Math.max(...items.map(([,n])=>Math.abs(n)),0);
    return `<div class="bars ${cls}">${items.map(([t,v,text])=>`<div><span>${t}</span>
      <div class="track"><i style="width:${limit ? Math.min(100,100*Math.abs(v)/limit) : 0}%"></i></div><b>${text}</b></div>`).join("")}</div>`;
  }
  function comparisonRows(rows,keys) {
    return `<div class="report-row column-head"><span>${L("Method","方法")}</span>${keys.map(k=>`<span>${metric(k)+direction(k)}</span>`).join("")}</div>`+
      groups(rows,method).map(([m,runs])=>`<div class="report-row"><strong>${esc(name(m))}</strong>${keys.map(k=>
        `<span><small>${metric(k)}</small>${format(k,avg(runs,k))}</span>`).join("")}</div>`).join("");
  }
  function posterior(state) {
    if (!infer.length) return empty();
    const {controls:choices,rows}=facets(state,infer,["model","mode","size","seed","metric"]);
    const order=["marginal","joint","joint-mh-4","joint-mh-16"];
    const variants=groups(rows,method).sort(([a],[b])=>order.indexOf(a)-order.indexOf(b));
    const key=state.metric;
    const splits=["id","hard","ood","mismatch"].filter(k=>rows.some(r=>r.split===k));
    const read=(runs,s)=>avg(runs.filter(r=>r.split===s),key);
    const all=variants.flatMap(([,runs])=>splits.map(s=>read(runs,s))).filter(Number.isFinite);
    const min=Math.min(...all,targets[key]??Infinity), max=Math.max(...all,targets[key]??-Infinity);
    const scale=v=>max===min ? 50 : 100*(v-min)/(max-min);
    function profile(frame,i,jump) {
      state.variant=variants[i][0];
      const [m,runs]=variants[i];
      // The four split rows repeat the full-panel clock and MH acceptance.
      const clocks=runs.filter(r=>r.split===splits[0]);
      const reference=variants.find(([id])=>id==="joint");
      const dots=splits.map(s=>{
        const value=read(runs,s), base=reference ? read(reference[1],s) : null;
        return `<div class="distribution"><span>${name(s)}</span>
          <div class="axis">
            ${base!=null?`<i class="hollow" style="left:${scale(base)}%"></i>`:""}
            ${value!=null?`<i style="left:${scale(value)}%"></i>`:""}
            ${sense(key)==="target"?`<em style="left:${scale(targets[key])}%"></em>`:""}
          </div><b>${format(key,value)}</b></div>`;
      }).join("");
      const accept=avg(clocks,"acceptance_rate");
      frame.innerHTML=`<div class="variant-steps">${variants.map(([v],j)=>`<button data-jump="${j}" aria-pressed="${i===j}">${esc(name(v))}</button>`).join("")}</div>
        <div class="posterior-profile"><div><h3>${metric(key)+direction(key)}</h3>
          <p class="muted">● ${esc(name(m))}　○ ${L("Joint reference","联合分布基线")}</p>${dots}
          <div class="range">${format(key,min)} → ${format(key,max)}</div></div>
          <aside><h3>${esc(name(m))}</h3>
          <dl><dt>${L("Warm batch","预热后批量")}</dt><dd>${time(avg(clocks,"online_s"))}</dd>
          ${Number.isFinite(avg(clocks,"steps"))?`<dt>${L("MH steps","MH 步数")}</dt><dd>${number(avg(clocks,"steps"))}</dd>`:""}
          ${accept!=null?`<dt>${L("Acceptance","接受率")}</dt><dd>${fixed(accept*100,2)}%</dd>`:""}</dl>
          <p class="muted">${m==="marginal"?L("Coordinates are shuffled independently, preserving the marginal samples.","各坐标独立重排，保持边缘样本不变。"):
          m==="joint"?L("Joint draws retain dependence across coordinates.","联合抽样保留坐标间的依赖。"):
          L("Metropolis–Hastings refines joint draws at the indicated budget.","使用指定步数的 Metropolis–Hastings 对联合样本进行细化。")}</p></aside></div>`;
      frame.querySelectorAll("[data-jump]").forEach(b=>{b.onclick=()=>{
        jump(+b.dataset.jump);
        frame.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
      };});
    }
    queueMicrotask(()=>playback(variants.length,profile,Math.max(0,variants.findIndex(([v])=>v===state.variant))));
    const split=select(state,"split",L("Detailed split","详细分组"),splits,"id");
    const subset=rows.filter(r=>r.split===state.split);
    return panel(L("Distribution shifts","分布变化"),
      L("Step through measured variants. Every dot is a split average. The scale is shared across variants.","逐步查看各方法的实测值。每个点为分组均值，各方法共用同一尺度。"),
      controls(choices)+`<div id="posterior-detail"><div id="playback"></div></div>`+
      note(groupLabel(rows)+" · "+L("Timing and acceptance apply to the complete batch. Each step compares aggregate scores.","计时与接受率覆盖完整批次。每一步均比较汇总分数。")))+
      panel(L("Accuracy and calibration","准确度与校准"),
        L("Lower distance and error are better. Coverage should be close to 90%.","距离和误差越小越好。区间覆盖率应接近 90%。"),
        controls(split)+comparisonRows(subset,["swd","energy_regret","mean_rmse","central90_coverage","marginal_crps"])+
        note(L("Marginal and joint variants use the same coordinate samples. Similar marginal scores can conceal different dependence.","边缘方法和联合方法使用相同的坐标样本。接近的边缘分数可能掩盖不同的联合依赖关系。")));
  }

  function workbook(state) {
    if (!books.length) return empty();
    const {controls:choices,rows}=facets(state,books,["model","mode","size","seed"]);
    const arms=unique(rows.map(method));
    const chosen=select(state,"arm",L("Editing method","编辑方法"),arms,"qwen3-pfn-tools");
    const runs=rows.filter(r=>method(r)===state.arm);
    const staticRows=runs.filter(r=>r.split==="static"), executed=runs.filter(r=>r.split==="execution");
    const base=staticRows.length?staticRows:executed;
    const hybrid=state.arm!=="pfn";
    const archived=mean(base.map(r=>r.generation_s?.online_seconds));
    const workload=hybrid ? L("The warm batch includes archived Qwen3 proposal time","预热后批量耗时含归档的 Qwen3 提案生成时间")+
      (archived==null?"":" · "+time(archived))+L(". ","。") : "";
    const keys=["edit_exact","macro_changed","changed_accuracy","preserved_accuracy","edit_f1"];
    const pairs=[staticRows,executed].filter(g=>g.length).map(g=>{
      const isStatic=g===staticRows;
      return `<div class="pair"><h3>${isStatic?L("Static · source text","静态 · 公式原文"):L("Execution · recalculated","执行 · 重算结果")}</h3>
        <p>${isStatic ? L("Match typed literals and exact formula strings.","比较带类型的值及公式原文。"):L("Compare the values returned by the calculation engine.","比较表格计算引擎返回的值。")}</p>
        ${bars(keys.map(k=>[metric(k),avg(g,k),format(k,avg(g,k))]),1,isStatic?"blue":"")}
        ${!isStatic?`<dl><dt>${metric("formula_exact")}</dt><dd>${format("formula_exact",avg(g,"formula_exact"))}</dd>
          <dt>${L("Tasks with reference formulas","含参考公式的任务")}</dt><dd>${number(avg(g,"formula_tasks"))}</dd>
          <dt>${L("Reference cells unresolved","参考未解析格")}</dt><dd>${number(avg(g,"gold_unresolved"))}</dd>
          <dt>${L("Output cells unresolved","输出未解析格")}</dt><dd>${number(avg(g,"prediction_unresolved"))}</dd></dl>`:""}</div>`;
    }).join("");
    const decisions=base.every(r=>r.candidate_counts?.length===6);
    const labels=[L("Copy","保留"),L("Clear","清空"),L("Fill","填充"),L("Rules","规则"),"Qwen3",L("Tool agent","工具代理")];
    const split=select(state,"scoreSplit",L("Scoring","评分"),values(rows,"split"),"execution");
    return panel(L("One patch, two scoring rules","同一份编辑，两种评分方式"),
      L("Independent KFM adaptation of SpreadsheetBench Verified V1. Only the supplied answer ranges are scored. These results are unofficial.","KFM 独立改编的 SpreadsheetBench Verified V1 评估，仅计指定答案区域。这里展示的是非官方结果。"),
      controls(choices+chosen)+stats([[L("Tasks","任务"),number(avg(base,"n_scored"))],[L("Require edits","需编辑任务"),number(avg(base,"edit_tasks"))],
      [L("Required cell edits","需修改格"),number(avg(base,"changed"))],[L("Warm batch","预热后批量"),time(avg(base,"online_s"))]])+
      `<div class="pairs">${pairs}</div>`+note(groupLabel(base)+" · "+workload+L("An exact task needs every target cell to match. Both scores use the same static edit partition. Unresolved cells fail the execution check. Scoring time is excluded.","整题正确要求所有目标单元格匹配。两种评分均以静态差异划分需修改格与需保留格。无法解析的单元格在执行评分中判错。计时不含评分。")))+
      (decisions ? panel(L("Which edits were selected?","选择了哪些编辑？"),
        L("Cell decisions for the selected method. Each bar shows how often a candidate supplied the chosen cell value.","所选方法的逐格决策。每条显示从相应候选方案中选取单元格值的次数。"),
        bars(labels.map((label,i)=>{
          const n=mean(base.map(r=>r.candidate_counts[i]));
          return [label,n,number(n)];
        }),avg(base,"decisions"))+note(L("Shares use all decisions as the denominator, including retained cells.","占比以所有决策为分母，包括保留原值的单元格。"))) : "")+
      panel(L("Compare editing methods","对比编辑方法"),
        L("Pooled cell accuracy weights large ranges more heavily than a per-task mean.","逐格汇总时，大区域比逐题平均时占更大权重。"),
        controls(split)+comparisonRows(rows.filter(r=>r.split===state.scoreSplit),keys)+
        note(L("Static and execution measurements refer to the same prediction. Times should not be added.","静态与执行评分基于同一预测，耗时不可相加。")));
  }

  function context(state) {
    const {controls:choices,rows}=facets(state,records,["track","model","method","mode","split","metric"],{track:"tagging",split:"id"});
    const points=groups(rows,r=>r.size).sort(([a],[b])=>a-b);
    const richer=points.length>1;
    const units={
      tagging:L("Labeled training tokens","训练集标注词元"),generation:L("Generation support","生成支持样本"),
      inference:L("Simulated support","模拟支持样本"),workbook:L("Stratified synthetic rows per head","每个分类头分层抽取的合成样本")
    };
    const clocks={offline_s:L("Preparation","离线准备"),cold_s:L("Cold batch","首次批量"),online_s:L("Warm batch","预热后批量")};
    const showTime=select(state,"series",L("Compare times","比较耗时"),Object.entries(clocks),"online_s");
    const timingItems=richer ? points.map(([size,g])=>[number(size),avg(g,state.series),time(avg(g,state.series))]) :
      rows.map(r=>[L("Seed ","种子 ")+r.seed,r[state.series],time(r[state.series])]);
    const header=[L("Budget","预算"),L("Seed","种子"),metric(state.metric),...Object.values(clocks)];
    const body=rows.slice().sort((a,b)=>a.size-b.size||a.seed-b.seed).map(r=>{
      const arr=[number(r.size),esc(r.seed),format(state.metric,r.metrics[state.metric]),...Object.keys(clocks).map(k=>time(r[k]))];
      return `<div class="report-row">${arr.map((v,i)=>`<span><small>${header[i]}</small>${v}</span>`).join("")}</div>`;
    }).join("");
    const baseline=state.track==="generation" && qwenOnly(state.method);
    const coverage=baseline ? L("This Qwen3 baseline uses no PFN support. The budget identifies the comparison group. Bars compare seeds.","此基线仅使用 Qwen3，不使用 PFN 支持集。预算用于标识对比组，条形图比较不同种子。") : richer?L("Each bar is the mean over the seeds available at that budget.","各条代表该预算下可用种子的均值。"):
      L("Only one support budget was measured here. Bars compare seeds at that budget. A scaling trend requires additional budgets.","这里只记录了一个支持集预算。条形图比较该预算下不同种子，现有数据无法判断规模趋势。");
    const actual=unique(rows.flatMap(r=>r.heads ? Object.values(r.heads).map(h=>h.context_rows):[r.context_rows]).filter(Number.isFinite));
    return panel(L("Measured support","已测支持集"),coverage,controls(choices)+
      stats([[L("PFN budget","PFN 预算"),points.map(([s])=>number(s)).join(" · ")],[L("PFN rows used","实际使用行数"),actual.map(number).join(" · ") || "—"],
        [L("Seeds","种子数"),values(rows,"seed").length],[L("Budgets","预算档数"),points.length]])+
      controls(showTime)+bars(timingItems,0,"blue")+note(units[state.track]+" · "+L("Bar length is relative to the longest displayed time.","条长以当前最大耗时为基准。")))+
      panel(L("Cost by run","逐次运行成本"),clockNote(state.track),
        `<div class="report-row column-head">${header.map(h=>`<span>${h}</span>`).join("")}</div>${body}`+
        note(L("Phases have task-specific definitions. A cold batch and its warm repeat are separate measurements.","各任务的阶段定义不同。首次批量与预热后重复运行分别计时。")));
  }

  Object.assign(renderers,{posterior,workbook,context});
})();
