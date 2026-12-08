import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { geoEquirectangular, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import land110 from 'world-atlas/land-110m.json';
import { latLonToXYZ, type LatLon } from './sun';

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const v3 = (p: LatLon, r = 1) => new THREE.Vector3(...latLonToXYZ(p)).multiplyScalar(r);

// Equirectangular land map drawn from Natural Earth vectors, so no image download is needed.
function landTexture(): THREE.CanvasTexture {
  const W = 4096, H = 2048;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);

  g.strokeStyle = 'rgba(0,0,255,1)'; g.lineWidth = 2; // graticule goes in the blue channel
  for (let lon = -180; lon <= 180; lon += 15) { const x = (lon + 180) / 360 * W; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  for (let lat = -75; lat <= 75; lat += 15) { const y = (90 - lat) / 180 * H; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }

  const topo = land110 as unknown as Topology<{ land: GeometryCollection }>;
  const land = feature(topo, topo.objects.land);
  g.fillStyle = '#f00'; // land mask in the red channel
  // d3-geo cuts shapes that cross the 180° meridian and closes polar rings properly;
  // a naive lon/lat → x/y fill smears eastern Russia into a band around the pole.
  const proj = geoEquirectangular().scale(W / (2 * Math.PI)).translate([W / 2, H / 2]);
  g.beginPath();
  geoPath(proj, g)(land);
  g.fill();

  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 8;
  return tex;
}

const earthVert = /* glsl */`
  varying vec2 vUv; varying vec3 vN; varying vec3 vView;
  void main() {
    vUv = uv;
    vN = normalize(mat3(modelMatrix) * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vView = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;

const earthFrag = /* glsl */`
  uniform sampler2D map; uniform vec3 sunDir;
  varying vec2 vUv; varying vec3 vN; varying vec3 vView;
  void main() {
    vec4 t = texture2D(map, vUv);
    float landMask = t.r, grid = t.b;
    float d = dot(normalize(vN), sunDir);
    float day = smoothstep(-0.1, 0.12, d);                // civil-twilight-ish soft terminator

    vec3 dayCol   = mix(vec3(0.05, 0.31, 0.37), vec3(0.93, 0.89, 0.81), landMask);
    vec3 nightCol = mix(vec3(0.01, 0.06, 0.08), vec3(0.07, 0.17, 0.20), landMask);
    vec3 col = mix(nightCol, dayCol * (0.55 + 0.45 * max(d, 0.0)), day);

    col += vec3(1.0, 0.48, 0.35) * exp(-abs(d) * 26.0) * 0.4;   // coral glow on the terminator
    col += vec3(0.5, 0.75, 0.8) * grid * 0.07;
    vec3 h = normalize(sunDir + vView);                           // sun glint on the oceans
    col += vec3(1.0, 0.9, 0.8) * pow(max(dot(normalize(vN), h), 0.0), 60.0) * (1.0 - landMask) * day * 0.5;
    gl_FragColor = vec4(col, 1.0);
  }`;

const atmoFrag = /* glsl */`
  uniform vec3 sunDir; varying vec3 vN; varying vec3 vView;
  void main() {
    float rim = pow(1.0 - abs(dot(normalize(vN), vView)), 3.0);
    float lit = 0.35 + 0.65 * smoothstep(-0.3, 0.4, dot(normalize(vN), sunDir));
    gl_FragColor = vec4(vec3(0.35, 0.75, 0.82) * rim * lit, rim * lit);
  }`;

export interface Globe { setSun(p: LatLon): void; focus(p: LatLon | null): void; frame(): void }

export function createGlobe(canvas: HTMLCanvasElement, markers: (LatLon & { el: HTMLElement })[]): Globe {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
  camera.position.set(0, 0.8, 5.4);

  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enablePan: false, enableDamping: true, dampingFactor: 0.06, minDistance: 2.4, maxDistance: 9, rotateSpeed: 0.5 });
  controls.autoRotate = !reduceMotion;
  controls.autoRotateSpeed = 0.25;

  const sunDir = { value: new THREE.Vector3(1, 0, 0) };
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 64),
    new THREE.ShaderMaterial({ uniforms: { map: { value: landTexture() }, sunDir }, vertexShader: earthVert, fragmentShader: earthFrag }));
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.06, 64, 32), new THREE.ShaderMaterial({
    uniforms: { sunDir }, vertexShader: earthVert, fragmentShader: atmoFrag,
    side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  scene.add(earth, atmo);

  // Starfield: random points on a far sphere.
  const starPos = new Float32Array(3000 * 3).map(() => Math.random() * 2 - 1);
  for (let i = 0; i < starPos.length; i += 3) {
    const v = new THREE.Vector3(starPos[i], starPos[i + 1], starPos[i + 2]).normalize().multiplyScalar(60 + Math.random() * 40);
    starPos.set([v.x, v.y, v.z], i);
  }
  const stars = new THREE.BufferGeometry();
  stars.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: 0xf4ecdf, size: 0.18, transparent: true, opacity: 0.7 })));

  const dots = markers.map(m => {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff7a59 }));
    dot.position.copy(v3(m, 1.003));
    scene.add(dot);
    return { ...m, pos: dot.position };
  });

  // Fly-to: rotate the camera direction toward a city, keeping the user's zoom.
  let flyTo: THREE.Vector3 | null = null;
  controls.addEventListener('start', () => { flyTo = null; controls.autoRotate = false; });

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 48 : 32; // portrait phones need a wider view to fit the globe
    camera.setViewOffset(w, h, 0, -h * 0.09, w, h); // nudge the globe down, clear of the clock
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  const tmp = new THREE.Vector3();
  return {
    setSun(p) { sunDir.value.copy(v3(p)); },
    focus(p) {
      controls.autoRotate = !p && !reduceMotion;
      // Aim slightly above the city so it sits below the flip clock.
      flyTo = p ? v3({ lat: Math.min(p.lat + 6, 80), lon: p.lon }) : null;
    },
    frame() {
      if (flyTo) {
        const r = camera.position.length();
        const dir = camera.position.clone().normalize();
        dir.lerp(flyTo, reduceMotion ? 1 : 0.06).normalize();
        camera.position.copy(dir.multiplyScalar(r));
        if (dir.angleTo(flyTo) < 0.002) flyTo = null;
      }
      controls.update();
      renderer.render(scene, camera);

      // HTML labels follow their markers and hide on the far side of the globe.
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const camDir = camera.position.clone().normalize();
      for (const d of dots) {
        const facing = d.pos.clone().normalize().dot(camDir);
        tmp.copy(d.pos).project(camera);
        d.el.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * w}px, ${(-tmp.y * 0.5 + 0.5) * h}px)`;
        d.el.style.opacity = String(Math.max(0, Math.min(1, (facing - 0.15) * 5)));
        d.el.style.visibility = facing > 0.15 ? 'visible' : 'hidden';
      }
    },
  };
}
