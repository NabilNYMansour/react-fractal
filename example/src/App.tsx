import { Stats, useGLTF } from '@react-three/drei';
import { BoxFold, SphereFold, AdditionFold, SierpinskiFold, Fractal, MovementControls } from './components/fractal';
import { Canvas } from '@react-three/fiber';

const LIGHT_DIR = [1, 1, 1] as [number, number, number];

const Bunny = () => {
  const { scene } = useGLTF("/bunny.glb");
  return <primitive object={scene} scale={100} />;
};

function App() {
  return (
    <Canvas
      camera={{ position: [0, 200, 200], fov: 90, near: 0.1, far: 1000 }}
      dpr={0.55}
      className='w-screen! h-screen!'
    >
      <color attach="background" args={["skyblue"]} />

      <MovementControls />
      <Stats />

      <Fractal
        loops={5}
        lightDir={LIGHT_DIR}
        foldingOutputShape={{ type: 'box', size: [10, 1, 10], overStepHeuristic: .65 }}
        initialAdditionScale={5}
      >
        <SierpinskiFold />
        <BoxFold size={[2, 2, 2]} />
        <SphereFold minRadius={0} maxRadius={5} bloatFactor={1.3} />
        <AdditionFold scaleFactor={1} />
      </Fractal>

      <Bunny />

      <directionalLight position={LIGHT_DIR} intensity={1} />
      <ambientLight intensity={0.2} />
    </Canvas>
  );
}

export default App;
