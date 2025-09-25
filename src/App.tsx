import { Canvas } from '@react-three/fiber';
import { PointerLockControls } from '@react-three/drei';
import MarchingPlane from './components/marching-plane';

function App() {
  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <Canvas camera={{ position: [0, 0, 5], fov: 75 }} dpr={0.25}>
        <MarchingPlane />
        <PointerLockControls />
      </Canvas>
    </div>
  )
}

export default App;
