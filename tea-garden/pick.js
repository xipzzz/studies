// The tea shoot you can pick: a bud and seven leaves that stand up out of the bush and move in the wind.
import * as THREE from './vendor/three.module.min.js';
import { material, unpack, clamp } from './shared.js';
import { LEAF, LAMPS } from './plants.js';
import S from './shoot.js';
export async function createPick() {
  const get = async (s, A, n) => { const a = await unpack(s, A), N = a.length / n, o = new A(a.length); for (let c = 0; c < n; c++) for (let i = 0; i < N; i++) o[i * n + c] = a[c * N + i]; return o; }, di = await unpack(S.i, Int32Array), ix = new Uint16Array(di.length); for (let i = 0, k = 0; i < di.length; i++) ix[i] = k += di[i];
  const p = await get(S.p, Int16Array, 3), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(p, v => v / 1e5), 3)); g.setAttribute('nn', new THREE.BufferAttribute(await get(S.v, Int8Array, 3), 3, true)); g.setAttribute('k', new THREE.BufferAttribute(await get(S.k, Uint8Array, 4), 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.instanceCount = 42; g.setAttribute('who', new THREE.InstancedBufferAttribute(Float32Array.from({ length: 42 }, (_, i) => i), 1));
  const at = { value: new THREE.Vector3() }, side = { value: new THREE.Vector3() }, back = { value: new THREE.Vector3() }, cut = { value: new THREE.Vector4(9, 0, 1, 0) }; // cut height, how many leaves, how far it has grown back, how far it is taken
  const m = new THREE.Mesh(g, material(/* glsl */`attribute vec3 nn; attribute vec4 k; attribute float who; uniform vec3 at,side,back; uniform vec4 cut; varying vec3 P,N; varying vec2 U; varying float Y,D;
    void main(){ bool got=who>.5&&who<1.5; float id=floor(k.w*255.+.5); U=vec2((k.x*2.-1.)*2.6,k.y); Y=k.z; bool stem=id<.5,top=id>8.5||(id>.5&&id<=cut.y+.5); vec3 p=position,n=nn; vec3 c=vec3(.006*sin(cut.x*14.),cut.x,-.004*sin(cut.x*9.+1.));
      vec3 foot=at; float a=.55,s=1.,hide=1.;
      if(who<1.5){ if(got){ if(stem) p=p.y<cut.x?c:p; else if(!top) p=c; float q=cut.w; p+=vec3(0.,.10*q+.16*q*q,0.); foot+=side*(.05*q*q)-back*(.06*q); hide=q<.001||q>.999?0.:1.-smoothstep(.7,1.,q); a+=q*.7; }
        else if(cut.x<8.){ bool up=stem?p.y>cut.x:top; if(up) p=c+(p-c)*cut.z; } s=1.34; }
      else { float i=who-2.; a=i*2.4+.8; s=.72+.34*fract(i*.37); float u=fract(i*.618+.31)*2.-1.; u=sign(u)*(.10+.85*abs(u)); foot+=side*u*(.9+.5*fract(i*.77))+back*(-.12+.62*fract(i*.277))-vec3(0.,.085+.07*fract(i*.43)+.10*max(abs(u)-.5,0.),0.); } // others stand round it
      float co=cos(a),si=sin(a); mat3 R=mat3(co,0.,-si,0.,1.,0.,si,0.,co); P=foot+R*(p*s*hide); P=plantWind(P,foot,p.y*1.7,1.3); N=R*n; D=smoothstep(-.02,.10,p.y); gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`,
    LEAF + /* glsl */`varying vec3 P,N; varying vec2 U; varying float Y,D; void main(){ vec3 n=normalize(N); if(!gl_FrontFacing) n=-n; float q=abs(U.x), leaf=step(q,1.5); vec3 c=Y<.25?mix(vec3(.022,.060,.016),vec3(.040,.110,.020),Y*4.):Y<.55?mix(vec3(.040,.110,.020),vec3(.105,.225,.030),(Y-.25)/.3):Y<.8?mix(vec3(.105,.225,.030),vec3(.195,.320,.050),(Y-.55)/.25):mix(vec3(.195,.320,.050),vec3(.33,.42,.12),(Y-.8)/.2);
      float rib=leaf*smoothstep(.10-.05*U.y,.03,q), w=fract(U.y*9.-q*2.1), fw=fwidth(U.y*9.)+1e-4, v=leaf*(1.-smoothstep(.0,.10+fw,min(w,1.-w)))*(1.-q*.6)*clamp(1.4-fw*3.,0.,1.); c=mix(c,c*1.9+.02,clamp(rib*.75+v*.30,0.,1.)); c*=1.-.20*leaf*sin(w*3.14159)*q*.0; c=mix(c,vec3(.20,.13,.05),leaf*smoothstep(.985,1.,q)*.3);
      float ao=mix(.25,1.,D); gl_FragColor=vec4(show(air(leafLight(c*vec3(1.22,1.,.62)*mix(.62,.85,Y),n,P,sunAt(P+n*.03+vec3(0.,.05,0.)),ao,.65,.5)+c*${LAMPS}*.35,P)),1.); }`, { at, side, back, cut }, { side: THREE.DoubleSide })); m.frustumCulled = false; m.visible = false;
  let want = 2, is = 2, phase = 0, t = 0; const n = [0, 5, 2];
  return { mesh: m, set(v) { want = v; }, // 2 lets it grow, 1 takes two leaves and the bud, 0 takes five
    place(eye, dir, off, far, top) { back.value.set(dir.x, 0, dir.z).normalize(); side.value.set(-back.value.z, 0, back.value.x); at.value.copy(eye).addScaledVector(back.value, far).addScaledVector(side.value, off); at.value.y = top - S.top * 1.34; },
    update(dt) { const c = cut.value; if (phase === 0 && want !== is) { if (is !== 2) { phase = 1; t = 0; } else phase = 2; }
      if (phase === 1) { t = Math.min(1, t + dt / .7); c.z = t * t * (3 - 2 * t); c.w = 0; if (t >= 1) { is = 2; c.x = 9; c.z = 1; phase = 0; } }
      else if (phase === 2) { const k = want === 2 ? 1 : want; c.x = k === 1 ? S.cut[0] : S.cut[1]; c.y = k === 1 ? 2 : 5; c.z = 0; c.w = 0; is = k; t = 0; phase = 3; }
      else if (phase === 3) { t = Math.min(1, t + dt / 1.5); c.w = t; if (t >= 1) phase = 0; } } };
}
