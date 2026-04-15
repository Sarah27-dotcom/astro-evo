// Planet Fragment Shader
// Handles temperature-based surface effects (lava, ice, water, terrain)

uniform float uTime;
uniform float uTemperature;
uniform float uWater;
uniform vec3 uLightPosition;
uniform float uDisplacementStrength;

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vPosition;
varying float vElevation;

// Include noise functions (injected from utils/noise.ts)
{{noiseFunctions}}

void main() {
  vec3 viewDirection = normalize(cameraPosition - vPosition);
  vec3 normal = normalize(vNormal);
  vec3 lightDirection = normalize(uLightPosition);

  // Calculate lighting
  float diff = max(dot(normal, lightDirection), 0.0);
  float ambient = 0.15;

  vec3 baseColor = vec3(0.5);
  float specular = 0.0;
  float emissive = 0.0;

  // Generate terrain pattern using FBM
  float continentNoise = fbm(vPosition * 1.5, 4);
  float terrainDetail = fbm(vPosition * 4.0, 3);

  // Temperature-based rendering
  if (uTemperature > 70.0) {
    // ==================== HIGH TEMPERATURE: LAVA WORLD ====================
    float lavaIntensity = (uTemperature - 70.0) / 30.0;

    // Base dark rock color
    vec3 darkRock = vec3(0.15, 0.08, 0.05);
    vec3 hotRock = vec3(0.4, 0.15, 0.05);

    // Lava crack pattern using Voronoi
    float crackScale = 3.0;
    vec3 crackOffset = vec3(uTime * 0.05, 0.0, 0.0);
    vec2 v = voronoi(vPosition * crackScale + crackOffset);
    float crackEdge = 1.0 - smoothstep(0.0, 0.2, v.y - v.x);

    // Animated lava glow
    float pulse = sin(uTime * 3.0 + vPosition.x * 10.0) * 0.5 + 0.5;
    float lavaPulse = sin(uTime * 2.0 + continentNoise * 5.0) * 0.5 + 0.5;

    // Lava colors
    vec3 coolLava = vec3(1.0, 0.3, 0.0);
    vec3 hotLava = vec3(1.0, 0.8, 0.2);

    vec3 lavaColor = mix(coolLava, hotLava, lavaPulse * pulse);

    // Mix rock and lava
    baseColor = mix(darkRock, hotRock, continentNoise * 0.5 + 0.5);
    baseColor = mix(baseColor, lavaColor, crackEdge * lavaIntensity * (0.8 + pulse * 0.2));

    // Add emissive glow to cracks
    emissive = crackEdge * lavaIntensity * (0.6 + pulse * 0.4);

  } else if (uTemperature < 30.0) {
    // ==================== LOW TEMPERATURE: ICE WORLD ====================
    float iceIntensity = 1.0 - (uTemperature / 30.0);

    // Ice colors
    vec3 iceWhite = vec3(0.95, 0.98, 1.0);
    vec3 iceBlue = vec3(0.7, 0.85, 1.0);
    vec3 deepIce = vec3(0.5, 0.7, 0.9);

    // Ice crystalline pattern
    float icePattern = snoise(vPosition * 6.0);
    float iceCracks = abs(icePattern);

    // Ice color variation
    baseColor = mix(iceWhite, iceBlue, iceCracks * 0.5);
    baseColor = mix(baseColor, deepIce, terrainDetail * 0.3);

    // High specular for ice
    float specularStrength = 0.8;
    vec3 halfVector = normalize(lightDirection + viewDirection);
    float spec = pow(max(dot(normal, halfVector), 0.0), 32.0);
    specular = spec * specularStrength * iceIntensity;

  } else {
    // ==================== MODERATE TEMPERATURE: TERRAIN + WATER ====================
    float tempFactor = (uTemperature - 30.0) / 40.0; // 0 to 1

    // Determine land vs water based on water level and elevation
    float waterThreshold = (100.0 - uWater) / 100.0 * 2.0 - 1.0;
    float isWater = step(continentNoise, waterThreshold);

    // Water colors
    vec3 deepWater = vec3(0.0, 0.15, 0.4);
    vec3 shallowWater = vec3(0.1, 0.4, 0.6);
    vec3 waterColor = mix(deepWater, shallowWater, continentNoise * 0.5);

    // Land colors based on temperature
    vec3 coldLand = vec3(0.3, 0.5, 0.3); // Green (cooler)
    vec3 warmLand = vec3(0.5, 0.4, 0.25); // Brownish (warmer)
    vec3 hotLand = vec3(0.6, 0.35, 0.2); // Orange-brown (hot)

    vec3 landColor = mix(coldLand, warmLand, tempFactor);
    landColor = mix(landColor, hotLand, tempFactor * tempFactor);

    // Add terrain detail to land
    float vegetation = fbm(vPosition * 8.0, 3);
    vec3 grassLand = mix(landColor, vec3(0.35, 0.55, 0.25), vegetation * 0.5);
    vec3 mountainColor = mix(grassLand, vec3(0.5, 0.45, 0.4), vElevation * 2.0);

    // Desert at 0% water
    vec3 desertColor = mix(
      vec3(0.76, 0.6, 0.4), // Sand
      vec3(0.6, 0.4, 0.2), // Darker sand
      terrainDetail
    );

    // Mix land colors based on water level
    float landMix = smoothstep(0.0, 0.3, uWater / 100.0);
    vec3 finalLandColor = mix(desertColor, mountainColor, landMix);
    finalLandColor = mix(finalLandColor, grassLand, vegetation * landMix * 0.5);

    // Base color
    baseColor = mix(finalLandColor, waterColor, isWater);

    // Water foam at edges
    float edgeDist = abs(continentNoise - waterThreshold);
    float foam = smoothstep(0.0, 0.15, edgeDist) * smoothstep(0.3, 0.0, edgeDist);
    vec3 foamColor = vec3(0.9, 0.95, 1.0);
    baseColor = mix(baseColor, foamColor, foam * isWater * 0.5);

    // Water specular
    if (isWater > 0.5) {
      vec3 halfVector = normalize(lightDirection + viewDirection);
      float spec = pow(max(dot(normal, halfVector), 0.0), 64.0);
      specular = spec * 0.4;
    }
  }

  // Combine lighting
  vec3 finalColor = baseColor * (ambient + diff) + vec3(specular) + baseColor * emissive;

  // Add slight atmosphere tint based on temperature
  vec3 atmosTint = mix(
    vec3(0.8, 0.9, 1.0), // Cold tint
    vec3(1.0, 0.95, 0.9), // Warm tint
    uTemperature / 100.0
  );
  finalColor *= atmosTint;

  gl_FragColor = vec4(finalColor, 1.0);
}
