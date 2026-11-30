'use strict';

const CareEngine = (() => {
  const TAU = Math.PI * 2;
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const colours = new Map();

  function rgb(hex) {
    if (!colours.has(hex)) {
      colours.set(hex, [16, 8, 0].map(shift => ((Number.parseInt(hex, 16) >> shift) & 255) / 255));
    }
    return colours.get(hex);
  }

  class Mesh {
    constructor(atlas) {
      this.data = [];
      this.atlas = atlas;
      this.transforms = [];
    }

    vertex(point, colour, shade, uv = [-1, -1]) {
      let [x, y, z] = point;
      for (const t of this.transforms) {
        [x, z] = [t.x + x * t.cos + z * t.sin, t.z + z * t.cos - x * t.sin];
        y += t.y;
      }
      this.data.push(x, y, z, colour[0] * shade, colour[1] * shade, colour[2] * shade, ...uv);
    }

    quad(a, b, c, d, hex, shade = 1, uvs) {
      const points = [a, b, c, d];
      const colour = rgb(hex);
      for (const i of [0, 1, 2, 0, 2, 3]) this.vertex(points[i], colour, shade, uvs?.[i]);
    }

    box(x, y, z, w, h, d, colour) {
      const l = x - w / 2, r = x + w / 2, n = z - d / 2, s = z + d / 2, t = y + h;
      const a = [l, y, n], b = [r, y, n], c = [r, y, s], e = [l, y, s];
      const A = [l, t, n], B = [r, t, n], C = [r, t, s], E = [l, t, s];
      this.quad(A, E, C, B, colour, 1.06);
      this.quad(e, c, C, E, colour, .92);
      this.quad(b, a, A, B, colour, .79);
      this.quad(a, e, E, A, colour, .84);
      this.quad(c, b, B, C, colour, .72);
      this.quad(a, b, c, e, colour, .67);
    }

    ellipse(x, y, z, w, d, colour, sides = 14, height = 0, shape = 0) {
      const tint = rgb(colour);
      for (let i = 0; i < sides; i++) {
        const a = TAU * i / sides;
        const b = TAU * (i + 1) / sides;
        const edge = angle => {
          const radius = 1 + shape * (Math.sin(3 * angle) + Math.cos(5 * angle)) / 2;
          return [x + w * Math.cos(angle) * radius / 2, y + height, z + d * Math.sin(angle) * radius / 2];
        };
        const p = edge(a), q = edge(b);
        this.vertex([x, y + height, z], tint, 1.02);
        this.vertex(p, tint, 1.02);
        this.vertex(q, tint, 1.02);
        if (height) this.quad([p[0], y, p[2]], [q[0], y, q[2]], q, p, colour, .83 + .12 * Math.cos(a));
      }
    }

    line(x, y, z, toX, toZ, width, height, colour) {
      const length = Math.hypot(toX - x, toZ - z);
      this.place((x + toX) / 2, y, (z + toZ) / 2, Math.atan2(toX - x, toZ - z), () => {
        this.box(0, 0, 0, width, height, length + width / 2, colour);
      });
    }

    place(x, y, z, yaw, build) {
      this.transforms.unshift({x, y, z, cos: Math.cos(yaw), sin: Math.sin(yaw)});
      build();
      this.transforms.shift();
    }

    label(x, y, z, width, height, key) {
      this.quad([x - width / 2, y + height, z], [x + width / 2, y + height, z],
        [x + width / 2, y, z], [x - width / 2, y, z], 'ffffff', 1, this.atlas.get(key));
    }
  }

  function shader(gl, type, source) {
    const result = gl.createShader(type);
    gl.shaderSource(result, source);
    gl.compileShader(result);
    if (!gl.getShaderParameter(result, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(result));
    return result;
  }

  class Renderer {
    constructor(canvas, labels) {
      this.canvas = canvas;
      const gl = canvas.getContext('webgl', {antialias: true, alpha: false});
      if (!gl) throw new Error('WebGL is unavailable');
      this.gl = gl;
      const program = gl.createProgram();
      gl.attachShader(program, shader(gl, gl.VERTEX_SHADER, `
        attribute vec3 position;
        attribute vec3 colour;
        attribute vec2 uv;
        uniform vec3 eye;
        uniform vec3 right;
        uniform vec3 up;
        uniform vec3 forward;
        uniform vec2 lens;
        varying vec3 vColour;
        varying vec2 vUV;
        varying float vDistance;
        void main() {
          vec3 relative = position - eye;
          float depth = dot(relative, forward);
          gl_Position = vec4(dot(relative, right) * lens.x, dot(relative, up) * lens.y,
            depth * (70.08 / 69.92) - (11.2 / 69.92), depth);
          vColour = colour;
          vUV = uv;
          vDistance = depth;
        }`));
      gl.attachShader(program, shader(gl, gl.FRAGMENT_SHADER, `
        precision mediump float;
        uniform sampler2D labels;
        varying vec3 vColour;
        varying vec2 vUV;
        varying float vDistance;
        void main() {
          vec3 colour = vColour;
          if (vUV.x >= 0.0) colour *= texture2D(labels, vUV).rgb;
          float haze = smoothstep(10.0, 46.0, vDistance) * .34;
          gl_FragColor = vec4(mix(colour, vec3(.67, .81, .83), haze), 1.0);
        }`));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      this.attributes = ['position', 'colour', 'uv'].map(name => gl.getAttribLocation(program, name));
      this.uniforms = Object.fromEntries(['eye', 'right', 'up', 'forward', 'lens'].map(name => [name, gl.getUniformLocation(program, name)]));
      this.atlas = this.makeAtlas(labels);
      gl.enable(gl.DEPTH_TEST);
      gl.clearColor(.50, .68, .73, 1);
      this.static = this.makeBuffer();
      this.props = this.makeBuffer();
      this.actors = this.makeBuffer();
    }

    makeAtlas(labels) {
      const atlas = new Map();
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1024;
      const ctx = canvas.getContext('2d');
      Object.entries(labels).forEach(([key, [title, subtitle, background = '#1d5056']], index) => {
        const w = 256, h = 80;
        const x = (index % 4) * w, y = Math.floor(index / 4) * h;
        ctx.fillStyle = background;
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = '#eafaf6';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 29px sans-serif';
        ctx.fillText(title, x + w / 2, y + (subtitle ? 28 : 42), w - 18);
        if (subtitle) {
          ctx.fillStyle = '#c5eadf';
          ctx.font = 'bold 15px sans-serif';
          ctx.fillText(subtitle, x + w / 2, y + 57, w - 18);
        }
        const l = (x + 1) / 1024, r = (x + w - 1) / 1024, t = (y + 1) / 1024, b = (y + h - 1) / 1024;
        atlas.set(key, [[l, t], [r, t], [r, b], [l, b]]);
      });
      const gl = this.gl;
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return atlas;
    }

    makeBuffer() {
      return {id: this.gl.createBuffer(), length: 0};
    }

    build(buffer, build, dynamic = false) {
      const gl = this.gl;
      const mesh = new Mesh(this.atlas);
      build(mesh);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer.id);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh.data), dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      buffer.length = mesh.data.length / 8;
    }

    draw(camera) {
      const {canvas, gl, uniforms} = this;
      const scale = Math.min(window.devicePixelRatio || 1, 1.4, 1500 / Math.max(canvas.clientWidth, 1));
      const width = Math.max(1, Math.round(canvas.clientWidth * scale));
      const height = Math.max(1, Math.round(canvas.clientHeight * scale));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const {yaw, pitch, x, y, z} = camera;
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      this.right = [cy, 0, sy];
      this.up = [-sy * sp, cp, cy * sp];
      this.forward = [sy * cp, sp, -cy * cp];
      this.eye = [x, y, z];
      const field = camera.field ?? 1.02;
      const vertical = 1 / Math.tan(field / 2);
      this.lens = [vertical * height / width, vertical];
      gl.uniform3fv(uniforms.eye, this.eye);
      gl.uniform3fv(uniforms.right, this.right);
      gl.uniform3fv(uniforms.up, this.up);
      gl.uniform3fv(uniforms.forward, this.forward);
      gl.uniform2fv(uniforms.lens, this.lens);
      for (const buffer of [this.static, this.props, this.actors]) {
        if (!buffer.length) continue;
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer.id);
        this.attributes.forEach((attribute, i) => {
          gl.enableVertexAttribArray(attribute);
          gl.vertexAttribPointer(attribute, i === 2 ? 2 : 3, gl.FLOAT, false, 32, i * 12);
        });
        gl.drawArrays(gl.TRIANGLES, 0, buffer.length);
      }
    }

    project(x, y, z) {
      const p = [x - this.eye[0], y - this.eye[1], z - this.eye[2]];
      const dot = vector => p[0] * vector[0] + p[1] * vector[1] + p[2] * vector[2];
      const depth = dot(this.forward);
      if (depth < .28) return null;
      const px = dot(this.right) * this.lens[0] / depth;
      const py = dot(this.up) * this.lens[1] / depth;
      if (Math.abs(px) > 1.12 || Math.abs(py) > 1.12) return null;
      return [50 + 50 * px, 50 - 50 * py];
    }
  }

  function clearAt(x, z, colliders, radius = .26) {
    return x >= -11.65 + radius && x <= 11.65 - radius &&
      z >= -9.1 + radius && z <= 9.05 - radius &&
      !colliders.some(([cx, cz, w, d]) => Math.abs(x - cx) < w / 2 + radius && Math.abs(z - cz) < d / 2 + radius);
  }

  function move(player, forward, strafe, dt, colliders, speed = 3.42) {
    const length = Math.max(1, Math.hypot(forward, strafe));
    const step = speed * dt / length;
    const dx = (Math.sin(player.yaw) * forward + Math.cos(player.yaw) * strafe) * step;
    const dz = (-Math.cos(player.yaw) * forward + Math.sin(player.yaw) * strafe) * step;
    if (clearAt(player.x + dx, player.z, colliders)) player.x += dx;
    if (clearAt(player.x, player.z + dz, colliders)) player.z += dz;
  }

  function cameraFor(player, thirdPerson, colliders) {
    const camera = {...player, y: 1.65};
    if (!thirdPerson) return camera;
    camera.y = 2.95;
    camera.pitch = clamp(player.pitch - .22, -.85, .23);
    for (let offset = 2.65; offset > .2; offset -= .25) {
      const x = player.x - Math.sin(player.yaw) * offset + Math.cos(player.yaw) * .38;
      const z = player.z + Math.cos(player.yaw) * offset + Math.sin(player.yaw) * .38;
      if (clearAt(x, z, colliders, .12)) return {...camera, x, z};
    }
    return camera;
  }

  function targetFor(player, candidates, colliders = []) {
    let best = null;
    let bestScore = Infinity;
    for (const target of candidates) {
      const range = distance(player, target);
      if (range > (target.range ?? 2.1)) continue;
      const facing = ((target.x - player.x) * Math.sin(player.yaw) - (target.z - player.z) * Math.cos(player.yaw)) / Math.max(.01, range);
      if (range > .66 && facing < -.2) continue;
      // Interaction points are just in front of props. Exclude a point's own prop from the sight check.
      const blockers = colliders.filter(([x, z, w, d]) => Math.abs(x - target.x) >= w / 2 + .05 || Math.abs(z - target.z) >= d / 2 + .05);
      if (!clearAt((player.x + target.x) / 2, (player.z + target.z) / 2, blockers, 0)) continue;
      const score = range - facing * .9;
      if (score < bestScore) {
        bestScore = score;
        best = target;
      }
    }
    return best;
  }

  return {Renderer, clamp, distance, move, cameraFor, targetFor, clearAt};
})();
