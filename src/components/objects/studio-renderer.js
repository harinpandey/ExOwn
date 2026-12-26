import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { buildModel } from "./studio-models.js";

// One WebGL context per opened viewer, no permanent animation loop.
export function createStudioRenderer(host, onLost) {
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:"low-power"});
  renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.17;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene();scene.background=new T.Color("#401019");
  const camera=new T.PerspectiveCamera(34,1,.1,50);camera.position.set(0,1.65,6.9);camera.lookAt(0,.03,0);
  const pmrem=new T.PMREMGenerator(renderer);const env=new RoomEnvironment();const envMap=pmrem.fromScene(env,.04);scene.environment=envMap.texture;scene.environmentIntensity=.85;env.dispose();pmrem.dispose();
  const key=new T.DirectionalLight("#ffe2c5",3.5);key.position.set(3.5,6,4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.1,far:15});key.shadow.bias=-.0006;scene.add(key);
  const fill=new T.DirectionalLight("#e3d5ff",1.3);fill.position.set(-4,3,-2);scene.add(fill);
  const rim=new T.DirectionalLight("#ffb18a",2.1);rim.position.set(2,3,-4);scene.add(rim);
  scene.add(new T.HemisphereLight("#fff0d5","#6b2030",1.25));
  const floor=new T.Mesh(new T.CircleGeometry(5,80),new T.MeshStandardMaterial({color:"#511824",roughness:.9}));floor.rotation.x=-Math.PI/2;floor.position.y=-1.75;floor.receiveShadow=true;scene.add(floor);
  const pivot=new T.Group();scene.add(pivot);
  renderer.domElement.style.width="100%";renderer.domElement.style.height="100%";renderer.domElement.style.display="block";host.appendChild(renderer.domElement);
  let model=null,id="",state=null,frame=0,disposed=false,capturing=false;
  const lost=e=>{e.preventDefault();onLost();};renderer.domElement.addEventListener("webglcontextlost",lost);
  function resize(){const r=host.getBoundingClientRect();if(r.width<=0||r.height<=0)return;const dpr=Math.min(window.devicePixelRatio||1,2,Math.sqrt(1400000/(r.width*r.height)));const w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false);if(camera.aspect!==w/h){camera.aspect=w/h;camera.updateProjectionMatrix();}}
  function paint(){if(disposed||capturing||!state)return;resize();renderer.render(scene,camera);}
  function schedule(){if(frame||disposed||capturing)return;frame=requestAnimationFrame(()=>{frame=0;paint();});}
  const observer=new ResizeObserver(schedule);observer.observe(host);
  function update(next){
    if(disposed)return;
    if(next.id!==id){if(model){pivot.remove(model.group);model.dispose();}model=buildModel(next.id);pivot.add(model.group);id=next.id;}
    model.apply(next.active);pivot.rotation.set(T.MathUtils.degToRad(-next.pitch),T.MathUtils.degToRad(next.yaw),0);pivot.scale.setScalar(next.zoom);
    state=next;schedule();
  }
  // Tiled native-resolution stills: no 8K GPU drawing buffer, no interpolation.
  async function capture(width,height,signal){
    if(disposed||capturing||!state)throw Error("Viewer unavailable");
    capturing=true;if(frame){cancelAnimationFrame(frame);frame=0;}
    const output=document.createElement("canvas");output.width=width;output.height=height;
    const ctx=output.getContext("2d");if(!ctx){output.width=output.height=1;capturing=false;schedule();throw Error("Image memory unavailable");}
    const gl=renderer.getContext(),limit=Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),gl.getParameter(gl.MAX_TEXTURE_SIZE),1920);
    if(limit<256){output.width=output.height=1;capturing=false;throw Error("Graphics device cannot render this image.");}
    const tileW=Math.min(limit,1920),tileH=Math.min(limit,1080);
    const check=()=>{if(signal.aborted||disposed)throw new DOMException("Render cancelled","AbortError");};
    try{
      camera.aspect=width/height;camera.updateProjectionMatrix();
      for(let y=0;y<height;y+=tileH)for(let x=0;x<width;x+=tileW){
        check();const w=Math.min(tileW,width-x),h=Math.min(tileH,height-y);
        camera.setViewOffset(width,height,x,y,w,h);renderer.setSize(w,h,false);renderer.render(scene,camera);
        ctx.drawImage(renderer.domElement,x,y,w,h);await new Promise(resolve=>setTimeout(resolve,0));
      }
      check();const blob=await new Promise((resolve,reject)=>output.toBlob(value=>value?resolve(value):reject(Error("Image encoding failed")),"image/jpeg",.94));check();return blob;
    }finally{output.width=output.height=1;capturing=false;if(!disposed){camera.clearViewOffset();paint();}}
  }
  return {update,capture,dispose(){if(disposed)return;disposed=true;observer.disconnect();if(frame)cancelAnimationFrame(frame);renderer.domElement.removeEventListener("webglcontextlost",lost);if(model)model.dispose();floor.geometry.dispose();floor.material.dispose();key.shadow.map?.dispose();envMap.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();}};
}
