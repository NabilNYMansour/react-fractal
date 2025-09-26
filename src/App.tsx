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
            backgroundColor={new Color("green")}
            loops={3}
            scale={1000}
            initialAdditionScale={5}
            foldingOutputShape={{ type: 'box', size: [10, 1, 10] }}
            maxDis={100000}
          >
            <BoxFold size={[1, 1.5, 0.5]} />
            <SphereFold minRadius={0} maxRadius={2} bloatFactor={0.02} />
            <AdditionFold scaleFactor={1.2} />
            <SierpinskiFold />
          </Fractal>
          <PointerLockControls />
        </Canvas>
      </KeyboardControls>
    </div>
  )
}

export default App;
