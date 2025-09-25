import { Canvas } from '@react-three/fiber';
import { KeyboardControls, PointerLockControls } from '@react-three/drei';
import MarchingPlane from './components/marching-plane';

function App() {
  return (
    <div className='w-screen h-screen'>
      <KeyboardControls
        map={[
          { name: "forward", keys: ["ArrowUp", "w", "W"] },
          { name: "backward", keys: ["ArrowDown", "s", "S"] },
          { name: "left", keys: ["ArrowLeft", "a", "A"] },
          { name: "right", keys: ["ArrowRight", "d", "D"] },
          { name: "shift", keys: ["Shift"] },
        ]}>
        <Canvas camera={{ position: [0, 0, 5], fov: 75 }} dpr={0.45}>
          <MarchingPlane />
          <PointerLockControls />
        </Canvas>
      </KeyboardControls>
    </div>
  )
}

export default App;
