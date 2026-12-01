function createVoxelReplay({ getSteps, reset, execute, inspect, enter, leave }) {
  // Coordinates use the level's zero-based x, y, z axes.
  const panel=document.getElementById('replay');
  const toggle=document.getElementById('replay-toggle');
  const summary=document.getElementById('replay-result');
  const list=document.getElementById('replay-steps');
  const previous=document.getElementById('replay-previous');
  const next=document.getElementById('replay-next');
  const play=document.getElementById('replay-play');
  let cursor=0,timer=null,failedAt=null;
  const results=[];
  let steps=[],rows=[];
  function loadSteps() {
    steps=getSteps();
    list.replaceChildren();
    rows=['Start from a fresh board',...steps.map(([label])=>label)].map((label,index)=>{
      const row=document.createElement('li');
      const button=document.createElement('button');
      button.type='button';
      button.textContent=label;
      button.addEventListener('click',()=>{pause();seek(index);});
      row.append(button);
      list.append(row);
      return button;
    });
  }
  function pause() {
    clearInterval(timer);
    timer=null;
    play.textContent='Play';
  }
  function seek(target) {
    if(target<cursor||failedAt!==null||target===0) {
      reset();
      results.length=0;
      cursor=0;
      failedAt=null;
    }
    while(cursor<target) {
      const [,action,value,expect]=steps[cursor];
      try {
        execute(action,value);
        const state=inspect();
        results[cursor]=expect(state)?'Passed':'Failed';
      } catch(error) {
        results[cursor]=`Failed (${error.message})`;
      }
      cursor++;
      if(results[cursor-1]!=='Passed') {
        failedAt=cursor;
        pause();
        break;
      }
    }
    const state=inspect();
    const detail=[state.mode,`letters ${state.word}`,`koi (${state.koi})`];
    if(state.selection) detail.push(`selected ${state.selection}`);
    if(state.placing) detail.push('choose a landing');
    if(state.fish.length) detail.push(`minnow (${state.fish.join('; ')})`);
    if(state.eaten) detail.push('minnow eaten');
    if(state.connected) detail.push('upper route open');
    if(state.won) detail.push('gate crossed');
    const result=cursor?results[cursor-1]:'Ready';
    summary.textContent=`${cursor}/${steps.length} · ${result} · ${detail.join(' · ')}`;
    for(const [index,button] of rows.entries()) {
      if(cursor===index) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
      const status=index?results[index-1]:null;
      button.dataset.result=status?.startsWith('Failed')?'Failed':status??'';
      const label=index?steps[index-1][0]:'Start from a fresh board';
      button.textContent=status?`${label} · ${status}`:label;
    }
    const active=rows[cursor];
    const top=active.getBoundingClientRect().top-list.getBoundingClientRect().top+list.scrollTop;
    if(top<list.scrollTop || top+active.offsetHeight>list.scrollTop+list.clientHeight) {
      list.scrollTop=top;
    }
    previous.disabled=cursor===0;
    next.disabled=cursor===steps.length||failedAt!==null;
    play.disabled=failedAt!==null;
    if(cursor===steps.length) pause();
  }
  toggle.addEventListener('click',()=>{
    if(panel.hidden) {
      enter();
      loadSteps();
      panel.hidden=false;
      toggle.setAttribute('aria-expanded','true');
      seek(0);
    } else {
      pause();
      panel.hidden=true;
      toggle.setAttribute('aria-expanded','false');
      leave();
    }
  });
  previous.addEventListener('click',()=>{pause();seek(cursor-1);});
  next.addEventListener('click',()=>{pause();seek(cursor+1);});
  play.addEventListener('click',()=>{
    if(timer!==null) {pause();return;}
    if(cursor===steps.length) seek(0);
    play.textContent='Pause';
    timer=setInterval(()=>seek(cursor+1),650);
  });
}
