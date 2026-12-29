import {triggers} from './trigger-link.js';
import {cueGate,envelope,sequencer,crossings} from './haptics.js';
// One input snapshot per game frame. The native stream also keeps quick taps
// that fall between render frames. Standard Gamepad is the portable fallback.
const names=['cross','circle','square','triangle','l1','r1','l2','r2','create','options','l3','r3','up','down','left','right','ps','touch'];
const bit=name=>1<<names.indexOf(name);
let active=false,report,received=0,previous=0,pressed=0,released=0,source='';
let nextLease=0,lease=0,loaded=false,edge=0,up=0,mask=0,repeatAt=0,priorDir='';
// A visible embedded game can open without keyboard focus. Let the player
// start with the controller alone, but keep the normal pause on blur.
let initialView=typeof document!=='undefined'&&!document.hasFocus();
function foreground(){return !document.hidden&&(initialView||document.hasFocus());}
const zero=[0,0,0,0];
const idle={axes:zero,buttons:[{pressed:false}]};
function clear(){
  report=null;source='';previous=pressed=released=mask=0;
  pad.connected=false;pad.walk=false;pad.axes=zero;pad.depth=[0,0];pad.samples=[];
}
function buttons(next){
  pressed|=next&~previous;released|=previous&~next;previous=next;
}
triggers.listen(data=>{
  if(!active||!foreground())return;
  received=performance.now();
  buttons(data[1]);
  report=data;
  if(loaded&&pad.samples.length<100)pad.samples.push([data[6]/255,data[7]/255]);
});
function browserPad(){
  try{
    return Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected&&p.mapping==='standard'&&p.axes.length>=4&&p.buttons.length>=16&&/054c.*(0ce6|0df2)|dualsense|wireless controller|playstation 5/i.test(p.id));
  }catch{return null;}
}
function axis(v){
  return Math.sign(v)*Math.max(0,Math.min(1,(Math.abs(v)-.14)/.84));
}
const gate=cueGate();
let actuator=null,level=1;
function playBrowser(low,high,duration){
  try{
    if(!actuator?.playEffect||!foreground())return false;
    actuator.playEffect('dual-rumble',{duration,startDelay:0,strongMagnitude:low,weakMagnitude:high})?.catch(()=>{});
  }catch{return false;}
}
const browserEffects=sequencer(playBrowser,()=>{
  try{actuator?.reset?.()?.catch(()=>{});}catch{}
  actuator=null;
});
const deviceEffects=sequencer((low,high)=>triggers.rumble(low,high),()=>triggers.rumble(0,0));
function playOnGamepad(name,gain){
  const gp=browserPad(),next=gp?.vibrationActuator||gp?.hapticActuators?.[0];
  if(!next?.playEffect)return;
  actuator=next;
  browserEffects.play(envelope(name,gain));
}
function quiet(){
  gate.reset();browserEffects.cancel();
  deviceEffects.cancel();
}
function feel(name,amount=1,title=false){
  if(!level||(!pad.enabled&&!title)||!pad.connected||!foreground())return;
  const gain=level*Math.min(1,amount);
  if(!Number.isFinite(gain)||gain<.01||!gate.accept(name,performance.now()))return;
  if(source==='hid'&&triggers.ready&&deviceEffects.play(envelope(name,gain)))return;
  playOnGamepad(name,gain);
}
function update(){
  const now=performance.now();
  if(!active||!foreground())return false;
  
  const native=triggers.ready&&report&&now-received<900;
  const gp=native?null:browserPad();
  const next=native?'hid':gp?'browser':'';
  if(next!==source){
    quiet();pad.weight(false);
    // A quick tap can precede the first sampled frame.
    if(source||next!=='hid')previous=pressed=released=0;
    pad.samples=[];source=next;
  }
  pad.connected=!!next;
  if(!next){edge=up=mask=0;pad.axes=zero;pad.depth=[0,0];pad.direction='';return false;}
  if(native){
    pad.link=report[0]===2?'Bluetooth':'USB';
    pad.axes=report.slice(2,6).map(v=>axis((v-127.5)/127.5));
    pad.depth=[report[6]/255,report[7]/255];buttons(report[1]);
  }else{
    pad.link='Gamepad';
    pad.axes=gp.axes.slice(0,4).map(axis);pad.depth=[gp.buttons[6].value,gp.buttons[7].value];
    buttons(gp.buttons.reduce((n,b,i)=>n|(i<18&&b.pressed?1<<i:0),0));
  }
  // Invert the look stick once for the title, follow camera and globe.
  pad.axes[2]=-pad.axes[2];
  pad.axes[3]=-pad.axes[3];
  edge=pressed;up=released;mask=previous;pressed=released=0;
  const [x,y]=pad.axes;
  const dir=['up','down','left','right'].find(n=>(mask|edge)&bit(n))||
    (Math.max(Math.abs(x),Math.abs(y))<.55?'':Math.abs(x)>Math.abs(y)?(x<0?'left':'right'):(y<0?'up':'down'));
  pad.direction=dir&&(dir!==priorDir||now>=repeatAt||pad.hit(dir))?dir:'';
  if(pad.direction)repeatAt=now+(dir===priorDir?165:360);
  priorDir=dir;
  return true;
}
function suspend(){
  initialView=false;priorDir=pad.direction='';
  quiet();pad.weight(false);clear();edge=up=0;
}
if(typeof window!=='undefined'){
window.addEventListener('focus',()=>{initialView=false;});
window.addEventListener('blur',suspend);
window.addEventListener('pagehide',suspend);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();});
}

export const pad={
  enabled:false,connected:false,walk:false,feedback:false,link:'',depth:[0,0],axes:zero,samples:[],
  foreground,feel,quiet,
  cues(track,previous,time){if(this.enabled)crossings(track,previous,time,feel);},
  get vibration(){return level;},
  cycleVibration(){
    quiet();level=level===1?.55:level?0:1;
    feel('check');
  },
  watch(){active=true;},
  choose(yes){
    active=this.enabled=yes;
    if(yes)document.body.classList.add('dualsense');
    else suspend();
  },
  update,
  hit:name=>!!(edge&bit(name)),
  lifted:name=>!!(up&bit(name)),
  held:name=>!!(mask&bit(name)),
  // Square jumps, so confirming a nearby prompt can never request a jump.
  motion(){
    if(!this.enabled)return null;
    return this.walk&&this.connected?{axes:this.axes,buttons:[{pressed:this.held('square')}]}:idle;
  },
  weight(on,profile='on'){
    const now=performance.now();
    on=!!(on&&source==='hid'&&triggers.ready&&this.enabled&&this.connected);
    if(loaded===on&&(!on||now<nextLease))return;
    if(!on){this.feedback=false;this.samples=[];}
    const id=++lease;
    loaded=on;nextLease=now+700;
    this.feedback=false;
    triggers.load(on?profile:false).then(ok=>{if(lease===id)this.feedback=ok&&on;});
  }
};
