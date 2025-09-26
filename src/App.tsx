import { Sphere } from '@react-three/drei';
import { BoxFold, SphereFold, AdditionFold, SierpinskiFold, FractalCanvas } from './components/fractal';

function App() {
  return (
    <FractalCanvas
      loops={2}
      lightDir={[1, 1, 1]}
      foldingOutputShape={{ type: 'sphere', radius: 1 }}
      scale={1}
      className='w-screen! h-screen!'
      dpr={1}
      camera={{ position: [0, 5, 5], fov: 45, near: 0.1, far: 1000 }}
      movementSpeed={5}
    >
      {/* <SierpinskiFold /> */}
      {/* <BoxFold size={[2, 2, 2]} /> */}
      {/* <SphereFold minRadius={0} maxRadius={5} bloatFactor={1.63} /> */}
      {/* <AdditionFold scaleFactor={4} /> */}
      <Sphere scale={1} position={[1, 0, 0]}>
        <meshPhongMaterial color="white" />
      </Sphere>
      <directionalLight position={[1, 1, 1]} intensity={1} />
    </FractalCanvas>
  );
}

export default App;
