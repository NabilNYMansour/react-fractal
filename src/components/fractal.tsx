import * as THREE from 'three';
import { Canvas, useFrame, useThree, type CanvasProps } from '@react-three/fiber';
import React, { useRef, useEffect, useMemo } from 'react';
import { FRAG_CODE, MARCH_CODE, META_PROGRAMMING, UNIFORMS_CODE, VERT_CODE } from './shaders';
import { KeyboardControls, PointerLockControls, Stats, useKeyboardControls } from '@react-three/drei';

const MARCHING_DIVISIONS = 8;
const DEFAULT_MAX_DIS = 1000;
const DEFAULT_MAX_STEPS = 500;

const DEFAULT_COLOR1 = new THREE.Color(0x0000ff);
const DEFAULT_COLOR2 = new THREE.Color(0xff0000);
const DEFAULT_COLOR_HEURISTIC = 1;

const DEFAULT_MOVEMENT_ENABLED = true;

type SphereFoldProps = {
  minRadius: number;
  maxRadius: number;
  bloatFactor: number;
  multiplier?: number;
};
export const SphereFold = (_: SphereFoldProps) => {
  return null;
}

type SerpinskiFoldProps = {};
export const SierpinskiFold = (_: SerpinskiFoldProps) => {
  return null;
}

type BoxFoldProps = {
  size: [number, number, number];
};
export const BoxFold = (_: BoxFoldProps) => {
  return null;
}

type AdditionFoldProps = {
  scaleFactor: number;
};
export const AdditionFold = (_: AdditionFoldProps) => {
  return null;
}

type FractalProps = {
  children?: React.ReactNode;
  lightDir?: [number, number, number];
  loops?: number;
  scale?: number;
  initialAdditionScale?: number;
  backgroundColor?: THREE.Color;
  foldingOutputShape?: {
    type: 'box',
    size: [number, number, number],
    overStepHeuristic?: number
  } | {
    type: 'sphere',
    radius: number,
    overStepHeuristic?: number
  } | {
    type: 'yAxis',
    overStepHeuristic?: number
  }
  marchingUniforms?: {
    maxDis?: number;
    maxSteps?: number;
  }
  coloring?: {
    color1: THREE.Color;
    color2: THREE.Color;
    heuristic: number;
  }
  movementEnabled?: boolean;
};
function FractalInner({
  children = <></>,
  lightDir = [1, 1, 1],
  loops = 1,
  scale = 1000,
  initialAdditionScale = 1,
  backgroundColor = new THREE.Color("skyblue"),
  foldingOutputShape = {
    type: 'box',
    size: [10, 1, 10]
  },
  marchingUniforms,
  coloring,
  movementEnabled = DEFAULT_MOVEMENT_ENABLED,
}: FractalProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const { camera, size } = useThree();

  const [, get] = useKeyboardControls();

  const marchingPlaneGeoValues = useMemo(() => [
    1, 1, Math.trunc((size.width / size.height) * MARCHING_DIVISIONS), MARCHING_DIVISIONS
  ] as [number, number, number, number], [size.width, size.height]);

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
    u_maxDis: { value: marchingUniforms?.maxDis ?? DEFAULT_MAX_DIS },
    u_maxSteps: { value: marchingUniforms?.maxSteps ?? DEFAULT_MAX_STEPS },

    u_clearColor: { value: backgroundColor },

    u_camPos: { value: camera.position },
    u_camToWorldMat: { value: camera.matrixWorld },
    u_camInvProjMat: { value: camera.projectionMatrixInverse },
    u_camTanFov: { value: Math.tan(THREE.MathUtils.degToRad(75 / 2)) },
    u_camPlaneSubdivisions: { value: marchingPlaneGeoValues[marchingPlaneGeoValues.length - 1] },

    u_lightDir: { value: lightDir },

    u_diffIntensity: { value: 0.5 },
    u_specIntensity: { value: 3 },
    u_shininess: { value: 16 },
    u_ambientIntensity: { value: 0.15 },

    u_useConeMarching: { value: true },
    u_scale: { value: scale },
    u_initialAdditionScale: { value: initialAdditionScale },

    u_color1: { value: coloring?.color1 ?? DEFAULT_COLOR1 },
    u_color2: { value: coloring?.color2 ?? DEFAULT_COLOR2 },
    u_colorHeuristic: { value: coloring?.heuristic ?? DEFAULT_COLOR_HEURISTIC },
  }), [camera, marchingPlaneGeoValues]);

  useEffect(() => {
    uniforms.u_clearColor.value = backgroundColor;
  }, [backgroundColor]);
  useEffect(() => {
    uniforms.u_lightDir.value = lightDir;
  }, [lightDir]);
  useEffect(() => {
    uniforms.u_maxDis.value = marchingUniforms?.maxDis ?? DEFAULT_MAX_DIS;
  }, [marchingUniforms?.maxDis]);
  useEffect(() => {
    uniforms.u_maxSteps.value = marchingUniforms?.maxSteps ?? DEFAULT_MAX_STEPS;
  }, [marchingUniforms?.maxSteps]);
  useEffect(() => {
    uniforms.u_color1.value = coloring?.color1 ?? DEFAULT_COLOR1;
  }, [coloring?.color1]);
  useEffect(() => {
    uniforms.u_color2.value = coloring?.color2 ?? DEFAULT_COLOR2;
  }, [coloring?.color2]);
  useEffect(() => {
    uniforms.u_colorHeuristic.value = coloring?.heuristic ?? DEFAULT_COLOR_HEURISTIC;
  }, [coloring?.heuristic]);
  useEffect(() => {
    uniforms.u_scale.value = scale;
  }, [scale]);
  useEffect(() => {
    uniforms.u_initialAdditionScale.value = initialAdditionScale;
  }, [initialAdditionScale]);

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

  useFrame(({ camera }, delta) => {
    if (!meshRef.current || !camera) return;

    if (movementEnabled) {
      const { forward, backward, left, right, shift } = get();
      const speed = 500 * delta * (shift ? 5 : 1);
      const direction = new THREE.Vector3()
      if (forward) direction.z -= speed
      if (backward) direction.z += speed
      if (left) direction.x -= speed
      if (right) direction.x += speed

      camera.position.add(direction.applyEuler(camera.rotation))
    }

    const cameraForwardPos = camera.position.clone()
      .add(camera.getWorldDirection(new THREE.Vector3(0, 0, 0))
        .multiplyScalar(camera instanceof THREE.PerspectiveCamera ? camera.near : 0.1));

    meshRef.current.position.copy(cameraForwardPos);
    meshRef.current.rotation.copy(camera.rotation);
  });

  const computedMARCH_CODE = useMemo(() => {
    const childrenArray = React.Children.toArray(children);
    let code = MARCH_CODE.replace(META_PROGRAMMING.FRACTAL_TOKEN,
      childrenArray.length ? childrenArray.map((child) => {
        if (React.isValidElement(child)) {
          if (React.isValidElement(child)) {
            switch (child.type) {
              case SphereFold: {
                const props = child.props as SphereFoldProps;
                const { minRadius, maxRadius, bloatFactor, multiplier } = props;
                return `\t\tp *= sphereFold(p, ${minRadius.toFixed(6)}, ${maxRadius.toFixed(6)}, ${bloatFactor.toFixed(6)}) * ${multiplier?.toFixed(6) || "1."};`;
              }
              case SierpinskiFold: {
                return `\t\tsierpinskiFold(p);`;
              }
              case BoxFold: {
                const props = child.props as BoxFoldProps;
                const { size } = props;
                return `\t\tboxFold(p, vec3(${size[0]}, ${size[1]}, ${size[2]}));`;
              }
              case AdditionFold: {
                const props = child.props as AdditionFoldProps;
                const { scaleFactor } = props;
                return `\t\tp += o / ${scaleFactor.toFixed(6)};`;
              }
              default:
                return '';
            }
          }
        }
        return '';
      }).join('\n') : '');

    code = code.replace(META_PROGRAMMING.ITER_TOKEN, loops);

    switch (foldingOutputShape.type) {
      case 'box': {
        const { size, overStepHeuristic } = foldingOutputShape;
        code = code.replace(META_PROGRAMMING.SHAPE_TOKEN, `de_box(p, vec3(${size[0]}, ${size[1]}, ${size[2]})) * ${overStepHeuristic ? overStepHeuristic.toFixed(6) : "1."}`);
        break;
      }
      case 'sphere': {
        const { radius, overStepHeuristic } = foldingOutputShape;
        code = code.replace(META_PROGRAMMING.SHAPE_TOKEN, `de_sphere(p, ${radius.toFixed(6)}) * ${overStepHeuristic ? overStepHeuristic.toFixed(6) : "1."}`);
        break;
      }
      case 'yAxis': {
        const { overStepHeuristic } = foldingOutputShape;
        code = code.replace(META_PROGRAMMING.SHAPE_TOKEN, `p.y * ${overStepHeuristic ? overStepHeuristic.toFixed(6) : "1."} / p.w`);
        break;
      }
      default:
        code = code.replace(META_PROGRAMMING.SHAPE_TOKEN, `de_box(p, vec3(10., 1., 10.)) / 1.8`);
    }

    return code;
  }, [children]);

  return (
    <group key={computedMARCH_CODE}>
      <mesh
        ref={meshRef}
        scale={[nearPlaneWidth, nearPlaneHeight, 1]}
      >
        <planeGeometry args={marchingPlaneGeoValues} />
        <shaderMaterial
          uniforms={uniforms}
          vertexShader={UNIFORMS_CODE + computedMARCH_CODE + VERT_CODE}
          fragmentShader={UNIFORMS_CODE + computedMARCH_CODE + FRAG_CODE}
        />
      </mesh>
    </group>
  );
}

type FractalCanvasProps = FractalProps & CanvasProps;

export function FractalCanvas({ movementEnabled = DEFAULT_MOVEMENT_ENABLED, ...props }: FractalCanvasProps) {
  return (
    <Canvas {...props}>
      <KeyboardControls
        map={[
          { name: "forward", keys: ["ArrowUp", "w", "W"] },
          { name: "backward", keys: ["ArrowDown", "s", "S"] },
          { name: "left", keys: ["ArrowLeft", "a", "A"] },
          { name: "right", keys: ["ArrowRight", "d", "D"] },
          { name: "shift", keys: ["Shift"] },
        ]}
      >
        <Stats />
        <FractalInner {...props} movementEnabled={movementEnabled} />
        <PointerLockControls enabled={movementEnabled} />
      </KeyboardControls>
      {props.children}
    </Canvas>
  )
}
