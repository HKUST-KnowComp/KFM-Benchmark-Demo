/* Both the public landing page and the offline viewer use this component. */
(() => {
  "use strict";
  const root = document.getElementById("taxonomy");
  const rows = window.KFM_MAP;
  const repo = "https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/";
  const base = root.dataset.base;
  const url = new URL(location.href);
  let lang = url.searchParams.get("lang")==="en" ? 1 : 0;
  const T = (zh,en) => lang ? en : zh;
  const safe = s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const axes = [["预测","Predict"],["推断","Infer"],["优化","Optimize"],["决策","Decide"]];
  const cols = [["表格","Tables"],["文本","Text"],["知识图谱","Knowledge graphs"],["规则与约束","Rules & constraints"]];
  const icons = [
    'M3 4h18v16H3zM3 10h18M3 15h18M10 4v16',
    'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6M9 16h6',
    'M7 7l9 3M7 8l3 9M17 13l-5 5M7 6a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0M21 11a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0M13 19a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0',
    'M3 6h5m5 0h8M3 18h10m5 0h3M13 6a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0M18 18a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0'
  ];
  const icon = i=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>';
  const states = {
    all:["全部","All"],measured:["已有实测","Measured"],partial:["部分覆盖","Partial"],
    planned:["待评测","Open"],llm:["已测 LLM","LLM tested"]
  };
  const glyph = {measured:"✓",partial:"◐",planned:"○"};
  const matches=(r,f)=>f==="all" || (f==="llm" ? r.llm : r.status===f);
  let filter = "all", active = "infer-kg";
  function readState(){
    const u=new URL(location.href);
    filter=Object.hasOwn(states,u.searchParams.get("show")) ? u.searchParams.get("show") : "all";
    const list=rows.filter(r=>matches(r,filter));
    active=(list.find(r=>r.id===u.searchParams.get("cell")) || list.find(r=>r.id==="infer-kg") || list[0]).id;
  }
  function save(){
    const u=new URL(location.href);
    u.searchParams.set("cell",active);
    u.searchParams.set("lang",lang?"en":"zh");
    if(filter==="all") u.searchParams.delete("show"); else u.searchParams.set("show",filter);
    if(root.dataset.home) u.hash="taxonomy";
    try { history.replaceState(null,"",u); } catch { /* file: browsers may restrict history */ }
  }
  function link(path,label){
    return '<a href="'+path+'">'+safe(label)+' <span aria-hidden="true">↗</span></a>';
  }
  function panel(){
    const i=rows.findIndex(r=>r.id===active), r=rows[i], status=states[r.status][lang];
    const labels=[T("查看报告","Read study"),T("相关证据","Related evidence"),T("延伸阅读","Further reading")];
    if(r.status==="planned") labels[0]=T("相关基础工作","Related work");
    const view=r.view.replace("index.html#", "index.html?lang="+(lang?"en":"zh")+"#");
    const model=r.llm ? '<span class="km-badge">'+safe(r.llm)+'</span>' : "";
    return '<div class="km-overline">'+safe(axes[Math.floor(i/4)][lang])+'　/　'+safe(cols[i%4][lang])+'</div>'+
      '<h2>'+safe(r.title[lang])+'</h2><div class="km-status '+r.status+'">'+glyph[r.status]+' '+status+model+'</div>'+
      '<p>'+safe(r.evidence[lang])+'</p><div class="km-sub">'+T("下一步","Next test")+'</div><p>'+safe(r.gap[lang])+'</p>'+
      '<div class="km-metric"><span>'+ (r.status==="measured"?T("评分指标","Metrics"):T("拟评指标","Proposed metrics"))+'</span><b>'+safe(r.metrics)+'</b></div>'+
      '<div class="km-links">'+(view?link(base+view,T("交互结果","Explore")):"")+r.docs.map((d,j)=>link(repo+"docs/"+d+".md",labels[j])).join("")+'</div>';
  }
  function refresh(){
    root.querySelectorAll("[data-filter]").forEach(el=>el.setAttribute("aria-pressed",el.dataset.filter===filter));
    root.querySelectorAll("[data-cell]").forEach((el,i)=>{
      el.setAttribute("aria-pressed",el.dataset.cell===active);
      el.disabled=!matches(rows[i],filter);
    });
    root.querySelector(".km-detail").innerHTML=panel();
    root.querySelector(".km-hint").textContent=filter==="llm"
      ?T("仅标出有语言模型实测的子任务。点击高亮格查看具体模型和实验。","Select a highlighted cell for the language model and its evaluation.")
      :T("点击任一高亮格查看依据。格数代表研究方向，不能相加为数据集数。","Select a highlighted cell for evidence. Counts refer to research areas, not datasets.");
  }
  function render(){
    root.lang=lang?"en":"zh-CN";
    const filters=Object.entries(states).map(([key,text])=>'<button data-filter="'+key+'" class="'+key+'">'+
      (glyph[key]?'<b aria-hidden="true">'+glyph[key]+'</b> ':"")+text[lang]+' <span>'+rows.filter(r=>matches(r,key)).length+'</span></button>').join("");
    const grid=axes.map(([zh,en],i)=>{
      const name=T(zh,en);
      return '<div class="km-row"><div class="km-rowhead"><strong>'+name+'</strong><small>'+T(en,zh)+'</small></div>'+
      rows.slice(4*i,4*i+4).map((r,j)=>{
        const status=states[r.status][lang];
        return '<button class="km-cell '+r.status+'" data-cell="'+r.id+'" aria-controls="km-focus" aria-label="'+
          safe([name,cols[j][lang],r.title[lang],status].join(" · "))+'">'+
          '<span class="km-mobile">'+cols[j][lang]+'</span><strong>'+safe(r.title[lang])+'</strong><small>'+
          '<b aria-hidden="true">'+glyph[r.status]+'</b> '+status+(r.llm?' <em>LLM</em>':'')+'</small></button>';
      }).join("")+'</div>';
    }).join("");
    root.innerHTML=`
      <div class="km-heading"><div>
        <div class="km-overline">KFM BENCHMARK　 /　 KNOWLEDGE FOUNDATION MODEL BENCHMARK</div>
        <h1>${T("知识表示 × 模型能力","Knowledge representations × capabilities")}</h1>
        <p>${T("同一份知识换一种表达，模型还能用它预测、推断、优化和决策吗？","Can a model use the same knowledge to predict, infer, optimize and decide when its representation changes?")}</p>
      </div><button class="km-language" data-lang-switch>${T("English","中文")}</button></div>
      <div class="km-filters" role="group" aria-label="${T("按进度筛选","Filter by status")}">${filters}</div>
      <div class="km-layout">
        <div><div class="km-colhead"><span>${T("能力 ↓","Ability ↓")}</span>${cols.map((c,i)=>'<span>'+icon(i)+c[lang]+'</span>').join("")}</div>
        ${grid}<div class="km-hint"></div></div>
        <div class="km-detail" id="km-focus" aria-live="polite" aria-atomic="true"></div>
      </div>
      <div class="km-notes">
        <details><summary>${T("如何判断完成度？","What counts as measured?")}</summary>
          <p>${T("已有实测要求代表任务有明确测试集、指标和结果。部分覆盖指仅有原型、协议或相邻任务。待评测指目标任务没有正式结果。一个方向有实测，仍可能缺少模型或场景。","Measured requires a named test set, metrics and results for a representative task. Partial means an adapter, prototype or adjacent task. Open means no result for the target task. Coverage does not imply all models were evaluated.")}</p>
          ${link(repo+"docs/knowledge-map.md",T("分类和证据标准","Definitions and evidence"))}
        </details>
        <details><summary>${T("跨表示迁移成立吗？","Does transfer work?")}</summary>
          <p>${T("冻结共享编码器迁移到 BIRD 的 1,534 道问题后，所需表和列的完整召回率@16 为 11.89%，低于词法检索的 17.01%。这是检索结果，不能当成 SQL 执行准确率。跨任务迁移仍待验证。","On 1,534 BIRD questions, frozen transfer recovered all required tables and columns at 16 in 11.89% of cases, versus 17.01% for lexical retrieval. This measures retrieval, not SQL execution. Cross-task transfer is still open.")}</p>
          ${link(repo+"docs/unified-delivery.md",T("迁移实验","Transfer study"))}
        </details>
        <details><summary>${T("还要测哪些 LLM？","Which LLMs should we compare?")}</summary>
          <p>${T("已有词法约束生成与工作簿编辑两组语言模型实验。下一步优先比较原文直接决策、冻结文本编码器加分类器，以及相同工具下的混合模型。Jev 仅用公开来源。","Language models have been evaluated on constrained generation and workbook editing. Next compare direct decisions, frozen text encoders with classifiers and hybrid systems under matched tool access. Only public Jev sources are in scope.")}</p>
          ${link(repo+"docs/knowledge-map.md#llm",T("待测对照方案","Proposed comparisons"))}
        </details>
      </div>
      <div class="km-credit">Built with PriorLabs-TabPFN. ${T("TabPFN v3.5 结果仅供非商业研究。每项沿用原协议，指标不跨格汇总。","TabPFN v3.5 results are for noncommercial research only. No cross-task total.")}</div>`;
    refresh();
  }
  root.addEventListener("click",e=>{
    const btn=e.target.closest("button");
    if(!btn || btn.disabled) return;
    if(btn.hasAttribute("data-lang-switch")){
      lang=1-lang; render(); root.querySelector("[data-lang-switch]").focus({preventScroll:true});
    }else if(btn.dataset.filter){
      filter=btn.dataset.filter;
      const list=rows.filter(r=>matches(r,filter));
      if(!list.some(r=>r.id===active)) active=list[0].id;
      refresh();
    }else if(btn.dataset.cell){
      active=btn.dataset.cell; refresh();
      if(matchMedia("(max-width:1000px)").matches){
        const detail=root.querySelector(".km-detail");
        btn.insertAdjacentElement("afterend",detail);
        if(detail.getBoundingClientRect().bottom>innerHeight) btn.scrollIntoView({block:"start"});
      }
    }
    save();
  });
  function position(){
    const detail=root.querySelector(".km-detail");
    if(matchMedia("(max-width:1000px)").matches){
      root.querySelector('[data-cell="'+active+'"]').insertAdjacentElement("afterend",detail);
    }else root.querySelector(".km-layout").append(detail);
  }
  const mq=matchMedia("(max-width:1000px)");
  mq.addEventListener("change",position);
  root.addEventListener("click",e=>{if(e.target.closest("[data-filter],[data-lang-switch]"))position();});
  readState();render();position();
  // A deep link should reveal its evidence, even when the matrix spans several screens.
  if(mq.matches && (url.searchParams.has("cell") || url.searchParams.has("show")) &&
     (!url.hash || url.hash==="#taxonomy")){
    window.addEventListener("load",()=>requestAnimationFrame(()=>{
      root.querySelector('[data-cell="'+active+'"]').scrollIntoView({block:"start",behavior:"instant"});
    }),{once:true});
  }
})();
