// Planet Vertex Shader
// Handles vertex displacement for terrain elevation, ice, and lava effects

uniform float uTime;
uniform float uTemperature;
uniform float uDisplacementStrength;

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vPosition;
varying float vElevation;

// Include noise functions (injected from utils/noise.ts)
{{noiseFunctions}}

void main() {
  vUv = uv;
  vNormal = normalize(normalMatrix * normal);
  vPosition = position;

  vec3 newPosition = position;

  // Base terrain elevation using FBM noise
  float terrainElevation = fbm(position * 2.0, 5) * uDisplacementStrength;

  // Temperature-based effects
  if (uTemperature > 70.0) {
    // High temperature: Lava crack displacement
    float crackScale = 3.0;
    vec2 v = voronoi(position * crackScale + vec3(uTime * 0.1, 0.0, 0.0));
    float crackIntensity = 1.0 - smoothstep(0.0, 0.3, v.y - v.x);

    // Pulsing lava displacement
    float pulse = sin(uTime * 2.0 + position.x * 5.0) * 0.5 + 0.5;
    newPosition += normal * crackIntensity * 0.05 * pulse;
  } else if (uTemperature < 30.0) {
    // Low temperature: Ice crystalline displacement
    float iceScale = 4.0;
    float icePattern = snoise(position * iceScale) * 0.02;
    float iceDetail = fbm(position * 8.0, 3) * 0.01;

    newPosition += normal * (icePattern + iceDetail);
  }

  // Apply terrain elevation
  newPosition += normal * terrainElevation;

  vElevation = terrainElevation;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
}
