// Orthographic cutaway of the island shallows. All distances on the seabed
// use the short side of the viewport, including the width of the breaking surf.
const vertex=`#version 300 es
out vec2 uv;
void main(){
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=vec2(p.x,1.-p.y);
  gl_Position=vec4(p*2.-1.,0.,1.);
}`;
const fragment=`#version 300 es
precision highp float;
in vec2 uv;
uniform vec2 extent;
uniform float time,swell;
uniform sampler2D field;
out vec4 color;
float noise(vec2 p){
  vec2 f=fract(p);
  return texture(field,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;
}
float fbm(vec2 p){
  mat2 r=mat2(1.63,-1.34,1.34,1.63);
  return noise(p)*.54+noise(r*p)*.27+noise(r*r*p)*.13+noise(r*r*r*p)*.06;
}
float edge(float a,float x){
  float w=max(.0004,.68*fwidth(x));
  return smoothstep(a-w,a+w,x);
}
void main(){
  vec2 p=extent*uv;
  float t=time;
  float motion=sin(t*.30);
  vec2 position=p+vec2(.024*motion,.014*cos(t*.37));
  float floorLight=fbm(position*4.2+11.);
  float fine=noise(position*108.);
  float center=1.-smoothstep(.21,.57,length((uv-.5)*vec2(.99,1.19)));
  // Dry sand, wet sand, reef and the deeper channel have different profiles.
  vec2 q=extent-p;
  float coast=min(p.y+.53*p.x-.205,q.y+.65*q.x-.174);
  float shore=coast+.085*(fbm(p*10.)-.54)+.006*(fine-.5);
  float depth=shore+.14*(floorLight-.44);
  vec2 adrift=vec2(t*.012,-.008*t);
  vec2 wind=vec2(noise(p*9.+adrift*5.),noise(p*14.-adrift*5.+14.))-.5;
  float n=fbm((position+wind*.023)*vec2(8.,13.)+adrift*4.);
  float reef=fbm(position*5.2+11.27+.056*wind)+.13*(n-.55);
  vec3 sea=mix(vec3(.123,.507,.560),vec3(.236,.696,.703),smoothstep(.04,.77,floorLight));
  sea+=vec3(.03,.055,.038)*(edge(.4,reef)+edge(.59,reef));
  sea-=vec3(.025,.069,.056)*(1.-edge(.31,reef));
  float shoal=1.-smoothstep(.035,.43,depth);
  sea=mix(sea,vec3(.40,.835,.772),shoal*.93);
  sea=mix(sea,vec3(.63,.888,.766),.72*(1.-edge(.127,depth))+.15*(1.-edge(.195,depth)));
  sea=mix(sea,vec3(.86,.886,.670),.53*(1.-edge(.056,depth)));
  // Broken sunlight on the bed is refracted by two slower swells.
  vec2 warp=vec2(noise(p*5.6+adrift*4.),noise(p*7.9-adrift*5.));
  vec2 caustic=(p+.041*warp+.008*wind)*vec2(.88,1.2);
  vec2 ca=texture(field,caustic+adrift*.82).gb;
  vec2 cb=texture(field,(caustic.yx+wind*.04)*1.21-adrift*.68).bg;
  float lines=pow(max(0.,1.-abs(ca.x-cb.x)),12.);
  float thin=pow(max(0.,1.-abs(ca.y-cb.y)),18.);
  sea+=vec3(.16,.18,.09)*(lines+.48*thin)*(.18+.82*shoal);
  sea=mix(sea,vec3(.402,.755,.733),center*.71);
  // A cool, dappled shadow drifts into the bottom left.
  float shade=1.-smoothstep(-.04,.39,uv.x+1.-uv.y+.42*(n-.5));
  sea*=1.-shade*vec3(.42,.24,.14);
  float swash=shore-.021-.014*sin(1.77*t+p.x*8.+3.7*n)-.008*(n-.5);
  vec3 sand=mix(vec3(.927,.752,.492),vec3(1.,.927,.727),smoothstep(.18,.72,floorLight));
  sand+=vec3(.02,.022,.025)*(fine-.5);
  sand+=.045*(noise(p*57.)-.5)-.10*edge(.94,noise(p*138.));
  sand-=vec3(.06,.099,.085)*edge(-.011,shore);
  sand+=.033*edge(.006,shore);
  vec3 c=mix(sand,sea,edge(0.,swash));
  // Foamy collar, transparent lace and the advancing crest are independent.
  float broken=noise(p*90.+wind*2.-t*.23);
  float froth=n+.35*broken;
  float crest=swash+.005*(broken-.5);
  float foam=1.-edge(.003+.007*froth,abs(crest));
  foam=max(foam,(1.-smoothstep(.0,.034,abs(swash-.01)))*edge(.79,froth));
  float bands=abs(fract(shore*12.7+t*.18+.52*n+.04*broken)-.5);
  foam=max(foam,smoothstep(.012,.035,swash)*(1.-smoothstep(.05,.202,shore))*edge(.55,froth)*(1.-edge(.063,bands)));
  c=mix(c,vec3(.993,.991,.865),foam*.95);
  // A path of glancing light, broken into short, flat brush strokes.
  float sun=1.-smoothstep(.012,.205,abs(uv.x+.48*uv.y-.819+.085*(floorLight-.5)));
  vec2 ripple=vec2(1.,3.45)*(p+vec2(.023*wind.x,.008*wind.y+.19*p.x));
  float glint=noise(ripple*26.-adrift*8.)*.68+noise(ripple*62.+adrift*11.)*.32;
  float light=(.3+.7*sun)*(1.-center*.95)*smoothstep(.012,.08,swash);
  c+=vec3(.18,.174,.089)*light*(.32+edge(.535,n)*.32+edge(.7,n)*.36);
  c=mix(c,vec3(.825,.99,.865),light*.49*edge(.66,glint));
  c=mix(c,vec3(1.,1.,.885),light*edge(.8,glint));
  // The cut between phrases sends a low crest across the same surface.
  if(swell>0. && swell<1.){
    float arc=uv.y+.23*uv.x+.041*cos(7.*uv.x);
    float wake=(arc-mix(1.39,-.18,smoothstep(0.,1.,swell)))*extent.y;
    float d=wake+.05*(n-.5)+.011*(broken-.5);
    float strength=smoothstep(.03,.16,swash);
    float crestLight=1.-smoothstep(.0,.075,abs(d));
    float lip=(1.-edge(.007,abs(d)))*edge(.43,froth);
    lip+=.67*(1.-edge(.004,abs(d-.034)))*edge(.65,froth);
    c=mix(c,vec3(.69,.955,.826),strength*.47*crestLight);
    c=mix(c,vec3(.985,1.,.876),strength*(.77*lip+.22*crestLight*edge(.65,froth)));
  }
  // Fixed grain, so the print texture never boils between frames.
  float grain=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))))-.5;
  color=vec4(c+.036*grain,1.);
}`;

function makeSurface(){
  const target=document.createElement('canvas');
  const gl=target.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'low-power'});
  if(!gl)return null;
  const program=gl.createProgram();
  function attach(type,source){
    const stage=gl.createShader(type);
    gl.shaderSource(stage,source);gl.compileShader(stage);gl.attachShader(program,stage);
    gl.deleteShader(stage);
  }
  attach(gl.VERTEX_SHADER,vertex);attach(gl.FRAGMENT_SHADER,fragment);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    console.warn(gl.getProgramInfoLog(program));return null;
  }
  gl.useProgram(program);
  const extent=gl.getUniformLocation(program,'extent'),clock=gl.getUniformLocation(program,'time');
  const swell=gl.getUniformLocation(program,'swell');
  // One tile carries independent grain and two smooth wave fields.
  const pixels=new Uint8Array(256*256*4);
  let seed=783;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>24;};
  for(let i=0;i<256*256;i++)pixels[i*4]=random();
  for(let channel=1;channel<=2;channel++){
    const n=channel===1?13:19;
    const grid=Uint8Array.from({length:n*n},random);
    for(let i=0;i<256*256;i++){
      const x=(i%256)/256*n,y=(i>>8)/256*n,l=Math.floor(x),b=Math.floor(y);
      const u=x-l,v=y-b;
      const row=j=>grid[j*n+l]*(1-u)+grid[j*n+(l+1)%n]*u;
      pixels[4*i+channel]=row(b)*(1-v)+row((b+1)%n)*v;
    }
  }
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  return {
    paint(g,w,h,t,cut){
      if(gl.isContextLost())return false;
      const ratio=Math.min(1,Math.sqrt(1760000/(g.canvas.width*g.canvas.height)));
      const width=Math.round(g.canvas.width*ratio),height=Math.round(g.canvas.height*ratio);
      if(target.width!==width||target.height!==height){
        target.width=width;target.height=height;gl.viewport(0,0,width,height);
      }
      const s=Math.min(w,h);
      gl.uniform2f(extent,w/s,h/s);gl.uniform1f(clock,t);gl.uniform1f(swell,cut);
      gl.drawArrays(gl.TRIANGLES,0,3);
      g.drawImage(target,0,0,w,h);return true;
    },
    dispose(){gl.getExtension('WEBGL_lose_context')?.loseContext();}
  };
}

let surface;
export function releaseSea(){
  surface?.dispose();surface=undefined;
}
export function drawSea(canvas,w,h,t,cut=0){
  const dpr=Math.min(devicePixelRatio||1,2,2350/Math.max(w,h));
  const width=Math.max(1,Math.round(w*dpr)),height=Math.max(1,Math.round(h*dpr));
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  const g=canvas.getContext('2d');
  g.setTransform(width/w,0,0,height/h,0,0);
  if(surface===undefined)surface=makeSurface();
  if(!surface?.paint(g,w,h,t,cut)){
    const wash=g.createLinearGradient(0,0,w,h);
    for(const [u,c] of [[0,'#ffe7ac'],[.11,'#81dfc7'],[.4,'#67c2b9'],[.83,'#429a9e'],[1,'#93dcc6']])wash.addColorStop(u,c);
    g.fillStyle=wash;g.fillRect(0,0,w,h);
  }
  canopy(g,w,h,t);
}

// Cropped branches, lit from above the bay. The cast shadow travels further
// than the tips of the leaves, like the trees around Gull Point.
export function branch(g,t,shadow){
  const blade=(x,y,a,l,b,hue)=>{
    g.save();g.translate(x,y);g.rotate(a+.028*Math.sin(t*1.7+x*.033));
    g.scale(l/154,b/36);
    const shape=new Path2D('M0 0Q35 -34 88 -26L108 -21L95 -12L114 -19Q140 -10 154 9Q129 6 99 14L67 16L45 13L50 9L40 11Q16 10 0 0Z');
    if(shadow){
      g.fillStyle='#174f53';g.fill(shape);
    }else{
      const tones=[['#347c65','#73b96f','#99cf6f'],['#276759','#539e61','#aacc71'],['#4d9262','#9cc85c','#d2dd77']][hue];
      g.fillStyle=tones[0];g.fill(shape);
      g.save();g.clip(shape);
      const patch=(d,c)=>{g.fillStyle=c;g.fill(new Path2D(d));};
      patch('M0 0Q72 -26 154 9L165 -36L-1 -39Z',tones[1]);
      patch('M32 -8L66 -20L44 -8L77 -13L96 -26L86 -13L114 -9L143 5L85 -8Z',tones[2]);
      patch('M30 -2L78 11L43 -3L93 -6L106 5L104 -6L143 5L72 -10Z',tones[1]);
      patch('M0 -1Q62 -23 139 4Q68 -12 0 3Z','#cee07d');
      g.restore();
      g.lineWidth=1.5;g.strokeStyle='#234d41';g.stroke(shape);
    }
    g.restore();
  };
  blade(18,9,1.3,124,39,1);
  blade(42,8,.93,114,40,0);
  blade(3,10,.5,155,42,1);
  blade(112,-2,.64,110,35,0);
  blade(9,4,.98,90,35,2);
  blade(70,0,.24,127,33,1);
  blade(138,2,.19,150,29,2);
  blade(34,8,.44,109,32,2);
  blade(0,0,.12,171,42,0);
  blade(21,3,.68,90,24,1);
}
function canopy(g,w,h,t){
  const unit=Math.min(w,h)/790;
  for(let corner=0;corner<2;corner++){
    g.save();
    if(corner){g.translate(w,h);g.rotate(Math.PI);}
    g.scale(unit,unit);
    if(corner){g.translate(-21,-3);g.scale(.73,.81);}
    g.translate(-34,-21);g.rotate(.017*Math.cos(t*1.3+corner));
    g.save();g.translate(18+5*Math.sin(t),43+2*Math.cos(t*.8));
    g.globalAlpha*=.125;
    branch(g,t+corner,true);g.restore();
    branch(g,t+corner,false);
    g.restore();
  }
}
