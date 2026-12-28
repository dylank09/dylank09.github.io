// Scroll-driven globe: Ballydesmond -> Cork -> Limerick -> Dublin -> Sydney, in raw WebGL2.
// The sphere is ray-cast in a full-screen pass; Ireland and the Sydney coast are drawn over it as displaced terrain.
// Relief, depth, colour and lights are small WebP rasters; coastlines are vectors (coast.bin) rasterised at load.
(() => {
  const stage = document.querySelector('.scrolly-stage');
  let canvas = document.getElementById('storyMapCanvas');
  if (!stage || !canvas) return;

  const cards = [...document.querySelectorAll('#scrollyChapters .story-card')];
  const jumps = [...document.querySelectorAll('.map-jump')];
  const hudPlace = document.getElementById('mapHudPlace');
  const hudCoords = document.getElementById('mapHudCoords');
  const stageCol = stage.parentElement;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const ASSETS = './assets/map/';

  // ---------- Geography ----------
  // dist: camera distance in earth radii; tilt: degrees from straight down; turn: compass direction the camera faces;
  // side: label to the left (-1), right (1) or above (0) the pin
  const STOPS = [
    { name: 'Ballydesmond', full: 'Ballydesmond, Co. Cork', lat: 52.1778, lon: -9.2422, dist: 0.05, tilt: 61, turn: 46, side: -1 },
    { name: 'Cork', full: 'Cork City, Ireland', lat: 51.8985, lon: -8.4756, dist: 0.053, tilt: 57, turn: 30, side: 1 },
    { name: 'Limerick', full: 'University of Limerick', lat: 52.6738, lon: -8.5719, dist: 0.062, tilt: 53, turn: 8, side: -1 },
    { name: 'Dublin', full: 'Dublin, Ireland', lat: 53.3498, lon: -6.2603, dist: 0.074, tilt: 52, turn: 12, side: 0 },
    { name: 'Sydney', full: 'Sydney, Australia', lat: -33.8688, lon: 151.2093, dist: 0.078, tilt: 53, turn: 10, side: 1 }
  ];
  const SEAS = [
    ['Atlantic Ocean', 52.75, -11.1, 0.03, 0.3], ['Celtic Sea', 51.05, -7.6, 0.03, 0.4], ['Irish Sea', 53.75, -5.0, 0.05, 0.3],
    ['Indian Ocean', -16, 80, 1.8, 9], ['Pacific Ocean', 12, 152, 1.8, 9], ['Tasman Sea', -34.9, 152.6, 0.03, 0.4]
  ];
  const REGIONS = [
    { key: 'isles', box: [-11.2, 49.6, 2.2, 59.6], mask: 4096, mesh: [-10.8, 51.2, -5.2, 55.6], grid: [240, 300] },
    { key: 'sydney', box: [147.6, -36.8, 154.4, -28.8], mask: 2048, mesh: [148, -36.4, 154, -29.2], grid: [220, 280] }
  ];
  const RELIEF = 7;            // vertical exaggeration of the terrain
  const EARTH_KM = 6371;
  const ARC = 0.15;            // peak height of the flight arc, in earth radii
  const FOV = 34;

  const DEG = Math.PI / 180;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); };
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => mul(a, 1 / Math.hypot(...a));
  const toVec = (lat, lon) => [Math.cos(lat * DEG) * Math.sin(lon * DEG), Math.sin(lat * DEG), Math.cos(lat * DEG) * Math.cos(lon * DEG)];
  const slerp = (a, b, t) => {
    const w = Math.acos(clamp(dot(a, b), -1, 1));
    return w < 1e-9 ? a : add(mul(a, Math.sin((1 - t) * w) / Math.sin(w)), b, Math.sin(t * w) / Math.sin(w));
  };

  STOPS.forEach((s) => { s.v = toVec(s.lat, s.lon); });
  const [DUB, SYD] = [STOPS[3].v, STOPS[4].v];
  const FLIGHT_KM = Math.acos(dot(DUB, SYD)) * EARTH_KM;
  const km = (n) => Math.round(n).toLocaleString('en-IE');
  const coords = (s) => `${Math.abs(s.lat).toFixed(4)}° ${s.lat < 0 ? 'S' : 'N'}, ${Math.abs(s.lon).toFixed(4)}° ${s.lon < 0 ? 'W' : 'E'}`;

  // Point on leg i at t: great circle, lifted in a low arch
  const legLift = (i, t) => {
    if (i === 3) return ARC * Math.pow(Math.sin(Math.PI * t), 0.85);
    return Math.acos(dot(STOPS[i].v, STOPS[i + 1].v)) * 0.6 * t * (1 - t);
  };
  const legPoint = (i, t) => slerp(STOPS[i].v, STOPS[i + 1].v, t);

  // ---------- Scroll progress and camera ----------
  let shown = 0;
  let target = 0;

  const stacked = () => stageCol.offsetWidth > stageCol.parentElement.offsetWidth * 0.8;
  const anchorY = () => stacked() ? lerp(stageCol.getBoundingClientRect().bottom, innerHeight, 0.42) : innerHeight * 0.46;
  // Layout position rather than the card's own rect, which shifts as the active card animates
  const cardY = (el) => { const list = el.parentElement; return list.getBoundingClientRect().top + el.offsetTop - list.offsetTop + el.offsetHeight * 0.42; };

  function progress() {
    const y = anchorY();
    const ys = cards.map(cardY);
    if (y <= ys[0]) return 0;
    for (let i = 0; i < ys.length - 1; i++) if (y <= ys[i + 1]) return i + (y - ys[i]) / Math.max(1, ys[i + 1] - ys[i]);
    return ys.length - 1;
  }

  // Where the travelled line ends: leg index + eased fraction, with a rest at every stop
  const travelled = (p) => {
    const i = Math.min(3, Math.floor(p));
    return i + (i < 3 ? ease(0.1, 0.9, p - i) : ease(0.1, 0.95, p - i));
  };

  function cameraAt(p, aspect) {
    const i = Math.min(3, Math.floor(p)), u = p - i, a = STOPS[i], b = STOPS[i + 1], t = travelled(p) - i;
    let g = legPoint(i, t);
    const far = 1 / Math.sin(Math.atan(Math.tan(FOV / 2 * DEG) * Math.min(1, aspect) * 0.83));
    let dist, tilt = lerp(a.tilt, b.tilt, t), turn = lerp(a.turn, b.turn, t), globe = 0;
    if (i < 3) {
      dist = lerp(a.dist, b.dist, t) * (1 + 0.32 * Math.sin(Math.PI * t));
    } else {
      const z = ease(0, 0.4, u) * (1 - ease(0.62, 1, u));
      dist = Math.exp(lerp(Math.log(lerp(a.dist, b.dist, t)), Math.log(far), z));
      globe = clamp((dist - 0.25) / (far - 0.25));
      globe = globe * globe * (3 - 2 * globe);
      tilt = lerp(tilt, 27, ease(0, 0.9, z));
      turn *= 1 - ease(0, 0.8, z);
      g = legPoint(i, lerp(t, 0.44, 0.5 * ease(0.3, 1, globe))); // at full height, hang back over the middle of the route
    }
    // Aim slides from the surface point to the centre of the earth as the camera pulls back
    const east = unit(cross([0, 1, 0], g)), north = cross(g, east);
    const ahead = add(mul(north, Math.cos(turn * DEG)), east, Math.sin(turn * DEG));
    const back = add(mul(g, Math.cos(tilt * DEG)), ahead, -Math.sin(tilt * DEG));
    const aim = mul(g, 1 - globe), eye = add(aim, back, dist);
    const right = unit(cross(ahead, g)), up = cross(back, right);
    const ty = Math.tan(FOV / 2 * DEG) / Math.min(1, aspect), tx = ty * aspect;
    const near = dist * 0.12, farZ = dist + 3, fwd = mul(back, -1);
    const k = (farZ + near) / (near - farZ), m = 2 * farZ * near / (near - farZ);
    const e = [dot(right, eye), dot(up, eye), dot(fwd, eye)];
    const view = new Float32Array([
      right[0] / tx, up[0] / ty, -k * fwd[0], fwd[0], right[1] / tx, up[1] / ty, -k * fwd[1], fwd[1],
      right[2] / tx, up[2] / ty, -k * fwd[2], fwd[2], -e[0] / tx, -e[1] / ty, k * e[2] + m, -e[2]
    ]);
    return { eye, right, up, fwd, tx, ty, dist, globe, view, head: i + t, leg: i, t, flying: i === 3 && t > 0.001 && t < 0.999 };
  }

  function project(cam, v) {
    const d = add(v, cam.eye, -1), z = dot(d, cam.fwd);
    return { x: (dot(d, cam.right) / (z * cam.tx) * 0.5 + 0.5) * W, y: (0.5 - dot(d, cam.up) / (z * cam.ty) * 0.5) * H, z };
  }
  // Positive when a surface point faces the camera, falling to 0 at the horizon
  const facing = (cam, v) => (dot(v, cam.eye) - 1) / (Math.hypot(...cam.eye) - 1);

  // ---------- Shaders ----------
  const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n';
  const SURFACE = `
uniform sampler2D uMask,uRelief,uDepth,uColour,uLights,uMask0,uRelief0,uHeight0,uLights0,uMask1,uRelief1,uHeight1,uLights1;
uniform vec4 uBox0,uBox1;uniform vec3 uEye,uLight;uniform float uDark,uGlobe,uDist;
const float PI=3.14159265;
float feather(vec2 r,float s){vec2 e=min(r,1.-r);return smoothstep(0.,s,min(e.x,e.y));}
// B-spline sampling hides the texel grid when the world relief is magnified
float smoothTex(sampler2D m,vec2 uv,vec2 size,float lod){
  vec2 p=uv*size-.5,f=fract(p);p-=f;
  vec2 a=(1.-f)*(1.-f)*(1.-f)/6.,b=(4.-6.*f*f+3.*f*f*f)/6.,d=f*f*f/6.,c=1.-a-b-d,g=a+b,h=c+d;
  vec2 l=(p+b/g-.5)/size,u=(p+d/h+1.5)/size;
  return (textureLod(m,l,lod).r*g.x+textureLod(m,vec2(u.x,l.y),lod).r*h.x)*g.y+(textureLod(m,vec2(l.x,u.y),lod).r*g.x+textureLod(m,u,lod).r*h.x)*h.y;
}
vec2 toLL(vec3 p){return vec2(atan(p.x,p.z),atan(p.y,length(p.xz)))*180./PI;}
// Coast mask plus two wider averages of it (from its mip levels) for shore glow and land shadow
vec4 coast(sampler2D m,vec2 uv,vec2 dx,vec2 dy,vec2 off,float size,float texel,float glow){
  vec2 c=textureGrad(m,uv,dx,dy).rg;
  float l=log2(max(1.,glow*.5/texel)),k=1.4*exp2(l)/size,b=0.;
  for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1)-.5;b+=textureLod(m,uv+o*k,l).r*.25;}
  return vec4(c,b,textureLod(m,uv+off,max(0.,l-1.)).r);
}
vec3 surface(vec2 ll,vec3 n,vec3 v){
  vec2 gx=dFdx(ll),gy=dFdy(ll);
  gx.x-=360.*round(gx.x/360.);gy.x-=360.*round(gy.x/360.);
  vec2 uv=vec2(ll.x/360.+.5,.5-ll.y/180.),s=vec2(1./360.,-1./180.),dx=gx*s,dy=gy*s;
  // Shore glow width in km grows with the view so it stays a constant size on the page
  float glow=clamp(uDist*150.,9.,260.);
  float cl=max(.2,cos(ll.y*PI/180.));
  vec2 offD=vec2(-.6/cl,.6)*glow*.12/111.;
  vec4 m=coast(uMask,uv,dx,dy,offD*s,4096.,9.8,glow);
  float near=1.-smoothstep(.22,.9,uDist),high=0.,known=0.;
  float relief=near>0.?smoothTex(uRelief,uv,vec2(3072.,1536.),0.):textureGrad(uRelief,uv,dx,dy).r,light=uDark>0.?textureGrad(uLights,uv,dx,dy).r:0.;
  for(int i=0;i<2;i++){
    vec4 b=i==0?uBox0:uBox1;vec2 k=1./(b.zw-b.xy),r=(ll-b.xy)*k;r.y=1.-r.y;k.y=-k.y;
    float w=feather(r,.05);if(w<=0.)continue;
    float z=feather(r,.16)*near;known=max(known,z*(1.-smoothstep(.12,.4,uDist)));
    vec2 a=gx*k,c=gy*k;float q=(b.w-b.y)*111.;
    if(i==0){m=mix(m,coast(uMask0,r,a,c,offD*k,4096.,q/4096.,glow),w);relief=mix(relief,textureGrad(uRelief0,r,a,c).r,z);high=mix(high,textureGrad(uHeight0,r,a,c).r,w);if(uDark>0.)light=mix(light,textureGrad(uLights0,r,a,c).r,w);}
    else{m=mix(m,coast(uMask1,r,a,c,offD*k,2048.,q/2048.,glow),w);relief=mix(relief,textureGrad(uRelief1,r,a,c).r,z);high=mix(high,textureGrad(uHeight1,r,a,c).r,w);if(uDark>0.)light=mix(light,textureGrad(uLights1,r,a,c).r,w);}
  }
  float edge=max(fwidth(m.r)*.75,.02),land=smoothstep(.5-edge,.5+edge,m.r);
  float line=(1.-smoothstep(edge,edge*2.6,abs(m.r-.5)));
  relief=(relief-.5)*2.;
  float depth=textureGrad(uDepth,uv,dx,dy).r;
  vec3 tint=textureGrad(uColour,uv,dx,dy).rgb;
  vec3 lo,hi,ground,sea,shore,ink;
  float grey=dot(tint,vec3(.3,.59,.11));
  if(uDark<.5){
    ground=mix(vec3(.905,.872,.79),tint*vec3(1.,.965,.88),.62)*.955;
    ground=mix(ground,vec3(dot(ground,vec3(.3,.59,.11))),.12);
    sea=mix(vec3(.705,.775,.79),vec3(.485,.585,.635),depth);
    shore=vec3(.845,.88,.865);ink=vec3(.33,.36,.36);
    // Hypsometric tint where heights are loaded: sage lowland, buff slopes, umber summits
    vec3 hyp=mix(mix(vec3(.80,.815,.68),vec3(.905,.86,.72),smoothstep(.1,.42,high)),vec3(.79,.69,.555),smoothstep(.42,.85,high));
    ground=mix(ground,hyp,known*.78);
    ground*=1.+relief*(relief>0.?.42:.95);
    ground=mix(ground,vec3(1.,.985,.93),max(0.,relief)*.35);
    ground=mix(ground,ground*vec3(.86,.9,1.),max(0.,-relief)*.6);
    sea*=1.+relief*.3;
  }else{
    ground=mix(vec3(.165,.19,.225),tint*vec3(.2,.225,.262),.6);
    sea=mix(vec3(.058,.088,.125),vec3(.026,.038,.06),depth);
    shore=vec3(.105,.165,.215);ink=vec3(.3,.42,.5);
    ground*=mix(1.,.86+.5*high,known);
    ground*=1.+relief*(relief>0.?1.5:1.05);
    sea*=1.+relief*.5;
  }
  sea=mix(sea,shore,smoothstep(.02,.5,m.b)*.72);
  sea*=1.-smoothstep(.2,.9,m.a)*(uDark<.5?.2:.45);
  ground=mix(ground,mix(sea,shore,.25),clamp(m.g,0.,1.)*.75);
  vec3 c=mix(sea,ground,land);
  c=mix(c,ink,line*(uDark<.5?.5:.42)*(1.-.5*uGlobe)*smoothstep(-.1,.5,dot(n,v)));
  // Graticule: 10 degrees from afar, 1 degree close in
  float cs=mix(1.,10.,step(.35,uDist)),ga=smoothstep(.0,.12,abs(uDist-.35)/.35);
  vec2 g=ll/cs,gw=vec2(length(vec2(gx.x,gy.x)),length(vec2(gx.y,gy.y)))/cs,gl=1.-smoothstep(gw*.45,gw*1.25,abs(fract(g-.5)-.5));
  if(abs(ll.y)>80.5)gl.x=0.;
  c=mix(c,uDark<.5?vec3(.24,.31,.35):vec3(.55,.68,.78),max(gl.x,gl.y)*ga*(uDark<.5?.13:.075)*(1.-.5*land));
  // Form light on the whole globe, faded out close in where the relief carries the lighting
  float d=dot(n,uLight),f=mix(1.,uDark<.5?mix(.66,1.07,smoothstep(-.35,.95,d)):mix(.4,1.3,smoothstep(-.3,1.,d)),uGlobe);
  c*=f;
  vec3 h=normalize(uLight+v);
  c+=(uDark<.5?vec3(.16,.15,.13):vec3(.05,.065,.08))*pow(max(dot(n,h),0.),38.)*(1.-land*.8)*uGlobe;
  if(uDark>.5){light=pow(light,1.9);c+=mix(vec3(.95,.56,.24),vec3(1.,.88,.68),light)*light*mix(.74*(1.+relief*.6),1.9,uGlobe)*(.3+.7*land);}
  float rim=pow(1.-max(dot(n,v),0.),mix(5.,3.6,uGlobe));
  return mix(c,uDark<.5?vec3(.86,.905,.92):vec3(.15,.225,.3),rim*(uDark<.5?.82:.6)*(uDark<.5?1.:mix(1.,smoothstep(-.6,.8,d),uGlobe)));
}
float grain(vec2 p){return (fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))))-.5)/255.;}
`;
  const SKY_VS = `${HEAD}out vec2 q;void main(){q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(q,1.,1.);}`;
  const SKY_FS = `${HEAD}${SURFACE}
in vec2 q;out vec4 o;uniform vec3 uRight,uUp,uFwd;uniform vec2 uTan;uniform float uAlt;
void main(){
  vec3 d=normalize(uFwd+uRight*q.x*uTan.x+uUp*q.y*uTan.y);
  float b=dot(uEye,d),e=dot(uEye,uEye)-1.,h=b*b-e;
  vec3 p=uEye+d*(-b-sqrt(max(h,0.)));
  vec3 n=normalize(h>0.&&b<0.?p:uEye-d*b),c=surface(toLL(n),n,-d);
  float r=length(uEye-d*b)-1.;
  vec3 bg=uDark<.5?mix(vec3(.978,.973,.958),vec3(.925,.918,.895),smoothstep(.1,1.6,length(q-vec2(-.25,.35)))):mix(vec3(.05,.06,.08),vec3(.03,.034,.046),smoothstep(0.,1.5,length(q)));
  float scale=mix(.35,1.,uGlobe),lit=mix(1.,uDark<.5?.45+.65*smoothstep(-.5,.8,dot(n,uLight)):.08+.92*smoothstep(-.55,.75,dot(n,uLight)),uGlobe);
  vec3 air=uDark<.5?vec3(.68,.785,.83):vec3(.26,.4,.5);
  float a=(exp(-max(r,0.)/(.011*scale))*(uDark<.5?.75:.62)+exp(-max(r,0.)/(.045*scale))*(uDark<.5?.28:.17))*lit;
  bg=mix(bg,air,clamp(a,0.,1.));
  float w=fwidth(r),in_=b<0.?1.-smoothstep(-w,w*.4,r):0.;
  o=vec4(mix(bg,c,in_)+grain(gl_FragCoord.xy),1.);
}`;
  const LAND_VS = `${HEAD}uniform mat4 uView;uniform vec4 uMesh,uBox;uniform ivec2 uGrid;uniform sampler2D uHeight;uniform float uRise;out vec2 ll;out vec3 p;
void main(){
  int c=gl_VertexID%(uGrid.x+1),r=gl_VertexID/(uGrid.x+1);vec2 t=vec2(c,r)/vec2(uGrid);
  ll=mix(uMesh.xy,uMesh.zw,t);vec2 uv=(ll-uBox.xy)/(uBox.zw-uBox.xy);uv.y=1.-uv.y;
  float h=textureLod(uHeight,uv,0.).r;vec2 e=min(t,1.-t);h=h*h*smoothstep(0.,.04,min(e.x,e.y));
  vec2 a=radians(ll);p=vec3(cos(a.y)*sin(a.x),sin(a.y),cos(a.y)*cos(a.x))*(1.+h*uRise);
  gl_Position=uView*vec4(p,1.);
}`;
  const LAND_FS = `${HEAD}${SURFACE}in vec2 ll;in vec3 p;out vec4 o;void main(){o=vec4(surface(ll,normalize(p),normalize(uEye-p))+grain(gl_FragCoord.xy),1.);}`;

  // Hides fragments whose sight line passes through the sphere
  const HIDE = `uniform vec3 uEye;float seen(vec3 p){vec3 d=p-uEye;float a=dot(d,d),b=dot(uEye,d),c=dot(uEye,uEye)-.9985,h=b*b-a*c;if(h<=0.)return 1.;float t=(-b-sqrt(h))/a;return t>1.||t<0.?1.:0.;}`;
  const LINE_VS = `${HEAD}layout(location=0)in vec3 A;layout(location=1)in vec3 B;layout(location=2)in vec2 S;
uniform mat4 uView;uniform vec2 uRes;uniform float uWidth;out vec3 p;out float t;out float side;
void main(){p=A;t=S.x;side=S.y;vec4 a=uView*vec4(A,1.),b=uView*vec4(B,1.);
  vec2 d=(b.xy/b.w-a.xy/a.w)*uRes;d=length(d)>1e-6?normalize(d):vec2(1.,0.);
  a.xy+=vec2(-d.y,d.x)*side*uWidth/uRes*a.w;gl_Position=a;}`;
  const LINE_FS = `${HEAD}${HIDE}in vec3 p;in float t;in float side;out vec4 o;uniform float uHead,uWidth,uFrom,uAlpha,uShade;uniform vec3 uInk,uPlan;
void main(){
  float s=abs(side),done=step(t,uHead),w=uWidth-1.; // the ribbon is one pixel wider than the line, for a soft edge
  float a=uShade>.5?(1.-s)*(1.-s)*done:clamp((done>.5?w:max(.5,w*.4))+.5-s*uWidth,0.,1.);
  vec3 c=uShade>.5?vec3(0.):done>.5?uInk*mix(1.,1.08-.5*smoothstep(-.2,.9,-side),clamp(w-1.,0.,1.))+.16*exp(-pow((side-.25)*4.,2.)):uPlan;
  a*=uAlpha*(done>.5?1.:.62)*step(uFrom,t)*seen(p);
  if(a<.004)discard;o=vec4(c*a,a);
}`;
  // Pins are drawn in screen space from their projected foot and head, so they stay sharp at every distance
  const PIN_VS = `${HEAD}uniform vec2 uRes,uFoot,uTop;uniform float uR;out vec2 q;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);q=mix(min(uFoot,uTop)-uR*3.,max(uFoot,uTop)+uR*3.+vec2(length(uTop-uFoot),0.),c);gl_Position=vec4(q/uRes*2.-1.,0.,1.);}`;
  const PIN_FS = `${HEAD}in vec2 q;out vec4 o;uniform vec2 uFoot,uTop;uniform float uR,uAlpha,uDark;uniform vec3 uInk;
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
void main(){
  vec2 fall=uFoot+vec2(length(uTop-uFoot)*.8,-length(uTop-uFoot)*.22);
  float sh=max(.4*(1.-smoothstep(0.,uR*.5,seg(q,uFoot,fall))),.42*(1.-smoothstep(uR*.4,uR*1.5,length((q-fall)*vec2(1.,1.5)))));
  float stem=1.-smoothstep(uR*.13,uR*.13+1.,seg(q,uFoot,uTop)),d=length(q-uTop),ball=1.-smoothstep(uR-.7,uR+.5,d);
  vec2 k=(q-uTop)/uR;float z=sqrt(max(0.,1.-dot(k,k)));vec3 n=vec3(k,z);
  float l=.62+.5*max(0.,dot(n,normalize(vec3(-.5,.65,.6)))),g=pow(max(0.,dot(n,normalize(vec3(-.35,.5,.8)))),40.);
  vec4 c=vec4(0.,0.,0.,sh*mix(.7,1.,uDark));
  vec3 st=uDark>.5?vec3(.75,.78,.82):vec3(.3,.32,.34);c=mix(c,vec4(st,1.),stem);c=mix(c,vec4(uInk*l+g*.6,1.),ball);
  o=vec4(c.rgb*c.a,c.a)*uAlpha;if(o.a<.004)discard;
}`;
  const PLANE_VS = `${HEAD}layout(location=0)in vec4 A;uniform mat4 uView,uModel;out vec3 p;out float k;void main(){vec4 w=uModel*vec4(A.xyz,1.);p=w.xyz;k=A.w;gl_Position=uView*w;}`;
  const PLANE_FS = `${HEAD}in vec3 p;in float k;out vec4 o;uniform vec3 uEye,uLight,uInk;uniform float uDark,uAlpha;uniform mat4 uModel;
void main(){
  vec3 n=normalize(cross(dFdx(p),dFdy(p))),v=normalize(uEye-p);if(dot(n,v)<0.)n=-n;
  vec3 up=normalize(uModel[1].xyz),c=k>1.5?vec3(.42,.45,.5):k>.5?uInk:vec3(.97,.965,.95);
  float d=max(0.,dot(n,uLight)),s=.5+.5*dot(n,up);
  c*=mix(uDark>.5?.42:.55,1.,s)*.72+d*.36;c+=pow(max(0.,dot(n,normalize(uLight+v))),30.)*.25;
  o=vec4(min(c,1.),1.)*uAlpha;
}`;
  const SHADOW_VS = `${HEAD}uniform mat4 uView,uModel;out vec2 q;out vec3 p;void main(){q=vec2(gl_VertexID&1,gl_VertexID>>1)*1.6-.8;vec4 w=uModel*vec4(q.x,0.,q.y,1.);p=w.xyz;gl_Position=uView*w;}`;
  const SHADOW_FS = `${HEAD}${HIDE}in vec2 q;in vec3 p;out vec4 o;uniform float uAlpha,uSoft;
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
void main(){vec2 m=vec2(abs(q.x),q.y);
  float d=min(seg(m,vec2(0.,-.42),vec2(0.,.44))-.04,min(seg(m,vec2(0.,.08),vec2(.46,-.18))-.04,seg(m,vec2(0.,-.4),vec2(.17,-.47))-.02));
  float a=(1.-smoothstep(-uSoft*.3,uSoft,d))*uAlpha*seen(p);if(a<.004)discard;o=vec4(0.,0.,0.,a);}`;

  // ---------- Aircraft: lofted sections, nose along +z, one unit long ----------
  function aircraft() {
    const out = [];
    const tri = (k, ...v) => v.forEach((p) => out.push(...p, k));
    const loft = (rings, k) => {
      for (let i = 0; i < rings.length - 1; i++) for (let j = 0, n = rings[0].length; j < n; j++) {
        const a = rings[i][j], b = rings[i][(j + 1) % n], c = rings[i + 1][j], d = rings[i + 1][(j + 1) % n];
        tri(k, a, b, d); tri(k, a, d, c);
      }
    };
    const tube = (x, y, profile, n, k) => loft(profile.map(([z, r, dy = 0]) => Array.from({ length: n }, (_, j) => [x + r * Math.cos(j / n * 2 * Math.PI), y + dy + r * Math.sin(j / n * 2 * Math.PI), z])), k);
    // Wing section at a point: leading edge, crown, trailing edge, underside
    const foil = ([x, y, z], chord, thick, vertical) => [[0, 0, 0], [0, thick, -0.35 * chord], [0, 0, -chord], [0, -thick, -0.35 * chord]].map(([, t, dz]) => vertical ? [x + t, y, z + dz] : [x, y + t, z + dz]);
    tube(0, 0, [[0.5, 0.002, -0.012], [0.485, 0.018, -0.008], [0.45, 0.034, -0.003], [0.39, 0.046], [0.3, 0.05], [-0.18, 0.05], [-0.32, 0.038, 0.01], [-0.43, 0.02, 0.024], [-0.5, 0.004, 0.034]], 18, 0);
    for (const s of [-1, 1]) {
      loft([foil([s * 0.03, -0.022, 0.15], 0.22, 0.013), foil([s * 0.17, -0.008, 0.04], 0.13, 0.009), foil([s * 0.46, 0.024, -0.14], 0.05, 0.004), foil([s * 0.485, 0.06, -0.185], 0.028, 0.002)], 0);
      loft([foil([s * 0.012, 0.022, -0.36], 0.1, 0.006), foil([s * 0.175, 0.034, -0.46], 0.04, 0.002)], 0);
      tube(s * 0.155, -0.045, [[0.135, 0.018], [0.13, 0.024], [0.07, 0.025], [0.01, 0.014]], 12, 2);
    }
    loft([foil([0, 0.03, -0.3], 0.15, 0.007, true), foil([0, 0.17, -0.44], 0.065, 0.003, true)], 1);
    return new Float32Array(out);
  }

  // ---------- GL state ----------
  let gl, prog, tex, lines, planeVao, planeCount, emptyVao, meshes;
  let W = 0, H = 0, maxDpr = 2;
  let ready = false, loading = false, onScreen = false, frame = 0, last = 0, slow = 0;

  function program(vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
      throw new Error(gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join('\n'));
    }
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const info = gl.getActiveUniform(p, i), at = gl.getUniformLocation(p, info.name);
      const set = {
        [gl.FLOAT]: (v) => gl.uniform1f(at, v), [gl.FLOAT_VEC2]: (v) => gl.uniform2fv(at, v), [gl.FLOAT_VEC3]: (v) => gl.uniform3fv(at, v),
        [gl.FLOAT_VEC4]: (v) => gl.uniform4fv(at, v), [gl.FLOAT_MAT4]: (v) => gl.uniformMatrix4fv(at, false, v),
        [gl.INT_VEC2]: (v) => gl.uniform2iv(at, v), [gl.SAMPLER_2D]: (v) => gl.uniform1i(at, v)
      }[info.type];
      u[info.name] = set;
    }
    return { use: (values) => { gl.useProgram(p); for (const k in values) u[k]?.(values[k]); } };
  }

  function texture(source, internal, format, wrap) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, format, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  }

  // coast.bin: per layer a path count, then per path a point count and zigzag varint deltas
  async function coastLayers() {
    const bytes = new Uint8Array(await (await fetch(`${ASSETS}coast.bin`)).arrayBuffer());
    let at = 0;
    const uint = () => { let v = 0, s = 0, b; do { b = bytes[at++]; v |= (b & 127) << s; s += 7; } while (b > 127); return v; };
    const int = () => { const v = uint(); return v & 1 ? -(v + 1) / 2 : v / 2; };
    return [50, 50, 1000, 1000, 1000, 1000, 1000, 1000].map((q) => Array.from({ length: uint() }, () => {
      const pts = new Float32Array(uint() * 2);
      for (let i = 0, x = 0, y = 0; i < pts.length; i += 2) { x += int(); y += int(); pts[i] = x / q; pts[i + 1] = y / q; }
      return pts;
    }));
  }
  const trace = (ctx, paths, X, Y) => {
    ctx.beginPath();
    for (const p of paths) for (let i = 0; i < p.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](X(p[i]), Y(p[i + 1]));
  };
  // Red: land coverage. Green: rivers.
  function maskCanvas(w, h, [x0, y0, x1, y1], land, lakes, rivers) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d', { alpha: false, willReadFrequently: true });
    const X = (v) => (v - x0) / (x1 - x0) * w, Y = (v) => (y1 - v) / (y1 - y0) * h;
    ctx.fillStyle = '#f00'; trace(ctx, land, X, Y); ctx.fill();
    ctx.fillStyle = '#000'; trace(ctx, lakes, X, Y); ctx.fill();
    if (rivers) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#0f0'; ctx.lineJoin = 'round'; ctx.lineWidth = h / ((y1 - y0) * 111) * 0.75;
      trace(ctx, rivers, X, Y); ctx.stroke();
    }
    return c;
  }

  // Ribbons: raised line and its shadow on the ground, which falls to the south-east and drifts further off as the line climbs
  function ribbon(point) {
    const data = [], counts = [];
    for (let leg = 0; leg < 4; leg++) {
      const n = leg === 3 ? 360 : 60;
      for (let i = 0; i <= n; i++) {
        const t = i / n, a = point(leg, t), b = point(leg, t + 0.002);
        for (const side of [-1, 1]) data.push(...a, ...b, leg + Math.min(t, 0.99999), side);
      }
      counts.push((n + 1) * 2);
    }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([loc, size, off]) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 32, off); });
    return { vao, counts };
  }
  const flightAt = (leg, t) => mul(legPoint(leg, t), 1.0006 + legLift(leg, clamp(t)));
  const groundAt = (leg, t) => {
    const g = legPoint(leg, t), east = unit(cross([0, 1, 0], g)), north = cross(g, east), k = legLift(leg, clamp(t)) * 0.45;
    return mul(unit(add(add(g, east, k), north, -k)), 1.0007);
  };

  function terrain({ grid: [nx, ny] }) {
    const idx = new Uint32Array(nx * ny * 6);
    for (let y = 0, k = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const a = y * (nx + 1) + x, b = a + nx + 1;
      idx.set([a, a + 1, b, b, a + 1, b + 1], k); k += 6;
    }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    return { vao, count: idx.length };
  }

  const breathe = () => new Promise((r) => setTimeout(r, 16));

  async function load() {
    if (loading || ready) return;
    loading = true;
    try {
      gl = gl || canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
      if (!gl) return await fallback();
      const image = async (name) => createImageBitmap(await (await fetch(`${ASSETS}${name}.webp`)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
      const names = ['world-relief', 'world-depth', 'world-colour', 'world-lights', ...REGIONS.flatMap((r) => ['relief', 'height', 'lights'].map((k) => `${r.key}-${k}`))];
      const [layers, ...images] = await Promise.all([coastLayers(), ...names.map(image)]);
      // One upload per frame so scrolling stays smooth while the section warms up
      const slots = { 'world-relief': 'uRelief', 'world-depth': 'uDepth', 'world-colour': 'uColour', 'world-lights': 'uLights' };
      REGIONS.forEach((r, i) => ['Relief', 'Height', 'Lights'].forEach((k) => { slots[`${r.key}-${k.toLowerCase()}`] = `u${k}${i}`; }));
      const small = Math.min(screen.width, screen.height) < 600 ? 2 : 1;
      tex = {};
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      for (const [i, name] of names.entries()) {
        const colour = name === 'world-colour';
        tex[slots[name]] = texture(images[i], colour ? gl.RGB8 : gl.R8, colour ? gl.RGB : gl.RED, name.startsWith('world'));
        images[i].close();
        await breathe();
      }
      tex.uMask = texture(maskCanvas(4096, 2048, [-180, -90, 180, 90], layers[0], layers[1]), gl.RG8, gl.RG, true);
      for (const [i, r] of REGIONS.entries()) {
        await breathe();
        tex[`uMask${i}`] = texture(maskCanvas(r.mask / small, r.mask / small, r.box, ...layers.slice(2 + i * 3, 5 + i * 3)), gl.RG8, gl.RG, false);
      }
      await breathe();
      prog = {
        sky: program(SKY_VS, SKY_FS), land: program(LAND_VS, LAND_FS), line: program(LINE_VS, LINE_FS),
        pin: program(PIN_VS, PIN_FS), plane: program(PLANE_VS, PLANE_FS), shadow: program(SHADOW_VS, SHADOW_FS)
      };
      meshes = REGIONS.map(terrain);
      lines = { air: ribbon(flightAt), ground: ribbon(groundAt) };
      emptyVao = gl.createVertexArray();
      planeVao = gl.createVertexArray();
      gl.bindVertexArray(planeVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      const plane = aircraft();
      planeCount = plane.length / 4;
      gl.bufferData(gl.ARRAY_BUFFER, plane, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      ready = true;
      resize();
      shown = target = progress();
      kick();
      canvas.classList.add('is-ready');
    } catch (err) {
      if (!gl || !gl.isContextLost()) { console.warn('Globe unavailable, showing a flat map.', err); await fallback(); }
    } finally {
      loading = false;
    }
  }

  // ---------- Drawing ----------
  function draw(cam) {
    const dark = getTheme() === 'dark', dpr = canvas.width / W, res = [canvas.width, canvas.height];
    const light = unit(add(add(mul(cam.right, -0.55), cam.up, 0.62), cam.fwd, -0.72));
    const gold = dark ? [0.97, 0.69, 0.12] : [0.93, 0.64, 0.05];
    const accent = dark ? [0.22, 0.741, 0.973] : [0.012, 0.412, 0.631];
    gl.viewport(0, 0, ...res);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);

    const shared = {
      uView: cam.view, uEye: cam.eye, uLight: light, uDark: dark ? 1 : 0, uGlobe: cam.globe, uDist: cam.dist, uRes: res,
      uBox0: REGIONS[0].box, uBox1: REGIONS[1].box
    };
    Object.keys(tex).forEach((name, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[name]); shared[name] = i; });

    const rise = 1400 * RELIEF / (EARTH_KM * 1000) * (1 - ease(0.25, 0.9, cam.dist));
    if (rise > 0) {
      const i = cam.leg === 3 && cam.t > 0.5 ? 1 : 0, r = REGIONS[i];
      gl.bindVertexArray(meshes[i].vao);
      prog.land.use({ ...shared, uMesh: r.mesh, uBox: r.box, uGrid: r.grid, uHeight: shared[`uHeight${i}`], uRise: rise });
      gl.drawElements(gl.TRIANGLES, meshes[i].count, gl.UNSIGNED_INT, 0);
    }

    // The sphere and sky go behind the terrain, so no pixel is shaded twice
    gl.bindVertexArray(emptyVao);
    prog.sky.use({ ...shared, uRight: cam.right, uUp: cam.up, uFwd: cam.fwd, uTan: [cam.tx, cam.ty] });
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    const ribbonPass = (r, values) => {
      gl.bindVertexArray(r.vao);
      prog.line.use({ ...shared, uHead: cam.head, uInk: gold, uPlan: dark ? [0.75, 0.8, 0.86] : [0.25, 0.29, 0.33], ...values });
      let at = 0;
      // The long arc only appears once it is about to be flown
      r.counts.forEach((n, leg) => { if (leg < 3 || cam.head > 2.9) gl.drawArrays(gl.TRIANGLE_STRIP, at, n); at += n; });
    };
    const irish = 1 - ease(0.2, 0.9, cam.dist);
    const from = irish > 0 ? 0 : 3;
    gl.disable(gl.DEPTH_TEST);
    ribbonPass(lines.ground, { uShade: 1, uWidth: 4.5 * dpr, uAlpha: dark ? 0.6 : 0.34, uFrom: from });
    ribbonPass(lines.air, { uShade: 0, uWidth: 1.4 * dpr + 1, uAlpha: 1, uFrom: from });

    // Pins
    gl.bindVertexArray(emptyVao);
    const active = Math.round(shown);
    STOPS.forEach((s, i) => {
      const vis = clamp(facing(cam, s.v) * 6) * (i < 3 ? irish : 1);
      s.vis = vis;
      if (vis <= 0) return;
      const foot = project(cam, mul(s.v, 1.0004)), size = i === active ? 1 : 0.8;
      const tall = (17 - 7 * cam.globe) * size * foot.z * cam.ty * 2 / H / Math.max(0.45, Math.sin(Math.acos(clamp(dot(s.v, unit(add(cam.eye, s.v, -1))))))), top = project(cam, mul(s.v, 1.0004 + tall));
      s.at = top;
      prog.pin.use({
        ...shared, uFoot: [foot.x * dpr, (H - foot.y) * dpr], uTop: [top.x * dpr, (H - top.y) * dpr], uR: 4.6 * size * dpr, uAlpha: vis,
        uInk: i === active ? accent : cam.head >= i ? gold : dark ? [0.62, 0.67, 0.74] : [0.96, 0.95, 0.92]
      });
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });

    if (cam.flying) {
      const here = flightAt(3, cam.t), next = flightAt(3, cam.t + 0.002), under = groundAt(3, cam.t);
      const z = dot(add(here, cam.eye, -1), cam.fwd), size = (30 + 8 * cam.globe) * z * cam.ty * 2 / H;
      const alpha = ease(0, 0.012, cam.t) * (1 - ease(0.988, 1, cam.t));
      const pose = (pos, ahead, up, k) => {
        const f = unit(ahead), r = unit(cross(up, f)), u = cross(f, r);
        return new Float32Array([...mul(r, k), 0, ...mul(u, k), 0, ...mul(f, k), 0, ...pos, 1]);
      };
      const dir = add(next, here, -1);
      prog.shadow.use({ ...shared, uModel: pose(mul(unit(under), 1.0009), dir, unit(under), size), uAlpha: alpha * (dark ? 0.6 : 0.32), uSoft: 0.05 + 0.6 * legLift(3, cam.t) });
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.bindVertexArray(planeVao);
      prog.plane.use({ ...shared, uModel: pose(here, dir, unit(here), size), uInk: accent, uAlpha: alpha });
      gl.drawArrays(gl.TRIANGLES, 0, planeCount);
    }
  }

  // ---------- Labels and HUD ----------
  const layer = document.createElement('div');
  layer.className = 'map-labels';
  layer.setAttribute('aria-hidden', 'true');
  const label = (text, cls) => { const el = document.createElement('span'); el.textContent = text; el.className = cls; layer.append(el); return el; };
  STOPS.forEach((s) => { s.el = label(s.name, 'map-label'); });
  const seas = SEAS.map(([name, lat, lon, near, far]) => ({ v: toVec(lat, lon), near, far, el: label(name, 'map-label map-label-sea') }));
  canvas.after(layer);

  // Labels fade out under the title row and at the sides rather than being cut off
  const place = (el, w, x, y, alpha) => {
    alpha *= ease(26, 46, y) * ease(-2, 10, x) * ease(-2, 10, W - x - w);
    el.style.opacity = alpha.toFixed(3);
    if (alpha > 0) el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  };
  function drawLabels(cam) {
    const active = Math.round(shown);
    STOPS.forEach((s, i) => {
      s.el.classList.toggle('active', i === active);
      s.w = s.w || s.el.offsetWidth;
      place(s.el, s.w, s.at ? s.at.x - s.w / 2 + s.side * (s.w / 2 + 11) : 0, s.at ? s.at.y - (s.side ? 10 : 28) : 0, (s.vis || 0) * (i < 3 ? 1 - ease(0.1, 0.22, cam.dist) : 1));
    });
    seas.forEach((s) => {
      const q = project(cam, s.v), a = clamp(facing(cam, s.v) * 4 - 1.6) * ease(s.near, s.near * 1.6, cam.dist) * (1 - ease(s.far * 0.6, s.far, cam.dist));
      s.w = s.w || s.el.offsetWidth;
      place(s.el, s.w, q.x - s.w / 2, q.y - 8, q.z > 0 && q.y < H - 70 ? a : 0);
    });
  }

  let hudText = '', activeStep = -1;
  function drawHud(cam) {
    const step = Math.round(shown), s = STOPS[step];
    const [name, note] = cam.flying && cam.t > 0.01 && cam.t < 0.99
      ? ['Dublin → Sydney', `${km(cam.t * FLIGHT_KM)} of ${km(FLIGHT_KM)} km`]
      : [s.full, coords(s)];
    if (name + note !== hudText) {
      hudText = name + note;
      if (hudPlace) hudPlace.textContent = name;
      if (hudCoords) hudCoords.textContent = note;
    }
    if (step !== activeStep) {
      activeStep = step;
      cards.forEach((c, i) => c.classList.toggle('active', i === step));
      jumps.forEach((b, i) => { b.classList.toggle('active', i === step); b.toggleAttribute('aria-current', i === step); });
    }
  }

  // ---------- Loop: runs only while on screen and still catching up with the scroll ----------
  function kick() {
    if (!frame && onScreen) frame = requestAnimationFrame(render);
  }
  function render(now) {
    frame = 0;
    const dt = last ? Math.min(100, now - last) : 16;
    target = progress();
    const gap = target - shown;
    const moving = !calm.matches && ready && Math.abs(gap) > 0.0004;
    shown = moving ? shown + gap * (1 - Math.exp(-dt / 110)) : target;
    const cam = cameraAt(clamp(shown, 0, 4), W / H || 1);
    if (ready) {
      // Step the resolution down if this machine cannot hold the frame rate
      slow = last && dt > 26 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 14 && maxDpr > 1) { maxDpr = Math.max(1, maxDpr - 0.5); slow = 0; resize(); }
      draw(cam);
      drawLabels(cam);
    }
    drawHud(cam);
    last = moving ? now : 0;
    if (moving) kick();
  }

  function resize() {
    W = stage.clientWidth;
    H = stage.clientHeight;
    if (!gl) return;
    const dpr = Math.min(devicePixelRatio || 1, maxDpr), w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }

  // ---------- Flat map for browsers without WebGL2 ----------
  async function fallback() {
    const flat = canvas.cloneNode();
    canvas.replaceWith(flat);
    canvas = flat;
    gl = null;
    const layers = await coastLayers();
    const paint = () => {
      resize();
      const dpr = Math.min(devicePixelRatio || 1, 2), css = getComputedStyle(document.documentElement);
      flat.width = W * dpr; flat.height = H * dpr;
      const ctx = flat.getContext('2d'), dark = getTheme() === 'dark', k = W / 195;
      const X = (lon) => (lon + 25) * k, Y = (lat) => H / 2 - (lat - 24) * k * 1.15;
      ctx.scale(dpr, dpr);
      ctx.fillStyle = dark ? '#0b1119' : '#c3d0d3'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = dark ? '#28313c' : '#e9e2d0'; trace(ctx, layers[0], X, Y); ctx.fill();
      ctx.fillStyle = dark ? '#0b1119' : '#c3d0d3'; trace(ctx, layers[1], X, Y); ctx.fill();
      ctx.strokeStyle = dark ? '#fbbf24' : '#c98a06'; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i <= 100; i++) { const v = legPoint(3, i / 100); ctx.lineTo(X(Math.atan2(v[0], v[2]) / DEG), Y(Math.asin(v[1]) / DEG)); }
      ctx.stroke();
      STOPS.slice(3).forEach((s, i) => {
        ctx.fillStyle = css.getPropertyValue('--accent'); ctx.beginPath(); ctx.arc(X(s.lon), Y(s.lat), 4.5, 0, 7); ctx.fill();
        s.vis = 1; s.at = { x: X(s.lon), y: Y(s.lat) }; s.side = i ? -1 : 1;
        s.w = s.el.offsetWidth; place(s.el, s.w, s.side > 0 ? s.at.x + 9 : s.at.x - s.w - 9, s.at.y - 10, 1);
      });
    };
    paint();
    canvas.classList.add('is-ready');
    addEventListener('resize', paint);
    addEventListener('dk-theme-change', paint);
  }

  // ---------- Wiring ----------
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ready = false; });
  canvas.addEventListener('webglcontextrestored', load);
  new IntersectionObserver((entries, io) => {
    if (entries.some((e) => e.isIntersecting)) { io.disconnect(); load(); }
  }, { rootMargin: '1400px 0px' }).observe(stage);
  new IntersectionObserver((entries) => { onScreen = entries[entries.length - 1].isIntersecting; kick(); }).observe(stage);
  new ResizeObserver(() => { resize(); kick(); }).observe(stage);
  addEventListener('scroll', kick, { passive: true });
  addEventListener('dk-theme-change', kick);
  jumps.forEach((btn) => btn.addEventListener('click', () => {
    const card = cards[+btn.dataset.step];
    if (card) scrollTo({ top: scrollY + cardY(card) - anchorY(), behavior: calm.matches ? 'auto' : 'smooth' });
  }));
  resize();
})();
