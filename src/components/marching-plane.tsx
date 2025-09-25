import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useRef, useEffect, useMemo } from 'react';
import { fragCode, marchCode, uniformsCode, vertCode } from './shaders';
import { useKeyboardControls } from '@react-three/drei';

const MARCHING_DIVISIONS = 8;
const BACKGROUND_COLOR = new THREE.Color(0x3399ee);

function MarchingPlane() {
  const meshRef = useRef<THREE.Mesh>(null);
  const { camera, size } = useThree();

  const [, get] = useKeyboardControls();

  const marchingPlaneGeoValues = useMemo(() => [
    1, 1, Math.trunc((size.width / size.height) * MARCHING_DIVISIONS), MARCHING_DIVISIONS
  ] as [number, number, number, number], [size.width, size.height]);

  const light = useMemo(() => {
    const l = new THREE.DirectionalLight(0xffffff, 1);
    l.position.set(1, 1, 1);
    return l;
  }, []);

  const { nearPlaneWidth, nearPlaneHeight } = useMemo(() => {
    const fov = camera instanceof THREE.PerspectiveCamera ? camera.fov : 75;
    const aspect = camera instanceof THREE.PerspectiveCamera ? camera.aspect : 1;
    const near = camera instanceof THREE.PerspectiveCamera ? camera.near : 0.1;

    const width = near * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * aspect * 2;
    const height = width / aspect;
    return { nearPlaneWidth: width, nearPlaneHeight: height };
  }, [camera]);

  const uniforms = useMemo(() => ({
    u_eps: { value: 0.001 },
    u_maxDis: { value: 10000 },
    u_maxSteps: { value: 1000 },

    u_clearColor: { value: BACKGROUND_COLOR },

    u_camPos: { value: camera.position },
    u_camToWorldMat: { value: camera.matrixWorld },
    u_camInvProjMat: { value: camera.projectionMatrixInverse },
    u_camTanFov: { value: Math.tan(THREE.MathUtils.degToRad(75 / 2)) },
    u_camPlaneSubdivisions: { value: marchingPlaneGeoValues[marchingPlaneGeoValues.length - 1] },

    u_lightDir: { value: light.position },
    u_lightColor: { value: light.color },

    u_diffIntensity: { value: 0.5 },
    u_specIntensity: { value: 3 },
    u_shininess: { value: 16 },
    u_ambientIntensity: { value: 0.15 },

    u_useConeMarching: { value: true },
    u_sdfLOD: { value: 7 },
    u_showConeMarchingEdges: { value: true },

    u_time: { value: 0.0 },
  }), [camera, light, marchingPlaneGeoValues]);

  useEffect(() => {
    const handleResize = () => {
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.aspect = size.width / size.height;
        camera.updateProjectionMatrix();

        // Update uniform
        uniforms.u_camPlaneSubdivisions.value = marchingPlaneGeoValues[marchingPlaneGeoValues.length - 1];
      }
    };

    handleResize();
  }, [camera, size, uniforms, marchingPlaneGeoValues]);

  useFrame(({ clock, camera }, delta) => {
    if (!meshRef.current || !camera) return;

    const { forward, backward, left, right, shift } = get()

    const speed = 500 * delta * (shift ? 5 : 1);
    const direction = new THREE.Vector3()

    if (forward) direction.z -= speed
    if (backward) direction.z += speed
    if (left) direction.x -= speed
    if (right) direction.x += speed

    camera.position.add(direction.applyEuler(camera.rotation))

    const cameraForwardPos = camera.position.clone()
      .add(camera.getWorldDirection(new THREE.Vector3(0, 0, 0))
        .multiplyScalar(camera instanceof THREE.PerspectiveCamera ? camera.near : 0.1));

    meshRef.current.position.copy(cameraForwardPos);
    meshRef.current.rotation.copy(camera.rotation);

    uniforms.u_time.value = clock.getElapsedTime();
  });

  return (
    <group>
      <primitive object={light} />
      <mesh
        ref={meshRef}
        scale={[nearPlaneWidth, nearPlaneHeight, 1]}
      >
        <planeGeometry args={marchingPlaneGeoValues} />
        <shaderMaterial
          uniforms={uniforms}
          vertexShader={uniformsCode + marchCode + vertCode}
          fragmentShader={uniformsCode + marchCode + fragCode}
        />
      </mesh>
    </group>
  );
}

export default MarchingPlane;