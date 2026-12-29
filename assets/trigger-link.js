// Standard Gamepad button order. Only gameplay axes/buttons leave the server.
// Packet layouts: SDL_hidapi_ps5.c and Linux drivers/hid/hid-playstation.c.
function decode(data){
  const bt=data[0]===0x31 && data.length>=78;
  const basic=data[0]===1 && data.length===10;
  if(!bt&&!basic&&!(data[0]===1&&data.length>=64))return;
  const i=bt?2:1, b=i+(basic?4:7), t=i+(basic?7:4);
  const hat=data[b]&15, face=data[b]>>4, keys=data[b+1];
  let mask=(face&1)<<2 | (face&6)>>1 | (face&8) | keys<<4;
  if(hat<8)mask|=[1,9,8,10,2,6,4,5][hat]<<12;
  if(data[b+2]&2)mask|=1<<17;
  return [bt||basic?2:1,mask,data[i],data[i+1],data[i+2],data[i+3],data[t],data[t+1]];
}

function checksum(bytes){
  let crc=-1;
  for(const byte of [0xa2,...bytes]){
    crc^=byte;
    for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
  }
  return ~crc>>>0;
}
function resistance(bluetooth,seq,on,motors){
  const packet=new Uint8Array(bluetooth?78:48), view=new DataView(packet.buffer), base=bluetooth?3:1;
  if(bluetooth)packet.set([0x31,(seq&15)<<4,0x10]);
  else packet[0]=2;
  // Standard compatible rumble, right/high then left/low. Masking the
  // trigger fields out keeps a short pulse from releasing a loaded bar.
  if(motors){
    packet[base]=0x03;
    const byte=value=>Math.round(Math.max(0,Math.min(1,value))*255);
    packet[base+2]=byte(motors[1]);packet[base+3]=byte(motors[0]);
  }
  if(on!==null)packet[base]|=0x0c;
  for(const start of [base+10,base+21]){
    if(on===null)break;
    // Patrol leaves the aim trigger free. Each shot briefly loads R2.
    if(on==='patrol'&&start===base+21){packet[start]=0x05;continue;}
    packet[start]=on?0x21:0x05;
    if(!on)continue;
    // Leave the first tenth free, build resistance over the middle of the stroke.
    const zones=[0,1,2,3,4,4,4,4,3,3];
    let enabled=0,force=0;
    zones.forEach((v,i)=>{if(v){enabled|=1<<i;force|=(v-1)<<(3*i);}});
    view.setUint16(start+1,enabled,true);view.setUint32(start+3,force,true);
  }
  if(bluetooth)view.setUint32(74,checksum(packet.subarray(0,74)),true);
  return packet;
}

// Optional WebHID output. Ordinary controls never prompt for a device.
// No controller reports are sent over the network.
export {decode,resistance};
let device=null,mode=0,sequence=0,listener=()=>{},power=null,profile=false;
function input(event){
  if(event.device!==device)return;
  const raw=new Uint8Array(event.data.byteLength+1);
  raw[0]=event.reportId;
  raw.set(new Uint8Array(event.data.buffer,event.data.byteOffset,event.data.byteLength),1);
  const state=decode(raw);
  if(!state)return;
  const initial=mode===0;
  mode=state[0];listener(state);
  if(initial)triggers.change?.();
}
function output(target,transport,effect,motors){
  const bytes=resistance(transport===2,sequence++,effect,motors);
  return target.sendReport(bytes[0],bytes.subarray(1));
}
async function write(effect,motors){
  const current=device;
  if(!current?.opened||!mode)return false;
  try{
    await output(current,mode,effect,motors);
    return current===device;
  }catch{
    if(current===device)await triggers.close();
    return false;
  }
}
export const triggers={
  get supported(){return !!globalThis.navigator?.hid?.requestDevice;},
  get ready(){return !!device?.opened&&mode!==0;},
  get type(){return mode===2?'Bluetooth':mode===1?'USB':'Gamepad';},
  listen(callback){listener=callback;},
  async connect(){
    const filters=[0x0ce6,0x0df2].map(productId=>({vendorId:0x054c,productId}));
    const [pad]=await navigator.hid.requestDevice({filters});
    if(!pad)return;
    if(!filters.some(f=>pad.vendorId===f.vendorId&&pad.productId===f.productId))return;
    if(!pad.opened)await pad.open();
    device=pad;mode=0;sequence=0;
    pad.addEventListener('inputreport',input);
    for(let i=0;i<35&&!this.ready&&device===pad;i++)await new Promise(r=>setTimeout(r,40));
    if(!this.ready||!(await write(false,[0,0]))){
      await this.close();throw Error('Controller unavailable');
    }
  },
  async close(){
    const current=device,transport=mode;
    device=null;mode=0;profile=false;power=null;
    current?.removeEventListener('inputreport',input);
    this.change?.();
    if(current?.opened){
      if(transport)await output(current,transport,false,[0,0]).catch(()=>{});
      await current.close().catch(()=>{});
    }
  },
  load(effect){
    profile=effect;
    return write(profile,power);
  },
  rumble(low,high){
    if(!this.ready)return false;
    power=[low,high];
    write(null,power);
    return true;
  }
};
if(triggers.supported){
  navigator.hid.addEventListener('disconnect',event=>{if(event.device===device)triggers.close();});
  window.addEventListener('pagehide',()=>triggers.close());
  window.addEventListener('blur',()=>{if(profile||power)triggers.load(false);});
}
