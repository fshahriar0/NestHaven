import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function FloatingShape({ position, type, speed = 1, offset = 0 }) {
  const meshRef = useRef();
  const [ix, iy, iz] = position;

  useFrame(({ clock, mouse }) => {
    if (!meshRef.current) return;
    const t = clock.getElapsedTime();
    meshRef.current.rotation.x = t * 0.14 * speed;
    meshRef.current.rotation.y = t * 0.22 * speed;
    meshRef.current.position.y = iy + Math.sin(t * 0.45 + offset) * 0.5;
    meshRef.current.position.x = ix + mouse.x * 1.2;
    meshRef.current.position.z = iz + mouse.y * 0.6;
  });

  return (
    <mesh ref={meshRef} position={[ix, iy, iz]}>
      {type === 'box'    && <boxGeometry args={[1.2, 1.2, 1.2]} />}
      {type === 'sphere' && <sphereGeometry args={[0.75, 8, 8]} />}
      {type === 'oct'    && <octahedronGeometry args={[0.9]} />}
      {type === 'icosa'  && <icosahedronGeometry args={[0.8]} />}
      {type === 'dodeca' && <dodecahedronGeometry args={[0.8]} />}
      {type === 'torus'  && <torusGeometry args={[0.7, 0.2, 8, 16]} />}
      <meshBasicMaterial color="#c9a96e" wireframe transparent opacity={0.45} />
    </mesh>
  );
}

function ParticleField() {
  const ref = useRef();
  const COUNT = 200;

  const positions = useMemo(() => {
    const arr = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i++) {
      arr[i * 3]     = (Math.random() - 0.5) * 32;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 20;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 8 - 3;
    }
    return arr;
  }, []);

  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.rotation.y = clock.getElapsedTime() * 0.012;
      ref.current.rotation.x = Math.sin(clock.getElapsedTime() * 0.006) * 0.04;
    }
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#c9a96e" size={0.055} sizeAttenuation transparent opacity={0.4} />
    </points>
  );
}

function HouseModel() {
  const groupRef = useRef();
  const lightRef = useRef();

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y = clock.getElapsedTime() * 0.35;
    if (lightRef.current) {
      lightRef.current.intensity = 1.2 + Math.sin(clock.getElapsedTime() * 1.8) * 0.4;
    }
  });

  return (
    <group ref={groupRef} position={[4.5, 0, -1]}>
      <pointLight ref={lightRef} color="#c9a96e" intensity={1.5} distance={6} />
      <mesh>
        <boxGeometry args={[2.2, 2, 1.8]} />
        <meshBasicMaterial color="#c9a96e" wireframe transparent opacity={0.55} />
      </mesh>
      <mesh position={[0, 1.6, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.8, 1.4, 4]} />
        <meshBasicMaterial color="#c9a96e" wireframe transparent opacity={0.65} />
      </mesh>
      <mesh position={[-0.55, 0.3, 0.92]}>
        <boxGeometry args={[0.45, 0.45, 0.02]} />
        <meshBasicMaterial color="#c9a96e" transparent opacity={0.2} />
      </mesh>
      <mesh position={[0.55, 0.3, 0.92]}>
        <boxGeometry args={[0.45, 0.45, 0.02]} />
        <meshBasicMaterial color="#c9a96e" transparent opacity={0.2} />
      </mesh>
    </group>
  );
}

const SHAPES = [
  { position: [-9,   3, -7],  type: 'box',    speed: 0.7,  offset: 0   },
  { position: [-6,  -4, -5],  type: 'icosa',  speed: 1.2,  offset: 1.3 },
  { position: [-2,   6, -9],  type: 'oct',    speed: 0.5,  offset: 2.5 },
  { position: [ 2,  -5, -6],  type: 'dodeca', speed: 0.9,  offset: 0.7 },
  { position: [ 9,   5, -10], type: 'torus',  speed: 0.6,  offset: 3.2 },
  { position: [-11, -1, -8],  type: 'sphere', speed: 1.4,  offset: 1.9 },
  { position: [ 7,  -7, -5],  type: 'box',    speed: 0.8,  offset: 2.1 },
  { position: [-4,   8, -11], type: 'icosa',  speed: 0.45, offset: 4.6 },
  { position: [ 0,   8, -8],  type: 'torus',  speed: 0.65, offset: 3.8 },
];

function Scene() {
  return (
    <>
      <ParticleField />
      <HouseModel />
      {SHAPES.map((s, i) => (
        <FloatingShape key={i} position={s.position} type={s.type} speed={s.speed} offset={s.offset} />
      ))}
    </>
  );
}

export default function Hero3DBackground() {
  if (window.matchMedia('(max-width: 768px)').matches) return null;

  return (
    <div className="absolute inset-0" style={{ pointerEvents: 'none', zIndex: 0 }}>
      <Canvas
        camera={{ position: [0, 0, 12], fov: 55 }}
        style={{ background: 'transparent' }}
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: false, powerPreference: 'high-performance' }}
      >
        <Scene />
      </Canvas>
    </div>
  );
}
