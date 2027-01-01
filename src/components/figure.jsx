// Faceless studio mannequin built from the MakeHuman model (CC0). Blends slim, average, heavy and obese shapes by BMI.
// Shorts and sports bra are separate meshes cut from the same body, so they follow every shape.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import { BufferAttribute, BufferGeometry, DoubleSide, MeshStandardMaterial, PMREMGenerator } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { armMask, calmHands, chest, cut, faceless, neighbours, headShell, occlusion, relax, sculpt, FEMALE_MUSCLES } from './bodyModel';
import styles from './figure.module.css';
import { Rotate3d } from 'lucide-react';
import { BODY_INDICES, INDEX, SCALE, SHAPES } from './bodyData';

const HEIGHT = 3.1;
const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer;

// Signed distance inside each garment, on the average body (height = 1).
const ramp = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const shorts = (low, high) => (x, y) => Math.min(y - low, high - y, 0.17 - Math.abs(x));
const bra = (x, y, z) => {
  const ax = Math.abs(x), front = ramp(-0.035, 0.005, z);
  // Scoop neckline in front, shallow at the back; straps narrow smoothly over the shoulder.
  const depth = 0.056 + 0.036 * front;
  const neck = (Math.hypot(ax / 0.04, (y - 0.872) / depth) - 1) * 0.036;
  const outer = 0.113 - (0.052 - 0.007 * front) * ramp(0.752, 0.815, y);
  return Math.min(y - 0.682, 0.862 - y, outer - ax, y > 0.872 ? ax - 0.04 : neck);
};
/** A strip of the garment: where it is inside and "band" is also positive. */
const strip = (field, band) => (x, y, z) => Math.min(field(x, y, z), band(x, y, z));

function garment(body, rest, field, thick, color) {
  const { from, tris, edge } = cut(body, rest, field);
  const count = from.length;
  const near = neighbours(tris, count);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setIndex(tris);
  const material = new MeshStandardMaterial({ color, roughness: 0.72, side: DoubleSide });
  const skin = new Float32Array(count * 3), out = new Float32Array(count * 3), next = new Float32Array(count * 3), normal = new Float32Array(count * 3);
  const rings = near.map((list, i) => (edge[i] ? list.filter((j) => edge[j]) : list));
  const update = (p, n) => {
    for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) {
      let v = 0, d = 0;
      for (const [b, w] of from[i]) { v += p[b * 3 + k] * w; d += n[b * 3 + k] * w; }
      normal[i * 3 + k] = d;
      out[i * 3 + k] = skin[i * 3 + k] = v + d * thick * HEIGHT;
    }
    // Stretch the fabric taut: smooth out creases, but only ever move away from the skin.
    for (let pass = 0; pass < 10; pass++) {
      next.set(out);
      for (let i = 0; i < count; i++) {
        const o = i * 3;
        let x = 0, y = 0, z = 0;
        // Edge points average only with other edge points, which evens out wavy hems.
        const ring = rings[i];
        if (ring.length < 2) continue;
        for (const j of ring) { x += out[j * 3]; y += out[j * 3 + 1]; z += out[j * 3 + 2]; }
        const size = ring.length;
        x /= size; y /= size; z /= size;
        const lift = (x - skin[o]) * normal[o] + (y - skin[o + 1]) * normal[o + 1] + (z - skin[o + 2]) * normal[o + 2];
        const fix = Math.max(0, -lift);
        next[o] = x + normal[o] * fix; next[o + 1] = y + normal[o + 1] * fix; next[o + 2] = z + normal[o + 2] * fix;
      }
      out.set(next);
    }
    geometry.attributes.position.array.set(out);
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
  };
  return { geometry, material, update };
}

function Person({ sex, target, muscle, toned, warm }) {
  const invalidate = useThree((s) => s.invalidate);
  const model = useMemo(() => {
    const female = sex === 'female';
    const raw = ['slim', 'average', 'heavy', 'obese'].map((k) => Float32Array.from(new Int16Array(bytes(SHAPES[sex][k])), (v) => v / SCALE));
    const base = raw[1];
    const index = new Uint16Array(bytes(INDEX)).slice(0, BODY_INDICES); // body only: no eyes
    const near = neighbours(index, base.length / 3);
    const arms = armMask(base, near);
    const probe = new BufferGeometry();
    probe.setIndex(new BufferAttribute(index, 1));
    const normalsOf = (v) => {
      probe.setAttribute('position', new BufferAttribute(v, 3));
      probe.computeVertexNormals();
      return probe.attributes.normal.array.slice();
    };
    let skull;
    const shapes = raw.map((source, i) => {
      const heavy = [0, 0, 0.55, 1][i];
      let v = relax(calmHands(source, near, arms), base, arms, heavy);
      if (i === 1) skull = headShell(v, base);
      const head = faceless(v, base, near);
      v = chest(head.v, base, near, female);
      const normals = normalsOf(v);
      // Both looks are built once, so switching Now and Goal never rebuilds the model.
      return [female ? 0 : 0.4, (female ? 0 : 0.4) + muscle].map((relief) => sculpt(v.slice(), base, normals, relief * (1 - heavy), female ? FEMALE_MUSCLES : undefined).map((n) => n * HEIGHT));
    });
    const position = new BufferAttribute(shapes[1][0].slice(), 3);
    const body = new BufferGeometry();
    body.setAttribute('position', position);
    // Drop the sculpted head; the egg below takes its place.
    const kept = [];
    for (let f = 0; f < index.length; f += 3) if ([0, 1, 2].some((k) => base[index[f + k] * 3 + 1] < 0.886)) kept.push(index[f], index[f + 1], index[f + 2]);
    body.setIndex(kept);
    body.computeVertexNormals();
    const ao = occlusion(shapes[1][0], body.attributes.normal.array, near);
    const shade = new Float32Array(base.length).fill(1);
    ao.forEach((a, i) => base[i * 3 + 1] < 0.855 && Math.hypot(Math.abs(base[i * 3]) - (female ? 0.065 : 0.056), base[i * 3 + 1] - 0.729) > 0.03 && shade.fill(a * a, i * 3, i * 3 + 3));
    body.setAttribute('color', new BufferAttribute(shade, 3));
    const skin = new MeshStandardMaterial({ color: '#B4B2B8', vertexColors: true, roughness: 0.52 });
    const egg = new BufferGeometry();
    egg.setAttribute('position', new BufferAttribute(Float32Array.from(skull.position, (n) => n * HEIGHT), 3));
    egg.setIndex(skull.index);
    egg.computeVertexNormals();
    egg.setAttribute('color', new BufferAttribute(new Float32Array(skull.position.length).fill(1), 3));
    // Each piece is the fabric plus raised, darker trims: waistband, hems, underbust band and binding.
    const piece = (field, color, trim, bands) => [
      garment(index, base, field, 0.0045, color),
      ...bands.map((band) => garment(index, base, strip(field, band), 0.0062, trim)),
    ];
    const hem = (y0, width) => (x, y) => width - Math.abs(y - y0);
    const clothes = female
      ? [
          ...piece(shorts(0.425, 0.605), '#E8729F', '#B83E71', [hem(0.605, 0.02), hem(0.425, 0.007)]),
          ...piece(bra, '#E8729F', '#B83E71', [hem(0.682, 0.017), (x, y, z) => (y > 0.7 ? 0.005 - bra(x, y, z) : -1)]),
        ]
      : piece(shorts(0.335, 0.59), '#3F8FBF', '#1F5275', [hem(0.59, 0.019), hem(0.335, 0.008)]);
    return { body, egg, skin, clothes, position, shapes };
  }, [sex, muscle]);
  useEffect(() => () => [model.body, model.egg, model.skin, ...model.clothes.flatMap((c) => [c.geometry, c.material])].forEach((x) => x.dispose()), [model]);

  // Each pose is calculated once and cached. Tapping Now or Goal only copies it in, with no per-frame work.
  const cache = useMemo(() => new Map(), [model]);
  useEffect(() => {
    const meshes = [model.body, ...model.clothes.map((c) => c.geometry)];
    const pose = (t, fit) => {
      const key = `${t} ${fit}`;
      if (!cache.has(key)) {
        const [slim, average, heavy, obese] = model.shapes.map((s) => s[fit ? 1 : 0]);
        const [x, y, mix] = t < 0 ? [average, slim, -t] : t <= 1 ? [average, heavy, t] : [heavy, obese, t - 1];
        const array = model.position.array;
        for (let i = 0; i < array.length; i++) array[i] = x[i] + (y[i] - x[i]) * mix;
        model.body.computeVertexNormals();
        model.clothes.forEach((c) => c.update(array, model.body.attributes.normal.array));
        cache.set(key, meshes.map((g) => [g.attributes.position.array.slice(), g.attributes.normal.array.slice()]));
      }
      return cache.get(key);
    };
    const show = () => {
      pose(target, toned).forEach(([position, normal], i) => {
        const a = meshes[i].attributes;
        a.position.array.set(position); a.normal.array.set(normal);
        a.position.needsUpdate = true; a.normal.needsUpdate = true;
      });
      invalidate();
    };
    show();
    // Prepare the other looks while nothing else is happening, so the first tap is quick too.
    const timer = setTimeout(() => {
      const missing = warm.filter(([t, fit]) => !cache.has(`${t} ${fit}`));
      if (missing.length) { missing.forEach(([t, fit]) => pose(t, fit)); show(); }
    }, 600);
    return () => clearTimeout(timer);
  }, [model, cache, target, toned, warm.join(), invalidate]);

  return (
    <group position={[0, -HEIGHT / 2, 0]}>
      <mesh geometry={model.body} material={model.skin} frustumCulled={false} />
      <mesh geometry={model.egg} material={model.skin} />
      {model.clothes.map((c, i) => <mesh key={`${sex}-${i}`} geometry={c.geometry} material={c.material} frustumCulled={false} />)}
    </group>
  );
}

/** Soft studio reflections generated on the device, so nothing is downloaded. */
function Studio() {
  const { gl, scene, invalidate } = useThree();
  useEffect(() => {
    const pmrem = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const target = pmrem.fromScene(room, 0.04);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.35;
    invalidate();
    return () => { scene.environment = null; target.dispose(); pmrem.dispose(); room.dispose?.(); };
  }, [gl, scene, invalidate]);
  return null;
}

/** Eases the camera around the body to the chosen view. */
function Turn({ goal, controls, view }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(), [view, invalidate]);
  useFrame(({ camera }, dt) => {
    const orbit = controls.current;
    if (!orbit || goal.current === null) return;
    const dx = camera.position.x - orbit.target.x, dz = camera.position.z - orbit.target.z;
    const angle = Math.atan2(dx, dz), radius = Math.hypot(dx, dz);
    const gap = Math.atan2(Math.sin(goal.current - angle), Math.cos(goal.current - angle));
    const done = Math.abs(gap) < 0.005 || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const next = angle + (done ? gap : gap * Math.min(0.2, dt * 6));
    camera.position.x = orbit.target.x + radius * Math.sin(next);
    camera.position.z = orbit.target.z + radius * Math.cos(next);
    if (done) goal.current = null;
    orbit.update();
    invalidate();
  });
  return null;
}

const VIEWS = [['Front', 0], ['Side', Math.PI / 2], ['Back', Math.PI]];

// -1 slim (BMI 17), 0 average (22), 1 heavy (29), 2 obese (40).
const shapeFor = (bmi) => (bmi < 22 ? Math.max(-1, (bmi - 22) / 5) : bmi <= 29 ? (bmi - 22) / 7 : 1 + Math.min(1, (bmi - 29) / 11));

export default function Figure({ sex, bmi, close, muscle = 0.6, toned = true, looks = [] }) {
  const controls = useRef(null);
  const goal = useRef(null);
  const [view, setView] = useState({ name: 'Front' });
  const stage = useRef(null);
  useEffect(() => { if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) stage.current?.animate([{ opacity: 0.4 }, { opacity: 1 }], 250); }, [bmi, toned]);
  const turnTo = (name, angle) => { goal.current = angle; setView({ name }); };
  return (
    <div ref={stage} className={styles.stage}>
      <Canvas frameloop="demand" camera={{ position: close ? [0, 1.4, 1.1] : [0, 0, 5.3], fov: 37 }} dpr={[1, 1.5]} role="img" aria-label={`Rotatable ${sex} body illustration`}>
        <Studio />
        <hemisphereLight args={['#fff6f0', '#9c8ad0', 0.6]} />
        <directionalLight position={[2.5, 3, 4]} intensity={1.35} color="#FFF1E8" />
        <directionalLight position={[-3, 1, 3]} intensity={0.45} color="#E6E0FF" />
        <directionalLight position={[-3, 2.5, -3]} intensity={1.5} color="#B29CFB" />
        <Person sex={sex} target={shapeFor(bmi)} muscle={muscle} toned={toned} warm={looks.map(([b, fit]) => [shapeFor(b), fit])} />
        <ContactShadows frames={1} position={[0, -HEIGHT / 2, 0]} opacity={0.4} scale={3.4} blur={2.4} resolution={256} />
        <Turn goal={goal} controls={controls} view={view} />
        <OrbitControls ref={controls} target={close ? [0, 1.33, 0] : [0, 0, 0]} enableZoom={false} enablePan={false} minPolarAngle={1.25} maxPolarAngle={1.75}
          onStart={() => { goal.current = null; setView({ name: null }); }} />
      </Canvas>
      <button type="button" className={styles.turn} aria-label={`${view.name ?? 'Custom'} view. Turn the figure`} onClick={() => turnTo(...VIEWS[(VIEWS.findIndex(([n]) => n === view.name) + 1) % VIEWS.length])}><Rotate3d size={20} aria-hidden /></button>
    </div>
  );
}