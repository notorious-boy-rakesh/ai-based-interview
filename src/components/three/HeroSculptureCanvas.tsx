import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, MeshDistortMaterial, OrbitControls, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { useTheme } from '@/app/providers/ThemeContext';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export type HeroSculptureMode = 'architecture' | 'algorithms' | 'diagnostics';

function OrganicLightMonument({
  reduced,
  mode,
}: {
  reduced: boolean;
  mode: HeroSculptureMode;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const blobRef = useRef<THREE.Mesh>(null);
  const torusRef = useRef<THREE.Mesh>(null);
  const peachRef = useRef<THREE.Mesh>(null);
  const yellowRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (reduced) return;

    if (rootRef.current) {
      rootRef.current.rotation.x = THREE.MathUtils.lerp(
        rootRef.current.rotation.x,
        state.pointer.y * 0.28,
        0.06
      );
      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        rootRef.current.rotation.y,
        state.pointer.x * 0.36,
        0.06
      );
    }

    const speed = mode === 'algorithms' ? 1.45 : mode === 'diagnostics' ? 0.8 : 1.0;
    if (blobRef.current) {
      blobRef.current.rotation.y += delta * 0.24 * speed;
    }
    if (torusRef.current) {
      torusRef.current.rotation.z += delta * 0.32 * speed;
      torusRef.current.rotation.x = THREE.MathUtils.lerp(
        torusRef.current.rotation.x,
        mode === 'diagnostics' ? 1.1 : 0.75,
        0.05
      );
    }

    const t = state.clock.getElapsedTime();
    if (peachRef.current) {
      peachRef.current.position.set(
        Math.cos(t * 0.9) * 2.05,
        Math.sin(t * 1.2) * 0.75,
        Math.sin(t * 0.9) * 2.05
      );
    }
    if (yellowRef.current) {
      yellowRef.current.position.set(
        Math.cos(t * 0.7 + Math.PI) * 1.8,
        Math.cos(t * 1.1) * 0.95,
        Math.sin(t * 0.7 + Math.PI) * 1.8
      );
    }
  });

  const mainBlobColor =
    mode === 'algorithms' ? '#C9E5B6' : mode === 'diagnostics' ? '#F5C8AE' : '#DDF477';

  return (
    <group ref={rootRef}>
      <Float speed={reduced ? 0 : 1.8} rotationIntensity={reduced ? 0 : 0.3} floatIntensity={reduced ? 0 : 0.45}>
        <group>
          {/* Central Organic Morphing Acid Lime Blob */}
          <mesh ref={blobRef}>
            <sphereGeometry args={[1.22, 64, 64]} />
            <MeshDistortMaterial
              color={mainBlobColor}
              speed={reduced ? 0 : mode === 'algorithms' ? 2.6 : 1.8}
              distort={mode === 'diagnostics' ? 0.34 : 0.42}
              roughness={0.22}
              metalness={0.08}
            />
          </mesh>

          {/* Soft Green Organic Orbiting Ring */}
          <mesh ref={torusRef} rotation={[0.75, 0.4, 0]}>
            <torusGeometry args={[1.88, 0.14, 24, 96]} />
            <meshStandardMaterial color="#C9E5B6" roughness={0.28} metalness={0.05} />
          </mesh>

          {/* Peach Floating Capsule Blob */}
          <mesh ref={peachRef} position={[2.05, 0.4, 0]}>
            <sphereGeometry args={[0.32, 32, 32]} />
            <MeshDistortMaterial color="#F5C8AE" speed={reduced ? 0 : 2.2} distort={0.28} roughness={0.25} />
          </mesh>

          {/* Warm Yellow Floating Droplet */}
          <mesh ref={yellowRef} position={[-1.8, -0.4, 0]}>
            <sphereGeometry args={[0.26, 32, 32]} />
            <MeshDistortMaterial color="#F5DDAA" speed={reduced ? 0 : 2.0} distort={0.25} roughness={0.24} />
          </mesh>
        </group>
      </Float>

      {!reduced && <Sparkles count={22} scale={5} size={2.2} speed={0.3} opacity={0.55} color="#84A81C" />}
    </group>
  );
}

function DarkCarbonMonument({
  reduced,
  mode,
}: {
  reduced: boolean;
  mode: HeroSculptureMode;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const copperRingRef = useRef<THREE.Mesh>(null);
  const acidRingRef = useRef<THREE.Mesh>(null);
  const satelliteARef = useRef<THREE.Mesh>(null);
  const satelliteBRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (reduced) return;

    if (rootRef.current) {
      rootRef.current.rotation.x = THREE.MathUtils.lerp(
        rootRef.current.rotation.x,
        state.pointer.y * 0.25,
        0.06
      );
      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        rootRef.current.rotation.y,
        state.pointer.x * 0.35,
        0.06
      );
    }

    const speedFactor = mode === 'algorithms' ? 1.55 : mode === 'diagnostics' ? 0.75 : 1.0;

    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 0.32 * speedFactor;
      coreRef.current.rotation.x += delta * 0.1 * speedFactor;
    }
    if (copperRingRef.current) {
      copperRingRef.current.rotation.z += delta * 0.26 * speedFactor;
      const targetTilt = mode === 'diagnostics' ? 1.15 : mode === 'algorithms' ? 0.65 : Math.PI / 3;
      copperRingRef.current.rotation.x = THREE.MathUtils.lerp(copperRingRef.current.rotation.x, targetTilt, 0.05);
    }
    if (acidRingRef.current) {
      acidRingRef.current.rotation.y -= delta * 0.42 * speedFactor;
    }

    const t = state.clock.getElapsedTime();
    if (satelliteARef.current) {
      satelliteARef.current.position.set(
        Math.cos(t * 0.85) * 2.15,
        Math.sin(t * 1.1) * 0.65,
        Math.sin(t * 0.85) * 2.15
      );
      satelliteARef.current.rotation.y += delta * 0.9;
    }
    if (satelliteBRef.current) {
      satelliteBRef.current.position.set(
        Math.cos(t * 0.65 + Math.PI) * 1.85,
        Math.cos(t * 0.9) * 0.85,
        Math.sin(t * 0.65 + Math.PI) * 1.85
      );
      satelliteBRef.current.rotation.x += delta * 0.8;
    }
  });

  const wireColor = mode === 'algorithms' ? '#C77B55' : '#D5F36A';

  return (
    <group ref={rootRef}>
      <Float speed={reduced ? 0 : 1.5} rotationIntensity={reduced ? 0 : 0.22} floatIntensity={reduced ? 0 : 0.35}>
        <group>
          <mesh ref={coreRef} castShadow>
            {mode === 'algorithms' ? (
              <octahedronGeometry args={[1.22, 0]} />
            ) : mode === 'diagnostics' ? (
              <dodecahedronGeometry args={[1.15, 0]} />
            ) : (
              <icosahedronGeometry args={[1.18, 0]} />
            )}
            <meshStandardMaterial color="#292D28" metalness={0.62} roughness={0.28} flatShading />
          </mesh>

          <mesh scale={1.24}>
            <icosahedronGeometry args={[1.15, 0]} />
            <meshBasicMaterial color={wireColor} wireframe transparent opacity={0.42} />
          </mesh>

          <mesh ref={copperRingRef} rotation={[Math.PI / 3, 0.4, 0]}>
            <torusGeometry args={[1.88, 0.058, 18, 84]} />
            <meshStandardMaterial color="#C77B55" metalness={0.85} roughness={0.22} />
          </mesh>

          <mesh ref={acidRingRef} rotation={[-Math.PI / 4, -0.5, 0.2]}>
            <torusGeometry args={[2.26, 0.024, 14, 96]} />
            <meshStandardMaterial color="#D5F36A" emissive="#D5F36A" emissiveIntensity={0.7} roughness={0.18} />
          </mesh>

          <mesh ref={satelliteARef} position={[2.15, 0.2, 0]}>
            <boxGeometry args={[0.18, 0.18, 0.18]} />
            <meshStandardMaterial color="#D5F36A" emissive="#D5F36A" emissiveIntensity={0.5} />
          </mesh>

          <mesh ref={satelliteBRef} position={[-1.85, -0.3, 0]}>
            <octahedronGeometry args={[0.15, 0]} />
            <meshStandardMaterial color="#C77B55" metalness={0.85} roughness={0.25} />
          </mesh>
        </group>
      </Float>
      {!reduced && <Sparkles count={24} scale={5.2} size={1.6} speed={0.25} opacity={0.45} color="#D5F36A" />}
    </group>
  );
}

export function HeroSculptureCanvas({ mode = 'architecture' }: { mode?: HeroSculptureMode }) {
  const reduced = useReducedMotion();
  const { theme } = useTheme();
  const isLight = theme === 'light';

  return (
    <div className="h-full w-full cursor-grab active:cursor-grabbing" aria-label="Interactive 3D preparation sculpture">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.35, 5.6], fov: 42 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <ambientLight intensity={isLight ? 1.15 : 0.7} color={isLight ? '#FFFDF5' : '#EAE7DE'} />
        <directionalLight position={[5, 6, 5]} intensity={isLight ? 1.4 : 1.9} color={isLight ? '#F8F5E9' : '#D5F36A'} />
        <pointLight position={[-5, -3, 4]} intensity={isLight ? 1.1 : 1.6} color={isLight ? '#F5C8AE' : '#C77B55'} />
        {isLight ? (
          <OrganicLightMonument reduced={reduced} mode={mode} />
        ) : (
          <DarkCarbonMonument reduced={reduced} mode={mode} />
        )}
        <OrbitControls enableZoom={false} enablePan={false} autoRotate={false} dampingFactor={0.07} />
      </Canvas>
    </div>
  );
}

export default HeroSculptureCanvas;
