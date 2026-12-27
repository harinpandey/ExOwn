import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// All geometry is original, generated locally. No marketplace photos or private data.
export function buildModel(id) {
  const root = new T.Group(), materials = new Map(), textures = new Map();
  const mat=(color,roughness=.55,metalness=.05)=> {
    const key=[color,roughness,metalness].join("|");
    if(!materials.has(key)) materials.set(key,new T.MeshStandardMaterial({color,roughness,metalness}));
    return materials.get(key);
  };
  const mesh=(geometry,material,x=0,y=0,z=0,parent=root)=>{
    const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
  };
  const box=(w,h,d,x,y,z,material,parent=root,r=.045)=>mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(r,w/3,h/3,d/3)),material,x,y,z,parent);
  const sphere=(r,x,y,z,material,parent=root)=>mesh(new T.SphereGeometry(r,32,20),material,x,y,z,parent);
  const cyl=(r1,r2,h,x,y,z,material,parent=root,n=48)=>mesh(new T.CylinderGeometry(r1,r2,h,n),material,x,y,z,parent);
  const group=(x=0,y=0,z=0,parent=root)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;};
  const rod=(a,b,r,material,parent=root)=>{const start=new T.Vector3(...a),end=new T.Vector3(...b),delta=end.clone().sub(start);const m=cyl(r,r,delta.length(),...start.clone().add(end).multiplyScalar(.5).toArray(),material,parent,24);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return m;};
  const torus=(r,t,x,y,z,material,parent=root)=>mesh(new T.TorusGeometry(r,t,18,72),material,x,y,z,parent);
  const plane=(w,h,x,y,z,material,parent=root)=>mesh(new T.PlaneGeometry(w,h),material,x,y,z,parent);
  const burg=mat("#771d2c",.42,.14),red=mat("#c84430",.4,.18),ivory=mat("#f2dfc1",.72),cream=mat("#fff4dd",.65),dark=mat("#292429",.48,.1),black=mat("#19191e",.38,.2),metal=mat("#a7aaa9",.29,.75),gold=mat("#cba16a",.33,.65),paper=mat("#efe5cf",.86);
  // Seeded material micro-detail: no remote texture downloads or random render differences.
  function texture(kind,base,ink) {
    const key=[kind,base,ink].join("|");if(textures.has(key))return textures.get(key);
    const c=document.createElement("canvas");c.width=c.height=1024;const ctx=c.getContext("2d");
    ctx.fillStyle=base;ctx.fillRect(0,0,1024,1024);
    let n=83;const rnd=()=>{n=(1664525*n+1013904223)>>>0;return n/4294967296;};
    if(kind==="wood"){for(let i=0;i<420;i++){const y=rnd()*1024;ctx.strokeStyle=i%4===0?"#73432a44":"#fff4cf28";ctx.lineWidth=.6+rnd()*3;ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(250,y+20*rnd(),700,y-32*rnd(),1024,y+16*rnd());ctx.stroke();}}
    else if(kind==="cloth"){ctx.strokeStyle="#ffffff20";ctx.lineWidth=1;for(let i=0;i<1024;i+=4){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,1024);ctx.stroke();ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(1024,i);ctx.stroke();}}
    else if(kind==="paper"){ctx.strokeStyle="#8e785c3d";for(let y=0;y<1024;y+=5){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1024,y);ctx.stroke();}}
    for(let i=0;i<11000;i++){ctx.fillStyle=i%2===0?"#00000009":"#ffffff16";ctx.fillRect(rnd()*1024,rnd()*1024,1+rnd()*3,1+rnd()*2);}
    if(ink){ctx.fillStyle="#fff0db";ctx.font="bold 100px sans-serif";ctx.textAlign="center";ctx.fillText(ink,512,520);}
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;textures.set(key,t);return t;
  }
  function textured(kind,base,rough=.8){const map=texture(kind,base);const m=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:kind==="cloth"?.018:kind==="wood"?.009:.004,roughness:rough,metalness:0});materials.set(kind+base,m);return m;}
  const wood=textured("wood","#b98257"),cloth=textured("cloth","#8c2937"),pages=textured("paper","#f5e9d1"),cardboard=textured("paper","#c29361");
  function label(text,bg="#741e2d",fg="#fff1dc",detail="EXOWN / STUDENT LIFE") {
    const c=document.createElement("canvas");c.width=1024;c.height=512;const ctx=c.getContext("2d");
    ctx.fillStyle=bg;ctx.fillRect(0,0,1024,512);ctx.strokeStyle=fg;ctx.globalAlpha=.45;ctx.lineWidth=3;ctx.strokeRect(22,22,980,468);ctx.globalAlpha=1;ctx.fillStyle=fg;ctx.font="bold 86px sans-serif";ctx.textAlign="center";ctx.fillText(text,512,244,920);ctx.font="28px sans-serif";ctx.fillText(detail,512,335,880);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;textures.set("label"+textures.size,tex);const m=new T.MeshStandardMaterial({map:tex,roughness:.7,side:T.DoubleSide});materials.set("label"+materials.size,m);return m;
  }
  function topLabel(w,d,x,y,z,material,parent=root){const m=plane(w,d,x,y,z,material,parent);m.rotation.x=-Math.PI/2;return m;}
  function movingBox(parent=root,x=0,y=0,z=0,color=cardboard) {
    const g=group(x,y,z,parent),w=1.65,h=1.04,d=1.22;
    box(w,.08,d,0,-h/2,0,color,g);box(w,h,.075,0,0,d/2,color,g);box(w,h,.075,0,0,-d/2,color,g);box(.075,h,d,-w/2,0,0,color,g);box(.075,h,d,w/2,0,0,color,g);
    plane(1.1,.47,0,-.08,d/2+.043,label("ExOwn","#781e2d"),g);
    const a=group(0,h/2,-d/2,g),b=group(0,h/2,d/2,g);box(w,.045,d/2,0,0,d/4,color,a);box(w,.045,d/2,0,0,-d/4,color,b);
    for(let i=0;i<3;i++){box(1.14,.14,.75,0,-.4+i*.15,0,[burg,ivory,dark][i],g);box(1.09,.105,.7,0,-.4+i*.15,.03,pages,g);}
    return {g,apply:on=>{a.rotation.x=on?-1.9:0;b.rotation.x=on?1.9:0;}};
  }
  function book(parent,x,y,z,cover=burg,w=1.42,d=1.0){
    const g=group(x,y,z,parent);box(w,.045,d,0,-.10,0,cover,g);box(w-.05,.17,d-.08,0,0,0,pages,g);box(.065,.22,d,-w/2,0,0,cover,g);
    const hinge=group(-w/2,.10,0,g);box(w,.045,d,w/2,0,0,cover,hinge);
    topLabel(w*.86,d*.78,w/2,.024,0,label("CAMPUS NOTES","#6d1d2c","#f4e5c9","EXCHANGE. OWN. REPEAT."),hinge);
    return {g,apply:on=>{hinge.rotation.z=on?1.65:0;}};
  }
  function lamp(parent=root,x=0,y=0,z=0,scale=1) {
    const g=group(x,y,z,parent);g.scale.setScalar(scale);cyl(.48,.52,.10,0,-.84,0,burg,g);rod([0,-.79,0],[0,-.06,0],.045,metal,g);rod([0,-.06,0],[.47,.64,0],.043,red,g);sphere(.07,0,-.06,0,gold,g);
    const head=group(.47,.64,0,g);head.rotation.z=-.28;cyl(.16,.40,.33,0,.08,0,red,head);const inner=new T.MeshStandardMaterial({color:"#fff1c6",roughness:.3,emissive:"#ffbc65",emissiveIntensity:0});materials.set("bulb"+materials.size,inner);sphere(.15,0,-.10,0,inner,head);
    const light=new T.PointLight("#ffd2a1",0,3,2);light.position.set(0,-.21,0);head.add(light);
    return {g,apply:on=>{inner.emissiveIntensity=on?1.1:0;light.intensity=on?4:0;head.rotation.z=on?-.48:-.17;}};
  }
  function laptop(parent=root,x=0,y=0,z=0,scale=1) {
    const g=group(x,y,z,parent);g.scale.setScalar(scale);box(1.86,.09,1.22,0,-.33,0,metal,g,.025);
    box(1.72,.023,.68,0,-.276,-.19,dark,g,.01);
    for(let r=0;r<5;r++)for(let c=0;c<12;c++)box(.122,.019,.105,-.733+c*.133,-.257,-.48+r*.127,black,g,.006);
    box(.60,.008,.30,0,-.274,.38,mat("#8c9090",.31,.55),g,.035);
    const hinge=group(0,-.28,-.58,g);box(1.86,.065,1.17,0,0,.585,metal,hinge,.025);
    const display=box(1.74,.009,1.055,0,-.037,.585,black,hinge,.012);display.material=label("ExOwn","#44101f","#ffe9cf","EXCHANGE. OWN. REPEAT.");
    return {g,apply:on=>{hinge.rotation.x=on?-1.94:0;}};
  }
  function phone(parent=root,x=0,y=0,z=0,scale=1) {
    const g=group(x,y,z,parent);g.scale.setScalar(scale);box(.91,1.78,.12,0,0,0,metal,g,.09);box(.86,1.70,.035,0,0,-.075,burg,g,.075);
    const screen=plane(.83,1.60,0,0,.077,label("ExOwn","#45111c","#ffe9cf","YOUR CAMPUS"),g);screen.material=screen.material.clone();materials.set("screen"+materials.size,screen.material);
    const off=mat("#15151b",.22,.15);box(.25,.045,.012,0,.75,.083,black,g,.02);
    box(.36,.43,.055,-.21,.57,-.12,burg,g,.06);for(const [a,b] of [[-.29,.67],[-.14,.67],[-.29,.48]]){let m=cyl(.065,.065,.035,a,b,-.16,metal,g);m.rotation.x=Math.PI/2;m=cyl(.046,.046,.04,a,b,-.18,black,g);m.rotation.x=Math.PI/2;}
    box(.025,.26,.05,.47,.33,0,metal,g,.006);box(.025,.12,.05,-.47,.19,0,metal,g,.006);const onmat=screen.material;
    return {g,apply:on=>{screen.material=on?onmat:off;}};
  }
  function bed(parent,x,y,z,scale=1){const g=group(x,y,z,parent);g.scale.setScalar(scale);box(.82,.20,1.42,0,.12,0,wood,g);for(const a of [-.32,.32])for(const b of [-.59,.59])box(.08,.17,.08,a,.03,b,wood,g);box(.78,.16,1.36,0,.29,0,cream,g,.08);box(.77,.07,.83,0,.40,.24,cloth,g,.05);box(.66,.12,.30,0,.42,-.46,ivory,g,.07);box(.87,.64,.09,0,.39,-.73,wood,g);return g;}
  function chair(parent=root,x=0,y=0,z=0,s=1){const g=group(x,y,z,parent);g.scale.setScalar(s);const seat=group(0,.35,0,g);box(.83,.14,.80,0,0,0,cloth,seat,.07);box(.78,.77,.13,0,.45,-.37,cloth,seat,.07);for(const a of [-.38,.38]){rod([a,.05,-.33],[a,.3,-.33],.035,metal,seat);rod([a,.3,-.33],[a,.3,.22],.035,metal,seat);}
    cyl(.055,.055,.47,0,.01,0,metal,g);for(let i=0;i<5;i++){const a=i*Math.PI*2/5;rod([0,-.22,0],[Math.cos(a)*.43,-.28,Math.sin(a)*.43],.034,metal,g);sphere(.075,Math.cos(a)*.43,-.31,Math.sin(a)*.43,black,g);}
    return {g,apply:on=>{seat.position.y=on?.53:.35;}};}
  let apply=()=>{};
  if(id==="box"){apply=movingBox().apply;}
  else if(id==="laptop"){apply=laptop().apply;}
  else if(id==="lamp"){apply=lamp().apply;}
  else if(id==="phone"){apply=phone().apply;}
  else if(id==="books"||id==="request"){for(let i=0;i<3;i++){const b=book(root,0,-.42+i*.25,0,[dark,red,burg][i]);b.g.rotation.y=(i-1)*.08;if(i===2)apply=b.apply;}if(id==="request"){const pen=rod([-.70,.35,.62],[.70,.35,.62],.035,gold);pen.rotation.y+=.2;}}
  else if(id==="chair"){apply=chair().apply;}
  else if(id==="room"||id==="roommates"){
    box(2.85,.13,2.52,0,-.90,0,wood);box(2.85,1.9,.10,0,.10,-1.21,ivory);box(.10,1.9,2.52,-1.38,.10,0,ivory);
    box(1.03,.80,.055,.57,.54,-1.135,wood);box(.91,.68,.065,.57,.54,-1.10,mat("#a5c0ca",.25,.05));box(.045,.73,.07,.57,.54,-1.05,wood);box(.97,.045,.07,.57,.54,-1.05,wood);
    for(let i=0;i<10;i++)box(.11,.014,2.43,-1.24+i*.275,-.824,0,wood,root,.001);
    bed(root,-.76,-.82,-.12,.99);
    if(id==="roommates")bed(root,.77,-.82,-.12,.99);else{box(.83,.075,.53,.78,-.06,-.86,wood);for(const a of [.42,1.13])for(const b of [-1.08,-.65])box(.045,.74,.045,a,-.44,b,metal);chair(root,.80,-.57,-.17,.60);laptop(root,.78,.17,-.84,.31).apply(true);}
    box(.57,1.42,.56,-.89,-.11,.92,wood);box(.025,1.32,.02,-.89,-.11,1.21,burg);for(const a of [-1.02,-.75])box(.026,.18,.045,a,-.03,1.23,gold);
    const l=lamp(root,.90,.48,-.94,.35);apply=l.apply;
  }else if(id==="headphones"){
    const arc=mesh(new T.TorusGeometry(.64,.075,24,80,Math.PI),metal,0,.09,0);const padding=mesh(new T.TorusGeometry(.61,.105,24,80,Math.PI),cloth,0,.085,0);
    const cups=[-1,1].map(sign=>{const g=group(sign*.62,-.15,0);box(.14,.43,.14,0,.22,0,metal,g);let m=cyl(.29,.29,.17,0,-.15,0,burg,g);m.rotation.z=Math.PI/2;m=cyl(.26,.26,.15,-sign*.12,-.15,0,black,g);m.rotation.z=Math.PI/2;return g;});
    apply=on=>cups.forEach((g,i)=>g.rotation.y=on?0:(i===0?1:-1)*1.3);
  }else if(id==="gamepad"){
    const g=group();box(1.74,.26,.88,0,0,0,burg,g,.13);for(const a of [-.62,.62]){const m=sphere(.34,a,-.02,.35,burg,g);m.scale.set(.86,.65,1.35);}
    const buttons=[];for(const [x,z] of [[.60,-.20],[.78,0],[.60,.20],[.42,0]])buttons.push(cyl(.067,.067,.065,x,.16,z,[gold,ivory,red,dark][buttons.length],g));
    box(.34,.07,.10,-.58,.16,-.07,black,g);box(.10,.07,.34,-.58,.16,-.07,black,g);for(const a of [-.29,.29]){cyl(.10,.10,.10,a,.17,.26,black,g);cyl(.15,.15,.045,a,.25,.26,dark,g);}
    apply=on=>buttons.forEach(m=>m.position.y=on?.12:.16);
  }else if(id==="cycle"){
    const wheel=(x,parent=root)=>{const g=group(x,-.43,0,parent);torus(.49,.055,0,0,0,black,g);torus(.435,.023,0,0,0,metal,g);for(let i=0;i<20;i++){const a=i*Math.PI/10;rod([0,0,0],[Math.cos(a)*.43,Math.sin(a)*.43,0],.005,metal,g);}const hub=cyl(.055,.055,.14,0,0,0,metal,g);hub.rotation.x=Math.PI/2;return g;};
    wheel(-.79);const front=group(.78,0,0);wheel(0,front);rod([0,-.43,0],[-.18,.49,0],.045,metal,front);rod([-.18,.49,0],[-.20,.65,0],.036,metal,front);rod([-.2,.65,-.32],[-.2,.65,.32],.033,black,front);
    for(const [a,b] of [[[ -.79,-.43,0],[-.10,-.35,0]],[[-.10,-.35,0],[-.48,.37,0]],[[-.48,.37,0],[-.79,-.43,0]],[[-.48,.37,0],[.60,.49,0]],[[.60,.49,0],[-.10,-.35,0]]])rod(a,b,.042,red);
    rod([-.48,.37,0],[-.53,.58,0],.032,metal);box(.40,.09,.21,-.54,.62,0,black);const crank=cyl(.14,.14,.055,-.10,-.35,0,metal);crank.rotation.x=Math.PI/2;rod([-.79,-.43,.07],[-.10,-.35,.07],.016,dark);apply=on=>{front.rotation.y=on?.38:0;};
  }else if(id==="ticket"){
    const g=group();box(1.74,.98,.19,0,-.12,0,cloth,g,.06);box(1.60,.83,.025,0,-.10,.11,dark,g,.035);const t=group(0,.02,.14,g);for(let i=0;i<3;i++){const card=group((i-1)*.06,i*.06,i*.02,t);card.rotation.z=(i-1)*.07;box(1.40,.62,.018,0,.10,0,ivory,card,.018);plane(1.29,.54,0,.10,.010,label(i===0?"TRAVEL":"CAMPUS","#f0dfc2","#722433","ILLUSTRATIVE / NOT VALID"),card);}
    const lid=group(0,-.58,.17,g);box(1.74,.93,.08,0,.46,0,cloth,lid,.06);plane(1.45,.72,0,.46,.05,label("TICKETS","#722433"),lid);apply=on=>{lid.rotation.x=on?2.1:0;t.position.y=on?.28:.02;};
  }else if(id==="train"){
    box(2.32,.72,.78,0,.05,0,burg,root,.10);box(2.18,.19,.78,0,.48,0,metal,root,.09);box(2.25,.15,.79,0,-.29,0,ivory);for(let i=0;i<5;i++){if(i===2)continue;for(const z of [-.401,.401])box(.30,.32,.022,-.86+i*.43,.13,z,black,root,.03);}
    for(const x of [-.78,.78])for(const z of [-.33,.33]){const m=cyl(.19,.19,.12,x,-.43,z,dark);m.rotation.x=Math.PI/2;}
    const door=group(0,.01,.41);box(.31,.60,.04,0,0,0,metal,door,.02);box(.26,.28,.025,0,.11,.03,black,door,.02);plane(.45,.11,.80,-.10,.422,label("EXOWN","#731e2c"),root);apply=on=>{door.position.x=on?.32:0;};
  }else if(id==="news"){
    const g=group();box(1.49,.065,1.92,0,0,0,pages,g);const fold=group(-.745,.04,0,g);box(1.49,.025,1.92,.745,0,0,paper,fold);topLabel(1.43,1.83,.745,.014,0,label("LPU NEWS","#f7e8cb","#792735","CAMPUS EDITION / ILLUSTRATION"),fold);for(let i=0;i<8;i++){const m=box(.58,.008,.018,.36,.016,.24+i*.065,dark,fold,.001);m.scale.x=1-(i%3)*.12;}apply=on=>{fold.rotation.z=on?Math.PI:0;};
  }else if(id==="toolkit"){
    const g=group();box(1.7,.54,1.02,0,-.30,0,burg,g,.08);box(1.50,.025,.84,0,-.018,0,black,g);for(let i=0;i<4;i++){rod([-.60+i*.4,.04,-.32],[-.60+i*.4,.04,.32],.055,i%2?gold:metal,g);sphere(.11,-.60+i*.4,.04,-.32,metal,g);}
    const lid=group(0,-.02,-.51,g);box(1.7,.12,1.02,0,0,.51,red,lid,.06);rod([-.27,.16,.51],[.27,.16,.51],.06,black,lid);apply=on=>{lid.rotation.x=on?-2:0;};
  }else if(id==="exchange"){const a=movingBox(root,-.81,0,0),b=movingBox(root,.81,0,0);a.g.scale.setScalar(.65);b.g.scale.setScalar(.65);a.apply(false);b.apply(true);apply=on=>{a.g.position.x=on?.81:-.81;b.g.position.x=on?-.81:.81;a.g.position.z=on?-.21:.21;b.g.position.z=on?.21:-.21;};}
  else if(id==="profile"||id==="chat"||id==="shield"){
    if(id==="shield"){const shape=new T.Shape();shape.moveTo(-.8,.75);shape.lineTo(.8,.75);shape.lineTo(.7,-.20);shape.quadraticCurveTo(.5,-.78,0,-1);shape.quadraticCurveTo(-.5,-.78,-.7,-.20);shape.closePath();const m=mesh(new T.ExtrudeGeometry(shape,{depth:.15,bevelEnabled:true,bevelThickness:.045,bevelSize:.045,bevelSegments:3,steps:1}),burg);m.position.z=-.1;const mark=group(0,0,.12);rod([-.42,-.06,0],[-.13,-.35,0],.078,gold,mark);rod([-.13,-.35,0],[.45,.34,0],.078,gold,mark);apply=on=>{mark.visible=on;};}
    else {const card=group();box(1.7,.99,.13,0,.24,0,burg,card,.08);plane(1.53,.80,0,.24,.073,label(id==="chat"?"HELLO!":"STUDENT","#722433","#fff0df","SAMPLE / EXOWN"),card);const second=group();box(1.56,.88,.13,0,-.29,.20,ivory,second,.08);plane(1.38,.72,0,-.29,.274,label(id==="chat"?"LET'S CONNECT":"CAMPUS MEMBER","#ead6b7","#722433","ILLUSTRATION ONLY"),second);apply=on=>{second.position.x=on?.42:.05;second.position.y=on?-.21:.04;second.rotation.y=on?-.12:0;};}
  }else if(id==="compare"){const g=group();box(1.9,.08,.63,0,.12,0,wood,g);cyl(.12,.18,1.0,0,-.40,0,metal);cyl(.48,.48,.08,0,-.88,0,burg);phone(g,-.56,.61,0,.52).apply(true);phone(g,.56,.61,0,.52).apply(false);apply=on=>{g.rotation.z=on?.22:0;};}
  else if(id==="shirt"){const g=group();const fabric=textured("cloth","#a53642");box(1.25,.19,.95,0,-.12,0,fabric,g,.08);box(1.24,.12,.94,0,.04,0,fabric,g,.07);const sleeve=group(-.57,.1,-.11,g);box(.54,.12,.61,-.26,0,0,fabric,sleeve,.07);const other=group(.57,.1,-.11,g);box(.54,.12,.61,.26,0,0,fabric,other,.07);let collar=torus(.23,.035,0,.112,-.27,ivory,g);collar.rotation.x=-Math.PI/2;apply=on=>{sleeve.rotation.z=on?0:Math.PI;other.rotation.z=on?0:-Math.PI;};}
  else {apply=movingBox().apply;}
  // Fit the union of both articulated states, so opening a lid or unfolding paper cannot clip the object.
  apply(false);root.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(root);
  apply(true);root.updateMatrixWorld(true);bounds.union(new T.Box3().setFromObject(root));
  const center=bounds.getCenter(new T.Vector3());const size=bounds.getSize(new T.Vector3());const fitted=new T.Group();root.position.sub(center);fitted.add(root);fitted.scale.setScalar(2.65/Math.max(size.x,size.y,size.z,1));
  return {group:fitted,apply,dispose(){root.traverse(o=>{if(o.isMesh)o.geometry.dispose();});materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}};
}
