// The SVG and the live current share the very same centre line in the 1200-unit studio mark.
function sampleStream() {
    const path = document.getElementById('current')
    const length = path.getTotalLength()
    const count = 420
    const samples = Array.from({length:count+1},(_,i)=>path.getPointAtLength(length*i/count))
    const points = []
    for (let i=0; i<=count; i++) {
        const p = samples[i]
        const a = samples[Math.max(0,i-1)]
        const b = samples[Math.min(count,i+1)]
        const span = Math.hypot(b.x-a.x,b.y-a.y)
        points.push([p.x,p.y,(a.y-b.y)/span,(b.x-a.x)/span,i/count])
    }
    return points
}

function makeSea(canvas,points) {
    const gl = canvas.getContext('webgl2',{alpha:true,depth:false,antialias:false})
    if (!gl) return softSea(canvas,points)
    const program = gl.createProgram()
    function compile(type,source) {
        const shader = gl.createShader(type)
        gl.shaderSource(shader,source)
        gl.compileShader(shader)
        if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
        gl.attachShader(program,shader)
        gl.deleteShader(shader)
    }
    compile(gl.VERTEX_SHADER,`#version 300 es
        layout(location=0) in vec4 path;
        layout(location=1) in float distanceAlong;
        uniform float time;
        uniform vec2 pixels;
        uniform vec4 mark;
        uniform vec2 lens;
        uniform vec2 touch;
        uniform vec3 waves[4];
        uniform highp int layer;
        out vec3 tint;
        out vec3 uv;
        float rand(float n) { return fract(sin(n*12.942+2.84)*4328.31); }
        void main() {
            float i = float(gl_VertexID);
            float t = distanceAlong;
            float side = (gl_VertexID%2==0) ? -2.2 : 2.2;
            float seed = rand(i+.947);
            float depth = rand(i*1.19+314.);
            float speed = rand(i+.41);
            float density = clamp(mark.z*pixels.x,.56,1.55);
            float aspect = pixels.x/pixels.y;
            vec2 p = mark.xy + path.xy*mark.zw;
            vec2 delta = (p-touch)*vec2(aspect,1.);
            float pulse = exp(-38.*dot(delta,delta));
            for(int j=0; j<4; j++) {
                float age = time-waves[j].z;
                if(age>2.) continue;
                float d = length((p-waves[j].xy)*vec2(aspect,1.)) - age*.19;
                pulse += .59*exp(-420.*d*d)*(1.-smoothstep(0.,2.,age));
            }
            float amount = smoothstep(.0,.19,t);
            float width = 2.+13.*smoothstep(0.,.135,t) + 7.*smoothstep(.16,.35,t) +
                66.*smoothstep(.38,.82,t);
            // Keep the inner edge inside the two tight turns of the drawn waterway.
            float bend1 = 1.-smoothstep(.003,.024,abs(t-.125));
            float bend2 = 1.-smoothstep(.003,.026,abs(t-.376));
            width *= 1.-.47*(bend1+bend2);
            float drift = .16*sin(17.*t-time*.78)+.09*sin(24.*t+time*.94);
            vec2 normal = path.zw*mark.zw;
            p += normal * width * (drift+.29*pulse) * amount;
            p -= lens * mark.zw * 38.*t*t;
            float size = 1.;
            if (layer == 0) {
                p += normal * side * width*(1.+.15*pulse);
                uv = vec3(t,side,pulse);
            } else if (layer == 1) {
                float age = fract(seed+time*(.15+speed*.17));
                float glow = sin(age*3.14159);
                float extent = (depth-.5)*(2.1 + 6.*seed);
                vec2 tangent = vec2(path.w,-path.z)*mark.zw;
                p += normal * width * extent * (.45+age) + tangent*(age-.5)*65.;
                p.y -= mark.w*age*60.*seed;
                float shine = pow(speed,5.);
                size = density*(1.4+shine*7.)*(1.+pulse);
                tint = mix(vec3(.3,.88,1.),vec3(1.,.96,.72),seed*seed)
                    * (.32+shine+.6*pulse)*glow*smoothstep(.0,.15,t);
            } else if (layer == 2) {
                // A small starfield in perspective, with a quiet zone around the wordmark.
                vec3 pos = vec3(seed*2.-1.,speed*2.-1.,depth*1.7);
                float z = 3.6-pos.z;
                pos.xy *= z;
                pos.xy -= .102*pos.z*lens;
                pos.y += .058*sin(.19*time+i);
                p = pos.xy/z*.5+.5;
                vec2 offset = (p-touch)*vec2(aspect,1.);
                float wake = exp(-20.*dot(offset,offset));
                p += vec2(offset.x-offset.y,offset.y+offset.x)*vec2(1./aspect,1.)*wake*.53;
                float zone = aspect>1. ? smoothstep(.25,.59,p.x) : smoothstep(.23,.45,p.y);
                size = density*(1.4+depth*depth*5.5)*(1.+wake);
                tint = mix(vec3(.55,.88,1.),vec3(1.,.93,.7),step(.74,seed))*
                    (.3+zone*.7)*(.24+depth*.49)*(.64+.36*sin(i+time*(.47+seed))+wake);
            } else {
                int j = gl_VertexID%4;
                float age = clamp((time-waves[j].z)/1.64,0.,1.);
                float angle = seed*6.283;
                float radius = (.02+.14*depth)*(1.-pow(1.-age,2.5));
                p = waves[j].xy + vec2(cos(angle)/aspect,sin(angle)*.48)*radius;
                size = density*(1.+5.*speed);
                tint = vec3(.66,.97,1.)*(1.-age)*.75;
            }
            gl_Position = vec4(p*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
            gl_PointSize = clamp(size,1.,15.);
        }`)
    compile(gl.FRAGMENT_SHADER,`#version 300 es
        precision highp float;
        uniform highp int layer;
        uniform float time;
        in vec3 tint;
        in vec3 uv;
        out vec4 color;
        float beam(float d,float width) {
            float x = d/max(width,.76*fwidth(d));
            return exp(-x*x);
        }
        void main() {
            vec3 c;
            if (layer == 0) {
                float t=uv.x;
                float y=uv.y;
                float phase=24.*t-9.*t*t-time*.86;
                float bend=.49*sin(phase)+.18*cos(27.*t+time*.73);
                float fine=sin(y*20.+phase*1.34+sin(y*3.+t*16.-time*.76));
                float depth=.5+.5*sin(phase-.38*y);
                float front=pow(.5+.5*cos(34.*t-time*2.65),6.);
                float core=beam(y-bend,.12)+beam(y-bend,.48)*.38;
                float strands=beam(y+.61*sin(phase*1.52+time*.88),.064)*.57+
                    beam(y-.94*sin(t*19.+time*.93),.038)*.56;
                float flicker=.37*pow(fine*.5+.5,5.)*beam(y,1.14);
                vec3 blue=vec3(.08,.58,.85);
                vec3 jade=vec3(.16,.98,.93);
                vec3 sky=mix(blue,jade,depth);
                c = sky*(.18*beam(y,1.5)+flicker+.35*beam(y-.43*bend,.41));
                c += mix(vec3(.61,.98,1.),vec3(1.,.98,.85),front)*
                    (strands+core*(.4+.45*front)+.15*beam(y+1.07,.022));
                c *= smoothstep(.0,.055,t)*(1.-smoothstep(.58,.9,t))*(.75+.25*depth+uv.z*.42);
            } else {
                float r=length(gl_PointCoord-.5);
                c=tint*(.79*(1.-smoothstep(.01,.23,r))+.21*(1.-smoothstep(.01,.5,r)));
            }
            color=vec4(c,max(max(c.r,c.g),c.b));
        }`)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE,gl.ONE)
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points.flatMap(p=>[...p,...p])),gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.enableVertexAttribArray(1)
    gl.vertexAttribPointer(0,4,gl.FLOAT,false,20,0)
    gl.vertexAttribPointer(1,1,gl.FLOAT,false,20,16)
    const loc = {}
    for (const name of ['time','pixels','mark','touch','waves[0]','lens','layer']) loc[name] = gl.getUniformLocation(program,name)
    return (t,pointer,waves,mark) => {
        gl.viewport(0,0,canvas.width,canvas.height)
        gl.clear(gl.COLOR_BUFFER_BIT)
        gl.uniform1f(loc.time,t)
        gl.uniform2f(loc.pixels,canvas.width,canvas.height)
        gl.uniform4fv(loc.mark,mark)
        gl.uniform2f(loc.lens,pointer.x,pointer.y)
        gl.uniform2f(loc.touch,pointer.u,pointer.v)
        gl.uniform3fv(loc['waves[0]'],waves)
        gl.uniform1i(loc.layer,0)
        gl.drawArrays(gl.TRIANGLE_STRIP,0,points.length*2)
        gl.uniform1i(loc.layer,1)
        gl.drawArrays(gl.POINTS,0,points.length*2)
        gl.uniform1i(loc.layer,2)
        gl.drawArrays(gl.POINTS,0,115)
        if (t-Math.max(waves[2],waves[5],waves[8],waves[11])<1.64) {
            gl.uniform1i(loc.layer,3)
            gl.drawArrays(gl.POINTS,0,128)
        }
    }
}

// Keep the logo, moving lights and pointer interaction on devices without WebGL.
function softSea(canvas,points) {
    const pen = canvas.getContext('2d')
    return (t,pointer,waves,mark) => {
        const w = canvas.width
        const h = canvas.height
        const scale = w*mark[2]
        pen.clearRect(0,0,w,h)
        pen.save()
        pen.translate(w*mark[0],h*mark[1])
        pen.scale(scale,scale)
        pen.beginPath()
        for (const [x,y,nx,ny,u] of points) {
            const offset = Math.sin(t+u*26)*u*51
            pen.lineTo(x+nx*offset,y+ny*offset)
        }
        pen.lineWidth = 4
        pen.strokeStyle = '#a8fffbb2'
        pen.setLineDash([122,328])
        pen.lineDashOffset = -t*97
        pen.stroke()
        pen.restore()
        pen.fillStyle = '#e4ffff'
        for (let i=0;i<108;i++) {
            const size = (i%5*.21+.33)*h/480
            const x = ((i*.382+t*(.001+i%9*.0006))%1)*w - pointer.x*size*11
            const y = (i*.7532%1)*h + Math.sin(i+t*.28)*12 - pointer.y*size*11
            pen.globalAlpha = .3 + .25*Math.sin(t*1.5+i)
            pen.beginPath()
            pen.arc(x,y,size,0,Math.PI*2)
            pen.fill()
        }
        pen.strokeStyle = '#a3ffff'
        for (let i=0;i<waves.length;i+=3) {
            const age=t-waves[i+2]
            if (age>=2) continue
            pen.globalAlpha=.42*(1-age/2)
            pen.beginPath()
            pen.ellipse(w*waves[i],h*waves[i+1],age*h*.14,age*h*.06,0,0,Math.PI*2)
            pen.stroke()
        }
        pen.globalAlpha=1
    }
}

// The hosted site runs the same renderer off the UI thread when available.
if (typeof document==='undefined') {
    let surface, draw, last
    function paint() {
        draw(last.time,last.pointer,last.waves,last.mark)
    }
    self.onmessage = ({data}) => {
        if (data.surface) {
            surface = data.surface
            draw = makeSea(surface,data.points)
            surface.addEventListener('webglcontextlost',e=>e.preventDefault())
            surface.addEventListener('webglcontextrestored',() => {
                draw = makeSea(surface,data.points)
                if (last) paint()
            })
        } else if (data.width) {
            if (surface.width===data.width && surface.height===data.height) return
            surface.width = data.width
            surface.height = data.height
            if (last) paint()
        } else {
            last = data
            paint()
            self.postMessage(null)
        }
    }
}
