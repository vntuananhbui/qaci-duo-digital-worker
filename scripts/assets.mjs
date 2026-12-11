// Shared mascot sets: assets/mascots/<name>/ holds one avatar and optional state images; a worker names the set it
// uses in worker.yaml (`appearance.mascot`) and never carries image files of its own. See FORMAT.md, "Appearance".
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse as parseYaml } from "yaml";

const MASCOT_NAME = "[a-z0-9]+(?:-[a-z0-9]+)*";
export const MASCOT_FILE = new RegExp(`^assets\\/mascots\\/(${MASCOT_NAME})\\/(avatar\\.(?:webp|png)|cover\\.(?:webp|png|jpg)|(?:idle|working|thinking|success|waiting)\\.webp|mascot\\.yaml)$`);
/** Any path under assets/mascots/, allowed or not, so a stray file is reported instead of silently skipped. */
const UNDER_MASCOTS = new RegExp(`^assets\\/mascots\\/(${MASCOT_NAME})\\/`);
export const MASCOT_STATES = ["idle", "working", "thinking", "success", "waiting"];
const KB = 1024;
const LIMITS = { avatar: 64 * KB, cover: 200 * KB, state: 400 * KB };
const MIME = { webp: "image/webp", png: "image/png", jpg: "image/jpeg" };

/** The image type from its first bytes, never from the file name. */
export function imageType(bytes) {
  if (bytes.length >= 12 && bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP") return "webp";
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  return null;
}

/** Width and height read from a WebP (VP8, VP8L or VP8X) or PNG header; null when the header is not understood. */
export function imageSize(bytes) {
  const type = imageType(bytes);
  if (type === "png" && bytes.length >= 24) return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  if (type !== "webp" || bytes.length < 30) return null;
  const chunk = bytes.toString("latin1", 12, 16);
  if (chunk === "VP8X") return { width: 1 + bytes.readUIntLE(24, 3), height: 1 + bytes.readUIntLE(27, 3) };
  if (chunk === "VP8 ") return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
  if (chunk === "VP8L") {
    const bits = bytes.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  return null;
}

/** One loop of an animated WebP in milliseconds (the sum of its ANMF frame durations); 0 for a still image. */
export function animationMs(bytes) {
  if (imageType(bytes) !== "webp") return 0;
  let total = 0;
  for (let at = 12; at + 8 <= bytes.length;) {
    const size = bytes.readUInt32LE(at + 4);
    if (bytes.toString("latin1", at, at + 4) === "ANMF" && at + 8 + 16 <= bytes.length) total += bytes.readUIntLE(at + 8 + 12, 3);
    at += 8 + size + (size % 2);
  }
  return total;
}
export const MAX_LOOP_MS = 4000;

const role = (file) => (file.startsWith("avatar.") ? "avatar" : file.startsWith("cover.") ? "cover" : file === "mascot.yaml" ? "meta" : "state");

/**
 * Mascot sets found among repository paths: { sets: Map<name, {files: Map<file, path>}>, errors }.
 * `read(path)` returns a file's bytes (a Buffer); the default reads from `root`.
 */
export function loadMascots(root, paths, read = (path) => readFileSync(join(root, path))) {
  const errors = [];
  const sets = new Map();
  for (const path of paths.filter((file) => UNDER_MASCOTS.test(file)).sort()) {
    const match = MASCOT_FILE.exec(path);
    if (!match) {
      errors.push(`${path}: not a mascot file; a set holds avatar.webp or avatar.png, cover.webp/png/jpg, idle/working/thinking/success/waiting.webp and mascot.yaml`);
      continue;
    }
    const [, name, file] = match;
    const set = sets.get(name) ?? { files: new Map() };
    sets.set(name, set);
    const kind = role(file);
    const bytes = read(path);
    if (kind === "meta") {
      let meta;
      try {
        meta = parseYaml(bytes.toString("utf8"));
      } catch {
        errors.push(`${path}: cannot be read as YAML`);
        continue;
      }
      if (!meta || typeof meta !== "object" || typeof meta.name !== "string" || typeof meta.author !== "string" || typeof meta.color !== "string") {
        errors.push(`${path}: needs name, color and author`);
      }
      continue;
    }
    if ([...set.files.keys()].some((other) => role(other) === kind && kind !== "state")) {
      errors.push(`${path}: the set "${name}" already has a ${kind}; keep one`);
      continue;
    }
    const type = imageType(bytes);
    const expected = file.split(".").pop();
    if (type !== expected) {
      errors.push(`${path}: the file content is ${type ? type.toUpperCase() : "not an image"}, not ${expected.toUpperCase()}`);
      continue;
    }
    if (bytes.length > LIMITS[kind]) errors.push(`${path}: ${Math.ceil(bytes.length / KB)} KB is over the ${LIMITS[kind] / KB} KB limit for a ${kind === "state" ? "state image" : kind}`);
    if (kind !== "cover") {
      const size = imageSize(bytes);
      if (!size) errors.push(`${path}: the image size cannot be read from its header`);
      else if (size.width !== size.height) errors.push(`${path}: must be square, not ${size.width}×${size.height}`);
      else if (size.width < 256 || size.width > 512) errors.push(`${path}: must be 256 to 512 pixels wide, not ${size.width}`);
    }
    if (kind === "state" && animationMs(bytes) > MAX_LOOP_MS) errors.push(`${path}: one loop lasts ${(animationMs(bytes) / 1000).toFixed(1)} s; keep it at most ${MAX_LOOP_MS / 1000} s`);
    set.files.set(file, path);
  }
  for (const [name, set] of sets) {
    if (![...set.files.keys()].some((file) => role(file) === "avatar")) errors.push(`assets/mascots/${name}/: every mascot set needs avatar.webp or avatar.png`);
  }
  return { sets, errors };
}

/** What the catalog lists for a set: repository paths of its avatar, cover and state images. */
export function mascotAssets(set) {
  const find = (prefix) => [...set.files.entries()].find(([file]) => file.startsWith(prefix))?.[1];
  const mascot = Object.fromEntries(MASCOT_STATES.map((state) => [state, set.files.get(`${state}.webp`)]).filter(([, path]) => path));
  return {
    avatar: find("avatar."),
    ...(find("cover.") ? { cover: find("cover.") } : {}),
    ...(Object.keys(mascot).length ? { mascot } : {}),
  };
}

/** The avatar embedded in a package: { mime, data, crop } with base64 data (QACI Duo's package avatarSchema). */
export function avatarImage(set, read) {
  const path = mascotAssets(set).avatar;
  const bytes = read(path);
  // QACI Duo requires a crop; a mascot is drawn to fit a round frame.
  return { mime: MIME[imageType(bytes)], data: bytes.toString("base64"), crop: "circle" };
}

/** Bytes of every image of the sets in `names`, for copying into the published library. */
export function mascotFilesToPublish(sets, names, read) {
  return [...new Set(names)].flatMap((name) => {
    const set = sets.get(name);
    return set ? [...set.files.entries()].filter(([file]) => role(file) !== "meta").map(([, path]) => ({ path, content: read(path) })) : [];
  });
}

export const isBinaryAsset = (path) => MASCOT_FILE.test(path) && !path.endsWith(".yaml");

/** The `assets` and `avatar` options of workerLibraryFiles() for a worker, from the mascot set it names (or none). */
export function libraryAssets(name, sets, read) {
  const set = name ? sets.get(name) : undefined;
  return set ? { assets: mascotAssets(set), avatar: avatarImage(set, read) } : {};
}
