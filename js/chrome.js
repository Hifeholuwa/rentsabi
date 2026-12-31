// Real-time 3D chrome, drawn by a small shader. No library and no download.
// Each <canvas data-chrome="key|coin"> turns with the scroll and the pointer.
const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAGMENT = `
precision highp float;
uniform vec2 size; uniform vec2 turn; uniform float hot;
float box(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float blend(float a, float b, float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
float shape(vec3 p){
  p.xz*=rot(turn.x); p.yz*=rot(turn.y);
#ifdef COIN
  float disc=length(vec3(p.xy, abs(p.z)+2.74))-2.96; // a domed face, so it catches the light
  float rim=length(vec2(length(p.xy)-1.1, p.z))-.16;
  vec3 q=vec3(p.xy, abs(p.z)-.24+dot(p.xy,p.xy)*.169);
  float n=min(box(vec3(abs(q.x)-.38,q.y,q.z),vec3(.07,.6,.05),.03), box(vec3(q.xy*rot(-.56),q.z),vec3(.07,.66,.05),.03));
  n=min(n, box(vec3(q.x,abs(q.y)-.14,q.z),vec3(.66,.05,.05),.03));
  return blend(min(disc,rim), n, .06);
#else
  p.xy*=rot(.62);
  float bow=length(vec2(length((p.xy-vec2(-.92,0.))*vec2(1.,.92))-.46, p.z))-.17;
  float shaft=length(p-vec3(clamp(p.x,-.4,1.35),0.,0.))-.13;
  float teeth=min(box(p-vec3(1.2,-.3,0.),vec3(.08,.24,.06),.05), box(p-vec3(.86,-.24,0.),vec3(.08,.17,.06),.05));
  float collar=length(vec2(length((p-vec3(-.32,0.,0.)).yz)-.15, p.x+.32))-.07;
  return blend(blend(blend(bow,shaft,.16),teeth,.1),collar,.06);
#endif
}
vec3 room(vec3 d){ // a dark studio: two white strip lights and a red floor
  float a=smoothstep(.22,.0,abs(d.y-.38+.25*d.x));
  float b=smoothstep(.1,.0,abs(d.x+.62-.2*d.y));
  float top=smoothstep(.55,1.,d.y);
  vec3 c=vec3(.03)+vec3(1.)*(a*.95+b*.8+top*.75);
#ifndef COIN
  c+=vec3(.9,.05,.08)*(smoothstep(.05,-.75,d.y)*.95+hot*.45);
#else
  c+=vec3(.5)*smoothstep(.0,-.8,d.y);
#endif
  return c+vec3(.16)*smoothstep(-.1,.5,d.x);
}
void main(){
  vec2 uv=(2.*gl_FragCoord.xy-size)/size.y;
  vec3 o=vec3(0.,0.,4.6), d=normalize(vec3(uv*.42,-1.));
  float t=2.6, m=0.; float near=9.;
  for(int i=0;i<56;i++){ m=shape(o+d*t); near=min(near,m); if(m<.002||t>7.) break; t+=m*.85; }
  if(m>.012){ gl_FragColor=vec4(0.); return; }
  vec3 p=o+d*t; vec2 e=vec2(.004,0.);
  vec3 n=normalize(vec3(shape(p+e.xyy)-shape(p-e.xyy),shape(p+e.yxy)-shape(p-e.yxy),shape(p+e.yyx)-shape(p-e.yyx)));
  vec3 c=room(reflect(d,n));
  c+=pow(1.-max(dot(n,-d),0.),4.)*.5;
  gl_FragColor=vec4(pow(min(c,1.),vec3(.8)),1.);
}`;

const calm = !document.documentElement.classList.contains('motion');

function start(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: true });
  if (!gl) return canvas.remove();
  const program = gl.createProgram();
  const define = canvas.dataset.chrome === 'coin' ? '#define COIN\n' : '';
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, define + FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return canvas.remove();
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, 'p');
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
  const at = (name) => gl.getUniformLocation(program, name);
  const [size, turn, hot] = [at('size'), at('turn'), at('hot')];

  const coin = canvas.dataset.chrome === 'coin';
  let seen = false;
  let frame = 0;
  let angle = 0.5;
  let last = 0;
  let speed = 0.5;
  let glow = 0;
  let tilt = 0;
  const draw = (now) => {
    frame = 0;
    const step = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    const busy = canvas.dataset.busy !== undefined;
    speed += ((busy ? 9 : 0.5) - speed) * 0.06;
    glow += ((canvas.dataset.hot !== undefined || busy ? 1 : 0) - glow) * 0.06;
    tilt += (pointer.y * 0.5 - tilt) * 0.06;
    angle += step * speed;
    const ratio = Math.min(devicePixelRatio, 1.5);
    const w = Math.round(canvas.clientWidth * ratio);
    const h = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(size, w, h);
    gl.uniform2f(turn, calm ? 0.5 : coin ? Math.sin(angle * 2) * 0.7 : angle + scrollY * 0.004 + pointer.x * 0.6, calm ? 0.2 : 0.2 + tilt);
    gl.uniform1f(hot, glow);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (seen && !calm) frame = requestAnimationFrame(draw);
  };
  new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    if (seen && !frame) frame = requestAnimationFrame(draw);
  }, { rootMargin: '80px' }).observe(canvas);
}

const pointer = { x: 0, y: 0 };
addEventListener('pointermove', (event) => {
  pointer.x = event.clientX / innerWidth * 2 - 1;
  pointer.y = event.clientY / innerHeight * 2 - 1;
}, { passive: true });
document.querySelectorAll('canvas[data-chrome]').forEach(start);
