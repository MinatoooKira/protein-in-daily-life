// Named cues shared by the browser and the local HID bridge. Each envelope
// contains [milliseconds, low-frequency %, high-frequency %] segments.
// Keep steps quiet and leave silence between impacts, even during a sprint.
const cues={
  tick:     [[23,0,18]],
  confirm:  [[36,14,24],[39],[24,4,16]],
  back:     [[43,15,7]],
  begin:    [[44,6,18],[36],[64,27,17],[48,9,3]],
  stepL:    [[32,13,6]],
  stepR:    [[31,8,14]],
  runL:     [[35,19,10]],
  runR:     [[35,14,19]],
  spring:   [[35,7,23],[26,12,8]],
  land:     [[55,36,19],[45,14,4]],
  focus:    [[42,4,11],[55,13,15],[42,8,4]],
  pull:     [[32,3,18],[65,14,7],[64,20,5],[42,8,0]],
  snap:     [[22,3,29],[33],[35,14,18]],
  pour:     [[46,6,13],[37,10,5],[29],[42,5,16],[47,7,6]],
  simmer:   [[23,0,14],[65],[18,3,20],[36],[25,0,12]],
  sip:      [[55,10,6],[64,16,5],[46],[34,6,12]],
  putt:     [[33,28,44],[44,23,11],[37,9,2]],
  bank:     [[24,12,35],[27,6,9]],
  splash:   [[48,29,18],[46,12,21],[38],[35,4,13]],
  cup:      [[26,9,30],[54],[53,25,11],[42],[28,6,20]],
  loadL:    [[38,19,4]],
  loadR:    [[38,5,19]],
  loadBoth: [[38,16,16]],
  rack:     [[37,18,23],[53],[32,22,9]],
  miss:     [[56,23,10],[57],[42,15,5]],
  strain:   [[65,43,26],[56],[49,23,34],[49],[48,26,10]],
  throw:    [[35,20,10],[42,9,26],[30,3,14]],
  catch:    [[26,3,25],[31],[30,14,9]],
  lamp0:    [[82,24,0]],
  lamp1:    [[38,21,4],[43],[38,16,3]],
  lamp2:    [[38,4,21],[43],[38,3,16]],
  lamp3:    [[82,0,24]],
  check:    [[36,13,20],[51],[52,10,29]],
  unlock:   [[55,23,7],[50],[42,14,21],[60],[66,22,28],[64,10,5]]
};

export function envelope(name,gain=1){
  if(!Object.hasOwn(cues,name)||!Number.isFinite(gain)||gain<=0)return null;
  const scale=Math.min(1,gain)/100;
  return cues[name].map(([ms,low=0,high=0])=>[ms,low*scale,high*scale]);
}

// Playback lives next to the actuator, so network jitter cannot stretch
// the spaces within a cue. One timer per controller, cancellable on blur.
export function sequencer(write,stop,clock=globalThis){
  let timer=null;
  function cancel(){
    if(timer===null)return;
    clock.clearTimeout(timer);timer=null;
    stop();
  }
  function play(steps){
    clock.clearTimeout(timer);
    let i=0;
    function next(){
      if(i===steps.length){timer=null;stop();return;}
      const [ms,low,high]=steps[i++];
      if(write(low,high,ms)===false){timer=null;stop();return false;}
      timer=clock.setTimeout(next,ms);
      timer.unref?.();
      return true;
    }
    return next();
  }
  return {play,cancel};
}

const important=new Set(['strain','unlock','cup','check','putt','land','begin']);
const subtle=new Set(['tick','stepL','stepR','runL','runR','loadL','loadR','loadBoth','simmer']);
export function cueGate(){
  let until=0,priority=0;
  const recent=new Map();
  return {
    accept(name,now){
      const shape=cues[name];
      if(!Object.hasOwn(cues,name))return false;
      const rank=important.has(name)?3:subtle.has(name)?0:name==='confirm'||name==='back'?1:2;
      if(now<until&&rank<priority)return false;
      if(now-(recent.get(name)??-Infinity)<(name==='bank'?90:55))return false;
      priority=rank;
      until=now+shape.reduce((duration,step)=>duration+step[0],0);
      recent.set(name,now);
      return true;
    },
    reset(){until=0;recent.clear();}
  };
}

// A timeline follows the scene clock. Skipping and pausing never leave a
// delayed rumble playing over the next scene.
export function crossings(track,previous,time,play){
  if(time<=previous||time-previous>.35)return;
  for(const [at,name,gain] of track)if(at>previous&&at<=time)play(name,gain);
}
