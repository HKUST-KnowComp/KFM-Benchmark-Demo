// Each chapter also works as an MP4 fragment without JavaScript.
const players=[...document.querySelectorAll('.walkthrough video')];
for(const player of players)player.addEventListener('play',()=>{
  for(const other of players)if(other!==player && !other.paused)other.pause();
});

for(const layout of document.querySelectorAll('.video-layout')){
  const video=layout.querySelector('video');
  const links=[...layout.querySelectorAll('.film-chapters a')];
  const status=layout.querySelector('.film-status');
  const play=()=>{
    video.play().then(()=>{status.textContent='';}).catch(error=>{
      if(error.name==='NotAllowedError')status.textContent='请点击播放器中的播放按钮。';
    });
  };
  document.querySelectorAll('[data-watch]').forEach(link=>{
    if(link.dataset.watch!==video.id)return;
    link.addEventListener('click',event=>{
      if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      if(video.ended)video.currentTime=0;
      play();
    });
  });
  for(const link of links)link.addEventListener('click',event=>{
    if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    // HTMLMediaElement stores the requested start position before metadata arrives.
    video.currentTime=Number(link.dataset.time);
    play();
  });
  video.addEventListener('timeupdate',()=>{
    const current=links.filter(a=>Number(a.dataset.time)<=video.currentTime+.001).at(-1);
    links.forEach(a=>{if(a===current)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');});
  });
  video.addEventListener('error',()=>{status.textContent='视频暂时无法加载，可使用下方 MP4 链接打开或下载。';});
}
