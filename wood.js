// השפה החזותית של המשחק: עולם שאבא גילף. כל דבר הוא עץ מגולף וצבוע ביד, והצבע קצת שחוק בפינות.
// חומר אחד לכולם. הסיבים, לוחות העץ, הפינות המעוגלות וסימני המפסלת מחושבים בשיידר, מתוך קואורדינטות "סיב" ש־carve() אופה לכל גוף.
import * as THREE from 'three';

// רעש שחוזר על עצמו בלי תפר
const rnd = (() => { const P = new Float32Array(65536); let s = 1234567; for (let i = 0; i < P.length; i++) { s = (s * 16807) % 2147483647; P[i] = s / 2147483647; } return (x, y, px, py, k = 0) => P[(((x % px) + px) % px + (((y % py) + py) % py) * 257 + k * 7919) & 65535]; })();
const noise = (u, v, fx, fy, k) => { const x = u * fx, y = v * fy, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b); return (rnd(i, j, fx, fy, k) * (1 - s) + rnd(i + 1, j, fx, fy, k) * s) * (1 - t) + (rnd(i, j + 1, fx, fy, k) * (1 - s) + rnd(i + 1, j + 1, fx, fy, k) * s) * t; };

// מרקם אחד לכל העולם. R = גוון הסיב, G = גובה הסיב, B = שחיקת הצבע, A = שקעים של מפסלת
function grain(N) {
  const d = new Uint8Array(N * N * 4), knots = [[0.3, 0.32, 0.05], [0.78, 0.74, 0.035]], cells = []; const CX = 5, CY = 11;
  for (let j = 0; j < CY; j++) for (let i = 0; i < CX; i++) cells.push([(i + (j % 2) * 0.5 + rnd(i, j, CX, CY, 9) * 0.55) / CX, (j + rnd(i, j, CX, CY, 10) * 0.6) / CY]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N; let w = v + (noise(u, v, 2, 3, 1) - 0.5) * 0.09 + (noise(u, v, 5, 7, 2) - 0.5) * 0.02, kn = 0;
    for (const [ku, kv, r] of knots) { let a = u - ku, b = v - kv; a -= Math.round(a); b -= Math.round(b); const q = Math.hypot(a * 0.55, b) / r; w += Math.sign(b) * r * 0.9 * Math.exp(-q * q * 0.5); kn += Math.exp(-q * q * 2.2); }
    const line = noise(u, w, 2, 26, 3), fine = noise(u, w, 5, 120, 4), pore = noise(u, v, 16, 220, 5), tone = Math.min(1, Math.max(0, 0.5 + (line - 0.5) * 1.25 + (fine - 0.5) * 0.6 - (pore > 0.82 ? 0.28 : 0) - kn * 0.6));
    const wear = noise(u, v, 4, 6, 6) * 0.5 + noise(u, v, 11, 19, 7) * 0.3 + noise(u, v, 18, 90, 8) * 0.2;
    let m = 9; for (const [cu, cv] of cells) { let a = u - cu, b = v - cv; a -= Math.round(a); b -= Math.round(b); a *= CX * 0.8; b *= CY * 0.8; const q = a * a + b * b; if (q < m) m = q; }
    const o = (y * N + x) * 4; d[o] = tone * 255; d[o + 1] = (fine * 0.6 + line * 0.4) * 255; d[o + 2] = wear * 255; d[o + 3] = Math.min(1, m * 1.15) * 255;
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = woodCfg.lite ? 1 : 4; t.needsUpdate = true; return t;
}
export const woodU = { tG: { value: null }, uBump: { value: 1 } };
// פרופיל קל לטאבלט: תאורה פשוטה יותר, בלי השתקפות של הסביבה ובלי מכות מפסלת לכל פיקסל. אותו עץ ואותם צבעים
export const woodCfg = { lite: false };
export function initWood(size = 512) { woodU.tG.value ??= grain(size); }

const VERT_HEAD = 'attribute vec3 aG;attribute vec4 aH;varying vec3 vG;varying vec4 vH;varying float vY;\n';
const VERT = `#include <project_vertex>
  vH=aH; vG=aG; if(aH.x==0.){vG=position;vH=vec4(99.,99.,99.,.37);}
  vec4 gW=vec4(transformed,1.);
  #ifdef USE_INSTANCING
    gW=instanceMatrix*gW; vH.w+=fract(instanceMatrix[3].x*.37+instanceMatrix[3].z*.73);
  #endif
  vY=(modelMatrix*gW).y;`;
const FRAG_HEAD = `varying vec3 vG;varying vec4 vH;varying float vY;uniform sampler2D tG;uniform float uPaint,uGouge,uBump,uBoard,uSat;
  float gH=0.;float gBare=0.;
  float h11(float p){return fract(sin(p*127.1)*43758.5453);}
`;
// הצבע: עץ חשוף מתחת, צבע מעליו, ושחיקה בפינות
const FRAG_COL = `
  { vec3 cr=cross(dFdx(vG)*32.,dFdy(vG)*32.); float cl=length(cr); vec3 gn=cl>1e-18?abs(cr/cl)+1e-6:vec3(1e-6,1.,1e-6); bool endG=gn.x>max(gn.y,gn.z)*1.05; bool useZ=gn.y>gn.z;
    vec3 H=vH.xyz; float seed=vH.w; float across=useZ?vG.z:vG.y, hA=useZ?H.z:H.y; float bw=uBoard; bool boards=!endG&&hA<90.&&hA>bw*1.4&&bw>0.;
    vec2 uv=vec2(vG.x*1.15,across*2.6), uv0=uv; float bt=.5,gap=0.;
    if(boards){float n=floor(across/bw+.5+seed*3.),f=fract(across/bw+.5+seed*3.); float r=h11(n+seed*31.); uv+=vec2(r*7.3,h11(n*1.7+seed)*5.1); bt=r; float e=min(f,1.-f)*bw; float fw=fwidth(across)*.8+.0015; gap=1.-smoothstep(.0025,.0025+fw+.003,e); gH-=.004*(1.-smoothstep(0.,.012,e));
      float jl=2.6+r*1.8, jx=fract(vG.x/jl+r*5.)*jl; float j=min(jx,jl-jx); if(H.x>jl)gap=max(gap,1.-smoothstep(.002,.004+fwidth(vG.x),j)); }
    else uv+=vec2(seed*9.7,seed*4.3);
    vec4 T=textureGrad(tG,uv,dFdx(uv0),dFdy(uv0));
    float tone=T.r; if(endG){vec2 c=vG.yz+vec2(.013,-.02)*seed; float r=length(c)*(1.+.12*T.g); tone=.45+.4*sin(r*420.+T.b*4.)*smoothstep(.004,.0,fwidth(r)*.6);}
    gH+=T.g*.0011;
    #ifdef GOUGE
      vec2 uq=endG?vG.yz*3.4:vec2(vG.x*3.4,across*3.0)+seed; float q=texture2D(tG,uq).a; gH+=q*.0065*uGouge; tone+=(q-.45)*.22;
    #endif
    float smo=H.x>1000.?H.y:0.; tone=mix(tone,.56,smo*.72);
    float edge=0.; if(H.x<90.){ vec3 d=H-abs(vG); float m=endG?min(d.y,d.z):useZ?min(d.x,d.y*0.+d.z):min(d.x,d.y); if(!endG&&useZ)m=min(d.x,d.z); float mh=min(H.x,min(H.y,H.z)); float b=clamp(mh*.55,.0025,.013); m+=(T.b-.5)*b*.7; float x=clamp(m/b,0.,1.); gH-=b*.55*(1.-x)*(1.-x); edge=1.-smoothstep(.2,1.5,m/b); }
    vec3 light=vec3(.60,.365,.165), deep=vec3(.26,.125,.045); vec3 bare=mix(deep,light,clamp(tone*1.05+.08,0.,1.))*(.86+.3*bt);
    float fade=1.-smoothstep(.004,.03,max(fwidth(uv0.x),fwidth(uv0.y))); float worn=smoothstep(.70,.80,T.b*(boards?.93:1.)+edge*.26+(1.-tone)*.04)*mix(.25,1.,fade); worn=max(worn,edge*.42)*(1.-smo); float paint=uPaint*(1.-worn*.88);
    vec3 col=diffuseColor.rgb*(.70+.44*tone)*(.90+.2*bt);
    gBare=1.-paint; diffuseColor.rgb=mix(bare*mix(vec3(1.),diffuseColor.rgb*1.6+.25,.35*(1.-step(.99,1.-uPaint))),col,paint); diffuseColor.rgb*=1.-gap*.72;
    float ao=mix(.62,1.,smoothstep(-.02,.42,vY)); if(gn.x+gn.y+gn.z>0.)diffuseColor.rgb*=uSat>0.?ao:1.;
  }`;
const FRAG_NORM = `#include <normal_fragment_maps>
  { float far=length(vViewPosition); float k=uBump*smoothstep(16.,2.5,far); if(k>.01){ vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition); vec3 r1=cross(sy,normal),r2=cross(normal,sx); float det=dot(sx,r1); if(abs(det)>1e-14){ float hx=dFdx(gH)*k,hy=dFdy(gH)*k; vec3 gr=sign(det)*(hx*r1+hy*r2); float gl=length(gr),mx=abs(det)*1.1; if(gl>mx)gr*=mx/gl; vec3 nn=abs(det)*normal-gr; float nl=length(nn); if(nl>1e-16)normal=nn/nl; } } }`;

// color = הצבע שמעל העץ. paint 0 = עץ חשוף. gouge = סימני מפסלת (לדברים מגולפים). board = רוחב לוח בדברים גדולים
export function wood(color = 0xffffff, { paint = 0.94, gouge = 0, board = 0.21, ground = false, fill = null, ...extra } = {}) {
  const lite = woodCfg.lite; if (lite) { gouge = 0; delete extra.roughness; delete extra.metalness; }
  const m = lite ? new THREE.MeshLambertMaterial({ color, ...extra }) : new THREE.MeshStandardMaterial({ color, roughness: 0.74, metalness: 0, ...extra }); if (extra.flatShading === undefined) m.flatShading = false;
  const U = { uPaint: { value: paint }, uGouge: { value: gouge }, uBoard: { value: board }, uSat: { value: ground ? 0 : 1 } }; m.userData.wood = U; if (gouge) m.defines = { ...(m.defines || {}), GOUGE: 1 };
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U, woodU); sh.vertexShader = VERT_HEAD + sh.vertexShader.replace('#include <project_vertex>', VERT);
    sh.fragmentShader = (lite ? '#define LITEWOOD\n' : '') + FRAG_HEAD + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + FRAG_COL).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,roughnessFactor*.74,gBare);').replace('#include <normal_fragment_maps>', FRAG_NORM);
    if (fill) { sh.uniforms.uFill = fill; sh.fragmentShader = 'uniform vec4 uFill;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.); totalEmissiveRadiance+=diffuseColor.rgb*(uFill.w+uFill.rgb*rim*rim*rim*smoothstep(-.35,.6,normal.y)); }'); } };
  m.customProgramCacheKey = () => 'wood' + (gouge ? 1 : 0) + (lite ? 'l' : '') + (fill ? 'f' : ''); return m;
}

// אופה לכל גוף את כיוון הסיב (לאורך הציר הארוך) ואת המידות, במטרים
const _s = new THREE.Vector3(), _v = new THREE.Vector3(); let seedN = 1;
export function bake(o) {
  const g = o.geometry; if (!g?.attributes.position || g.attributes.aG) return; o.updateWorldMatrix(true, false); o.matrixWorld.decompose(_v, new THREE.Quaternion(), _s); if (o.isInstancedMesh) { const M = new THREE.Matrix4(), S = new THREE.Vector3(); o.getMatrixAt(0, M); M.decompose(_v, new THREE.Quaternion(), S); _s.multiply(S); }
  g.computeBoundingBox(); const b = g.boundingBox, c = b.getCenter(new THREE.Vector3()), h = b.getSize(new THREE.Vector3()).multiply(_s.set(Math.abs(_s.x), Math.abs(_s.y), Math.abs(_s.z))).multiplyScalar(0.5), ax = ['x', 'y', 'z'].sort((p, q) => h[q] - h[p]), P = g.attributes.position, G = new Float32Array(P.count * 3), H = new Float32Array(P.count * 4);
  const isBox = g.type === 'BoxGeometry' || g.type === 'PlaneGeometry', seed = 0.05 + (seedN = (seedN * 0.6180339 + 0.311) % 1) * 0.9, hb = [h[ax[0]], h[ax[1]], h[ax[2]]]; if (g.type === 'PlaneGeometry') hb[2] = 95; const F = isBox ? hb : [99, 99, 99];
  for (let i = 0; i < P.count; i++) { _v.fromBufferAttribute(P, i).sub(c).multiply(_s); G[i * 3] = _v[ax[0]]; G[i * 3 + 1] = _v[ax[1]]; G[i * 3 + 2] = _v[ax[2]]; H.set([...F, seed], i * 4); }
  g.setAttribute('aG', new THREE.BufferAttribute(G, 3)); g.setAttribute('aH', new THREE.BufferAttribute(H, 4));
}
const swap = new Map();
export function carve(root) {
  root.traverse(o => { if (!o.isMesh) return; const one = m => { if (m.userData.wood || m.isMeshBasicMaterial || m.isShaderMaterial || m.userData.raw || !(m.isMeshLambertMaterial || m.isMeshStandardMaterial)) return m; if (swap.has(m)) return swap.get(m); const n = wood(m.color, { map: m.map, side: m.side, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest }); n.name = m.name; swap.set(m, n); return n; };
    o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); if ([].concat(o.material).some(m => m.userData.wood)) bake(o); });
}
