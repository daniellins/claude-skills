// O que só o estilo 3D premium liga: pano que atrasa e enruga, pele que deixa a luz passar, e a luz do ambiente somada
// direção por direção, cada uma com a sua sombra (é o que escurece dobra, axila e o vão entre os corpos, sem truque de filtro).
import * as THREE from 'three';
import {tema} from '../tema';

export const ehPremium = () => tema.animacao === '3d-premium';

/** Quanto cada ponto da roupa está solto do corpo: 0 na pele, na gola e na cintura; perto de 1 na barra da camisa, na manga e na boca do calção */
export const soltar = (g: THREE.BufferGeometry, mascara: HTMLImageElement) => {
  const n = 512, k = document.createElement('canvas'); k.width = k.height = n; const c = k.getContext('2d', {willReadFrequently: true})!; c.drawImage(mascara, 0, 0, n, n); const d = c.getImageData(0, 0, n, n).data;
  const p = g.attributes.position, uv = g.attributes.uv, v = new Float32Array(p.count), s = (x: number, a: number, b: number) => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return q * q * (3 - 2 * q); };
  // pontos no mesmo lugar recebem o mesmo valor: senão a malha abre na costura do mapa
  const juntos = new Map<string, number>(), chave = (i: number) => `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`;
  for (let i = 0; i < p.count; i++) {
    const x = Math.min(n - 1, Math.max(0, Math.floor(uv.getX(i) * n))), y = Math.min(n - 1, Math.max(0, Math.floor((1 - uv.getY(i)) * n))), q = (y * n + x) * 4, cam = d[q] > 128, cal = d[q + 1] > 128, X = Math.abs(p.getX(i)), Y = p.getZ(i);   // a malha vem deitada: a altura está em z
    v[i] = cal ? 0.9 * s(88 - Y, 0, 30) : cam ? Math.max(X < 24 ? 0.12 * s(146 - Y, 0, 10) + 0.7 * s(126 - Y, 0, 32) : 0, 0.85 * s(X, 22, 37)) : 0;
    const h = chave(i), j = juntos.get(h); juntos.set(h, j === undefined ? v[i] : Math.min(j, v[i]));
  }
  for (let i = 0; i < p.count; i++) v[i] = juntos.get(chave(i))!;
  g.setAttribute('solto', new THREE.Float32BufferAttribute(v, 1));
};

type Antes = {tex: THREE.DataTexture; dados: Float32Array; tempo: {value: number}; vento: {value: number}};
/** material de pano: a roupa segue, com atraso, onde o corpo estava há um instante, e ganha dobras que correm com o movimento */
export const tecido = (m: THREE.MeshPhysicalMaterial, s: THREE.SkinnedMesh) => {
  let a = s.userData.antes as Antes | undefined;
  if (!a) { const n = Math.max(4, Math.ceil(Math.sqrt(s.skeleton.bones.length * 4) / 4) * 4), dados = new Float32Array(n * n * 4), tex = new THREE.DataTexture(dados, n, n, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true; a = s.userData.antes = {tex, dados, tempo: {value: 0}, vento: {value: 0}}; }
  const u = {ossosAntes: {value: a.tex}, tempoPano: a.tempo, ventoPano: a.vento};
  m.onBeforeCompile = (x) => { Object.assign(x.uniforms, u);
    x.vertexShader = x.vertexShader.replace('#include <skinning_pars_vertex>', `#include <skinning_pars_vertex>
      attribute float solto; uniform highp sampler2D ossosAntes; uniform float tempoPano, ventoPano;
      mat4 ossoAntes(const in float i) { int n = textureSize(ossosAntes, 0).x, j = int(i) * 4, x = j % n, y = j / n; return mat4(texelFetch(ossosAntes, ivec2(x, y), 0), texelFetch(ossosAntes, ivec2(x + 1, y), 0), texelFetch(ossosAntes, ivec2(x + 2, y), 0), texelFetch(ossosAntes, ivec2(x + 3, y), 0)); }
      // dobras: três ondas cruzadas que descem pelo pano; devolve a altura e, em g, a inclinação
      // (malha deitada: x de lado, -y para a frente, z para cima)
      float dobras(vec3 p, out vec3 g) { float h = 0.0; g = vec3(0.0); vec3 k[3]; k[0] = vec3(0.34, -0.22, 0.13); k[1] = vec3(-0.21, -0.31, 0.24); k[2] = vec3(0.47, 0.12, -0.17);
        for (int i = 0; i < 3; i++) { float f = dot(p, k[i]) + tempoPano * (5.0 + 2.3 * float(i)) + float(i) * 2.1, a = 0.42 - 0.08 * float(i); h += a * sin(f); g += a * k[i] * cos(f); } return h; }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      vec3 inclina; float altura = dobras(position, inclina), forcaPano = solto * (0.8 + 1.1 * ventoPano); objectNormal = normalize(objectNormal - (inclina - objectNormal * dot(inclina, objectNormal)) * forcaPano * 2.0);`)
      .replace('#include <skinning_vertex>', `transformed += normalize(normal) * solto * (1.7 + altura * (0.7 + 1.1 * ventoPano));
      #include <skinning_vertex>
      vec4 v0 = bindMatrix * vec4(position + normalize(normal) * solto * (1.7 + altura * (0.7 + 1.1 * ventoPano)), 1.0);
      vec4 velho = ossoAntes(skinIndex.x) * v0 * skinWeight.x + ossoAntes(skinIndex.y) * v0 * skinWeight.y + ossoAntes(skinIndex.z) * v0 * skinWeight.z + ossoAntes(skinIndex.w) * v0 * skinWeight.w;
      vec3 atraso = (bindMatrixInverse * velho).xyz - transformed; float lim = length(atraso); atraso *= min(1.0, 7.0 / max(lim, 0.001)); vec3 fora = normalize(objectNormal); atraso -= fora * min(0.0, dot(atraso, fora) - 0.4); /* nunca para dentro do corpo */ transformed += atraso * solto * 0.6;`);
  };
  // dobras finas no material: cristas estreitas, como as de uma camisa folgada, que mudam com o movimento
  const antes = m.onBeforeCompile; m.onBeforeCompile = (x, r) => { antes.call(m, x, r);
    x.vertexShader = 'varying vec3 vPano; varying float vSolto; varying vec3 vEixoX, vEixoY, vEixoZ;\n' + x.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vPano = position; vSolto = solto; mat3 giroPano = normalMatrix * mat3(skinMatrix); vEixoX = giroPano[0]; vEixoY = giroPano[1]; vEixoZ = giroPano[2];');
    x.fragmentShader = `varying vec3 vPano; varying float vSolto; varying vec3 vEixoX, vEixoY, vEixoZ; uniform float tempoPano, ventoPano;
      float crista(float f) { float s = 1.0 - abs(sin(f)); return s * s * (1.0 - 0.35 * s); }   // o topo é arredondado: aresta viva parece rachadura
      float pregas(vec3 deitada) { vec3 p = vec3(deitada.x, deitada.z, -deitada.y); vec3 q = p + 2.6 * vec3(sin(p.y * 0.11 + tempoPano * 1.7), sin(p.x * 0.17 + 1.0), sin(p.y * 0.09 + p.x * 0.12 + 2.0));
        return crista(dot(q, vec3(0.13, 0.055, 0.10)) + tempoPano * 0.9) + 0.75 * crista(dot(q, vec3(-0.10, 0.12, 0.13)) - tempoPano * 1.3 + 1.7) + 0.5 * crista(dot(q, vec3(0.30, -0.05, 0.18)) + 0.6) + 0.35 * crista(dot(q, vec3(0.08, 0.36, -0.10)) + tempoPano * 0.6 + 4.0); }\n` + x.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float h = pregas(vPano), e = 0.35, f = min(1.0, vSolto * 1.25) * (0.62 + 0.5 * ventoPano); vec3 g = (vec3(pregas(vPano + vec3(e, 0.0, 0.0)), pregas(vPano + vec3(0.0, e, 0.0)), pregas(vPano + vec3(0.0, 0.0, e))) - h) / e;
        vec3 gv = g.x * normalize(vEixoX) + g.y * normalize(vEixoY) + g.z * normalize(vEixoZ); gv -= normal * dot(gv, normal); normal = normalize(normal - gv * f * 1.75); diffuseColor.rgb *= 1.0 - 0.10 * f * (1.0 - smoothstep(0.0, 0.8, h)); }`); };
  m.customProgramCacheKey = () => 'pano'; return m;
};
const ATRASO = 0.055;
/** Guarda onde os ossos estavam há um instante. Chame com a cena posta em t - ATRASO e depois a ponha em t */
export const guardarAntes = (malhas: THREE.SkinnedMesh[]) => { for (const s of malhas) { const a = s.userData.antes as Antes | undefined; if (!a) continue; s.updateWorldMatrix(true, false); s.skeleton.update(); a.dados.set(s.skeleton.boneMatrices!); s.userData.mundoAntes = s.matrixWorld.clone(); s.userData.pelveAntes = pelve(s); } };
const pelve = (s: THREE.SkinnedMesh) => new THREE.Vector3().setFromMatrixPosition((s.userData.pelve ??= s.skeleton.bones.find((b) => /Pelvis$/.test(b.name)))!.matrixWorld);
/** leva a roupa antiga para junto do corpo de agora: o que sobra é o balanço, mais um arrasto pequeno contra o vento da corrida */
export const acertarAntes = (malhas: THREE.SkinnedMesh[], t: number) => {
  const D = new THREE.Matrix4(), M = new THREE.Matrix4(), O = new THREE.Matrix4();
  for (const s of malhas) {
    const a = s.userData.antes as Antes | undefined; if (!a) continue; s.updateWorldMatrix(true, false); s.skeleton.update();
    const d = pelve(s).sub(s.userData.pelveAntes as THREE.Vector3), v = d.length() / ATRASO; a.vento.value = Math.min(1, v / 6); a.tempo.value = t; d.multiplyScalar(v > 14 ? 1 : 0.86);
    // os ossos estão no mundo; o arrasto entra como um deslocamento antes de voltar para o espaço da malha
    D.makeTranslation(d.x, d.y, d.z);
    for (let i = 0; i < s.skeleton.bones.length; i++) { O.fromArray(a.dados, i * 16); M.multiplyMatrices(D, O); M.toArray(a.dados, i * 16); }
    a.tex.needsUpdate = true;
  }
};
export const ATRASO_PANO = ATRASO;

/** Pele. No premium, a luz contorna a borda da sombra e chega avermelhada, como em gente de verdade */
export const peleViva = (o: THREE.MeshPhysicalMaterialParameters) => {
  const m = new THREE.MeshPhysicalMaterial(o); if (!ehPremium()) return m; Object.assign(m, {clearcoat: 0.32, clearcoatRoughness: 0.38});   // suor: um filme fino que pega a luz dos refletores
  m.onBeforeCompile = (x) => { x.fragmentShader = x.fragmentShader.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment
    .replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', 'float cru = dot( geometryNormal, directLight.direction ); vec3 passa = vec3( 0.34, 0.13, 0.07 ); float dotNL = saturate( cru );')
    .replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', 'reflectedLight.directDiffuse += saturate( ( cru + passa ) / ( 1.0 + passa ) ) * directLight.color * BRDF_Lambert( material.diffuseColor );')); };
  m.customProgramCacheKey = () => 'pele'; return m;
};

/** De onde vem a luz do ambiente: cores (lineares) do alto, do horizonte e do que o chão devolve */
export type Ceu = {alto: THREE.Color; horizonte: THREE.Color; chao: THREE.Color; forca: number; paineis?: Painel[]};
/** painel de luz do ambiente, visto da origem: centro, lados em metros, cor linear e ângulo sólido */
export type Painel = {centro: THREE.Vector3; lado: THREE.Vector3; alto: THREE.Vector3; cor: THREE.Color; angulo: number};
const claro = (c: THREE.Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
const RAZ = (i: number, b: number) => { let f = 1, r = 0; for (let n = i; n > 0; n = Math.floor(n / b)) { f /= b; r += f * (n % b); } return r; };
/** direção e cor da i-ésima fatia da luz do ambiente: a média de todas é a luz do céu e do chão, com sombra de verdade */
export const fatiaDoCeu = (l: THREE.DirectionalLight, c: Ceu, i: number, total: number) => {
  // painel forte e pequeno quase nunca seria sorteado: ele recebe fatias próprias, conforme a luz que manda
  const ps = c.paineis ?? [], forcas = ps.map((p) => claro(p.cor) * p.angulo), soma = forcas.reduce((a, b) => a + b, 0), ceu = 4 * Math.PI * (0.35 * claro(c.alto) + 0.3 * claro(c.horizonte) + 0.35 * claro(c.chao));
  const cotas = forcas.map((f) => Math.max(1, Math.round(total * Math.min(0.6, soma / (soma + ceu)) * (f / soma)))), n = total - cotas.reduce((a, b) => a + b, 0);
  for (let k = 0, resto = i; k < ps.length; k++) {
    if (resto >= cotas[k]) { resto -= cotas[k]; continue; }
    const p = ps[k], d = p.centro.clone().addScaledVector(p.lado, RAZ(resto + 1, 2) - 0.5).addScaledVector(p.alto, RAZ(resto + 1, 3) - 0.5).normalize();
    l.color.copy(p.cor); l.intensity = (p.angulo * c.forca * total) / cotas[k]; l.position.copy(l.target.position).addScaledVector(d, 30); l.updateMatrixWorld(); return d;
  }
  i -= total - n;
  const y = 1 - (2 * (i + 0.5)) / n, a = RAZ(i + 1, 2) * Math.PI * 2, r = Math.sqrt(1 - y * y), d = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
  l.color.copy(c.horizonte); if (y > 0) l.color.lerp(c.alto, Math.min(1, y * 1.6)); else l.color.lerp(c.chao, Math.min(1, -y * 5)); l.intensity = (4 * Math.PI * c.forca * total) / n;
  l.position.copy(l.target.position).addScaledVector(d, 30); l.updateMatrixWorld(); return d;
};
/** marca a luz da fatia no shader */
export const RAIO_DA_FATIA = 2.5;
/** o ambiente deixa de iluminar por igual (quem ilumina são as fatias) e fica só nos reflexos */
export const ambienteSoNoReflexo = (sim: boolean) => { const k = 'lights_fragment_maps' as const, cru = 'iblIrradiance += getIBLIrradiance( geometryNormal );', c = THREE.ShaderChunk as unknown as Record<string, string>; c[k] = sim ? c[k].replace(cru, 'iblIrradiance += vec3( 0.0 );') : c[k].replace('iblIrradiance += vec3( 0.0 );', cru);
  // a fatia só espalha luz: o reflexo já vem do ambiente, e dela sairia um pontinho em cada superfície lisa
  const q = 'lights_fragment_begin' as const, bate = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );', acha = (t: string) => c[q].indexOf(t, c[q].indexOf('getDirectionalLightInfo('));
  const novo = `{ vec3 semBrilho = reflectedLight.directSpecular;
    #ifdef USE_CLEARCOAT
    vec3 semVerniz = clearcoatSpecularDirect;
    #endif
    ${bate}
    #if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
    if ( directionalLightShadow.shadowRadius == ${RAIO_DA_FATIA.toFixed(1)} ) { reflectedLight.directSpecular = semBrilho;
      #ifdef USE_CLEARCOAT
      clearcoatSpecularDirect = semVerniz;
      #endif
    }
    #endif
    }`;
  const de = sim ? bate : novo, para = sim ? novo : bate, onde = acha(de); if (onde < 0 && acha(para) < 0) throw new Error('o Three.js mudou o laço de luzes: reveja ambienteSoNoReflexo em premium.ts');
  if (onde >= 0 && (sim ? acha(novo) < 0 : true)) c[q] = c[q].slice(0, onde) + para + c[q].slice(onde + de.length);
};

/** luzes que aparecem no ar: posição no mundo e cor linear já com a força. `densidade`: quanto o ar espalha por metro */
export type Ar = {luzes: {pos: THREE.Vector3; cor: THREE.Color}[]; densidade: number};
const MAX_AR = 6;
/** Soma, em cada ponto da imagem, a luz que o ar espalha entre a câmera e a superfície. A conta é a integral exata de uma luz pontual ao longo do raio */
export const passeDoAr = () => new THREE.ShaderMaterial({depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation,
  uniforms: {fundo: {value: null}, inv: {value: new THREE.Matrix4()}, olho: {value: new THREE.Vector3()}, pos: {value: Array.from({length: MAX_AR}, () => new THREE.Vector3())}, cor: {value: Array.from({length: MAX_AR}, () => new THREE.Vector3())}, n: {value: 0}, k: {value: 1}},
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `uniform sampler2D fundo; uniform mat4 inv; uniform vec3 olho, pos[${MAX_AR}], cor[${MAX_AR}]; uniform int n; uniform float k; varying vec2 v;
    void main() { vec4 p = inv * vec4(vec3(v, texture2D(fundo, v).r) * 2.0 - 1.0, 1.0); vec3 d = p.xyz / p.w - olho; float t = min(length(d), 90.0); d = normalize(d); vec3 s = vec3(0.0);
      for (int i = 0; i < ${MAX_AR}; i++) { if (i >= n) break; vec3 q = pos[i] - olho; float b = dot(q, d), c = max(0.35, sqrt(max(0.0, dot(q, q) - b * b))); s += cor[i] * (atan((t - b) / c) + atan(b / c)) / c; }
      gl_FragColor = vec4(s * k, 0.0); }`});
export const porAr = (m: THREE.ShaderMaterial, ar: Ar, cam: THREE.PerspectiveCamera, profundidade: THREE.Texture, k: number) => {
  const u = m.uniforms; u.fundo.value = profundidade; u.inv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); u.olho.value.setFromMatrixPosition(cam.matrixWorld); u.n.value = Math.min(MAX_AR, ar.luzes.length); u.k.value = k * ar.densidade;
  ar.luzes.slice(0, MAX_AR).forEach((l, i) => { u.pos.value[i].copy(l.pos); u.cor.value[i].set(l.cor.r, l.cor.g, l.cor.b); });
};
