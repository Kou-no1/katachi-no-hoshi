import {Box3, Plane, Ray, Vector3} from 'three';
import type {Block} from '../geometry/blocks';

const floor = new Plane(new Vector3(0, 1, 0), .01);

/** Both renderers use unit cubes, with the back-left floor center at (-1, -1).
 * A side face always selects its own stack. Never pick a column behind it. */
export function pickBlockColumn(ray: Ray, blocks: readonly Block[]): number | null {
  if (ray.direction.y > 1e-8) return null;
  const hit = new Vector3();
  const box = new Box3();
  let nearest = Infinity;
  let index: number | null = null;
  for (const {x, y, z} of blocks) {
    box.min.set(x - 1.5, y, z - 1.5);
    box.max.set(x - .5, y + 1, z - .5);
    if (!ray.intersectBox(box, hit)) continue;
    const distance = hit.distanceToSquared(ray.origin);
    if (distance < nearest) {
      nearest = distance;
      index = z * 3 + x;
    }
  }
  if (index !== null) return index;
  if (ray.direction.y >= -1e-8 || !ray.intersectPlane(floor, hit)) return null;
  const x = Math.floor(hit.x + 1.5), z = Math.floor(hit.z + 1.5);
  return x >= 0 && x < 3 && z >= 0 && z < 3 ? z * 3 + x : null;
}

/** Do not capture events away from OrbitControls. Treat a drag returning to
 * its original point, a second contact or a cancelled gesture as navigation. */
export function listenForBlockTap(host: HTMLElement, pick: (event: PointerEvent) => number | null, edit: (index: number) => void) {
  const abort = new AbortController();
  const opts = {signal: abort.signal, capture: true};
  let tap: {id: number; x: number; y: number; column: number} | undefined;
  const cancel = () => { tap = undefined; };
  const track = (e: PointerEvent) => {
    if (tap && (tap.id !== e.pointerId || Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 7)) cancel();
  };
  host.addEventListener('pointerdown', e => {
    cancel();
    if (!e.isPrimary || e.button !== 0) return;
    const column = pick(e);
    if (column !== null) tap = {id:e.pointerId, x:e.clientX, y:e.clientY, column};
  }, opts);
  host.addEventListener('pointermove', track, opts);
  host.addEventListener('pointercancel', cancel, opts);
  host.addEventListener('lostpointercapture', cancel, opts);
  host.addEventListener('pointerleave', cancel, {signal:abort.signal});
  host.addEventListener('pointerup', e => {
    track(e);
    const index = tap?.column;
    cancel();
    if (index !== undefined) edit(index);
  }, opts);
  return {cancel, dispose: () => abort.abort()};
}
