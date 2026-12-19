import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Html, OrbitControls, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { useTheme } from '@/app/providers/ThemeContext';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export type HeroSculptureMode = 'architecture' | 'algorithms' | 'diagnostics';

interface OrbitConcept {
  id: string;
  label: string;
  shortTag: string;
  angleOffset: number;
  shape: 'octahedron' | 'box' | 'icosahedron';
}

interface OrbitTrackConfig {
  id: string;
  radius: number;
  tubeRadius: number;
  tilt: [number, number, number];
  speed: number;
  tone: 'primary' | 'secondary' | 'tertiary';
  concepts: [OrbitConcept, OrbitConcept];
}

const ORBIT_TRACKS: OrbitTrackConfig[] = [
  {
    id: 'orbit-primary',
    radius: 1.86,
    tubeRadius: 0.024,
    tilt: [0.42, 0.22, 0.24],
    speed: 0.42,
    tone: 'primary',
    concepts: [
      { id: 'dsa', label: 'DSA & Coding', shortTag: 'IDE', angleOffset: 0.35, shape: 'octahedron' },
      { id: 'sql', label: 'SQL Queries', shortTag: 'DB', angleOffset: 0.35 + Math.PI, shape: 'box' },
    ],
  },
  {
    id: 'orbit-secondary',
    radius: 2.04,
    tubeRadius: 0.023,
    tilt: [-0.46, -0.28, -0.34],
    speed: -0.34,
    tone: 'secondary',
    concepts: [
      { id: 'aptitude', label: 'Aptitude', shortTag: 'TIMED', angleOffset: 1.1, shape: 'icosahedron' },
      { id: 'cs-core', label: 'CS Core', shortTag: '12 DOMAINS', angleOffset: 1.1 + Math.PI, shape: 'octahedron' },
    ],
  },
  {
    id: 'orbit-tertiary',
    radius: 1.66,
    tubeRadius: 0.02,
    tilt: [1.04, 0.14, -0.2],
    speed: 0.28,
    tone: 'tertiary',
    concepts: [
      { id: 'interview', label: 'AI Interview', shortTag: 'MOCK', angleOffset: 2.05, shape: 'icosahedron' },
      { id: 'resume', label: 'Resume ATS', shortTag: 'AUDIT', angleOffset: 2.05 + Math.PI, shape: 'box' },
    ],
  },
];

// Asymmetric anatomical brain lobes per hemisphere (x is mirrored by +/-1)
const HEMISPHERE_LOBES: Array<{
  pos: [number, number, number];
  scale: [number, number, number];
  rot?: [number, number, number];
}> = [
  // Frontal lobe (forward)
  { pos: [0.27, 0.08, 0.38], scale: [0.3, 0.34, 0.39], rot: [0.18, -0.15, 0] },
  // Superior frontal / motor ridge
  { pos: [0.24, 0.32, 0.14], scale: [0.28, 0.26, 0.34], rot: [0.05, 0, -0.14] },
  // Parietal dome (upper mid-back)
  { pos: [0.3, 0.3, -0.2], scale: [0.32, 0.3, 0.38], rot: [-0.15, 0.1, -0.12] },
  // Temporal bulge (outer lower mid)
  { pos: [0.41, -0.08, 0.04], scale: [0.25, 0.21, 0.39], rot: [0.12, 0.12, 0.18] },
  // Occipital pole (posterior)
  { pos: [0.24, 0.04, -0.49], scale: [0.27, 0.28, 0.3], rot: [-0.22, 0.18, 0] },
  // Prefrontal cap
  { pos: [0.18, -0.07, 0.58], scale: [0.2, 0.21, 0.21], rot: [0.25, -0.1, 0] },
];

const SYNAPSE_NODES: Array<[number, number, number]> = [
  [-0.5, 0.26, 0.34],
  [0.5, 0.26, 0.34],
  [-0.58, 0.34, -0.1],
  [0.58, 0.34, -0.1],
  [-0.64, -0.05, 0.08],
  [0.64, -0.05, 0.08],
  [-0.44, 0.1, -0.62],
  [0.44, 0.1, -0.62],
  [-0.32, 0.5, 0.04],
  [0.32, 0.5, 0.04],
];

function createCorticalAssets() {
  // Four winding cortical fold ribbons per hemisphere sitting cleanly on the outer surface
  const basePaths: Array<Array<[number, number, number]>> = [
    // Dorsal frontal-parietal gyri ridge
    [
      [0.14, 0.32, 0.6],
      [0.32, 0.48, 0.34],
      [0.42, 0.55, 0.02],
      [0.4, 0.48, -0.34],
      [0.2, 0.28, -0.58],
    ],
    // Upper lateral winding sulcus
    [
      [0.22, 0.14, 0.68],
      [0.48, 0.3, 0.44],
      [0.6, 0.32, 0.08],
      [0.58, 0.26, -0.32],
      [0.36, 0.12, -0.64],
    ],
    // Mid lateral / Sylvian convolution wave
    [
      [0.26, -0.04, 0.68],
      [0.54, 0.08, 0.38],
      [0.65, 0.02, 0.04],
      [0.58, 0.08, -0.34],
      [0.34, -0.04, -0.62],
    ],
    // Temporal lower gyrus loop
    [
      [0.24, -0.2, 0.46],
      [0.52, -0.18, 0.18],
      [0.62, -0.14, -0.1],
      [0.48, -0.2, -0.38],
    ],
  ];

  const gyriGeometries: THREE.TubeGeometry[] = [];
  for (const side of [-1, 1]) {
    for (const pts of basePaths) {
      const curve = new THREE.CatmullRomCurve3(
        pts.map(([x, y, z]) => new THREE.Vector3(x * side, y, z))
      );
      gyriGeometries.push(new THREE.TubeGeometry(curve, 40, 0.042, 12, false));
    }
  }

  // Neural bridge connections linking left & right hemisphere nodes + inner core
  const linePositions: number[] = [];
  for (let i = 0; i < SYNAPSE_NODES.length; i += 2) {
    const [lx, ly, lz] = SYNAPSE_NODES[i];
    const [rx, ry, rz] = SYNAPSE_NODES[i + 1];
    // Bridge through corpus callosum
    linePositions.push(lx, ly, lz, 0, ly * 0.55, lz * 0.6);
    linePositions.push(0, ly * 0.55, lz * 0.6, rx, ry, rz);
  }
  for (let i = 0; i < SYNAPSE_NODES.length - 2; i += 2) {
    const a = SYNAPSE_NODES[i];
    const b = SYNAPSE_NODES[i + 2];
    linePositions.push(a[0], a[1], a[2], b[0], b[1], b[2]);
    const c = SYNAPSE_NODES[i + 1];
    const d = SYNAPSE_NODES[i + 3];
    linePositions.push(c[0], c[1], c[2], d[0], d[1], d[2]);
  }

  const neuralLineGeometry = new THREE.BufferGeometry();
  neuralLineGeometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(linePositions, 3)
  );

  return { gyriGeometries, neuralLineGeometry };
}

function NeuralBrainCore({
  isLight,
  mode,
  reduced,
}: {
  isLight: boolean;
  mode: HeroSculptureMode;
  reduced: boolean;
}) {
  const brainRef = useRef<THREE.Group>(null);
  const pulseNodesRef = useRef<THREE.Group>(null);
  const assets = useMemo(() => createCorticalAssets(), []);

  useEffect(() => {
    return () => {
      assets.gyriGeometries.forEach((g) => g.dispose());
      assets.neuralLineGeometry.dispose();
    };
  }, [assets]);

  useFrame((state, delta) => {
    if (reduced) return;
    const speed = mode === 'algorithms' ? 1.45 : mode === 'diagnostics' ? 0.8 : 1.0;

    if (brainRef.current) {
      brainRef.current.rotation.y += delta * 0.28 * speed;
    }

    if (pulseNodesRef.current) {
      const t = state.clock.getElapsedTime();
      pulseNodesRef.current.children.forEach((child, idx) => {
        const s = 1 + Math.sin(t * 2.6 + idx * 0.7) * 0.22;
        child.scale.setScalar(s);
      });
    }
  });

  // Realistic anatomical brain palette (pinkish-peach cortex, rosy-mauve folds, pale brainstem),
  // while keeping orbital axes & concept rings high-contrast per theme
  const palette = isLight
    ? {
        cortex: '#E2988F',
        cortexEmissive: '#8A403A',
        gyri: '#B35B54',
        cerebellum: '#C26B63',
        stem: '#EDC1B6',
        synapse: '#F7D8D0',
        wire: '#9C4B45',
        axis: '#2B3F0E',
        axisAccent: '#C46C45',
      }
    : {
        cortex: '#DF948B',
        cortexEmissive: '#6E322D',
        gyri: '#F2BEB5',
        cerebellum: '#BE6860',
        stem: '#EBBDB2',
        synapse: '#FCE1DA',
        wire: '#E59B92',
        axis: '#C77B55',
        axisAccent: '#D5F36A',
      };

  return (
    <group>
      {/* Visible Central Spin Axis through the Brain */}
      <group rotation={[0.08, 0, -0.06]}>
        <mesh position={[0, 0.05, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 3.05, 16]} />
          <meshStandardMaterial
            color={palette.axis}
            emissive={palette.axis}
            emissiveIntensity={isLight ? 0.12 : 0.45}
            metalness={isLight ? 0.25 : 0.75}
            roughness={0.3}
          />
        </mesh>
        {/* Top & Bottom Axis Pivot Rings */}
        <mesh position={[0, 1.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.11, 0.016, 12, 32]} />
          <meshStandardMaterial
            color={palette.axisAccent}
            emissive={palette.axisAccent}
            emissiveIntensity={isLight ? 0.15 : 0.65}
          />
        </mesh>
        <mesh position={[0, -1.46, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.11, 0.016, 12, 32]} />
          <meshStandardMaterial
            color={palette.axisAccent}
            emissive={palette.axisAccent}
            emissiveIntensity={isLight ? 0.15 : 0.65}
          />
        </mesh>
      </group>

      {/* Spinning 3D Brain Core */}
      <group ref={brainRef} scale={0.94} rotation={[0.08, -0.45, 0]}>
        {/* Left & Right Cerebral Hemispheres */}
        {[-1, 1].map((side) => (
          <group key={side}>
            {HEMISPHERE_LOBES.map((lobe, idx) => (
              <mesh
                key={idx}
                position={[lobe.pos[0] * side, lobe.pos[1], lobe.pos[2]]}
                scale={lobe.scale}
                rotation={lobe.rot ?? [0, 0, 0]}
                castShadow
                receiveShadow
              >
                <sphereGeometry args={[1, 28, 28]} />
                <meshStandardMaterial
                  color={palette.cortex}
                  emissive={palette.cortexEmissive}
                  emissiveIntensity={isLight ? 0.08 : 0.16}
                  roughness={0.58}
                  metalness={0.04}
                />
              </mesh>
            ))}

            {/* Cerebellum Twin Lobes (lower posterior) */}
            <mesh position={[0.24 * side, -0.38, -0.48]} scale={[0.23, 0.18, 0.24]}>
              <sphereGeometry args={[1, 22, 22]} />
              <meshStandardMaterial
                color={palette.cerebellum}
                roughness={0.54}
                metalness={0.05}
              />
            </mesh>
          </group>
        ))}

        {/* Corpus Callosum Inner Neural Bridge */}
        <mesh position={[0, 0.04, 0.02]} scale={[0.22, 0.18, 0.45]}>
          <sphereGeometry args={[1, 20, 20]} />
          <meshStandardMaterial
            color={palette.synapse}
            emissive={palette.synapse}
            emissiveIntensity={isLight ? 0.06 : 0.14}
            roughness={0.5}
          />
        </mesh>

        {/* Brainstem */}
        <mesh position={[0, -0.58, -0.22]} rotation={[0.32, 0, 0]}>
          <cylinderGeometry args={[0.14, 0.095, 0.46, 18]} />
          <meshStandardMaterial
            color={palette.stem}
            roughness={0.55}
            metalness={0.04}
          />
        </mesh>

        {/* Cortical Gyri Convolutions (Tube Ribbons) */}
        {assets.gyriGeometries.map((geo, idx) => (
          <mesh key={idx} geometry={geo}>
            <meshStandardMaterial
              color={palette.gyri}
              emissive={palette.gyri}
              emissiveIntensity={isLight ? 0.06 : 0.14}
              roughness={0.48}
              metalness={0.05}
            />
          </mesh>
        ))}

        {/* Neural Synaptic Filament Lattice */}
        <lineSegments geometry={assets.neuralLineGeometry}>
          <lineBasicMaterial
            color={palette.wire}
            transparent
            opacity={isLight ? 0.34 : 0.42}
          />
        </lineSegments>

        {/* Subtle Synaptic Junction Nodes */}
        <group ref={pulseNodesRef}>
          {SYNAPSE_NODES.map(([x, y, z], idx) => (
            <mesh key={idx} position={[x, y, z]}>
              <sphereGeometry args={[0.036, 14, 14]} />
              <meshStandardMaterial
                color={palette.synapse}
                emissive={palette.synapse}
                emissiveIntensity={isLight ? 0.18 : 0.36}
                roughness={0.32}
              />
            </mesh>
          ))}
        </group>

        {/* Subtle Neural Cortex Wireframe (accentuated slightly in algorithms mode) */}
        <mesh scale={[0.88, 0.72, 1.04]} position={[0, 0.08, -0.02]}>
          <icosahedronGeometry args={[1, 1]} />
          <meshBasicMaterial
            color={palette.wire}
            wireframe
            transparent
            opacity={mode === 'algorithms' ? 0.16 : 0.06}
          />
        </mesh>
      </group>
    </group>
  );
}

function OrbitingConceptSatellite({
  concept,
  radius,
  speed,
  ringColor,
  isLight,
  reduced,
}: {
  concept: OrbitConcept;
  radius: number;
  speed: number;
  ringColor: string;
  isLight: boolean;
  reduced: boolean;
}) {
  const nodeRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const badgeRef = useRef<HTMLDivElement>(null);
  const worldPos = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const t = reduced ? 0 : state.clock.getElapsedTime();
    const angle = concept.angleOffset + t * speed;
    if (nodeRef.current) {
      nodeRef.current.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
      if (badgeRef.current) {
        nodeRef.current.getWorldPosition(worldPos);
        // Subtle depth cue so front concepts appear slightly larger than back concepts
        const depthFactor = THREE.MathUtils.clamp((worldPos.z + radius) / (radius * 2), 0.76, 1);
        badgeRef.current.style.opacity = String(depthFactor.toFixed(2));
        badgeRef.current.style.transform = `scale(${(0.88 + depthFactor * 0.12).toFixed(3)})`;
      }
    }
    if (!reduced && meshRef.current) {
      meshRef.current.rotation.y += delta * 0.9;
      meshRef.current.rotation.x += delta * 0.5;
    }
  });

  const initialX = Math.cos(concept.angleOffset) * radius;
  const initialY = Math.sin(concept.angleOffset) * radius;

  return (
    <group ref={nodeRef} position={[initialX, initialY, 0]}>
      {/* 3D Orbital Totem */}
      <mesh ref={meshRef}>
        {concept.shape === 'octahedron' ? (
          <octahedronGeometry args={[0.11, 0]} />
        ) : concept.shape === 'icosahedron' ? (
          <icosahedronGeometry args={[0.1, 0]} />
        ) : (
          <boxGeometry args={[0.14, 0.14, 0.14]} />
        )}
        <meshStandardMaterial
          color={ringColor}
          emissive={ringColor}
          emissiveIntensity={isLight ? 0.18 : 0.65}
          roughness={0.22}
          metalness={isLight ? 0.2 : 0.6}
        />
      </mesh>

      {/* Halo Ring Around Satellite */}
      <mesh rotation={[Math.PI / 2.6, 0.3, 0]}>
        <torusGeometry args={[0.16, 0.012, 10, 28]} />
        <meshStandardMaterial
          color={isLight ? '#1B2117' : '#EAE7DE'}
          roughness={0.3}
          metalness={0.5}
        />
      </mesh>

      {/* High-Contrast Concept Pill Anchored to the Orbiting Node */}
      <Html
        position={[0, 0.25, 0]}
        center
        zIndexRange={[1, 5]}
        style={{ pointerEvents: 'none', userSelect: 'none' }}
      >
        <div
          ref={badgeRef}
          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider shadow-sm transition-colors ${
            isLight
              ? 'border-[#385012]/45 bg-[#FFFDF5]/95 text-[#1B2117]'
              : 'border-[#D5F36A]/55 bg-[#151714]/92 text-[#EAE7DE]'
          }`}
        >
          <span
            className="h-1.5 w-1.5 rounded-full shrink-0"
            style={{ backgroundColor: ringColor }}
          />
          <span>{concept.label}</span>
          <span
            className={`text-[9px] uppercase ${
              isLight ? 'text-[#4E5846]' : 'text-[#A7ADA3]'
            }`}
          >
            {concept.shortTag}
          </span>
        </div>
      </Html>
    </group>
  );
}

function ConceptOrbitPlane({
  track,
  mode,
  isLight,
  reduced,
}: {
  track: OrbitTrackConfig;
  mode: HeroSculptureMode;
  isLight: boolean;
  reduced: boolean;
}) {
  const planeRef = useRef<THREE.Group>(null);

  const ringColor = isLight
    ? track.tone === 'primary'
      ? '#385012'
      : track.tone === 'secondary'
      ? '#C46C45'
      : '#4E5846'
    : track.tone === 'primary'
    ? '#D5F36A'
    : track.tone === 'secondary'
    ? '#C77B55'
    : '#EAE7DE';

  const speedMultiplier =
    mode === 'algorithms' ? 1.45 : mode === 'diagnostics' ? 0.72 : 1.0;

  useFrame((_, delta) => {
    if (reduced || !planeRef.current) return;
    planeRef.current.rotation.y += delta * 0.05 * speedMultiplier * (track.speed > 0 ? 1 : -1);
  });

  return (
    <group ref={planeRef} rotation={track.tilt}>
      {/* Visible Orbital Axis Track Ring */}
      <mesh>
        <torusGeometry args={[track.radius, track.tubeRadius, 18, 112]} />
        <meshStandardMaterial
          color={ringColor}
          emissive={ringColor}
          emissiveIntensity={isLight ? 0.14 : track.tone === 'primary' ? 0.55 : 0.3}
          roughness={isLight ? 0.32 : 0.24}
          metalness={isLight ? 0.2 : 0.7}
          transparent
          opacity={isLight ? 0.92 : 0.95}
        />
      </mesh>

      {/* Subtle Secondary Guide Filament Ring */}
      <mesh>
        <torusGeometry args={[track.radius + 0.075, 0.006, 8, 96]} />
        <meshBasicMaterial
          color={ringColor}
          transparent
          opacity={isLight ? 0.34 : 0.28}
        />
      </mesh>

      {/* Revolving Concepts */}
      {track.concepts.map((concept) => (
        <OrbitingConceptSatellite
          key={concept.id}
          concept={concept}
          radius={track.radius}
          speed={track.speed * speedMultiplier}
          ringColor={ringColor}
          isLight={isLight}
          reduced={reduced}
        />
      ))}
    </group>
  );
}

function BrainConceptOrbitScene({
  reduced,
  mode,
  isLight,
}: {
  reduced: boolean;
  mode: HeroSculptureMode;
  isLight: boolean;
}) {
  const rootRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (reduced || !rootRef.current) return;
    rootRef.current.rotation.x = THREE.MathUtils.lerp(
      rootRef.current.rotation.x,
      state.pointer.y * 0.2,
      0.06
    );
    rootRef.current.rotation.y = THREE.MathUtils.lerp(
      rootRef.current.rotation.y,
      state.pointer.x * 0.3,
      0.06
    );
  });

  return (
    <group ref={rootRef}>
      <Float
        speed={reduced ? 0 : 1.3}
        rotationIntensity={reduced ? 0 : 0.12}
        floatIntensity={reduced ? 0 : 0.24}
      >
        <group>
          <NeuralBrainCore isLight={isLight} mode={mode} reduced={reduced} />
          {ORBIT_TRACKS.map((track) => (
            <ConceptOrbitPlane
              key={track.id}
              track={track}
              mode={mode}
              isLight={isLight}
              reduced={reduced}
            />
          ))}
        </group>
      </Float>

      {!reduced && (
        <Sparkles
          count={22}
          scale={5.4}
          size={isLight ? 1.8 : 1.6}
          speed={0.25}
          opacity={isLight ? 0.5 : 0.45}
          color={isLight ? '#385012' : '#D5F36A'}
        />
      )}
    </group>
  );
}

export function HeroSculptureCanvas({ mode = 'architecture' }: { mode?: HeroSculptureMode }) {
  const reduced = useReducedMotion();
  const { theme } = useTheme();
  const isLight = theme === 'light';

  return (
    <div
      role="region"
      className="h-full w-full cursor-grab active:cursor-grabbing"
      aria-label="Interactive 3D neural brain with revolving preparation concepts"
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.2, 6.7], fov: 42 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <ambientLight intensity={isLight ? 1.25 : 0.95} color={isLight ? '#FFFDF8' : '#FFF7F2'} />
        <directionalLight
          position={[5, 6, 5]}
          intensity={isLight ? 1.35 : 1.75}
          color={isLight ? '#FFFDF8' : '#FFF5EE'}
        />
        <directionalLight
          position={[-4, -2, 4]}
          intensity={isLight ? 0.8 : 0.95}
          color={isLight ? '#F5D5C8' : '#E8B5AA'}
        />
        <pointLight
          position={[0, 2.5, -4]}
          intensity={isLight ? 0.55 : 0.75}
          color={isLight ? '#C9E5B6' : '#D5F36A'}
        />
        <BrainConceptOrbitScene reduced={reduced} mode={mode} isLight={isLight} />
        <OrbitControls enableZoom={false} enablePan={false} autoRotate={false} dampingFactor={0.07} />
      </Canvas>
    </div>
  );
}

export default HeroSculptureCanvas;
