function createPondAudio(button) {
  const Audio=window.AudioContext||window.webkitAudioContext;
  let context=null,master=null,enabled=true;
  try { enabled=localStorage.getItem('koi-pond-audio')!=='off'; } catch {}
  button.hidden=!Audio;
  function refresh() {
    button.textContent=enabled?'Sound on':'Sound off';
    button.setAttribute('aria-pressed',String(enabled));
  }
  function unlock() {
    if(!Audio||!enabled) return;
    if(!context) {
      context=new Audio();
      master=context.createGain();
      master.gain.value=.14;
      master.connect(context.destination);
    }
    if(context.state==='suspended') context.resume().catch(()=>{});
  }
  document.addEventListener('pointerdown',unlock,{capture:true});
  document.addEventListener('keydown',unlock,{capture:true});
  button.addEventListener('click',()=>{
    enabled=!enabled;
    if(enabled) unlock();
    if(master) master.gain.setTargetAtTime(enabled?.14:0,context.currentTime,.015);
    try { localStorage.setItem('koi-pond-audio',enabled?'on':'off'); } catch {}
    refresh();
  });
  refresh();
  const voice={
    shutter:[196,294], drop:[784,523], grow:[330,392,523],
    turn:[147], bridge:[196,294,392], gate:[392,440,523,659,784]
  };
  const melody=[392,440,523,659];
  function play(event,note=0,delay=0) {
    if(!enabled||!context||document.hidden) return;
    const pitches=event==='letter'?[melody[note]]:voice[event];
    pitches.forEach((hz,i)=>{
      const start=context.currentTime+delay+i*.095;
      const osc=context.createOscillator(), envelope=context.createGain();
      osc.type=event==='turn'?'triangle':'sine';
      osc.frequency.setValueAtTime(hz,start);
      envelope.gain.setValueAtTime(.0001,start);
      envelope.gain.exponentialRampToValueAtTime(.55,start+.012);
      envelope.gain.exponentialRampToValueAtTime(.0001,start+.42);
      osc.connect(envelope);envelope.connect(master);
      osc.onended=()=>{osc.disconnect();envelope.disconnect();};
      osc.start(start);osc.stop(start+.43);
    });
  }
  return play;
}
