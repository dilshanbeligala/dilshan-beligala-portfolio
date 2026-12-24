import * as T from "three";
import { gsap } from "gsap";

type Point = [number, number, number];

export function flight(canvas: HTMLCanvasElement, portrait: HTMLElement | null, finish: () => void) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const size = Math.min(960, Math.ceil(canvas.clientWidth * devicePixelRatio * 1.4));
  renderer.setSize(size, size, false);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-3.7, 3.7, 3.7, -3.7, .1, 30);
  camera.position.z = 12;
  const sun = new T.DirectionalLight(0xfff1da, 3);
  sun.position.set(-4, 6, 4);
  scene.add(sun, new T.HemisphereLight(0xe3f4ff, 0x99adc5, 2));
  const wing = new T.Group(), body = new T.Group();
  scene.add(wing, body);
  body.position.y = -1.72;
  const fabric = (color: number) => new T.MeshStandardMaterial({ color, roughness: .72 });
  const dark = fabric(0x172333), shell = fabric(0x0966ba), trim = fabric(0xff9428);
  const boot = fabric(0x64412d), hair = fabric(0x241c1a), snow = fabric(0xf5f9ff);
  const sphere = new T.SphereGeometry(1, 20, 14);
  function oval(parent: T.Group, mat: T.Material, pos: Point, scale: Point) {
    const part = new T.Mesh(sphere, mat);
    part.position.set(...pos);
    part.scale.set(...scale);
    parent.add(part);
    return part;
  }
  function limb(parent: T.Group, mat: T.Material, a: Point, b: Point, radius: number) {
    const from = new T.Vector3(...a), to = new T.Vector3(...b);
    const segment = new T.Mesh(new T.CapsuleGeometry(radius, from.distanceTo(to), 5, 12), mat);
    segment.position.lerpVectors(from, to, .5);
    segment.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.sub(from).normalize());
    parent.add(segment);
  }

  // Separate hip and shoulder pivots let the legs trail through the flare.
  oval(body, dark, [0, .24, -.18], [.28, .44, .17]);
  oval(body, shell, [0, .1, 0], [.26, .42, .18]);
  oval(body, dark, [0, -.16, 0], [.24, .14, .19]);
  const skin = fabric(0xb77850);
  limb(body, skin, [0,.39,0], [0,.55,0], .094);
  const head = new T.Group();
  head.position.set(0,.619,.065);
  body.add(head);
  oval(head, hair, [0,.037,-.016], [.144,.164,.123]);
  oval(head, skin, [0,-.04,.024], [.129,.145,.109]);

  // Project the existing portrait onto a curved face with a tapered jaw.
  // Coordinates are in the original transparent 768 x 1152 greeting.
  const face = new T.PlaneGeometry(1,1,40,40);
  const {position,uv} = face.attributes;
  for (let i=0; i<position.count; i++) {
    const u=uv.getX(i)*2-1, v=1-uv.getY(i);
    const width = 65 - 29*T.MathUtils.smoothstep(v,.76,1);
    const x = u*width, y = 10+v*167 - 9*u*u*v**5;
    position.setXYZ(i, x*.00242, (94-y)*.00242, .167-.115*u*u-.033*(v*2-1)**2);
    uv.setXY(i,(300+6*v+x)/768,1-y/1152);
  }
  face.computeVertexNormals();
  const photo = new T.TextureLoader().load("/character/explorer-greeting.webp");
  photo.colorSpace=T.SRGBColorSpace;
  const likeness = new T.Mesh(face,new T.MeshBasicMaterial({map:photo,alphaTest:.55}));
  head.add(likeness);
  const arms: T.Group[] = [];
  const risers: T.Group[] = [];
  const rail = fabric(0xb8c8d0);
  limb(body, dark, [-.145,.206,.17], [.145,.206,.17], .024);
  oval(body, rail, [0,.206,.192], [.041,.033,.014]);
  limb(body, trim, [0,-.1,.184], [0,.36,.17],.009);
  const legs = [-1, 1].map(s => {
    const hip = new T.Group();
    body.add(hip);
    hip.position.set(s*.117, -.19, 0);
    limb(hip, dark, [0,0,0], [s*.065,-.39,.07], .108);
    limb(hip, dark, [s*.065,-.39,.07], [s*.095,-.79,-.055], .084);
    oval(hip, boot, [s*.095,-.85,.02], [.094,.096,.174]);
    oval(hip, dark, [s*.095,-.916,.02], [.098,.045,.18]);
    limb(body, dark, [s*.17,.405,.115], [s*.12,-.14,.156], .036);
    const arm = new T.Group();
    arms.push(arm);
    arm.position.set(s*.195,.35,0);
    body.add(arm);
    limb(arm,shell,[0,0,0],[s*.205,.065,.02],.083);
    limb(arm,shell,[s*.205,.065,.02],[s*.155,.37,.08],.068);
    limb(arm,trim,[s*.17,.28,.065],[s*.166,.30,.067],.071);
    oval(arm,dark,[s*.155,.42,.08],[.07,.09,.067]);
    oval(arm,dark,[s*.104,.40,.118],[.038,.052,.038]);
    oval(body,rail,[s*.16,.306,.145],[.042,.044,.018]);
    oval(hip,dark,[s*.06,-.39,.144],[.099,.117,.051]);
    const strap = new T.Group();
    body.add(strap);
    limb(strap,trim,[s*.164,.35,.12],[s*.35,.8,.08],.017);
    risers.push(strap);
    return hip;
  });

  // Individually curved ram-air cells and paired suspension lines.
  wing.position.y = -.92;
  const lines: T.Vector3[] = [];
  for (let i=-6; i<=6; i++) {
    const x = i*.46, y = 3.7 - .113*x*x;
    const cell = oval(wing, Math.abs(i) === 5 ? trim : Math.abs(i) === 4 ? snow :
      Math.abs(i) === 6 ? dark : shell, [x,y,0], [.35,.31,1.02]);
    cell.rotation.z = -.226*x;
    for (const z of [-.53,.53]) {
      lines.push(new T.Vector3(.35*Math.sign(i || z),0,.08), new T.Vector3(x,y-.19,z));
    }
  }
  wing.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(lines),
    new T.LineBasicMaterial({color:0x445168, transparent:true, opacity:.65})));
  function steer(open:number, bank:number, pitch:number, time:number) {
    const dive=1-open;
    camera.zoom=1+1.84*dive;
    camera.position.y=-1.83*dive;
    camera.updateProjectionMatrix();
    scene.rotation.y=bank*.76;
    scene.rotation.z=-bank*.66;
    wing.visible=open>.02;
    wing.scale.set(.045+.955*open,.15+.85*open,.2+.8*open);
    wing.rotation.x=.26+pitch*.12;
    body.rotation.x=.43*dive+.13*pitch;
    head.rotation.x=-body.rotation.x*.9;
    head.rotation.y=-bank*.55;
    arms.forEach((arm,i)=>{
      const sign=i?1:-1;
      arm.rotation.z=-sign*dive*(.96+.075*Math.sin(time*2.4+sign));
      risers[i].visible=open>.94;
      legs[i].rotation.x=.45*dive+.19*sign*Math.cos(time*2.2)+pitch*.16;
      legs[i].rotation.z=sign*dive*.19;
    });
    renderer.render(scene,camera);
  }
  const state = { t:0 };
  const draw = () => {
    const t = state.t;
    const open = T.MathUtils.smootherstep(t,.14,.39);
    const flare = T.MathUtils.smootherstep(t,.68,.94);
    const bank = Math.sin(6*t)*.24;
    scene.rotation.y = .57 - .85*t;
    scene.rotation.z = bank;
    wing.scale.set(.04+.96*open, .22+.78*open, .15+.85*open);
    wing.visible = t > .14;
    wing.rotation.x = .24 + flare*.25;
    body.rotation.x = 1.32*(1-open) - .24*Math.sin(open*Math.PI) - .15*flare;
    legs[0].rotation.x = .44*(1-open) - .8*flare;
    legs[1].rotation.x = .86*(1-open) - .47*flare;
    renderer.render(scene,camera);
  };
  const timeline = gsap.timeline({ paused:true, onComplete:finish });
  if (portrait) timeline.to(state, { t:1, duration:2.55, ease:"none", onUpdate:draw },0)
    .fromTo(canvas,{ y:"8svh", scale:.52, opacity:0 },{ opacity:1, duration:.17 },0)
    .to(canvas,{ y:"29svh", scale:.82, duration:.65, ease:"power1.in" },0)
    .to(canvas,{ y:"100dvh", yPercent:-92, scale:1, duration:1.9, ease:"power1.out" },.65)
    .to(canvas,{ opacity:0, duration:.34 },2.17);
  if (portrait) timeline.fromTo(portrait,{ opacity:0 },{ opacity:1, duration:.39, ease:"power2.out" },2.16);
  if (portrait) draw();
  else timeline.clear();
  return {
    steer,
    play: () => timeline.play(),
    dispose() {
      timeline.kill();
      const resources = new Set<T.Material | T.BufferGeometry>();
      scene.traverse(obj => {
        if (obj instanceof T.Mesh || obj instanceof T.LineSegments) {
          resources.add(obj.geometry);
          resources.add(obj.material);
        }
      });
      resources.forEach(resource => resource.dispose());
      photo.dispose();
      renderer.dispose();
      canvas.removeAttribute("style");
      portrait?.style.removeProperty("opacity");
    }
  };
}
