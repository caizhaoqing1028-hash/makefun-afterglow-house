// Reads the furniture models (binary glTF, made by art/*.py) into three.js meshes: node tree,
// positions, normals, UVs, vertex colours, and PBR materials with their packed textures,
// tiling transforms and emissive strength. Only what the house's own models use is read.
import * as THREE from 'three';

const COMPONENT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const WRAP = { 33071: THREE.ClampToEdgeWrapping, 33648: THREE.MirroredRepeatWrapping, 10497: THREE.RepeatWrapping };

/** Splits a .glb into its JSON and its binary chunk. */
function chunks(buffer) {
  const view = new DataView(buffer);
  if (view.getUint32(0, true) !== 0x46546c67) throw new Error('not a binary glTF');
  let offset = 12;
  let json = null;
  let bin = null;
  while (offset < view.byteLength) {
    const length = view.getUint32(offset, true);
    const type = view.getUint32(offset + 4, true);
    const body = buffer.slice(offset + 8, offset + 8 + length);
    if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(body));
    else if (type === 0x004e4942) bin = body;
    offset += 8 + length;
  }
  return { json, bin };
}

/** A typed array of one accessor, de-interleaved and de-normalised. */
function accessor(gltf, bin, index) {
  const acc = gltf.accessors[index];
  const view = gltf.bufferViews[acc.bufferView];
  const Type = COMPONENT[acc.componentType];
  const width = WIDTH[acc.type];
  const stride = view.byteStride && view.byteStride !== width * Type.BYTES_PER_ELEMENT ? view.byteStride : 0;
  const start = (view.byteOffset ?? 0) + (acc.byteOffset ?? 0);
  let array;
  if (!stride) array = new Type(bin, start, acc.count * width);
  else {
    array = new Type(acc.count * width);
    const src = new DataView(bin);
    const get = { 5126: 'getFloat32', 5125: 'getUint32', 5123: 'getUint16', 5121: 'getUint8', 5122: 'getInt16', 5120: 'getInt8' }[acc.componentType];
    for (let i = 0; i < acc.count; i += 1) {
      for (let k = 0; k < width; k += 1) array[i * width + k] = src[get](start + i * stride + k * Type.BYTES_PER_ELEMENT, true);
    }
  }
  return { array, width, normalized: !!acc.normalized };
}

async function decodeImages(gltf, bin) {
  return Promise.all((gltf.images ?? []).map(async (img) => {
    const view = gltf.bufferViews[img.bufferView];
    const bytes = new Uint8Array(bin, view.byteOffset ?? 0, view.byteLength);
    const blob = new Blob([bytes], { type: img.mimeType ?? 'image/png' });
    return createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  }));
}

function textureFor(gltf, bitmaps, ref, colour) {
  if (!ref) return null;
  const def = gltf.textures[ref.index];
  const tex = new THREE.Texture(bitmaps[def.source]);
  tex.flipY = false;
  tex.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  const sampler = def.sampler !== undefined ? gltf.samplers[def.sampler] : {};
  tex.wrapS = WRAP[sampler.wrapS] ?? THREE.RepeatWrapping;
  tex.wrapT = WRAP[sampler.wrapT] ?? THREE.RepeatWrapping;
  tex.anisotropy = 4;
  const tr = ref.extensions?.KHR_texture_transform;
  if (tr) {
    if (tr.scale) tex.repeat.set(tr.scale[0], tr.scale[1]);
    if (tr.offset) tex.offset.set(tr.offset[0], tr.offset[1]);
    if (tr.rotation) tex.rotation = tr.rotation;
  }
  tex.needsUpdate = true;
  return tex;
}

function buildMaterial(gltf, bitmaps, index, hasColours) {
  const def = gltf.materials?.[index] ?? {};
  const pbr = def.pbrMetallicRoughness ?? {};
  const m = new THREE.MeshStandardMaterial();
  const base = pbr.baseColorFactor ?? [1, 1, 1, 1];
  m.color.setRGB(base[0], base[1], base[2], THREE.LinearSRGBColorSpace);
  m.opacity = base[3];
  m.metalness = pbr.metallicFactor ?? 1;
  m.roughness = pbr.roughnessFactor ?? 1;
  m.map = textureFor(gltf, bitmaps, pbr.baseColorTexture, true);
  const mr = textureFor(gltf, bitmaps, pbr.metallicRoughnessTexture, false);
  if (mr) {
    m.roughnessMap = mr;
    m.metalnessMap = mr;
  }
  m.normalMap = textureFor(gltf, bitmaps, def.normalTexture, false);
  if (def.normalTexture?.scale) m.normalScale.set(def.normalTexture.scale, def.normalTexture.scale);
  const e = def.emissiveFactor ?? [0, 0, 0];
  m.emissive.setRGB(e[0], e[1], e[2], THREE.LinearSRGBColorSpace);
  m.emissiveMap = textureFor(gltf, bitmaps, def.emissiveTexture, true);
  m.emissiveIntensity = def.extensions?.KHR_materials_emissive_strength?.emissiveStrength ?? 1;
  const transmission = def.extensions?.KHR_materials_transmission?.transmissionFactor ?? 0;
  if (def.alphaMode === 'BLEND' || transmission > 0.5) {
    m.transparent = true;
    m.depthWrite = false;
    if (transmission > 0.5) {
      // Glass: mostly see-through, a dark tint and a sharp highlight where the torch catches it.
      m.opacity = Math.min(m.opacity, 0.14);
      m.color.multiplyScalar(0.5);
      m.roughness = Math.min(m.roughness, 0.08);
      m.metalness = 0;
      m.userData.glass = true;
    }
  }
  if (def.alphaMode === 'MASK') m.alphaTest = def.alphaCutoff ?? 0.5;
  m.side = def.doubleSided ? THREE.DoubleSide : THREE.FrontSide;
  m.vertexColors = hasColours;
  m.name = def.name ?? '';
  return m;
}

function buildNode(gltf, bin, bitmaps, index, materials) {
  const def = gltf.nodes[index];
  const node = new THREE.Group();
  node.name = def.name ?? '';
  if (def.matrix) new THREE.Matrix4().fromArray(def.matrix).decompose(node.position, node.quaternion, node.scale);
  if (def.translation) node.position.fromArray(def.translation);
  if (def.rotation) node.quaternion.fromArray(def.rotation);
  if (def.scale) node.scale.fromArray(def.scale);
  if (def.mesh !== undefined) {
    for (const prim of gltf.meshes[def.mesh].primitives) {
      const geo = new THREE.BufferGeometry();
      const names = { POSITION: 'position', NORMAL: 'normal', TEXCOORD_0: 'uv', COLOR_0: 'color' };
      for (const [key, name] of Object.entries(names)) {
        if (prim.attributes[key] === undefined) continue;
        const a = accessor(gltf, bin, prim.attributes[key]);
        geo.setAttribute(name, new THREE.BufferAttribute(a.array, a.width, a.normalized));
      }
      if (prim.indices !== undefined) {
        const a = accessor(gltf, bin, prim.indices);
        geo.setIndex(new THREE.BufferAttribute(a.array, 1));
      }
      if (!geo.attributes.normal) geo.computeVertexNormals();
      const hasColours = !!geo.attributes.color;
      const key = `${prim.material}:${hasColours}`;
      if (!materials.has(key)) materials.set(key, buildMaterial(gltf, bitmaps, prim.material, hasColours));
      const mesh = new THREE.Mesh(geo, materials.get(key));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.name = node.name;
      node.add(mesh);
    }
  }
  for (const child of def.children ?? []) node.add(buildNode(gltf, bin, bitmaps, child, materials));
  return node;
}

/** Loads a .glb from `url` into a three.js group (its default scene). */
export async function readGlb(url) {
  const response = await fetch(url);
  const { json, bin } = chunks(await response.arrayBuffer());
  const bitmaps = await decodeImages(json, bin);
  const scene = json.scenes[json.scene ?? 0];
  const root = new THREE.Group();
  const materials = new Map();
  for (const n of scene.nodes) root.add(buildNode(json, bin, bitmaps, n, materials));
  return root;
}
