const en = new URLSearchParams(location.search).get('lang') === 'en';
const T = (zh, english) => en ? english : zh;
document.documentElement.lang = en ? 'en' : 'zh-CN';
const {slots, carriers, solve, matching} = dispatch;
const labels = [T('卸货费表', 'Unloading fees'), T('临时通知', 'Temporary notice'), T('线路图谱', 'Route graph')];
const selected = [0, 3, 0];
const shown = [true, true, true];

document.querySelector('main').innerHTML = `
  <header><a href="../../${en ? '?lang=en' : ''}#taxonomy">← KFM BENCHMARK</a>
    <a href="?lang=${en ? 'zh' : 'en'}">${T('English','中文')}</a></header>
  <div class="intro">
    <div><small>COMPLEMENTARY MULTI-REPRESENTATION</small>
      <h1>${T('哪家承运商卸货最省？','Which carrier pays the lowest fee?')}</h1>
      <p>${T('八家承运商在时段 0 出发。时段从 0 到 7 循环，抵达即卸货。只比较卸货费。',
        'Eight carriers leave in slot 0. Slots repeat from 0 to 7. Each carrier unloads on arrival. Only the unloading fee counts.')}</p>
    </div>
    <aside>${T('试着隐藏通知，看有几家可能胜出。再恢复通知，切换下一条，观察最优线路的变化。',
      'Hide the notice. How many carriers could win? Restore it and try the next notice to see the best route change.')}</aside>
  </div>
  <section class="deck">
    ${labels.map((label, i) => `<article>
      <div class="top"><h2><small>0${i + 1}</small> ${label}</h2>
        <button data-hide="${i}" aria-label="${label}"></button></div>
      <div id="e${i}" class="evidence"></div>
      <button class="next" data-next="${i}">${[T('更换费表','Next tariff'),T('更换通知','Next notice'),T('更换线路','Next network')][i]} →</button>
    </article>`).join('')}
  </section>
  <section id="result" role="status"></section>
  <footer>
    <h2>${T('为什么少一项就只剩 12.5%？','Why does missing one source cap accuracy at 12.5%?')}</h2>
    <p>${T('把费表和线路时长分别循环平移 0 至 7 格，搭配 8 种延误，得到 512 个等权情形。固定任意两项，只变第三项，八家承运商各赢一次。再少一项，这些组相加后仍然均衡。',
      'Rotate the fees and transit times independently by zero through seven slots. Combine them with eight delays for 512 equally weighted cases. Hold any two sources fixed and vary the third. Each carrier wins exactly once. Hiding another source pools balanced groups.')}</p>
    <p>${T('只允许根据单题可见内容作答，不提供序号、历史或其他线索。把相同输入分组，每组最多答对其中最常见答案的次数。汇总后除以 512 就是准确率上限。三项齐全时可逐题算出唯一解。',
      'Answer from one visible input alone, without position, history or side information. Group identical inputs. At best, a fixed answer gets the most frequent label’s count correct in each group. Sum those counts and divide by 512. Complete evidence gives a unique solution every time.')}</p>
    <p>${T('独立合成示例。页面展示信息上限，不代表模型实测，也无法说明必须使用某种模型。',
      'This synthetic illustration measures available information. It reports no model score and implies no particular architecture is required.')}</p>
  </footer>`;

function render() {
  const {fees, delay, routes, winner} = solve(...selected);
  const {counts, total, best} = matching(selected.map((v,i) => shown[i] ? v : null));
  const complete = total === 1;
  const evidence = [
    `<table><thead><tr><th>${T('到达时段','Arrival slot')}</th><th>${T('费用','Fee')} (¥)</th></tr></thead>
      <tbody>${slots.map(i => `<tr class="${fees[i] === Math.min(...fees) ? 'lit' : ''}"><td>${i}</td><td>¥${fees[i]}</td></tr>`).join('')}</tbody></table>`,
    `<div class="notice"><small>${T('港务处 · 今日生效','PORT AUTHORITY · TODAY')}</small>
      <p>${T('今日检修，原定统一延误 2 个时段的安排取消。所有线路改为额外延误',
        'During maintenance, disregard the usual two-slot delay. For all routes, the replacement delay is')}</p>
      <strong>${delay}</strong> ${T('个时段。', delay === 1 ? 'slot.' : 'slots.')}</div>`,
    `<div class="route head"><span>${T('承运商','Carrier')}</span><span>${T('枢纽','Hub')}</span><span>${T('耗时','Transit')}</span></div>
      ${routes.map(r => `<div class="route ${complete && r === winner ? 'lit' : ''}"><b>${r.carrier}</b><i>→</i><span>H${r.hub}</span><i>→</i><b>${r.time}</b></div>`).join('')}`
  ];
  shown.forEach((visible, i) => {
    document.querySelector('#e'+i).innerHTML = visible ? evidence[i] :
      `<div class="hidden">${T('已隐藏 · 8 种可能','Hidden · 8 possibilities')}</div>`;
    const toggle = document.querySelector('[data-hide="'+i+'"]');
    toggle.textContent = visible ? T('隐藏','Hide') : T('恢复','Show');
    toggle.setAttribute('aria-label', toggle.textContent + ' ' + labels[i]);
    document.querySelector('[data-next="'+i+'"]').disabled = !visible;
  });
  const w = winner;
  document.querySelector('#result').innerHTML = `
    <div><small>${T('相同可见输入下的准确率上限','ACCURACY CEILING FOR THIS INPUT')}</small>
      <strong>${100 * best / total}%</strong>
      <p>${complete ? `${w.carrier} → H${w.hub} · (${w.time} + ${delay}) mod 8 = ${w.arrival} → ¥${w.fee}` :
        T(`同一答案最多答对 ${best} / ${total} 题。`,`One answer gets at most ${best} of ${total} cases right.`)}</p></div>
    <div><h2>${complete ? T(`选择承运商 ${w.carrier}`,`Choose carrier ${w.carrier}`) : T('八家都有可能','All eight could win')}</h2>
      <p>${T(`与当前输入相符的 ${total} 种情形中，各家胜出次数`,`Wins across ${total} matching ${total === 1 ? 'case' : 'cases'}`)}</p>
      <div class="wins">${carriers.map(c => `<div><b style="--share:${100 * counts[c] / total}%">${counts[c]}</b>${c}</div>`).join('')}</div>
    </div>`;
}
document.querySelectorAll('[data-hide]').forEach(button => {
  button.onclick = () => {
    const i = Number(button.dataset.hide);
    shown[i] = !shown[i];
    render();
  };
});
document.querySelectorAll('[data-next]').forEach(button => {
  button.onclick = () => {
    const i = Number(button.dataset.next);
    selected[i] = (selected[i] + 1) % 8;
    render();
  };
});
render();
