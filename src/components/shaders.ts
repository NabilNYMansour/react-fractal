const glsl = (x: any) => x[0];

// ----------------- Uniforms Code ----------------- //
export const uniformsCode = glsl`
precision mediump float;

// From CPU
uniform vec3 u_clearColor;

uniform float u_eps;
uniform float u_maxDis;
uniform int u_maxSteps;

uniform vec3 u_camPos;
uniform mat4 u_camToWorldMat;
uniform mat4 u_camInvProjMat;
uniform float u_camTanFov;
uniform float u_camPlaneSubdivisions;

uniform vec3 u_lightDir;

uniform float u_diffIntensity;
uniform float u_specIntensity;
uniform float u_shininess;
uniform float u_ambientIntensity;

uniform bool u_useConeMarching;
uniform int u_sdfLOD;
uniform bool u_showConeMarchingEdges;
`

export const vertCode = glsl`
///////////////////////////////////////////////////////
// to send to fragment shader
out vec2 vUv;
out float vDisTravelled;
flat out int vSteps;

void main() {
    // Compute view direction in world space
    vec4 worldPos = modelViewMatrix * vec4(position, 1.0);
    vec3 viewDir = normalize(-worldPos.xyz);

    // Output vertex position
    gl_Position = projectionMatrix * worldPos;

    // Output UV
    vUv = uv;

    // Cone marching
    vDisTravelled = 0.;
    vSteps = 0;
    if (u_useConeMarching) {
        vec3 cro = u_camPos;
        vec3 crd = (u_camInvProjMat * vec4(uv*2.-1., 0, 1)).xyz;
        crd = (u_camToWorldMat * vec4(crd, 0)).xyz;
        crd = normalize(crd);
        March result = coneMarch(cro, crd);
        vDisTravelled = result.dis; 
        vSteps = result.steps;
    }
}
///////////////////////////////////////////////////////`

export const fragCode = glsl`
///////////////////////////////////////////////////////
// From vertex shader
in vec2 vUv;
in float vDisTravelled;
flat in int vSteps;

void main() {
    // If distance travelled is too big, clear color
    if (u_showConeMarchingEdges && vDisTravelled >= u_maxDis) {
        gl_FragColor = vec4(u_clearColor,1);
        return;
    }
    // Get UV from vertex shader
    vec2 uv = vUv.xy;
    
    // Get ray origin and direction from camera uniforms
    vec3 ro = u_camPos;
    vec3 rd = (u_camInvProjMat * vec4(uv*2.-1., 0, 1)).xyz;
    rd = (u_camToWorldMat * vec4(rd, 0)).xyz;
    rd = normalize(rd);

    // Ray marching and find total distance travelled
    Hit marchHit = rayMarch(vDisTravelled, vSteps, ro, rd); // use normalized ray

    float disTravelled = marchHit.dis;

    if (disTravelled >= u_maxDis) { // if ray doesn't hit anything
        gl_FragColor = vec4(u_clearColor * (u_useConeMarching ? 2. : 1.),1);
    } else { // if ray hits something
        // Calculate Diffuse model
        vec3 hp = ro + disTravelled * rd; // Find the hit position
        vec3 n = sceneNormal(hp); // Get normal of hit point

        float dotNL = dot(n, u_lightDir);
        float diff = max(dotNL, 0.0) * u_diffIntensity;
        float spec = pow(diff, u_shininess) * u_specIntensity;
        float ambient = u_ambientIntensity;

        vec3 color = (sceneCol(hp, n, marchHit.foldAccum) * (spec + ambient + diff));
        gl_FragColor = vec4(color,1); // color output
    }
}
///////////////////////////////////////////////////////`

export const marchCode = glsl`
///////////////////////////////////////////////////////
struct Hit {
    float dis;
    float foldAccum;
};

float sphereFold(vec4 z, float minR, float maxR, float bloatFactor) { // bloat = 1 will not change size.
    float r2 = dot(z.xyz, z.xyz);
    return max(maxR / max(minR, r2), bloatFactor);
}
void boxFold(inout vec4 z, vec3 r) {
    z.xyz = clamp(z.xyz, -r, r) * 2.0 - z.xyz;
}
void sierpinskiFold(inout vec4 z) {
    z.xy -= min(z.x + z.y, 0.0);
    z.xz -= min(z.x + z.z, 0.0);
    z.yz -= min(z.y + z.z, 0.0);
}

float de_box(vec4 p, vec3 s) {
    vec3 a = abs(p.xyz) - s;
    return (min(max(max(a.x, a.y), a.z), 0.0) + length(max(a, 0.0))) / p.w;
}
float de_sphere(vec4 p, float r) {
    return (length(p.xyz) - r) / p.w;
}
float de_tetrahedron(vec4 p, float r) {
    float md = max(max(-p.x - p.y - p.z, p.x + p.y - p.z),
        max(-p.x + p.y + p.z, p.x - p.y + p.z));
    return (md - r) / (p.w * sqrt(3.0));
}

float lerp(float a, float b, float t) {
    return a + t * (b - a);
}

vec2 lerp(vec2 a, vec2 b, float t) {
    return a + t * (b - a);
}

vec3 lerp(vec3 a, vec3 b, float t) {
    return a + t * (b - a);
}

vec4 lerp(vec4 a, vec4 b, float t) {
    return a + t * (b - a);
}

Hit getDis(vec3 pos) {
  return Hit(u_maxDis, 0.);
}

Hit mandleBox(vec3 pos) {
    vec4 p = vec4(pos, 1);
    p /= 1000.;
    vec4 o = p;
    for (int i = 0; i < 8; ++i) {
        boxFold(p, vec3(1., 1.2, 1.));
        p *= sphereFold(p, 0.5, 1., 1.) * 2.;
        p += o;
    }

    return Hit(de_box(p, vec3(10., 10., 10.)), p.w);
}

Hit fractalsEnd(vec3 pos) {
    vec4 p = vec4(pos, 1.);
    p /= 1000.;
    vec4 o = p/5.;
    int i = 0;
    
    for (; i < 7; ++i) {
        sierpinskiFold(p);
        boxFold(p, vec3(2., 2., 2.));
        p *= sphereFold(p, 0., 5., 1.3);
        p += o;
    }

    return Hit(de_box(p, vec3(10., 1., 10.)) / 1.8, p.w);
}

Hit DE(vec3 pos) {
    vec4 p = vec4(pos, 1.);
    p /= __SCALE__;
    vec4 o = p/__INITIAL_ADDITION_SCALE__;
    for (int i = 0; i < __RESET_ITER_TOKEN__; ++i) {
__FRACTAL_TOKEN__
    }
    return Hit(__SHAPE_TOKEN_, p.w);
}

//=============================================================//
Hit scene(vec3 p) {
  return DE(p);
}

vec3 sceneCol(vec3 point, vec3 normal, float hitFoldAccum) {
//   vec3 col = normal;
//   col = lerp(col, normalize(vec3(col.r, hitFoldAccum / 2., hitFoldAccum)), clamp(hitFoldAccum, 0., 1.));
//   col = lerp(col, vec3(hitFoldAccum * 2., hitFoldAccum, hitFoldAccum * 10.), clamp(1. - hitFoldAccum, 0., 1.));
    // return col;

    return lerp(vec3(0.1, 0.2, 0.3), vec3(1., 0.8, 0.6), clamp(hitFoldAccum, 0., 1.));
}
//=============================================================//
// from https://iquilezles.org/articles/normalsSDF/
vec3 sceneNormal(vec3 p) {
    vec3 n = vec3(0, 0, 0);
    vec3 e;
    for(int i = 0; i < 4; i++) {
     e = 0.5773 * (2.0 * vec3((((i + 3) >> 1) & 1), ((i >> 1) & 1), (i & 1)) - 1.0);
     n += e * scene(p + e * u_eps).dis;
    }
    return normalize(n);
}

Hit rayMarch(float startDis, int stepsTaken, vec3 ro, vec3 rd) {
    float d = startDis; // total distance travelled
    Hit ch; // current scene hit
    vec3 p; // current position of ray

    for (int i = stepsTaken; i < u_maxSteps; ++i) { // main loop
        p = ro + d * rd; // calculate new position
        ch = scene(p); // get scene hit
        
        // if we have hit anything or our distance is too big, break loop
        if (ch.dis < u_eps * (0.5 + 0.5 * d / u_maxDis) || d >= u_maxDis) break;

        // otherwise, add new scene distance to total distance
        // float skipFactor = mix(2.0, 0.5, clamp(ch.foldAccum * 0.5, 0.0, 1.0));
        d += ch.dis;
    }

    return Hit(d, ch.foldAccum);
}

struct March {
    float dis;
    int steps;
};

March coneMarch(vec3 cro, vec3 crd) {
    float d = 0.; // total distance travelled
    float cd; // current scene distance
    float ccr; // current cone radius
    vec3 p; // current position of ray
    int i = 0; // steps iter

    for (;i < u_maxSteps; ++i) { // main loop
        p = cro + d * crd; // calculate new position
        cd = scene(p).dis; // get scene distance
        ccr = (d * u_camTanFov)*2. / u_camPlaneSubdivisions; // calculate cone radius
        
        // if current distance is less than cone radius with some padding or our distance is too big, break loop
        if (cd < ccr*1.25 || d >= u_maxDis) break;

        // otherwise, add new scene distance to total distance
        d += cd;
    }

    return March(d, i); // finally, return scene distance
}
////////////////////////////////////////////////////////////////`