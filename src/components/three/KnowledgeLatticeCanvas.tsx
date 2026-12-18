import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, MeshDistortMaterial, OrbitControls, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { useTheme } from '@/app/providers/ThemeContext';
import { useReducedMotion } from '@/hooks/useReducedMotion';

function LayeredSlabs({
  reduced,
  activeLayer,
  isLight,
}: {
  reduced: boolean;
  activeLayer: number;
  isLight: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const slabRefs = useRef<Array<THREE.Group | null>>([]);

  useFrame((state, delta) => {
    if (reduced || !groupRef.current) return;
    groupRef.current.rotation.y += delta * 0.18;
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      0.24 + state.pointer.y * 0.15,
      0.06
    );

    slabRefs.current.forEach((grp, idx) => {
      if (!grp) return;
      const isSelected = idx === activeLayer;
      const baseY = (idx - 1) * 0.82;
      const targetY = baseY + (isSelected ? 0.16 : 0);
      const targetScale = isSelected ? 1.12 : 1.0;
      grp.position.y = THREE.MathUtils.lerp(grp.position.y, targetY, 0.09);
      grp.scale.x = THREE.MathUtils.lerp(grp.scale.x, targetScale, 0.09);
      grp.scale.z = THREE.MathUtils.lerp(grp.scale.z, targetScale, 0.09);
    });
  });

  const lightSlabs = [
    { y: -0.82, size: [2.3, 0.24, 1.45] as [number, number, number], color: '#C9E5B6' },
    { y: 0, size: [1.95, 0.24, 1.25] as [number, number, number], color: '#F5DDAA' },
    { y: 0.82, size: [1.65, 0.24, 1.05] as [number, number, number], color: '#DDF477' },
  ];

  const darkSlabs = [
    { y: -0.82, size: [2.3, 0.16, 1.45] as [number, number, number], color: '#292D28', edge: '#52685A' },
    { y: 0, size: [1.95, 0.16, 1.25] as [number, number, number], color: '#202421', edge: '#C77B55' },
    { y: 0.82, size: [1.6, 0.16, 1.05] as [number, number, number], color: '#292D28', edge: '#D5F36A' },
  ];

  return (
    <group ref={groupRef} rotation={[0.24, -0.45, 0]}>
      {isLight
        ? lightSlabs.map((slab, idx) => {
            const selected = idx === activeLayer;
            return (
              <group
                key={idx}
                ref={(el) => {
                  slabRefs.current[idx] = el;
                }}
                position={[0, slab.y, 0]}
              >
                <RoundedBox args={slab.size} radius={0.09} smoothness={4}>
                  <meshStandardMaterial
                    color={selected ? '#DDF477' : slab.color}
                    roughness={0.28}
                    metalness={0.06}
                  />
                </RoundedBox>
              </group>
            );
          })
        : darkSlabs.map((slab, idx) => {
            const selected = idx === activeLayer;
            return (
              <group
                key={idx}
                ref={(el) => {
                  slabRefs.current[idx] = el;
                }}
                position={[0, slab.y, 0]}
              >
                <mesh>
                  <boxGeometry args={slab.size} />
                  <meshStandardMaterial
                    color={selected ? '#323830' : slab.color}
                    metalness={0.55}
                    roughness={0.34}
                  />
                </mesh>
                <mesh scale={1.02}>
                  <boxGeometry args={slab.size} />
                  <meshBasicMaterial
                    color={selected ? '#D5F36A' : slab.edge}
                    wireframe
                    transparent
                    opacity={selected ? 0.85 : 0.45}
                  />
                </mesh>
              </group>
            );
          })}

      {isLight && (
        <Float speed={reduced ? 0 : 1.8} floatIntensity={reduced ? 0 : 0.4}>
          <mesh position={[1.45, 0.4, 0.7]}>
            <sphereGeometry args={[0.24, 32, 32]} />
            <MeshDistortMaterial color="#F5C8AE" speed={reduced ? 0 : 2} distort={0.25} roughness={0.25} />
          </mesh>
        </Float>
      )}
    </group>
  );
}

export function KnowledgeLatticeCanvas({ activeLayer = 2 }: { activeLayer?: number }) {
  const reduced = useReducedMotion();
  const { theme } = useTheme();
  const isLight = theme === 'light';

  return (
    <div className="h-full w-full cursor-grab active:cursor-grabbing" aria-label="Interactive dimensional layered knowledge stack">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.65, 4.7], fov: 40 }}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={isLight ? 1.15 : 0.75} color={isLight ? '#FFFDF5' : '#EAE7DE'} />
        <directionalLight position={[4, 5, 4]} intensity={isLight ? 1.3 : 1.7} color={isLight ? '#F8F5E9' : '#D5F36A'} />
        <pointLight position={[-4, -2, 3]} intensity={isLight ? 1.0 : 1.4} color={isLight ? '#F5C8AE' : '#C77B55'} />
        <LayeredSlabs reduced={reduced} activeLayer={activeLayer} isLight={isLight} />
        <OrbitControls enableZoom={false} enablePan={false} dampingFactor={0.07} />
      </Canvas>
    </div>
  );
}

export default KnowledgeLatticeCanvas;
