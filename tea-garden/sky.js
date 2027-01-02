// Sky, sun, clouds and stars. Clouds are layered noise, lit from the sun side.
import * as THREE from './vendor/three.module.min.js';
import { material } from './shared.js';

export function sky() {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 1, 3, -1, 1, -1, 3, 1], 3));
  const m = new THREE.Mesh(g, material('uniform mat4 inv; varying vec3 D; void main(){ vec4 w=inv*vec4(position.xy,1.,1.); D=w.xyz/w.w-cameraPosition; gl_Position=vec4(position.xy,1.,1.); }', /* glsl */`
  uniform vec3 cloudCol; uniform float cloudAmt,stars; varying vec3 D;
  float den(vec2 p){ vec2 w=vec2(texture2D(noiseT,p*.35).r,texture2D(noiseT,p*.35+.4).g)-.5; p+=w*.16; float a=texture2D(noiseT,p*.5).g*.54+texture2D(noiseT,p*1.9+.2).r*.25+texture2D(noiseT,p*5.7).b*.14+texture2D(noiseT,p*17.).a*.07; return smoothstep(.62-cloudAmt*.3,.98-cloudAmt*.3,a); }
  void main(){
    vec3 d=normalize(D); float g=max(dot(d,sunDir),0.), y=max(d.y,0.);
    vec3 c=mix(horizon,zenith,1.-exp(-y*3.4)); c=mix(c,fogCol,.55*exp(-y*16.)); c+=fogSun*(.34*pow(g,5.)*exp(-y*2.5)+.3*pow(g,40.)+.5*pow(g,260.));
    
    if(stars>.01){ vec3 q=d*210.; vec3 f=fract(q)-.5,i=floor(q); float h=fract(sin(dot(i,vec3(12.9,78.2,37.7)))*43758.5); c+=stars*step(.983,h)*smoothstep(.1+.26*fract(h*977.),.0,length(f))*mix(vec3(1.,.86,.7),vec3(.72,.86,1.),fract(h*313.))*(.12+.9*pow(fract(h*551.),4.))*smoothstep(0.,.2,d.y)*1.6; }
    if(d.y>.012){
      vec2 u=d.xz/(d.y+.11)*.17+vec2((time+race)*.0006,(time+race)*.00025), s=normalize(sunDir.xz+1e-4)*.035; float a=den(u),b=den(u+s),e=den(u+s*2.4);
      float lit=exp(-(b*.9+e*.7)*1.5), rim=pow(g,8.)*(1.-a);
      vec3 cc=mix(mix(zenith,horizon,.55)*.72+cloudCol*.16,cloudCol*1.12,lit)+fogSun*(rim*.55+.12*pow(g,3.)); c=mix(c,cc,a*.93*smoothstep(.012,.16,d.y));
      float ci=texture2D(noiseT,vec2(u.x*.5+u.y*.16,u.y*1.5-u.x*.3)+.3).a*texture2D(noiseT,u*.4).r; c=mix(c,cloudCol,smoothstep(.26,.62,ci)*.3*(1.-a)*smoothstep(.05,.3,d.y));
    }
    c+=sunCol*(smoothstep(.99975,.99998,g)*12.+1.1*pow(g,5200.)+.25*pow(g,900.)); gl_FragColor=vec4(show(c),1.);
  }`, { inv: { value: new THREE.Matrix4() } }, { depthWrite: false, depthFunc: THREE.LessEqualDepth }));
  m.frustumCulled = false; m.renderOrder = 10; m.onBeforeRender = (r, s, c) => m.material.uniforms.inv.value.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse); return m;
}
