export function homeProps(room, {BoxGeometry, SphereGeometry, ShaderMaterial, Color, Mesh}) {
  const box = new BoxGeometry();
  const round = new SphereGeometry(0.5, 12, 8);
  const materials = new Map();
  function prop(name, color, size, position, shape = box) {
    if (!materials.has(color)) {
      materials.set(color, new ShaderMaterial({
        uniforms: { tint: { value: new Color(color) } },
        vertexShader: `
          varying vec3 face;
          void main() {
            face = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
          }`,
        fragmentShader: `
          layout(location = 1) out highp vec4 gInfo;
          varying vec3 face;
          uniform vec3 tint;
          void main() {
            vec3 n = normalize(face);
            float sunlight = max(0., dot(n, normalize(vec3(-.55,.75,.5))));
            gl_FragColor = vec4(tint * (.77 + .32 * sunlight), .5);
            gInfo = vec4(1. - gl_FragCoord.z, n.xy * .5 + .5, 1.);
          }`
      }));
    }
    const mesh = new Mesh(shape, materials.get(color));
    mesh.name = name;
    mesh.scale.fromArray(size);
    mesh.position.fromArray(position);
    room.add(mesh);
    return mesh;
  }

  return {prop, round, dispose() {
    box.dispose();
    round.dispose();
    for (const material of materials.values()) material.dispose();
  }};
}
