/* Each frame is one measured decoder, never a reconstructed token or predicted path. */
(() => {
  "use strict";
  const {L,esc,number,fixed,time,name,format,avg,mean,method,groups,select,facets,groupLabel,panel,controls,note,
    stats,empty,records,renderers,playback,unique,metric,methodLabel} = window.Beyond;
  const tagging = records.filter(r=>r.track==="tagging");
  const generation = records.filter(r=>r.track==="generation");

  function explain(id) {
    return {
      unconstrained:L("Viterbi maximizes the chain score without tag masks or global rules.","Viterbi 最大化序列分数，不限制单词标签，也不施加全局规则。"),
      viterbi:L("Local masks remove inadmissible tags before dynamic programming. Global rules are unchecked.","动态规划之前先排除局部不允许的标签，不检查全局规则。"),
      beam:L("The decoder keeps a bounded set of high-scoring prefixes while applying constraints.","搜索保留有限数量的高分前缀，并在扩展过程中施加约束。"),
      lookahead:L("The beam score adds an estimate of the best remaining score under pending constraints.","束搜索的排序分数加入对未满足约束下剩余最优分数的估计。"),
      ilp:L("An integer program coordinates global constraints, then the decoder restores intermediate tags.","整数规划处理全局约束，再由解码器恢复中间标签。"),
      learned:L("A learned guide changes which candidate prefixes survive the beam search.","学习得到的引导模型决定束搜索保留哪些候选前缀。")
    }[id] || name(id);
  }
  renderers.search=state=>{
    if (!tagging.length) return empty();
    const {controls:choices,rows}=facets(state,tagging,["model","mode","size","seed"]);
    const order=["unconstrained","viterbi","beam","lookahead","ilp","learned"];
    const variants=groups(rows,method).sort(([a],[b])=>order.indexOf(a)-order.indexOf(b));
    const baseline=variants.find(([id])=>id==="unconstrained")?.[1] || [];
    const metrics=["token_accuracy","feasible_token_accuracy","feasible_rate","exact_match"];
    const header=[L("Decoder","解码器"),...["token_accuracy","feasible_rate","exact_match"].map(metric),L("Warm decode","预热后解码"),L("Warm batch","预热后整批")];
    const table=variants.map(([m,runs])=>`<div class="report-row" data-policy="${esc(m)}"><strong>${esc(name(m))}</strong>${["token_accuracy","feasible_rate","exact_match","warm_decode_s","online_s"].map((k,i)=>
      `<span><small>${header[i+1]}</small>${format(k,avg(runs,k))}</span>`).join("")}</div>`).join("");
    queueMicrotask(()=>playback(variants.length,(frame,index,jump)=>{
      const [m,runs]=variants[index];
      state.policy=m;
      const nav=variants.map(([id],j)=>`<button data-jump="${j}" aria-pressed="${j===index}">${esc(name(id))}</button>`).join("");
      const pair=metrics.map(key=>{
        const current=avg(runs,key),base=avg(baseline,key);
        const delta=base!=null && current!=null ? (current-base)*100 : null;
        return `<div class="scoreline"><div><strong>${metric(key)}</strong>
          <b>${format(key,current)}</b></div>
          <div class="track"><i style="width:${current*100}%"></i>${base==null?"":`<em style="left:${base*100}%"></em>`}</div>
          <small>${delta==null?"—":(delta>0?"+":"")+fixed(delta,3)+L(" pp vs. unconstrained"," 个百分点（对比无约束）")}</small></div>`;
      }).join("");
      const decode=avg(runs,"warm_decode_s"), total=avg(runs,"online_s");
      frame.innerHTML=`<div class="policies">${nav}</div>
        <div class="decoder"><div class="decoding">
          <h3>${esc(name(m))}</h3><p class="muted">${explain(m)}</p>
          <div class="score-pairs">${pair}</div>
          <p class="muted">${L("Each bar spans 0–100%. The vertical tick marks the unconstrained baseline.","条形刻度范围为 0–100%，竖线标出无约束基线。")}</p></div>
          <aside><h3>${L("Warm pass","预热后运行")}</h3>
            <dl><dt>${L("Full batch","完整批次")}</dt><dd>${time(total)}</dd>
            <dt>${L("Decoding only","仅解码")}</dt><dd>${time(decode)}</dd>
            ${avg(runs,"fallbacks")!=null ? `<dt>${L("Fallbacks","回退次数")}</dt><dd>${number(avg(runs,"fallbacks"))}</dd>` : ""}
            ${Number.isFinite(runs[0].sentences) ? `<dt>${L("Test sentences","测试句数")}</dt><dd>${number(runs[0].sentences)}</dd>` : ""}</dl>
            ${decode!=null && total>0 ? `<div class="track blue"><i style="width:${100*decode/total}%"></i></div>
              <p class="muted">${L("Decode share","解码耗时占比")} · ${fixed(100*decode/total,2)}%</p>`:""}</aside></div>`;
      frame.querySelectorAll("[data-jump]").forEach(b=>{b.onclick=()=>{
        jump(+b.dataset.jump);
        frame.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
      };});
      document.querySelectorAll("[data-policy]").forEach(b=>b.classList.toggle("current",b.dataset.policy===m));
    },Math.max(0,variants.findIndex(([id])=>id===state.policy))));
    return panel(L("Decoder comparison","解码策略对照"),
      L("One method per frame. The animation compares test aggregates and contains no individual sentence predictions.","每帧一种方法，动画比较整组测试结果，不展示单句预测。"),
      controls(choices)+'<div id="playback"></div>'+
      note(L("Feasible token accuracy gives zero credit for every token in a sentence that violates a rule.","可行标注准确率中，任一规则被违反时整句所有词元均不得分。")))+
      panel(L("Quality and cost","质量与成本"),groupLabel(rows),
        `<div class="report-row column-head">${header.map(h=>`<span>${h}</span>`).join("")}</div>${table}`+
        note(L("Quality uses the first pass. Warm decode excludes the shared forward pass.","质量取首次运行。预热后解码计时不含共享前向计算。")));
  };

  function pairedTagging(state) {
    const {controls:choices,rows}=facets(state,tagging,["model","mode","size","seed"]);
    const options=unique(rows.filter(r=>r.method!=="unconstrained" && r.changes).map(method));
    if (!options.length) return empty();
    const decoder=select(state,"decoder",L("Compare to unconstrained","相对无约束方法"),options,"ilp");
    const focus=rows.filter(r=>r.method===state.decoder);
    const fields=[
      ["fixed",L("Repaired","修正")],["damaged",L("New errors","新增错误")],["still_wrong",L("Still wrong","仍错误")]
    ];
    const change=k=>mean(focus.map(r=>r.changes[k]));
    const edited=change("changed");
    const net=change("net_correct");
    const detail=fields.map(([key,title])=>`<div class="correction ${key}"><strong>${title}</strong>
      <b>${number(change(key))}</b><div class="track"><i style="width:${edited ? 100*change(key)/edited:0}%"></i></div></div>`).join("");
    return panel(L("Tag changes against unconstrained decoding","相对无约束解码的标注变化"),
      L("A correction is a wrong tag made right. A new error is a correct tag made wrong. Both decoders use the same local scores.","错误标签变正确记为修正，正确标签变错误记为新增错误。两种解码器共享局部分数。"),
      controls(choices+decoder)+stats([[L("Changed tags","变更标注"),number(edited)],[L("Net correct tags","净增正确标注"),(net>0?"+":"")+number(net)],
        [L("Sentences improved","改善句数"),number(change("improved_sentences"))],[L("Sentences worsened","变差句数"),number(change("worsened_sentences"))]])+
      `<div class="correction-grid">${detail}</div>`+note(groupLabel(rows)+" · "+L("Bars show shares of changed tags. Means can be fractional.","色条为变更标注中的占比，跨种子均值可为小数。")));
  }
  function pairedGeneration(state) {
    const {controls:choices,rows}=facets(state,generation,["model","mode","size","seed"]);
    const pairs=[["lazy_lookahead","lookahead"],["lazy_rerank","feasible_rank"]];
    const html=pairs.map(([m,base])=>{
      const runs=rows.filter(r=>r.method===m), before=rows.filter(r=>r.method===base);
      if(!runs.length || !before.length) return "";
      const extract=k=>avg(runs,k);
      const details=[
        ["guide_sentences",L("Inputs guided","引导输入数")],
        ["guide_states",L("States scored","打分状态数")],
        ["guide_calls",L("Guide calls","引导调用")],
        ...(m==="lazy_lookahead"?[["prefix_swaps",L("Prefix swaps","前缀替换次数")]]:[])
      ].filter(([key])=>extract(key)!=null);
      return `<div class="pair"><h3>${methodLabel("generation",base)} → ${methodLabel("generation",m)}</h3>
        <p>${metricLabel()} · ${format("feasible_rouge_l",avg(before,"feasible_rouge_l"))} → ${format("feasible_rouge_l",extract("feasible_rouge_l"))}</p>
        <dl><dt>${L("Changed texts","文本变化")}</dt><dd>${number(extract("changed_vs_rank"))}</dd>
        <dt>${L("Improved","提高")}</dt><dd>${number(extract("wins_vs_rank"))}</dd>
        <dt>${L("Worsened","下降")}</dt><dd>${number(extract("losses_vs_rank"))}</dd></dl>
        ${details.length?`<dl>${details.map(([key,title])=>`<dt>${title}</dt><dd>${number(extract(key))}</dd>`).join("")}</dl>`:""}
        <p>${L("Warm batch","预热后批量")} · ${time(avg(before,"online_s"))} → ${time(extract("online_s"))}</p></div>`;
    }).join("");
    return panel(L("Generation decisions","生成决策对比"),L("Both baselines use Qwen3 alone. The PFN prefix guide compares alternatives at steps 4 and 16. The terminal reranker acts when several distinct feasible candidates survive.","两种基线均只使用 Qwen3。PFN 前缀引导在第 4 和第 16 步比较候选。最终重排仅在剩下多个不同的可行选项时执行。"),
      controls(choices)+`<div class="pairs">${html || empty()}</div>`+note(groupLabel(rows)+" · "+L("Wins and losses compare feasible ROUGE-L. A changed text can tie its baseline.","提高与下降均按可行 ROUGE-L 判断。文本改变后，分数仍可能与基线相同。")));
  }
  const metricLabel=()=>L("Feasible ROUGE-L","可行 ROUGE-L");
  renderers.corrections=state=>{
    const tasks=[tagging.length && "tagging",generation.length && "generation"].filter(Boolean);
    if (!tasks.length) return empty();
    if (!tasks.includes(state.task)) state.task=tasks[0];
    const toggle=`<div class="switch">${tasks.map(id=>`<button data-choose="task" data-value="${id}" aria-pressed="${state.task===id}">${name(id)}</button>`).join("")}</div>`;
    if(state.task==="generation") return toggle+pairedGeneration(state);
    return toggle+pairedTagging(state);
  };
})();
