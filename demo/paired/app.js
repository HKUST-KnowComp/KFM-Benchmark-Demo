"use strict";
const source=window.PAIRED, $=id=>document.getElementById(id);
const params=new URL(location.href).searchParams;
const ids=["price","value","capacity","reversal"];
const models=Object.keys(source.tasks.price.results);
let lang=params.get("lang")==="en", task=Math.max(0,ids.indexOf(params.get("task")));
let model=1,view=task===0?2:0;
const T=(zh,en)=>lang?en:zh, pct=x=>(x*100).toFixed(1)+"%";
const names=["Qwen3-1.7B","Qwen3-4B","Llama 3.2 1B","TabPFN 3.5","TabICLv2"];
const colors=["#6adda9","#ffaf78","#86bdf4","#8ca1a9"];
function draw(){
 document.documentElement.lang=lang?"en":"zh-CN";
 $("lang").textContent=T("English","中文");
 $("back").href="../taxonomy/index.html"+(lang?"?lang=en":"");
 const labels=T(["比较单价","比较总值","加入容量限制","只看最优解改变时"],["Unit price","Total value","Capacity limit","Optimum changes"]);
 const views=T(["表格","文本","三元组","规则"],["Table","Text","Triples","Rules"]);
 const n=task===3?source.changed:source.n, total=n*2;
 const results=source.tasks[ids[Math.min(task,2)]].results;
 const get=i=>task===3?results[models[i]].reversal:results[models[i]];
 const d=get(model), j=view;
 const header=T("同一事实，四种表达","Same facts, four formats");
 document.title=header+" · KFM Benchmark";
 $("lead").innerHTML='<small>KFM &nbsp; / &nbsp; PAIRED STUDY &nbsp; · &nbsp; ONLINE RETAIL II</small><h1>'+header+'</h1><p>'+
 T("400 对商品，5 个模型。固定商品、问题和正确答案，只改变输入格式与选项顺序。","400 retail pairs, five models. Each question keeps the same facts and answer across four formats and both option orders.")+'</p>';
 $("tasks").innerHTML=labels.map((v,i)=>'<button data-task="'+i+'" aria-pressed="'+(i===task)+'">'+v+'</button>').join("");
 const grid=names.slice(0,3).map((m,i)=>'<b>'+m+'</b>'+get(i).correct.map((x,k)=>{
   const rate=x/total, selected=i===model&&k===j;
   const col=rate>=.8?["#05695b","white"]:rate>=.65?["#99decb","#103d39"]:rate>=.55?["#d5f0e7","#154d47"]:rate<.45?["#fbe0c6","#743710"]:["#edf1f1","#2b4b50"];
   return '<button class="cell" data-i="'+i+'" data-j="'+k+'" aria-pressed="'+selected+'" aria-label="'+[m,views[k],pct(rate)].join(" ")+'" style="background:'+col[0]+';color:'+col[1]+'">'+pct(rate)+'</button>';
 }).join("")).join("");
 const refs=names.slice(3).map((m,k)=>{
   const trials=results[models[k+3]].runs;
   const correct=trials.reduce((a,b)=>a+b[task===3?"reversal":"correct"],0);
   return '<div>'+m+'<strong>'+pct(correct/(n*3))+'</strong></div>';
 }).join("");
 const split=["both","lost","gained","neither"].map(k=>d[k][j]);
 const parts=T(["两边都对","换表达后答错","换表达后答对","两边都错"],["Both right","Lost","Gained","Both wrong"]);
 const question=T(["哪一批单价更高？","哪一批的数量乘单价更高？","只考虑数量不超过上限的批次，选总值最高者。","只看加上容量限制后必须改选的 130 对，主图仍按加限制后的答案计分。"],["Which lot has the higher unit price?","Which lot has greater value (units × price)?","Choose the most valuable lot that fits the capacity.","Only the 130 pairs where the optimum changes. The grid scores the constrained answer."])[task];
 $("chart").innerHTML=`
 <div class="panel">
  <div class="row"><h2>${T("选择准确率","Choice accuracy")}</h2><small>N = ${n} × 2</small></div>
  <div class="key">${question}</div>
  <div class="grid"><span></span>${views.map(v=>"<span>"+v+"</span>").join("")}${grid}</div>
  <p>${T("点击分数查看同题变化。颜色越深准确率越高，二选一随机猜测的期望为 50%。","Select a score for paired counts. Dark teal indicates high accuracy. Random choice averages 50%.")}</p>
  <div class="ref"><h2>${T("数值特征参照","Numeric references")}</h2><div class="wrap">${refs}</div>
  <p>${T("同一批测试题，另给 1,480 个带标签示例。三种子均值，未测试四种格式。","Same cases with 1,480 labelled support pairs. Mean over three seeds. Numeric inputs only.")}</p></div>
 </div>
 <div class="panel insight"><small>${names[model]}</small><h2>${views[0]} → ${views[j]}</h2>
 <div class="big">${pct(d.correct[j]/total)}<i>${d.correct[j]} / ${total}</i></div>
 <p>${T("固定选项顺序，与表格逐题配对。每题计两种顺序。","Matched against table inputs at each order. Every pair is counted twice.")}</p>
 <div class="stack">${split.map((c,i)=>'<div style="background:'+colors[i]+';width:'+100*c/total+'%"></div>').join("")}</div>
 <div class="legend">${parts.map((v,i)=>'<div><i style="background:'+colors[i]+'"></i>'+v+'<strong>'+split[i]+'</strong></div>').join("")}</div>
 <hr><div class="row"><b>${T("四种表达 × 两种顺序全对","Correct in all 8 settings")}</b><b>${d.robust} / ${n}</b></div>
 <p>${task===3?T("同一格式下，加限制前后都答对且两种顺序都通过","Both questions correct in both orders for this format")+" · "+d.adapted_strict[j]+" / "+n:T("全对要求同一题八次都选中正确商品。","Each pair must be answered correctly eight times.")}</p></div>`;
 const bars=[...d.by_order.map(a=>a[j]),d.change[j],d.balanced.correct[j]];
 const titles=T(["R 排在前面","S 排在前面","换位后改选率","两次分数合并"],["R listed first","S listed first","Choice flip rate","Pooled logits"]);
 $("detail").innerHTML='<div class="row"><h2>'+T("换一下选项顺序，答案变了吗？","Does option order matter?")+'</h2><b>'+names[model]+' · '+views[j]+'</b></div><div class="bars">'+bars.map((v,i)=>'<div class="bar">'+titles[i]+'<div class="track"><div style="width:'+100*v/n+'%;'+(i===2?"background:#b15b19":"")+'"></div></div><strong>'+pct(v/n)+'</strong> · '+v+'/'+n+'</div>').join("")+'</div><p>'+
 T("橙色表示换位后改选另一批商品的比例。其余为准确率。合并会把两次打分还原到商品后相加，本格有 ","Orange measures switching lots. Other bars show accuracy. Pooling adds both sets of logits by lot. Ties in this cell: ")+d.balanced.ties[j]+T(" 次并列，按约定选 R。"," (resolved as R).")+'</p>';
 const examples=window.EXAMPLE[ids[Math.min(task,2)]];
 const why=T(["R 每件 165 便士，S 每件 104 便士，因此选 R。","R 总值 330 便士，S 总值 3,744 便士，因此选 S。","上限为 4 件。S 有 36 件，整批放不下，只能选 2 件的 R。"],["R costs 165 pence each and S costs 104. Choose R.","R is worth 330 pence and S is worth 3,744. Choose S.","Capacity is four units. The 36 units of S cannot fit. Choose R with two units."])[Math.min(task,2)];
 $("example").innerHTML='<div class="row"><h2>'+T("看一道题","One case, four prompts")+'</h2><small>2011-08-15 · ONLINE RETAIL II</small></div><p>'+why+'</p><div class="samples">'+examples.map((txt,k)=>'<div class="sample '+(k===j?"picked":"")+'"><b>'+views[k]+'</b><pre>'+txt+'</pre></div>').join("")+'</div><p>'+T("首对商品的实测题面。每次追加 A) R B) S 或 A) S B) R，要求只答字母。","First held-out pair. Each prompt is followed by the answer instruction and alternatives in both orders.")+'</p>';
 const repo="https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/";
 $("notes").innerHTML='<div class="wrap"><a href="'+repo+'docs/paired.md">'+T("实验报告与复现","Protocol and results")+' ↗</a><a href="'+repo+'reports/paired.csv">'+T("查看计数 CSV","Counts CSV")+' ↗</a></div><p>'+
 T("三元组与规则是同一组数值的序列化。该实验只检验表达敏感性。LLM 采用零样本受限字母打分。容量由实验设定。","Triples and rules serialize identical numbers. This tests sensitivity to format. LMs score option letters zero-shot. Capacity is simulated.")+'</p><p>Built with Llama · Built with PriorLabs-TabPFN · '+T("TabPFN 3.5 结果仅供非商业研究。数据来自 Daqing Chen 的 Online Retail II，CC BY 4.0。","TabPFN 3.5 results for non-commercial research only. Online Retail II by Daqing Chen, CC BY 4.0.")+'</p>';
}
document.addEventListener("click",e=>{
 const b=e.target.closest("button");
 if(!b)return;
 let selector="#lang";
 if(b.id==="lang")lang=!lang;
 else if(b.dataset.task!==undefined){task=+b.dataset.task;selector='[data-task="'+task+'"]'}
 else if(b.classList.contains("cell")){model=+b.dataset.i;view=+b.dataset.j;selector='.cell[aria-pressed=true]'}
 else return;
 if(location.protocol!=="file:")history.replaceState(null,"","?task="+ids[task]+(lang?"&lang=en":""));
 draw();
 document.querySelector(selector).focus({preventScroll:true});
});
draw();
