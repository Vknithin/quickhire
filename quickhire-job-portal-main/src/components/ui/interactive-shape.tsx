import React, { useRef, useMemo, useEffect, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';

// ── Seeded random ──────────────────────────────────────────────────────────────
function sr(seed: number) {
  const x = Math.sin(seed + 1) * 43758.5453123;
  return x - Math.floor(x);
}

// ── Color palette generator (CSS Theme variables) ─────────────────────────────
// The theme uses raw HSL values like "270 85% 65%"
// Convert "270 85% 65%" into "hsl(270, 85%, 65%)" which ThreeJS can parse
function parseHSL(raw: string): THREE.Color {
  const parts = raw.split(/\s+/);
  if (parts.length >= 3) {
    return new THREE.Color(`hsl(${parts[0]}, ${parts[1]}, ${parts[2]})`);
  }
  return new THREE.Color('#9966ff');
}

function getThemeColorHSL(cssVar: string): THREE.Color {
  if (typeof window === 'undefined') return new THREE.Color('#9966ff'); // fallback
  const raw = getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim();
  if (!raw) return new THREE.Color('#9966ff');
  return parseHSL(raw);
}

// Named groups with weighted selection
const THEME_VARS = [
  { name: '--primary', weight: 0.25 },
  { name: '--secondary', weight: 0.15 },
  { name: '--accent', weight: 0.20 },
  { name: '--tertiary', weight: 0.10 },
  { name: '--quaternary', weight: 0.10 },
  { name: '--muted-foreground', weight: 0.20 }, // silver/grey filler
];

const CUM_WEIGHTS = THEME_VARS.reduce<number[]>((acc, p, i) => {
  acc.push((acc[i - 1] ?? 0) + p.weight);
  return acc;
}, []);

function pickThemeColorName(t: number): string {
  for (let i = 0; i < CUM_WEIGHTS.length; i++) {
    if (t < CUM_WEIGHTS[i]) return THEME_VARS[i].name;
  }
  return THEME_VARS[THEME_VARS.length - 1].name;
}

// ── Layer config ───────────────────────────────────────────────────────────────
const HALF_H = 6.0;
const HALF_W = HALF_H * 1.78;

const LAYERS = [
  { count: 150, radius: 0.20, zMin: -1,  zMax:  2,  cols: 10, rows: 6,  jitter: 0.88, springK: 0.003, damping: 0.86 },
  { count: 450, radius: 0.08, zMin: -5,  zMax: -2,  cols: 20, rows: 11, jitter: 0.85, springK: 0.005, damping: 0.90 },
  { count: 700, radius: 0.10, zMin: -18, zMax: -6,  cols: 24, rows: 14, jitter: 0.80, springK: 0.008, damping: 0.93 },
];



type Cfg = (typeof LAYERS)[0];

const REPULSION_RADIUS   = 2.2;
const REPULSION_STRENGTH = 0.175;

interface ShapeData {
  bx: number; by: number; bz: number;
  floatSpeed: number; floatAmp: number; floatPhase: number;
  driftSpeed: number; driftAmp: number; driftPhase: number;
  rotAxis: THREE.Vector3; rotSpeed: number;
  color: THREE.Color;
  vx: number; vy: number;
  px: number; py: number;
}

interface InteractiveShapeProps {
  colors?: string[]; // Optional array of hex or HSL colors
}

function buildShapes(cfg: Cfg, offset: number, customColors?: THREE.Color[]): ShapeData[] {
  return Array.from({ length: cfg.count }, (_, i) => {
    const s = offset + i;
    
    // Instead of a grid, let's distribute them in a 3D spherical/vortex volume.
    // Use the golden ratio for even spherical distribution (Fibonacci sphere algorithm)
    const phi = Math.acos(1 - 2 * (i + 0.5) / cfg.count);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    
    // Base radius varies by layer zMin/zMax approximations to keep them layered
    const layerRadius = Math.abs(cfg.zMax - cfg.zMin) * 0.7 + 3.0; // scale factor
    // Add some noise to the radius to make it feel like a cloud/vortex
    const r = layerRadius * (0.6 + 0.4 * sr(s * 8)); 

    // Base uniform distribution without stretch for orbit math
    const trueX = r * Math.sin(phi) * Math.cos(theta);
    const trueZ = r * Math.cos(phi);
    
    // Stretch the X axis significantly to fill the sides of wide screens, and Y slightly
    const bx = trueX * 2.5;
    const by = r * Math.sin(phi) * Math.sin(theta) * 1.3;
    const baseZ = trueZ;
    
    // Shift the center slightly back to match original z-depth feel
    const bz = baseZ + (cfg.zMax + cfg.zMin) / 2;

    // Add an intrinsic orbiting drift to make it swirl like a vortex around the Y axis
    const driftSpeed = 0.2 + sr(s * 17) * 0.15;
    // We use the TRUE UNSTRETCHED phase for pure mathematical rotation
    const driftPhase = Math.atan2(baseZ, trueX); 
    // We use the TRUE UNSTRETCHED radius for orbiting
    const orbitRadius = Math.sqrt(trueX * trueX + baseZ * baseZ);

    let shapeColor;
    if (customColors && customColors.length > 0) {
      shapeColor = customColors[Math.floor(sr(s * 23) * customColors.length)];
    } else {
      shapeColor = getThemeColorHSL(pickThemeColorName(sr(s * 23)));
    }

    return {
      bx,
      by,
      bz,
      floatSpeed: 0.15 + sr(s * 11) * 0.15,
      floatAmp:   0.05 + sr(s * 11 + 1) * 0.1,
      floatPhase: sr(s * 13) * Math.PI * 2,
      driftSpeed,
      driftAmp:   orbitRadius, // Store the TRUE orbit radius here
      driftPhase,
      rotAxis:    new THREE.Vector3(
        (sr(s*7)-0.5) * 0.3, 
        (sr(s*7+1)-0.5) * 0.3, 
        1 + (sr(s*7+2)-0.5) * 0.2 // Primarily rotate around Z axis for hexagons
      ).normalize(),
      rotSpeed:   0.01 + sr(s * 5) * 0.04, // Much slower, more serene rotation
      color:      shapeColor,
      vx: 0, vy: 0, px: 0, py: 0,
    };
  });
}



// ── Instanced layer ────────────────────────────────────────────────────────────
function InstancedLayer({
  shapes, radius, springK, damping, mouseRef, geoDetail, resolvedTheme
}: {
  shapes: ShapeData[];
  radius: number;
  springK: number;
  damping: number;
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
  geoDetail: number;
  resolvedTheme: string | undefined;
}) {
  const meshRef   = useRef<THREE.InstancedMesh>(null);
  const dummy     = useMemo(() => new THREE.Object3D(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);
  const rotAngles = useRef(shapes.map(() => 0));
  const colorsSet = useRef(false);

  // Reset colors whenever the shapes array is replaced (e.g. new color palette)
  useEffect(() => {
    colorsSet.current = false;
  }, [shapes]);

  const geo = useMemo(() => {
    // Create a 2D hexagon shape
    const shape = new THREE.Shape();
    const sides = 6;
    for (let i = 0; i < sides; i++) {
      const theta = (i / sides) * Math.PI * 2;
      const hx = Math.cos(theta) * radius;
      const hy = Math.sin(theta) * radius;
      if (i === 0) {
        shape.moveTo(hx, hy);
      } else {
        shape.lineTo(hx, hy);
      }
    }
    shape.closePath();

    // Extrude with bevel for a rounded 3D effect
    const extrudeSettings = {
      depth: radius * 0.3,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: radius * 0.1,
      bevelThickness: radius * 0.1,
    };
    const hexGeo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    // Center geometry so rotations look correct
    hexGeo.center();
    return hexGeo;
  }, [radius]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({
    vertexColors: false,
    emissive:     new THREE.Color('#000000'), // No global emissive so instance colors show through
    emissiveIntensity: 0.0,
    metalness:    0.20,
    roughness:    0.08,
    transparent:  true,
    opacity:      1,
  }), []);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;

    // Set per-instance colors once on first frame
    if (!colorsSet.current) {
      shapes.forEach((s, i) => meshRef.current!.setColorAt(i, s.color));
      if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
      colorsSet.current = true;
    }

    const t  = clock.getElapsedTime();

    const mx = mouseRef.current.x;
    const my = mouseRef.current.y;

    shapes.forEach((s, i) => {
      const floatY = Math.sin(t * s.floatSpeed + s.floatPhase) * s.floatAmp;
      
      // Update the angular phase for orbiting linearly over time
      const currentPhase = s.driftPhase + t * s.driftSpeed * 0.1;
      
      // Calculate true world position based on pure circular orbit formula
      const trueOrbitX = Math.cos(currentPhase) * s.driftAmp;
      const trueOrbitZ = Math.sin(currentPhase) * s.driftAmp;
      
      // Re-apply the stretch multiplier to the computed orbit positions and adjust Z depth shift
      // This forces the circle orbit to become a perfect horizontal ellipse!
      const finalOrbitX = trueOrbitX * 2.5;
      // We must shift the Z coordinate back to its depth range using the same calculation as in buildShapes
      // Since s.bz already incorporates the depth shift, but we recompute trueOrbitZ from 0, we must 
      // extract the original depth shift applied in buildShapes.
      // Wait, let's just use the relative Delta calculation like before but scaled correctly:
      
      // The delta from original unstretched Phase to current Phase, scaled appropriately:
      const dx_orbit = (Math.cos(currentPhase) - Math.cos(s.driftPhase)) * s.driftAmp;
      const dz_orbit = (Math.sin(currentPhase) - Math.sin(s.driftPhase)) * s.driftAmp;
      
      // Scale X delta by 2.5 and Z delta by 1
      const driftX = dx_orbit * 2.5;
      const driftZ = dz_orbit * 1.0;

      // The physics push (px, py) is added on top of the calculated mapped orbit position
      const wx = s.bx + driftX + s.px;
      const wy = s.by + floatY + s.py;
      const wz = s.bz + driftZ;

      const dx   = wx - mx;
      const dy   = wy - my;
      const dist = Math.sqrt(dx * dx + dy * dy) || 0.001;

      if (dist < REPULSION_RADIUS) {
        const t01  = 1 - dist / REPULSION_RADIUS;
        const force = t01 * t01 * REPULSION_STRENGTH;
        s.vx += (dx / dist) * force;
        s.vy += (dy / dist) * force;
      }

      s.vx += -s.px * springK;
      s.vy += -s.py * springK;
      s.vx *= damping;
      s.vy *= damping;
      s.px += s.vx;
      s.py += s.vy;

      dummy.position.set(wx, wy, wz);
      rotAngles.current[i] += s.rotSpeed * 0.012;
      dummy.quaternion.setFromAxisAngle(s.rotAxis, rotAngles.current[i]);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);

      // ── Proximity Bloom Glow ──
      const glowRadius = 4.5;
      if (dist < glowRadius) {
        // Multiply color > 1.0 to trigger the GPU bloom threshold
        const intensity = 1.0 + Math.pow(1.0 - dist / glowRadius, 2) * 10.0; 
        tempColor.copy(s.color).multiplyScalar(intensity);
        meshRef.current!.setColorAt(i, tempColor);
      } else {
        meshRef.current!.setColorAt(i, s.color);
      }

      // ── Hover Reveal Scale (Applies to both modes for small shapes) ──
      if (radius < 0.15) {
        let targetOpacity = 0;
        const revealRadius = 4.0;
        if (dist < revealRadius) {
           targetOpacity = 1.0 - Math.pow(dist / revealRadius, 2); 
        }
        const targetScale = targetOpacity;
        dummy.scale.set(targetScale, targetScale, targetScale);
      } else {
        dummy.scale.set(1, 1, 1);
      }

      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
    });

    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  });

  return <instancedMesh ref={meshRef} args={[geo, mat, shapes.length]} />;
}

// ── Pulsing bloom lights ────────────────────────────────────────────────────────
function PulsingLights() {
  const light1 = useRef<THREE.PointLight>(null);
  const light2 = useRef<THREE.PointLight>(null);
  const light3 = useRef<THREE.PointLight>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    // Light 1: Royal blue — orbits slowly, pulses intensity
    if (light1.current) {
      light1.current.intensity = 2.5 + Math.sin(t * 0.9) * 1.5;
      light1.current.position.set(
        Math.sin(t * 0.3) * 8,
        Math.cos(t * 0.2) * 4,
        5 + Math.sin(t * 0.5) * 2
      );
    }

    // Light 2: Cyan — counter-orbits, different phase
    if (light2.current) {
      light2.current.intensity = 1.8 + Math.sin(t * 0.7 + 2.0) * 1.2;
      light2.current.position.set(
        Math.cos(t * 0.25) * 10,
        Math.sin(t * 0.35 + 1.0) * 5,
        3 + Math.cos(t * 0.4) * 2
      );
    }

    // Light 3: Indigo — slower, deep background glow
    if (light3.current) {
      light3.current.intensity = 1.2 + Math.sin(t * 0.5 + 4.0) * 0.8;
      light3.current.position.set(
        Math.sin(t * 0.15 + 3.0) * 12,
        Math.cos(t * 0.18) * 6,
        -2 + Math.sin(t * 0.3) * 3
      );
    }
  });

  return (
    <>
      <pointLight ref={light1} color="#3b82f6" intensity={2.5} distance={30} decay={1.5} />
      <pointLight ref={light2} color="#22d3ee" intensity={1.8} distance={25} decay={1.5} />
      <pointLight ref={light3} color="#818cf8" intensity={1.2} distance={35} decay={1.2} />
    </>
  );
}

// ── Mouse-following light for localized glow ────────────────────────────────────
function MouseLight({ mouseRef }: { mouseRef: React.MutableRefObject<{ x: number, y: number }> }) {
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame(() => {
    if (lightRef.current) {
      // Smoothly interpolate light position towards mouse
      lightRef.current.position.x += (mouseRef.current.x - lightRef.current.position.x) * 0.15;
      lightRef.current.position.y += (mouseRef.current.y - lightRef.current.position.y) * 0.15;
    }
  });

  return (
    <pointLight 
      ref={lightRef} 
      color="#0ea5e9"  /* Electric cyan */
      intensity={12.0} /* High intensity to trigger the bloom threshold */
      distance={8}     /* Tight radius so only immediately adjacent shapes glow */
      decay={1.5}
      position={[0, 0, 3]} /* Hover slightly above the shapes so light casts down onto them */
    />
  );
}

function Scene({ themeColor, resolvedTheme, customColors }: { themeColor: string, resolvedTheme: string | undefined, customColors?: THREE.Color[] }) {
  const mouseRef = useRef({ x: 0, y: 0 });
  
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      // Map mouse coordinates to the camera's fixed view projection. 
      // The camera FOV is 60 and position is [0, 0, 10].
      // We need to map the screen (-1 to 1) to the world units at z=0.
      // At z=10 with fov 60, height is 2 * 10 * Math.tan(30 deg) ≈ 11.54.
      const worldHeight = 2 * 10 * Math.tan((60 * Math.PI) / 360);
      const worldWidth = worldHeight * (window.innerWidth / window.innerHeight);

      mouseRef.current.x =  (e.clientX / window.innerWidth  * 2 - 1) * (worldWidth / 2);
      mouseRef.current.y = -(e.clientY / window.innerHeight * 2 - 1) * (worldHeight / 2);
    };
    window.addEventListener('mousemove', handler);
    return () => window.removeEventListener('mousemove', handler);
  }, []);

  const layerShapes = useMemo(() => {
    let offset = 0;
    return LAYERS.map(cfg => {
      const s = buildShapes(cfg, offset, customColors);
      offset += cfg.count;
      return s;
    });
  }, [customColors]);

  return (
    <>
      <color attach="background" args={[themeColor]} />
      <ambientLight intensity={0.9} />
      <directionalLight position={[5, 10, 7]} intensity={1.6} />
      <PulsingLights />
      <MouseLight mouseRef={mouseRef} />
      <pointLight position={[-8, -5, 6]} color="#60a5fa" intensity={2.0} />

      {LAYERS.map((cfg, li) => (
        <InstancedLayer
          key={li}
          shapes={layerShapes[li]}
          radius={cfg.radius}
          springK={cfg.springK}
          damping={cfg.damping}
          mouseRef={mouseRef}
          geoDetail={li === 0 ? 3 : li === 1 ? 2 : 0}
          resolvedTheme={resolvedTheme}
        />
      ))}
    </>
  );
}

// ── Export ─────────────────────────────────────────────────────────────────────
import { useTheme } from 'next-themes';

export function InteractiveShape({ colors }: InteractiveShapeProps) {
  const { resolvedTheme } = useTheme();
  const themeColor = resolvedTheme === 'dark' ? '#0d0a14' : '#f7f5ff';

  const threeColors = useMemo(() => {
    if (!colors) return undefined;
    return colors.map(c => new THREE.Color(c));
  }, [colors]);

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
      <Canvas
        camera={{ position: [0, 0, 10], fov: 60 }}
        gl={{
          antialias: true,
          alpha: false,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.2,
        }}
        style={{ width: '100%', height: '100%' }}
      >
        <Suspense fallback={null}>
          <Scene themeColor={themeColor} resolvedTheme={resolvedTheme} customColors={threeColors} />
          {/* Real GPU bloom post-processing */}
          <EffectComposer>
            <Bloom
              intensity={resolvedTheme === 'dark' ? 1.4 : 2.5}
              luminanceThreshold={resolvedTheme === 'dark' ? 0.3 : 1.1}
              luminanceSmoothing={0.9}
              mipmapBlur
            />
          </EffectComposer>
        </Suspense>
      </Canvas>
    </div>
  );
}
