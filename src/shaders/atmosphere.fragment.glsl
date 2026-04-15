// Atmosphere Fragment Shader
// Fresnel rim lighting for atmospheric glow with per-type colors

uniform vec3 uAtmosphereColor;
uniform float uAtmosphereIntensity;
uniform vec3 uLightPosition;

varying vec3 vNormal;
varying vec3 vPosition;
varying vec2 vUv;

void main() {
  // Calculate view direction (camera looks from -Z)
  vec3 viewDirection = normalize(-vPosition);

  // Fresnel effect (rim lighting)
  float fresnel = pow(1.0 - max(dot(viewDirection, vNormal), 0.0), 3.0);

  // Light-based scattering
  vec3 lightDirection = normalize(uLightPosition);
  float scattering = pow(max(dot(vNormal, lightDirection), 0.0), 2.0);

  // Combine Fresnel and scattering
  float intensity = fresnel * uAtmosphereIntensity * (0.6 + scattering * 0.4);

  // Atmospheric color with intensity falloff at edges
  vec3 atmosColor = uAtmosphereColor * intensity;

  // Add subtle noise for more realistic atmosphere
  float noise variation = sin(vUv.y * 20.0) * 0.05 + 0.95;
  atmosColor *= variation;

  gl_FragColor = vec4(atmosColor, intensity * 0.8);
}
