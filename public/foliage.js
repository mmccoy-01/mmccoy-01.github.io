// Branch hinges and crown envelopes in the wide and portrait cameras.
// [root x, root y, crown x, crown y, half width, half height, distance]
// Hanging stems bend down from their roots,
// cypress tops bend up from the ground. Leave the stone between them rigid.
const wide = [
  [172, 17, 175, 162, 72, 115, 2],
  [266, 18, 283, 100, 65, 87, 2.7],
  [361, -8, 419, 94, 88, 102, 1.9],
  [580, 3, 618, 78, 61, 70, 3.1],
  [544, 143, 525, 199, 40, 42, 4],
  [538, 288, 521, 258, 76, 24, 5],
  [574, 262, 586, 306, 26, 55, 5],
  [498, 266, 475, 320, 37, 64, 5],
  [825, 102, 851, 143, 34, 48, 5],
  [862, 248, 861, 193, 15, 52, 16],
  [888, 254, 888, 196, 14, 46, 18],
  [993, 78, 1010, 115, 57, 41, 4],
  [1256, 35, 1190, 78, 71, 50, 3.5],
  [1254, 56, 1210, 148, 51, 70, 2.8],
  [1232, 312, 1233, 221, 21, 82, 15],
  [1260, 338, 1208, 320, 48, 35, 10],
  [1378, 5, 1376, 84, 54, 65, 3],
  [1364, 255, 1366, 195, 40, 70, 7],
  [1376, 289, 1368, 257, 44, 32, 5],
]
const portrait = [
  [68, 0, 80, 67, 63, 71, 2.3],
  [84, 36, 117, 159, 67, 82, 1.8],
  [212, 9, 234, 113, 72, 82, 3],
  [309, -8, 345, 77, 77, 69, 1.6],
  [361, 44, 407, 128, 63, 76, 2.4],
  [567, 50, 575, 134, 41, 69, 3],
  [111, 365, 105, 346, 54, 23, 5],
  [131, 345, 147, 373, 16, 35, 5],
  [277, 254, 293, 274, 17, 34, 5],
  [293, 369, 295, 314, 10, 40, 15],
  [313, 361, 313, 314, 10, 35, 16],
  [359, 238, 375, 259, 26, 22, 5],
  [502, 215, 472, 242, 34, 24, 3.7],
  [503, 219, 490, 275, 21, 41, 2.7],
  [496, 395, 496, 330, 12, 58, 14],
  [586, 201, 584, 237, 30, 32, 4],
  [583, 345, 578, 312, 27, 46, 6],
  [577, 371, 577, 352, 28, 20, 5],
]

// Build once per aspect change. Only the upper part of the view needs
// tessellation. The pool shares the last row and has no moving vertices.
export function canopy(gl, program) {
  const vertices = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices)
  const indices = gl.createBuffer()
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices)
  for (const [name, size, offset] of [
    ['uv', 2, 0],
    ['branch', 4, 2],
  ]) {
    const attr = gl.getAttribLocation(program, name)
    gl.enableVertexAttribArray(attr)
    gl.vertexAttribPointer(attr, size, gl.FLOAT, false, 24, offset * 4)
  }
  let count = 0
  let portraitMode
  return {
    fit(tall) {
      if (tall === portraitMode) return
      portraitMode = tall
      const groups = tall ? portrait : wide
      const [width, height, step, rows] = tall ? [600, 1266, 4, 148] : [1400, 700, 5, 100]
      const columns = width / step
      const points = new Float32Array((columns + 1) * (rows + 2) * 6)
      const triangles = new Uint16Array(columns * (rows + 1) * 6)
      count = 0
      for (let row = 0; row <= rows + 1; row++) {
        const y = row > rows ? height : row * step
        for (let col = 0; col <= columns; col++) {
          const x = col * step
          const i = row * (columns + 1) + col
          points[6 * i] = x / width
          points[6 * i + 1] = y / height
          if (col && row) {
            const above = i - columns - 1
            triangles.set([above - 1, above, i, above - 1, i, i - 1], count)
            count += 6
          }
        }
      }
      for (const [rx, ry, cx, cy, w, h, depth] of groups) {
        for (
          let j = Math.max(1, Math.floor((cy - h) / step));
          j < Math.min(rows, (cy + h) / step);
          j++
        ) {
          for (
            let i = Math.max(1, Math.floor((cx - w) / step));
            i < Math.min(columns, (cx + w) / step);
            i++
          ) {
            const d = Math.hypot((i * step - cx) / w, (j * step - cy) / h)
            const t = Math.min(1, Math.max(0, (1 - d) * 2.5))
            const weight = t * t * (3 - 2 * t)
            const offset = 6 * (j * (columns + 1) + i) + 2
            if (weight > points[offset + 3]) {
              points.set([rx / width, ry / height, depth, weight], offset)
            }
          }
        }
      }
      gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triangles, gl.STATIC_DRAW)
    },
    draw() {
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0)
    },
  }
}

export const foliageVertex = `#version 300 es
in vec2 uv;
in vec4 branch;
uniform vec4 crop, camera;
uniform float clock;
out vec2 screen;
out vec2 materialUV;
out float dapple;
out vec2 aperture;
uniform sampler2D plate;
uniform bool tall;
void main() {
  materialUV = uv;
  vec2 point = uv;
  dapple = 0.;
  if(branch.w>0.) {
    float depth = branch.z;
    vec2 lens = vec2(camera.x,1.);
    vec2 arm = (uv-branch.xy)*lens;
    float phase = 3.7*branch.x + .31*depth;
    float breeze = .69*sin(.49*clock-phase)+.31*sin(.83*clock-.67*phase);
    float blade = sin(1.17*clock+uv.x*74.+uv.y*26.)*.23;
    float angle = (.032*breeze+.019*blade)*branch.w*sqrt(2.5/depth);
    // Bend from the hinge toward the wind, then pitch into the camera.
    float a = angle*sign(arm.y);
    vec2 bent = mat2(cos(a),-sin(a),sin(a),cos(a))*arm;
    float pitch = .82*angle;
    vec3 tip = vec3(bent.x,bent.y*cos(pitch),bent.y*sin(pitch));
    vec2 projected = (tip.xy+(branch.xy-.5)*lens*tip.z)/(1.-tip.z);
    point += (projected-arm)/lens;
    dapple = angle*(.81+blade);
  }
  // Diffuse light varies slowly over the image. Interpolate it on the
  // canopy mesh, leaving only the fine dust and vapour to the fragment pass.
  aperture=vec2(0.);
  if (point.y < camera.w+.091) {
    vec2 sun=tall ? vec2(.764,.216) : vec2(.836,.21);
    for(int i=0;i<6;i++) {
      vec2 at=mix(point,sun,.19+.136*float(i));
      vec2 rgb=textureLod(plate,at,1.15).rg;
      aperture.x+=smoothstep(.37,.85,dot(rgb,vec2(.55,.45)))/6.;
    }
    vec2 axis=vec2(camera.x,1.);
    vec2 ray=(point-sun)*axis;
    vec2 dir=ray/max(.05,length(ray));
    float gust=.69*sin(.49*clock-4.1)+.31*sin(.83*clock-2.75);
    vec2 drift=vec2(gust,.25*sin(clock*.63))*(tall?.0022:.005);
    for(int i=0;i<4;i++) {
      float r=(.09+.027*float(i))*(tall?.32:1.);
      float green=textureLod(plate,sun-(dir*r+drift)/axis,3.7).g;
      aperture.y+=.25*smoothstep(.26,.93,green);
    }
  }
  screen = (point-crop.zw)/crop.xy;
  gl_Position = vec4(screen*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`
