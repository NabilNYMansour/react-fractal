import { Box } from '@react-three/drei';
import { BoxFold, SphereFold, AdditionFold, SierpinskiFold, FractalCanvas } from './components/fractal';

function App() {
  return (
    <FractalCanvas
      loops={2}
      foldingOutputShape={{ type: 'box', size: [10, 1, 5], overStepHeuristic: 0.8 }}
      className='w-screen! h-screen!'
      marchingUniforms={{ maxDis: 100000 }}
      scale={100}
      dpr={1}
      camera={{ position: [0, 5, 5] }}
    >
      <SierpinskiFold />
      <BoxFold size={[2, 2, 2]} />
      <SphereFold minRadius={0} maxRadius={5} bloatFactor={1.63} />
      <AdditionFold scaleFactor={4} />
      <Box />
    </FractalCanvas>
  )
}

export default App;
