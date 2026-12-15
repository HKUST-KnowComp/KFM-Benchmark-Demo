"use strict";
const $=id=>document.getElementById(id), url=new URL(location.href);
const repo="https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/";
let en=url.searchParams.get("lang")==="en";
const T=(cn,eng)=>en?eng:cn;
const labels=()=>T(["表格","文本","三元组","条件规则"],["Table","Text","Triples","Rules"]);
const models=Object.keys(window.STUDY);
let step=Math.max(0,Math.min(5,Math.floor(Number(url.searchParams.get("case"))||1)-1));
let model=1,view=2,seed=-1;
const pc=n=>(Math.round(n*10000+1e-9)/100).toFixed(2)+"%";
function series(names,values,max,fmt){
 return names.map((v,i)=>'<div class="series"><span>'+v+'</span><div class="rail"><i style="width:'+100*values[i]/max+'%"></i></div><strong>'+fmt(values[i])+'</strong></div>').join("");
}
function cases(){
 return [
 [T("同一事实","Same facts"),T("只换格式，答案还对吗？","Do the answers survive a new format?"),
 T("两批商品比单价选 R，比总值选 S，限装 4 件时又要选 R。400 对商品加上容量限制后，Qwen3-4B 仅有 1 对在四种格式与两种顺序下全部答对。","R wins on price, S on total value, R again under a four-unit limit. With capacity imposed, Qwen3-4B answered just one of 400 pairs correctly in all eight settings."),
 T("单价准确率 · Qwen3-4B","Unit price accuracy · Qwen3-4B"),labels(),window.EVIDENCE[0],1,pc,"G1",
 T("统一实体与约束表示，留出一种格式检验迁移。","Align entities and constraints, then hold out one format."),"paired.md","../paired/index.html"],
 [T("预测","Predict"),T("示例越多，预测越准吗？","Do more examples help?"),
 T("TabPFN 3.5 在四项 10K 共同任务中都排第一。但在 Appliances 上，TabICLv2 扩大支持集后误差翻倍。先检查示例是否相关，再决定取多少。","TabPFN 3.5 led all four shared tasks at 10K. Yet TabICLv2 more than doubled its error on Appliances. Check example relevance as well as count."),
 T("Appliances · RMSE 越低越好","Appliances · RMSE, lower is better"),["256","10,000"],window.EVIDENCE[1],260,v=>v.toFixed(2),"G2",
 T("分开编码语义与结构，在固定预算下测试两者交互。","Compare semantic and relational pathways under a fixed budget."),"real-results.md","../real/index.html"],
 [T("推断","Infer"),T("同一种修正能应对两种偏移吗？","Can one correction handle two shifts?"),
 T("噪声失配时，把温度调到 4，90% 区间覆盖率从 63.93% 升至 90.45%。但在先验偏移组，96 题中有 94 题初态误差升高。","Temperature 4 raised 90% interval coverage from 63.93% to 90.45% under noise mismatch. Under prior shift, initial-state errors rose on 94 of 96 cases."),
 T("先验偏移 · 初态 RMSE ↓ · 64 步","Prior shift · initial RMSE ↓ · 64 steps"),T(["名义高斯","温度 4"],["Nominal","Temp. 4"]),window.EVIDENCE[2],.4,v=>v.toFixed(4),"G5",
 T("根据可见残差选择推断策略，同时检查真值误差与区间宽度。","Route by observable residuals and track both error and interval width."),"extension-robust.md","../extension/index.html#robust"],
 [T("优化","Optimize"),T("精确求解前，初解值多少？","What is a starting solution worth?"),
 T("在分布外独立集上，2.902 秒时扩散与贪心的达标率为 77.43% 和 31.94%。另看 46.44 秒时限，给 SCIP 一个神经初解能显著提高达标率。","On shifted independent sets, diffusion reached 77.43% versus greedy at 31.94% in 2.902 seconds. At a separate deadline, SCIP benefited from a neural start."),
 T("整批 46.44 秒 · 1% 达标率 ↑","46.44 seconds per batch · 1% target ↑"),T(["冷启动 SCIP","神经初解 + SCIP","扩散"],["Cold SCIP","Neural + SCIP","Diffusion"]),window.EVIDENCE[3],1,pc,"G4",
 T("让模型给出可核验的初解，求解器负责修正。将两段计入同一时限。","Verify and refine proposed solutions. Charge both stages to one deadline."),"modern-solvers.md",null],
 [T("决策","Decide"),T("分得更准，为什么反而更贵？","Why can better classification cost more?"),
 T("CLINC150 的 5,500 条消息中，4B 的准确率高 9.59 个百分点。但误受理罚五倍时，1.7B 的分流成本更低。改回同价，4B 再次领先。","On 5,500 CLINC150 messages, 4B was 9.59 points more accurate. A fivefold false-accept penalty favoured 1.7B. Equal costs favoured 4B."),
 T("误受理代价为五倍 · 每条模拟成本 ↓","5× false-accept cost · simulated cost ↓"),["Qwen3-1.7B","Qwen3-4B"],window.EVIDENCE[4],.65,v=>v.toFixed(3),"G3",
 T("用留出样本校准风险，再比较不同预算下的行动成本。","Calibrate on held-out examples, then vary review budgets."),"matrix-results.md","../taxonomy/index.html?cell=decide-text"],
 [T("组合执行","Execution"),T("列认错了，会影响多少个答案？","How far does one mapping error travel?"),
 T("三张表只匿名化表头，树模型就丢失 155 道原本答对的非空图查询。工作簿也有类似的累积效应，组合方法重算后整题全对率仅 1.93%。","Anonymising headers cost the tree mapper 155 previously correct queries. In a separate workbook study, the combined method solved just 1.93% after recalculation."),
 T("匿名表头 · 1,030 道非空查询","Anonymous headers · 1,030 nonempty queries"),T(["树模型","MLP","联合映射"],["Extra Trees","MLP","Joint mapping"]),window.EVIDENCE[5],1,pc,"G6",
 T("让执行环境逐步验证和修复，追踪错误从哪一步传到最终结果。","Use execution feedback to localise and repair downstream failures."),"knowledge-results.md","../knowledge/index.html#pipeline"]
 ];
}
function drawStudy(){
 const content=window.STUDY[models[model]][view];
 const trials=content.trials.filter((_,i)=>seed<0||i===seed);
 const avg=f=>trials.reduce((s,r)=>s+f(r),0)/trials.length;
 const accuracy=k=>avg(r=>r[k].correct/800);
 const delta=(accuracy("table")-content.zero.correct/800)*100;
 const labels4=T(["无示例","表格示例","同格式示例","表格半数错标"],["Zero-shot","Table shots","Same format","Half mislabelled"]);
 const rates=[content.zero.correct/800,accuracy("table"),accuracy("same"),accuracy("shuffle")];
 const numbers=[avg(r=>r.table.stable/400),avg(r=>r.table.flip/400),avg(r=>r.table.reversal/260)];
 const captions=T(["两种顺序都答对","换位后改选","130 对翻转题准确率"],["Correct both ways","Choice flips","130 changed optima"]);
 const matched=trials.reduce((a,t)=>a.map((n,i)=>n+t.paired.zero[i]),[0,0]);
 const numRef=models.slice(2).map(m=>avg(r=>window.STUDY[m][[7,17,29].indexOf(r.seed)]/400));
 $("comparison").innerHTML=`
 <div><b>${labels()[view]} · ${T("答案准确率","Accuracy")}</b>
 ${series(labels4,rates,1,pc)}
 <p>${view===0?T("表格是源格式，这里的两组正确示例完全相同。","Table is the source. Both correct contexts are identical here."):T("同格式示例与测试题格式一致。半数错标组只改 4 个标签。","Matched examples use the target format. The control flips four labels.")}</p></div>
 <div class="delta"><small>${T("表格示例相对无示例","Table context vs zero-shot")}</small>
 <b class="${delta<0?"negative":""}">${delta>0?"+":""}${delta.toFixed(2)} ${T("个百分点","pp")}</b>
 ${seed<0?'<p>'+T("按日期重采样的 95% 区间","95% date bootstrap interval")+' ['+content.intervals.zero.map(x=>(100*x).toFixed(2)).join(", ")+'] pp</p>':""}
 <p>${T("在","Of")} ${trials.length*800} ${T("次配对中，从错变对","matched choices, gains: ")} ${matched[0]}${T(" 次，从对变错"," / losses: ")} ${matched[1]}${T(" 次。","." )}</p>
 <p>${T("保持示例格式，正确标签相对半数错标","Correct vs corrupted table labels")}${" "}${((rates[1]-rates[3])*100).toFixed(2)} pp</p></div>
 <div class="summary"><b>${T("使用表格示例时","With table examples")}</b>
 <div class="grid">${numbers.map((v,i)=>'<div>'+captions[i]+'<b>'+pc(v)+'</b></div>').join("")}</div>
 <p>${T("同样 8 个训练样本的数值参照","Numeric controls with the same 8 pairs")} · TabPFN 3.5 ${pc(numRef[0])} · TabICLv2 ${pc(numRef[1])}</p>
 <p>${T("支持集种子改变示例，不改变 400 对测试商品。两种顺序共用同一题。对齐的是标签数，输入形式、提示长度和训练经历仍有差异。","Support seeds vary examples only. The 400 pairs are shared across orders. Label counts match, but inputs, prompt lengths and training history differ.")}</p>
 <p>${T("4B 在文本题上即使半数示例错标，准确率仍约为 73%。示例有帮助，标签的贡献还需单独验证。","Even with half the labels wrong, 4B reached about 73% on text. A context gain alone does not isolate the effect of supervision.")}</p>
 <div class="key"><a href="${repo}docs/transfer.md">${T("实测与协议","Study protocol")} ↗</a><a href="${repo}reports/transfer.csv">${T("逐种子计数","Seed counts")} ↗</a></div></div>`;
}
function draw(){
 document.documentElement.lang=en?"en":"zh-CN";
 $("lang").textContent=T("English","中文");
 $("report").textContent=T("技术总览 ↗","Report ↗");
 $("home").href="../taxonomy/index.html"+(en?"?lang=en":"");
 $("intro").innerHTML='<small>KFM &nbsp; / &nbsp; '+T("三分钟研究导览","3-MINUTE GUIDE")+'</small><h1>'+T("换一种表达，模型还能用好同一份知识吗？","Can models reuse knowledge across formats?")+'</h1><p>'+T("从预测、推断、优化到决策，追踪两件事。改变表达后，答案还对吗？上游出错后，最终行动还能成功吗？","Follow prediction, inference, optimization and decisions. Do answers survive a format change? How do upstream errors affect actions?")+'</p>';
 const stories=cases(),d=stories[step];
 $("path").innerHTML=stories.map((r,i)=>'<button data-step="'+i+'" aria-pressed="'+(step===i)+'"><b>0'+(i+1)+'</b>'+r[0]+'</button>').join("");
 $("focus").innerHTML=`<div><small>0${step+1} / 06 &nbsp; · &nbsp; ${d[0]}</small><h2>${d[1]}</h2><p>${d[2]}</p></div>
 <div class="chart"><p>${d[3]}</p>${series(d[4],d[5],d[6],d[7])}</div>
 <div class="foot"><div><p><span>${d[8]} · ${T("设计假设","Hypothesis")}</span>${d[9]}</p></div>
 <a href="../design/index.html${en?"?lang=en":""}#${d[8].toLowerCase()}">${d[8]} · ${T("实测对照","Measured comparison")} ↗</a>
 <a href="${repo}docs/${d[10]}">${T("原始报告","Evidence")} ↗</a>
 ${d[11]?'<a href="'+d[11]+'">'+T("查看实验","Experiment")+' ↗</a>':""}
 ${step===5?'<a href="'+repo+'docs/beyond-results.md">'+T("工作簿","Workbook")+' ↗</a>':""}</div>`;
 $("caption").innerHTML='<small>ONLINE RETAIL II &nbsp; / &nbsp; 8-SHOT</small><h2>'+T("看过八个表格示例，能解另一种格式的题吗？","Can eight table examples help in a different format?")+'</h2><p>'+T("每次选出容量允许且总值最高的一批商品。7B 读表格示例后，文本题提高 6.46 个百分点，三元组题下降 3.71 个百分点。","Choose the most valuable lot that fits. Table examples helped the 7B model on text (+6.46 pp) but hurt on triples (−3.71 pp).")+'</p>';
 const menu=(id,title,items,current)=>'<label>'+title+'<select id="'+id+'">'+items.map((s,i)=>'<option value="'+i+'" '+(current===i?"selected":"")+'>'+s+'</option>').join("")+'</select></label>';
 $("controls").innerHTML=menu("lm",T("模型","Model"),models.slice(0,2),model)+menu("view",T("测试格式","Test format"),labels(),view)+menu("seed",T("支持集","Support"),[T("三个种子均值","Mean of three"),7,17,29],seed+1);
 $("footer").innerHTML=T("每道题的选项都交换一次。表格模型只接收数值列。本站展示离线评测，TabPFN 3.5 结果仅供非商业研究。","Each pair is scored in both orders. Numeric controls receive only columns. Offline results. TabPFN 3.5 results for non-commercial research only.")+'<p>Built with PriorLabs-TabPFN · Online Retail II, Daqing Chen, CC BY 4.0</p>';
 drawStudy();
}
document.addEventListener("click",e=>{
 const b=e.target.closest("button");
 if(!b)return;
 if(b.id==="lang")en=!en;else step=Number(b.dataset.step);
 draw();
 if(location.protocol!=="file:")history.replaceState(null,"","?case="+(step+1)+(en?"&lang=en":""));
 (b.id==="lang"?$("lang"):$("path").children[step]).focus({preventScroll:true});
});
$("controls").addEventListener("change",()=>{
 model=Number($("lm").value);view=Number($("view").value);seed=Number($("seed").value)-1;
 drawStudy();
});
draw();
