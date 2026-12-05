// Frozen pre-refinement reference, evaluation only. Source snapshot 9bbb907b84ceca167222de5e4fd2a98a11511c3520ad3d20fda373117b866928.
import {hash} from '../../src/engine.js';
export function placeSpark(item, items, edges) {
  const neighbors = edges
    .filter((e) => e.source === item.id || e.target === item.id)
    .slice(0, 3)
    .map((e) => ({
      edge: e,
      item: items.find(
        (i) => i.id === (e.source === item.id ? e.target : e.source),
      ),
    }))
    .filter((x) => x.item);
  const n = hash(item.id),
    angle = (n % 6283) / 1000;
  const total = neighbors.reduce((v, x) => v + x.edge.strength, 0);
  const center = neighbors.length
    ? [0, 1, 2].map(
        (k) =>
          neighbors.reduce(
            (v, x) => v + x.item.position[k] * x.edge.strength,
            0,
          ) / total,
      )
    : [Math.cos(angle) * 65, Math.sin(angle * 1.31) * 45, (n % 100) - 50];
  const spread = 12 + (hash(item.id + "spread") % 160) / 10;
  let position = center.map((v, k) => v + Math.sin(angle + k * 2.1) * spread);
  for (
    let attempt = 0;
    attempt < 8 &&
    items.some(
      (i) => Math.hypot(...position.map((v, k) => v - i.position[k])) < 5,
    );
    attempt++
  )
    position = center.map(
      (v, k) =>
        v +
        Math.sin(angle + attempt * 0.73 + k * 1.91) * (spread + attempt * 3),
    );
  return position;
}
