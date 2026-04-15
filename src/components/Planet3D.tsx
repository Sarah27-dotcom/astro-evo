import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { allNoiseFunctions } from '../utils/noise';

// Import shaders
import planetVertexShader from '../shaders/planet.vertex.glsl';
import planetFragmentShader from '../shaders/planet.fragment.glsl';
import atmosphereVertexShader from '../shaders/atmosphere.vertex.glsl';
import atmosphereFragmentShader from '../shaders/atmosphere.fragment.glsl';

interface Planet3DProps {
  temperature: number;
  water: number;
  atmosphere: string;
}

export default function Planet3D({ temperature, water, atmosphere }: Planet3DProps) {
  const planetRef = useRef<THREE.Mesh>(null);
  const atmosphereRef = useRef<THREE.Mesh>(null);
  const { scene } = useThree();

  // Atmosphere colors based on type
  const atmosphereColors = useMemo(() => ({
    Oxygen: new THREE.Color('#aaddff'),
    CO2: new THREE.Color('#ffcc99'),
    Methane: new THREE.Color('#99ffcc'),
  }), []);

  // Atmosphere intensities
  const atmosphereIntensities = useMemo(() => ({
    Oxygen: 0.8,
    CO2: 1.0,
    Methane: 0.7,
  }), []);

  // Inject noise functions into shaders
  const processedPlanetVertex = useMemo(() => {
    return planetVertexShader.replace('{{noiseFunctions}}', allNoiseFunctions);
  }, []);

  const processedPlanetFragment = useMemo(() => {
    return planetFragmentShader.replace('{{noiseFunctions}}', allNoiseFunctions);
  }, []);

  // Create shader materials
  const planetMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: processedPlanetVertex,
      fragmentShader: processedPlanetFragment,
      uniforms: {
        uTime: { value: 0 },
        uTemperature: { value: temperature },
        uWater: { value: water },
        uDisplacementStrength: { value: 0.15 },
        uLightPosition: { value: new THREE.Vector3(5, 3, 5) },
      },
    });
  }, [processedPlanetVertex, processedPlanetFragment]);

  const atmosphereMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: atmosphereVertexShader,
      fragmentShader: atmosphereFragmentShader,
      uniforms: {
        uAtmosphereColor: { value: atmosphereColors[atmosphere as keyof typeof atmosphereColors] },
        uAtmosphereIntensity: { value: atmosphereIntensities[atmosphere as keyof typeof atmosphereIntensities] },
        uLightPosition: { value: new THREE.Vector3(5, 3, 5) },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      depthWrite: false,
    });
  }, [atmosphere, atmosphereColors, atmosphereIntensities]);

  const atmosphereInnerMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: atmosphereVertexShader,
      fragmentShader: atmosphereFragmentShader,
      uniforms: {
        uAtmosphereColor: { value: atmosphereColors[atmosphere as keyof typeof atmosphereColors] },
        uAtmosphereIntensity: { value: atmosphereIntensities[atmosphere as keyof typeof atmosphereIntensities] * 0.5 },
        uLightPosition: { value: new THREE.Vector3(5, 3, 5) },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      depthWrite: false,
    });
  }, [atmosphere, atmosphereColors, atmosphereIntensities]);

  // Update uniforms when props change
  useEffect(() => {
    if (planetMaterial.uniforms) {
      planetMaterial.uniforms.uTemperature.value = temperature;
      planetMaterial.uniforms.uWater.value = water;
    }
  }, [temperature, water, planetMaterial]);

  useEffect(() => {
    if (atmosphereMaterial.uniforms) {
      atmosphereMaterial.uniforms.uAtmosphereColor.value = atmosphereColors[atmosphere as keyof typeof atmosphereColors];
      atmosphereMaterial.uniforms.uAtmosphereIntensity.value = atmosphereIntensities[atmosphere as keyof typeof atmosphereIntensities];
    }
    if (atmosphereInnerMaterial.uniforms) {
      atmosphereInnerMaterial.uniforms.uAtmosphereColor.value = atmosphereColors[atmosphere as keyof typeof atmosphereColors];
      atmosphereInnerMaterial.uniforms.uAtmosphereIntensity.value = atmosphereIntensities[atmosphere as keyof typeof atmosphereIntensities] * 0.5;
    }
  }, [atmosphere, atmosphereColors, atmosphereIntensities, atmosphereMaterial, atmosphereInnerMaterial]);

  // Cleanup
  useEffect(() => {
    return () => {
      planetMaterial.dispose();
      atmosphereMaterial.dispose();
      atmosphereInnerMaterial.dispose();
    };
  }, [planetMaterial, atmosphereMaterial, atmosphereInnerMaterial]);

  // Animation loop
  useFrame((state) => {
    if (planetRef.current) {
      planetRef.current.rotation.y += 0.002;
    }
    if (atmosphereRef.current) {
      atmosphereRef.current.rotation.y += 0.0025;
      atmosphereRef.current.rotation.z += 0.001;
    }

    // Update time uniform for animations
    if (planetMaterial.uniforms) {
      planetMaterial.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <group>
      {/* Main Planet Body */}
      <mesh ref={planetRef} material={planetMaterial}>
        <sphereGeometry args={[2, 128, 128]} />
      </mesh>

      {/* Atmosphere Glow (BackSide) */}
      <mesh ref={atmosphereRef} material={atmosphereMaterial}>
        <sphereGeometry args={[2.2, 64, 64]} />
      </mesh>

      {/* Atmosphere Glow (FrontSide for inner glow) */}
      <mesh material={atmosphereInnerMaterial}>
        <sphereGeometry args={[2.05, 64, 64]} />
      </mesh>
    </group>
  );
}
