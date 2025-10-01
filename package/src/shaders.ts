const glsl = (x: TemplateStringsArray) => x[0];

const ITER_TOKEN = "__ITER_TOKEN__";
const FRACTAL_TOKEN = "__FRACTAL_TOKEN__";
const SHAPE_TOKEN = "__SHAPE_TOKEN__";

export const META_PROGRAMMING = {
    ITER_TOKEN,
    FRACTAL_TOKEN,
    SHAPE_TOKEN
}

export const UNIFORMS_CODE = glsl`
precision mediump float;

// From CPU
uniform float u_eps;
uniform int u_maxSteps;

uniform vec3 u_camPos;
uniform mat4 u_camToWorldMat;
uniform mat4 u_camInvProjMat;
uniform float u_camTanFov;
uniform float u_camPlaneSubdivisions;
uniform float u_cameraNear;
uniform float u_cameraFar;

uniform vec3 u_lightDir;

uniform float u_diffIntensity;
uniform float u_specIntensity;
uniform float u_shininess;
uniform float u_ambientIntensity;

uniform bool u_useConeMarching;

uniform float u_scale;
uniform float u_initialAdditionScale;

uniform vec3 u_color1;
uniform vec3 u_color2;
uniform float u_colorHeuristic;
`

export const VERT_CODE = glsl`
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
`

export const FRAG_CODE = glsl`
// From vertex shader
in vec2 vUv;
in float vDisTravelled;
flat in int vSteps;
uniform sampler2D u_depthTex;

vec3 reconstructWorldPos(vec2 uv, float depth) {
    vec4 clipPos = vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);

    vec4 viewPos = u_camInvProjMat * clipPos;
    viewPos /= viewPos.w;

    vec4 worldPos = u_camToWorldMat * viewPos;
    return worldPos.xyz;
}

// Proper distance along camera ray
float linearizeDepth(float depth, vec2 uv) {
    vec3 wp = reconstructWorldPos(uv, depth);
    return length(wp - u_camPos);
}

void main() {
    // Get UV from vertex shader
    vec2 uv = vUv.xy;

    float sceneDepth = texture(u_depthTex, uv).r;
    float linearSceneDepth = linearizeDepth(sceneDepth, uv);

    // Get ray origin and direction from camera uniforms
    vec3 ro = u_camPos;
    vec3 rd = (u_camInvProjMat * vec4(uv * 2. -1., 0, 1)).xyz;
    rd = (u_camToWorldMat * vec4(rd, 0)).xyz;
    rd = normalize(rd); // use normalized ray

    // Ray marching and find total distance travelled
    Hit marchHit = rayMarch(vDisTravelled, linearSceneDepth, vSteps, ro, rd);

    if (!marchHit.hasHit || linearSceneDepth < marchHit.dis) { discard; }

    vec3 hp = ro + marchHit.dis * rd; // Find the hit position
    vec3 n = sceneNormal(hp); // Get normal of hit point

    float dotNL = dot(n, normalize(u_lightDir));
    float diff = max(dotNL, 0.0) * u_diffIntensity;
    float spec = pow(diff, u_shininess) * u_specIntensity;
    float ambient = u_ambientIntensity;

    vec3 color = (sceneCol(hp, n, marchHit.foldAccum) * (spec + ambient + diff));
    gl_FragColor = vec4(color,1); // color output
}
`

export const MARCH_CODE = glsl`
struct Hit {
    float dis;
    float foldAccum;
    bool hasHit;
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
    vec4 p = vec4(pos, 1.);
    p /= u_scale;
    vec4 o = p/u_initialAdditionScale;
    for (int i = 0; i < __ITER_TOKEN__; ++i) {
__FRACTAL_TOKEN__
    }
    return Hit(__SHAPE_TOKEN__, p.w, true);
}

//=============================================================//
Hit scene(vec3 p) {
  return getDis(p);
}

vec3 sceneCol(vec3 point, vec3 normal, float hitFoldAccum) {
    return lerp(u_color1, u_color2, hitFoldAccum * u_colorHeuristic);
}
//=============================================================//
// from https://iquilezles.org/articles/normalsSDF/
vec3 sceneNormal(vec3 p) {
    vec3 n = vec3(0, 0, 0);
    vec3 e;
    for(int i = 0; i < 4; i++) {
     e = 0.5773 * (2.0 * vec3((((i + 3) >> 1) & 1), ((i >> 1) & 1), (i & 1)) - 1.0);
     n += e * scene(p + e * 0.1).dis;
    }
    return normalize(n);
}

Hit rayMarch(float startDis, float linearSceneDepth, int stepsTaken, vec3 ro, vec3 rd) {
    Hit ch; // current scene hit
    float d = startDis; // total distance travelled
    vec3 p; // current position of ray

    float maxDist = min(linearSceneDepth, u_cameraFar);

    for (int i = stepsTaken; i < u_maxSteps; ++i) {
        p = ro + d * rd; // calculate new position
        ch = scene(p); // get scene hit
        
        if (d >= maxDist) { // too far
            ch.hasHit = false;
            break;
        }

        if (ch.dis < u_eps * (0.5 + 0.5 * d / maxDist)) break; // hit something

        d += ch.dis;
    }

    return Hit(d, ch.foldAccum, ch.hasHit);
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
        if (cd < ccr*1.25 || d >= u_cameraFar) break;

        // otherwise, add new scene distance to total distance
        d += cd;
    }

    return March(d, i); // finally, return scene distance
}
`