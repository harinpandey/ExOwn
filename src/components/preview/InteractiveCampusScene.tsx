"use client";

import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";

declare global {
  interface Window { THREE?: any }
}

const IVORY = "#F3EEE8";
const TEAL = "#17645F";
const CORAL = "#FF6845";

type Props = { active: number };

export default function InteractiveCampusScene({ active }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ dispose: () => void; setScene: (index: number) => void } | null>(null);
  const [ready, setReady] = useState(false);

  const boot = useCallback(() => {
    if (!host.current || !window.THREE || api.current) return;
    const T = window.THREE;
    const root = host.current;
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(6.8, 5.4, 9.5);
    camera.lookAt(0, 0.5, 0);
    const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.setAttribute("aria-label", "Interactive three-dimensional ExOwn campus objects");
    root.appendChild(renderer.domElement);

    scene.add(new T.HemisphereLight(0xfff8f0, 0x78918b, 2.15));
    const key = new T.DirectionalLight(0xffffff, 2.4);
    key.position.set(5, 9, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    scene.add(key);
    const fill = new T.DirectionalLight(0xff8a6b, 0.7);
    fill.position.set(-6, 3, -4);
    scene.add(fill);

    const mat = (color: string, roughness = 0.48, metalness = 0.08) => new T.MeshStandardMaterial({ color, roughness, metalness });
    const teal = mat(TEAL, 0.38, 0.24);
    const tealDark = mat("#104B47", 0.42, 0.2);
    const coral = mat(CORAL, 0.4, 0.12);
    const ivory = mat(IVORY, 0.58, 0.04);
    const ivoryGlow = new T.MeshStandardMaterial({ color: IVORY, emissive: 0x8b7160, emissiveIntensity: 0.16, roughness: 0.5 });
    const glass = new T.MeshStandardMaterial({ color: "#F3EEE8", roughness: 0.22, metalness: 0.04, transparent: true, opacity: 0.78 });
    const rootGroup = new T.Group();
    scene.add(rootGroup);

    const box = (parent: any, x: number, y: number, z: number, sx: number, sy: number, sz: number, material: any, bevel = 0) => {
      const geo = new T.BoxGeometry(sx, sy, sz);
      const mesh = new T.Mesh(geo, material);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      if (bevel) {
        // A small bevel-like edge highlight is supplied by the softly rounded silhouette of adjacent parts.
        mesh.userData.bevel = bevel;
      }
      parent.add(mesh);
      return mesh;
    };
    const sphere = (parent: any, x: number, y: number, z: number, radius: number, material: any, scale = [1, 1, 1]) => {
      const mesh = new T.Mesh(new T.SphereGeometry(radius, 28, 20), material);
      mesh.position.set(x, y, z);
      mesh.scale.set(scale[0], scale[1], scale[2]);
      mesh.castShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const cylinder = (parent: any, a: number[], b: number[], radius: number, material: any, radial = 16) => {
      const start = new T.Vector3(...a), end = new T.Vector3(...b);
      const direction = new T.Vector3().subVectors(end, start);
      const mesh = new T.Mesh(new T.CylinderGeometry(radius, radius, direction.length(), radial), material);
      mesh.position.copy(start).add(end).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), direction.normalize());
      mesh.castShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const torus = (parent: any, x: number, y: number, z: number, radius: number, tube: number, material: any, rx = 0) => {
      const mesh = new T.Mesh(new T.TorusGeometry(radius, tube, 14, 56), material);
      mesh.position.set(x, y, z);
      mesh.rotation.x = rx;
      mesh.castShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const platform = new T.Mesh(new T.CylinderGeometry(2.75, 2.9, 0.2, 8), ivory);
    platform.position.y = -0.15;
    platform.rotation.y = Math.PI / 8;
    platform.receiveShadow = true;
    rootGroup.add(platform);
    const platformTop = new T.Mesh(new T.CylinderGeometry(2.62, 2.7, 0.035, 8), glass);
    platformTop.position.y = -0.035;
    platformTop.rotation.y = Math.PI / 8;
    rootGroup.add(platformTop);

    const groups: any[] = [];
    const makeGroup = () => { const g = new T.Group(); rootGroup.add(g); groups.push(g); return g; };

    // BUY: laptop, three hardcover books and over-ear headphones.
    {
      const g = makeGroup();
      const laptop = new T.Group(); laptop.position.set(-0.62, 0.62, 0.05); laptop.rotation.y = -0.22; g.add(laptop);
      box(laptop, 0, 0.05, 0, 1.65, 0.09, 1.08, teal);
      box(laptop, 0, 0.66, -0.48, 1.55, 1.15, 0.075, tealDark);
      box(laptop, 0, 0.66, -0.435, 1.39, 0.99, 0.018, ivoryGlow);
      box(laptop, 0, 0.105, 0.04, 1.32, 0.012, 0.78, ivory, 0.02);
      const books = new T.Group(); books.position.set(1.05, 0.18, 0.3); books.rotation.z = -0.12; g.add(books);
      [-0.34, 0, 0.34].forEach((z, i) => { const b = box(books, 0, i * 0.22, z, 0.86, 0.18, 0.56, i === 1 ? coral : teal); b.rotation.z = (i - 1) * 0.035; box(books, 0, i * 0.22, z + 0.285, 0.72, 0.11, 0.018, ivory); });
      const headphones = new T.Group(); headphones.position.set(1.18, 0.92, -0.65); headphones.rotation.z = -0.25; g.add(headphones);
      torus(headphones, 0, 0.22, 0, 0.43, 0.075, ivory, Math.PI / 2);
      sphere(headphones, -0.4, -0.12, 0, 0.19, coral, [0.72, 1.2, 0.8]);
      sphere(headphones, 0.4, -0.12, 0, 0.19, coral, [0.72, 1.2, 0.8]);
    }

    // RENT: a campus bicycle, compact fridge and articulated desk lamp.
    {
      const g = makeGroup();
      const bike = new T.Group(); bike.position.set(-0.25, 0.12, 0.15); bike.rotation.y = -0.18; g.add(bike);
      torus(bike, -0.95, 0.48, 0, 0.48, 0.055, ivory, Math.PI / 2);
      torus(bike, 0.9, 0.48, 0, 0.48, 0.055, ivory, Math.PI / 2);
      const A=[-0.95,0.48,0], B=[-0.2,0.48,0], C=[0.28,0.48,0], D=[-0.05,1.12,0], E=[0.9,0.48,0];
      cylinder(bike,A,D,0.045,teal); cylinder(bike,D,B,0.045,teal); cylinder(bike,B,A,0.045,teal);
      cylinder(bike,B,C,0.045,coral); cylinder(bike,C,E,0.045,teal); cylinder(bike,D,E,0.045,teal);
      cylinder(bike,[-0.24,1.16,0],[-0.02,1.16,0],0.045,tealDark);
      cylinder(bike,[0.82,1.15,0],[1.04,1.15,0],0.04,coral);
      const fridge = new T.Group(); fridge.position.set(1.35,0.15,-0.72); fridge.rotation.y=-0.22; g.add(fridge);
      box(fridge,0,0.73,0,0.8,1.45,0.72,ivory);
      box(fridge,0,0.78,0.37,0.74,0.012,0.02,teal);
      box(fridge,0.27,0.82,0.39,0.045,0.28,0.045,teal);
      box(fridge,0,1.22,0.38,0.72,0.018,0.02,teal);
      const lamp = new T.Group(); lamp.position.set(-1.42,0.12,-0.75); g.add(lamp);
      cylinder(lamp,[-0.15,0.05,0],[0,0.65,0],0.055,coral);
      cylinder(lamp,[0,0.65,0],[0.45,1.1,0],0.05,coral);
      sphere(lamp,0.45,1.1,0,0.09,teal);
      const shade = new T.Mesh(new T.ConeGeometry(0.36,0.42,32,1,true),coral); shade.position.set(0.52,0.98,0); shade.rotation.z=-0.55; lamp.add(shade);
    }

    // HOUSING: miniature two-storey cutaway student residence and keys.
    {
      const g = makeGroup();
      const house = new T.Group(); house.position.set(-0.18,0.1,0.08); house.rotation.y=-0.28; g.add(house);
      box(house,0,0.82,0,2.1,1.62,1.55,ivory);
      box(house,0,1.7,0,2.2,0.12,1.68,teal);
      box(house,0,0.86,0.79,1.94,1.48,0.035,ivory);
      // Warm coral window bays and teal framing.
      [[-0.58,1.27],[0.55,1.27],[-0.58,0.42],[0.55,0.42]].forEach(([x,y]) => {
        box(house,x,y,0.83,0.54,0.42,0.055,teal);
        box(house,x,y,0.87,0.43,0.31,coral);
        box(house,x,y,0.895,0.035,0.31,ivory);
      });
      box(house,0.02,0.42,0.84,0.32,0.7,0.08,tealDark);
      box(house,0.02,0.45,0.89,0.24,0.59,0.035,coral);
      // Side wall opened up to expose a study desk and bed.
      box(house,1.08,0.9,0,0.05,1.55,1.45,ivory);
      box(house,0.48,0.35,-0.15,0.85,0.13,0.48,teal);
      box(house,0.48,0.48,-0.15,0.78,0.12,0.42,ivory);
      box(house,0.52,1.03,-0.2,0.75,0.08,0.36,coral);
      const keys = new T.Group(); keys.position.set(1.55,1.05,0.3); keys.rotation.z=0.4; g.add(keys);
      torus(keys,0,0,0,0.22,0.055,teal);
      cylinder(keys,[0,-0.2,0],[0,-0.65,0],0.055,coral);
      box(keys,0.1,-0.58,0,0.18,0.07,0.09,coral);
    }

    // TICKETS: dimensional ticket, backpack and travel pass.
    {
      const g = makeGroup();
      const ticket = new T.Group(); ticket.position.set(-0.65,0.78,0.15); ticket.rotation.set(0.15,-0.3,-0.12); g.add(ticket);
      box(ticket,0,0,0,1.65,0.9,0.12,coral);
      box(ticket,-0.12,0,0.075,1.22,0.72,0.018,ivory);
      for(let i=0;i<8;i++) cylinder(ticket,[-0.76+i*0.12,-0.48,0.08],[-0.76+i*0.12,-0.48,0.08],0.025,ivory,8);
      torus(ticket,0.4,0.12,0.12,0.17,0.035,teal);
      const bag = new T.Group(); bag.position.set(1.05,0.18,-0.25); bag.rotation.z=-0.08; g.add(bag);
      const body = new T.Mesh(new T.SphereGeometry(0.62,32,24),teal); body.scale.set(0.78,1.08,0.48); body.castShadow=true; bag.add(body);
      box(bag,0,0.18,0.48,0.62,0.45,0.08,tealDark);
      box(bag,0,0.2,0.54,0.38,0.06,0.04,coral);
      torus(bag,0,0.75,0,0.24,0.055,coral,Math.PI/2);
      const pass = new T.Group(); pass.position.set(-0.25,0.2,1.05); pass.rotation.y=0.2; g.add(pass);
      box(pass,0,0,0,0.72,0.48,0.07,teal);
      box(pass,0,0,0.045,0.57,0.32,0.018,ivory);
      box(pass,-0.12,0,0.06,0.12,0.22,0.018,coral);
    }

    // NEWS: megaphone, floating campus bulletin and notification bell.
    {
      const g = makeGroup();
      const horn = new T.Group(); horn.position.set(-1.0,0.72,0.05); horn.rotation.z=-0.35; horn.rotation.y=-0.28; g.add(horn);
      const cone = new T.Mesh(new T.CylinderGeometry(0.2,0.62,1.05,48,1,true),teal); cone.rotation.z=-Math.PI/2; cone.position.x=0.2; cone.castShadow=true; horn.add(cone);
      torus(horn,0.73,0,0,0.59,0.07,coral,Math.PI/2);
      cylinder(horn,[-0.48,-0.18,0],[-0.25,-0.72,0],0.12,ivory);
      const bulletin = new T.Group(); bulletin.position.set(0.35,0.68,0.15); bulletin.rotation.set(-0.08,-0.3,0.08); g.add(bulletin);
      box(bulletin,0,0,0,1.2,1.48,0.1,ivory);
      box(bulletin,0,0.48,0.06,0.92,0.18,0.025,teal);
      for(let i=0;i<4;i++) box(bulletin,-0.12,0.16-i*0.24,0.065,0.7-i*0.08,0.035,0.02,i===0?coral:teal);
      const bell = new T.Group(); bell.position.set(1.35,0.75,0.6); g.add(bell);
      const dome = new T.Mesh(new T.SphereGeometry(0.38,32,24,0,Math.PI*2,0,Math.PI/2),coral); dome.scale.y=1.15; dome.castShadow=true; bell.add(dome);
      cylinder(bell,[0,0,0],[0,-0.22,0],0.31,coral);
      torus(bell,0,-0.22,0,0.3,0.055,teal);
      sphere(bell,0,0.46,0,0.09,coral);
    }

    let activeGroup = 2;
    const setScene = (index: number) => {
      activeGroup = Math.max(0, Math.min(4, index));
      groups.forEach((g, i) => { g.visible = i === activeGroup; });
    };
    setScene(2);

    let frame = 0;
    let pointerX = 0, pointerY = 0, targetX = 0, targetY = 0;
    let visible = true;
    const onPointer = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      targetX = ((event.clientX - rect.left) / rect.width - 0.5) * 0.34;
      targetY = ((event.clientY - rect.top) / rect.height - 0.5) * 0.18;
    };
    const onLeave = () => { targetX = 0; targetY = 0; };
    renderer.domElement.addEventListener("pointermove", onPointer);
    renderer.domElement.addEventListener("pointerleave", onLeave);
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    observer.observe(root);
    const resize = () => {
      if (!root.clientWidth || !root.clientHeight) return;
      camera.aspect = root.clientWidth / root.clientHeight;
      camera.position.x = root.clientWidth < 520 ? 7.8 : 6.8;
      camera.updateProjectionMatrix();
      renderer.setSize(root.clientWidth, root.clientHeight, false);
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(root);
    resize();
    const animate = () => {
      if (!visible) { frame = requestAnimationFrame(animate); return; }
      const time = performance.now() * 0.00045;
      pointerX += (targetX - pointerX) * 0.035;
      pointerY += (targetY - pointerY) * 0.035;
      rootGroup.rotation.y = Math.sin(time * 0.55) * 0.07 + pointerX;
      rootGroup.rotation.x = pointerY;
      groups.forEach((g, i) => {
        if (i === activeGroup) {
          g.position.y = Math.sin(time * 1.8) * 0.055;
          g.rotation.y += Math.sin(time + i) * 0.0007;
        }
      });
      renderer.render(scene, camera);
      frame = requestAnimationFrame(animate);
    };
    animate();
    api.current = {
      setScene,
      dispose: () => {
        cancelAnimationFrame(frame);
        observer.disconnect();
        resizeObserver.disconnect();
        renderer.domElement.removeEventListener("pointermove", onPointer);
        renderer.domElement.removeEventListener("pointerleave", onLeave);
        scene.traverse((object: any) => {
          if (object.geometry) object.geometry.dispose();
          if (object.material) (Array.isArray(object.material) ? object.material : [object.material]).forEach((m: any) => m.dispose());
        });
        renderer.dispose();
        renderer.domElement.remove();
        api.current = null;
      },
    };
    setReady(true);
  }, []);

  useEffect(() => { api.current?.setScene(active); }, [active, ready]);
  useEffect(() => () => api.current?.dispose(), []);

  return (
    <div className="interactive-three-scene" ref={host} data-scene={active} aria-label="Interactive 3D scene for the selected ExOwn category">
      <Script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/0.128.0/three.min.js" strategy="afterInteractive" onReady={boot} />
      {!ready && <div className="three-loading"><span />Preparing the campus world…</div>}
    </div>
  );
}
