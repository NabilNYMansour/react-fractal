import { Canvas } from '@react-three/fiber';
import { KeyboardControls, PointerLockControls, Stats } from '@react-three/drei';
import Fractal, { BoxFold, SphereFold, AdditionFold, SierpinskiFold } from './components/fractal';
import { Color } from 'three';

function App() {
  return (
    <div className='w-screen h-screen'>
      <Stats />
      <KeyboardControls
        map={[
          { name: "forward", keys: ["ArrowUp", "w", "W"] },
          { name: "backward", keys: ["ArrowDown", "s", "S"] },
          { name: "left", keys: ["ArrowLeft", "a", "A"] },
          { name: "right", keys: ["ArrowRight", "d", "D"] },
          { name: "shift", keys: ["Shift"] },
        ]}
      >
        <Canvas camera={{ position: [0, 0, 5], fov: 75 }} dpr={0.25}>
          <Fractal
            lightDir={[1, 1, 1]}
            loops={3}
            scale={10}
            initialAdditionScale={100.}
            foldingOutputShape={{ type: 'box', size: [10, 10, 1], overStepHeuristic: 0.5 }}
            marchingUniforms={{ maxDis: 100000000, maxSteps: 80 }}
            coloring={{
              color1: new Color("yellow"),
              color2: new Color("red"),
              heuristic: 100.0
            }}
          >
            <SphereFold minRadius={1} maxRadius={4} bloatFactor={0.01} />
            <SierpinskiFold />
            <SphereFold minRadius={1} maxRadius={4} bloatFactor={1} />
            <BoxFold size={[1.5, 1.5, 1.5]} />
          </Fractal>
          <PointerLockControls />
        </Canvas>
      </KeyboardControls>
    </div>
  )
}

export default App;
