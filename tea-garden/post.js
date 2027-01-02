// The camera: soft contact shade, light beams in the mist, glow, and the final colour.
import * as THREE from './vendor/three.module.min.js';
import { U, GLSL } from './shared.js';

const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const pass = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
const V2 = () => ({ value: new THREE.Vector2() }), T = () => ({ value: null });
export function createPost(renderer, cam, opt = {}) {
  const half = (s = 1) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, samples: 0, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: opt.samples ?? 4, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const A = half(), B = half(), down = [0, 1, 2, 3, 4].map(half), up = [0, 1, 2, 3].map(half);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), scene = new THREE.Scene(), oc = new THREE.Camera(); quad.frustumCulled = false; scene.add(quad);
  const inv = { value: new THREE.Matrix4() }, pInv = { value: new THREE.Matrix4() }, proj = { value: new THREE.Matrix4() }, px = V2(), eye = { value: new THREE.Vector3() };
  const look = pass(GLSL + /* glsl */`
    varying vec2 v; uniform sampler2D depT; uniform mat4 inv,pInv,proj; uniform vec2 px; uniform vec3 eye;
    // read the depth in the middle of a dot, never on its edge, or a fine grid shows up close
    vec3 vp(vec2 u){ vec2 sz=vec2(textureSize(depT,0)); u=(floor(u*sz+.25)+.5)/sz; vec4 q=pInv*vec4(vec3(u,texture2D(depT,u).r)*2.-1.,1.); return q.xyz/q.w; }
    void main(){
      float z=texture2D(depT,v).r; vec3 P=vp(v); float L=-P.z, ao=1., j=ign(gl_FragCoord.xy);
      if(z<1.&&L<170.){
        vec3 r=vp(v+vec2(px.x,0.))-P,l=P-vp(v-vec2(px.x,0.)),t=vp(v+vec2(0.,px.y))-P,b=P-vp(v-vec2(0.,px.y)); vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
        float R=mix(.34,2.4,smoothstep(3.,60.,L)), s=0.; vec2 k=vec2(proj[0][0],proj[1][1])*.5*R/L; k=min(k,vec2(.16));
        for(int i=0;i<${opt.ao || 10};i++){ float a=float(i)*2.39996+j*6.28318, q=sqrt((float(i)+fract(j*7.31+.37))/${(opt.ao || 10).toFixed(1)}); vec3 d=vp(v+vec2(cos(a),sin(a))*q*k)-P; float dd=dot(d,d); s+=max(dot(d,n)-.012*L*.06-.01,0.)/(dd+.02*R)*R*smoothstep(R*R*3.,R*R*.3,dd); }
        ao=clamp(1.-s*${(1.9 / (opt.ao || 10)).toFixed(4)},0.,1.); ao=mix(ao,1.,smoothstep(90.,170.,L));
      }
      // walk along the view line and ask the shadow picture where the sun gets in
      vec4 w=inv*vec4(vec3(v,z)*2.-1.,1.); vec3 W=w.xyz/w.w, d=W-eye; float D=min(length(d),150.); d=normalize(d); float s=0., dt=D/${(opt.steps || 14).toFixed(1)};
      for(int i=0;i<${opt.steps || 14};i++){ vec3 p=eye+d*dt*(float(i)+j); vec3 c=(sfM*vec4(p,1.)).xyz*.5+.5; float in1=step(max(abs(p.x-sfC.x),abs(p.z-sfC.z)),sfC.w); float sh=mix(1.,texture(sfT,vec3(c.xy,c.z-.0006)),in1); float m=mistA*exp(-clamp((p.y-mistH)/mistK,-3.,30.))*mistN(p)+haze*1.2+.00055; s+=mix(.82,1.,sh)*m*dt; }
      gl_FragColor=vec4(ao,s*dot(texture2D(visT,(W.xz+1536.)/3072.),visMix)*.5+s*.5,L>900.?900.:L,1.);
    }`, { ...U, depT: { value: main.depthTexture }, inv, pInv, proj, px, eye });
  const blur = pass(/* glsl */`varying vec2 v; uniform sampler2D a; uniform vec2 px; void main(){ vec3 c=texture2D(a,v).rgb; vec2 s=vec2(0.); float w=0.; for(int y=-2;y<2;y++) for(int x=-2;x<2;x++){ vec3 q=texture2D(a,v+(vec2(x,y)+.5)*px).rgb; float k=exp(-abs(q.b-c.b)/(.04*c.b+.05)*2.)+.0001; s+=q.rg*k; w+=k; } gl_FragColor=vec4(s/w,c.b,1.); }`, { a: T(), px: V2() });
  const shrink = pass(/* glsl */`varying vec2 v; uniform sampler2D a; uniform vec2 px; uniform float cutK; void main(){ vec3 c=vec3(0.); for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec3 q=min(texture2D(a,v+vec2(x,y)*px*1.1).rgb,vec3(14.)); if(!(q.r>=0.)) q=vec3(0.); c+=q*(x==0?2.:1.)*(y==0?2.:1.); } c/=16.; if(cutK>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(cutK,cutK*3.,l); } gl_FragColor=vec4(c,1.); }`, { a: T(), px: V2(), cutK: { value: 0 } });
  const rise = pass(/* glsl */`varying vec2 v; uniform sampler2D a,b; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int y=-1;y<2;y++) for(int x=-1;x<2;x++) c+=texture2D(b,v+vec2(x,y)*px).rgb*(x==0?2.:1.)*(y==0?2.:1.); gl_FragColor=vec4(mix(texture2D(a,v).rgb,c/16.,.62),1.); }`, { a: T(), b: T(), px: V2() });
  const last = pass(GLSL + /* glsl */`
    varying vec2 v; uniform sampler2D a,g,l; uniform vec2 px; uniform mat4 inv; uniform vec3 eye; uniform float sat,cont;
    vec3 tone(vec3 c){ c*=.8; return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.); }
    vec3 tm(vec2 u){ vec3 c=texture2D(a,u).rgb; return (c.r>=0.&&c.g>=0.&&c.b>=0.)?min(c,vec3(40.)):vec3(0.); }
    void main(){
      vec3 c=tm(v), n=tm(v+vec2(0.,px.y)), s=tm(v-vec2(0.,px.y)), e=tm(v+vec2(px.x,0.)), w=tm(v-vec2(px.x,0.)); vec3 lo=min(c,min(min(n,s),min(e,w))),hi=max(c,max(max(n,s),max(e,w)));
      c=clamp(c+(c*4.-n-s-e-w)*.13,lo,hi);
      vec4 q=texture2D(l,v); float far=exp(-q.b/130.); c*=mix(1.,mix(q.r,1.,clamp(luma(c)*.25,0.,.35)),far*.95+.0);
      vec4 W=inv*vec4(v*2.-1.,1.,1.); vec3 d=normalize(W.xyz/W.w-eye); float m=max(dot(d,sunDir),0.); c+=fogSun*q.g*(.05+.75*pow(m,7.)+.14*m*m);
      c=mix(c,texture2D(g,v).rgb,.06); vec2 u=v-.5; c*=expo*(1.-dot(u,u)*.55); c=tone(c);
      float y=luma(c); c=mix(vec3(y),c,sat); c=mix(c,c*c*(3.-2.*c),cont); c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
      c+=(ign(gl_FragCoord.xy+fract(time)*61.)-.5)*.014; gl_FragColor=vec4(c,1.);
    }`, { ...U, a: { value: main.texture }, g: { value: up[0].texture }, l: { value: B.texture }, px: V2(), inv, eye, sat: { value: 1 }, cont: { value: .25 } });
  const ldr = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  // smooth the stair steps that are left on thin dark edges against the sky
  const soft = pass(/* glsl */`varying vec2 v; uniform sampler2D a; uniform vec2 px; uniform float lamp; float y(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
    void main(){ vec3 m=texture2D(a,v).rgb; float M=y(m),A=y(texture2D(a,v+vec2(-1.,-1.)*px).rgb),B=y(texture2D(a,v+vec2(1.,-1.)*px).rgb),C=y(texture2D(a,v+vec2(-1.,1.)*px).rgb),D=y(texture2D(a,v+px).rgb), lo=min(M,min(min(A,B),min(C,D))),hi=max(M,max(max(A,B),max(C,D)));
      // single bright dots between leaves are pulled down to their neighbours (not at night, the stars stay)
      if(lamp<.8){ vec3 n1=texture2D(a,v+vec2(px.x,0.)).rgb,n2=texture2D(a,v-vec2(px.x,0.)).rgb,n3=texture2D(a,v+vec2(0.,px.y)).rgb,n4=texture2D(a,v-vec2(0.,px.y)).rgb; float a1=y(n1),a2=y(n2),a3=y(n3),a4=y(n4),mx=max(max(a1,a2),max(a3,a4)),av=(a1+a2+a3+a4)*.25; float k=smoothstep(.04,.14,M-mx)+smoothstep(.1,.26,M-av)*.75; if(k>0.) m=mix(m,(n1+n2+n3+n4)*.25,min(k,.9)); }
      if(hi<.5||hi-lo<max(.12,hi*.25)){ gl_FragColor=vec4(m,1.); return; }
      vec2 d=vec2(-((A+B)-(C+D)),(A+C)-(B+D)); float k=1./(min(abs(d.x),abs(d.y))+max((A+B+C+D)*.03,.008)); d=clamp(d*k,-8.,8.)*px;
      vec3 p=.5*(texture2D(a,v+d*(1./3.-.5)).rgb+texture2D(a,v+d*(2./3.-.5)).rgb), q=p*.5+.25*(texture2D(a,v-d*.5).rgb+texture2D(a,v+d*.5).rgb); float L=y(q); gl_FragColor=vec4(L<lo||L>hi?p:q,1.); }`, { a: { value: ldr.texture }, px: V2(), lamp: U.lamp });
  const run = (m, t) => { quad.material = m; renderer.setRenderTarget(t); renderer.render(scene, oc); };
  const flat = new THREE.DataTexture(new Float32Array([1, 0, 60, 1]), 1, 1, THREE.RGBAFormat, THREE.FloatType); flat.needsUpdate = true; let W = 0, H = 0;
  return {
    lean: false, main, grade: last.uniforms,
    size(w, h) { if (w === W && h === H) return; W = w; H = h; main.setSize(w, h); ldr.setSize(w, h); const a = Math.max(2, w >> 1), b = Math.max(2, h >> 1); A.setSize(a, b); B.setSize(a, b); down.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 2)), Math.max(2, h >> (i + 2)))); up.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 2)), Math.max(2, h >> (i + 2)))); },
    draw(out = null) {
      inv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); pInv.value.copy(cam.projectionMatrixInverse); proj.value.copy(cam.projectionMatrix); eye.value.setFromMatrixPosition(cam.matrixWorld);
      px.value.set(1 / W, 1 / H); if (!this.lean) { run(look, A); blur.uniforms.a.value = A.texture; blur.uniforms.px.value.set(1 / A.width, 1 / A.height); run(blur, B); } last.uniforms.l.value = this.lean ? flat : B.texture;
      let src = main; down.forEach((t, i) => { shrink.uniforms.a.value = src.texture; shrink.uniforms.px.value.set(1 / src.width, 1 / src.height); shrink.uniforms.cutK.value = i ? 0 : .5; run(shrink, t); src = t; });
      for (let i = 3; i >= 0; i--) { rise.uniforms.a.value = down[i].texture; rise.uniforms.b.value = src.texture; rise.uniforms.px.value.set(1 / src.width, 1 / src.height); run(rise, up[i]); src = up[i]; }
      last.uniforms.px.value.set(1 / W, 1 / H); run(last, ldr); soft.uniforms.px.value.set(1 / W, 1 / H); run(soft, out); renderer.setRenderTarget(null);
    },
  };
}
