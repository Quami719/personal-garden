export function gardenWeights(
  sparks,
  threads,
  { dimension = "all", anchor = null, time = null } = {},
) {
  const result = new Map(),
    byId = new Map(sparks.map((i) => [i.id, []]));
  for (const e of threads) {
    byId.get(e.source)?.push(e);
    byId.get(e.target)?.push(e);
  }
  const reference = time ?? Math.max(0, ...sparks.map((i) => i.created));
  for (const spark of sparks) {
    const links = byId.get(spark.id) || [],
      key = dimension === "all" ? "strength" : dimension;
    const direct = anchor
      ? links.find((e) => e.source === anchor || e.target === anchor)
      : null;
    const values = links
      .map((e) => e[key])
      .sort((a, b) => b - a)
      .slice(0, 5);
    const association = values.length
      ? values.reduce((a, b) => a + b, 0) / values.length
      : 0;
    const visits = Math.min(
      1,
      Math.log1p(
        new Set((spark.visits || []).map((t) => Math.floor(t / 1800000))).size,
      ) / Math.log(21),
    );
    const score = anchor
      ? spark.id === anchor
        ? 1
        : direct?.[key] || 0
      : dimension === "temporal"
        ? Math.exp(-Math.abs(spark.created - reference) / 64800000)
        : dimension === "behavioral"
          ? association * 0.75 + visits * 0.25
          : dimension === "all"
            ? association * 0.7 +
              Math.min(1, links.reduce((n, e) => n + e.strength, 0) / 12) *
                0.15 +
              visits * 0.15
            : association;
    const tier = score >= 0.75 ? 4 : score >= 0.5 ? 3 : score >= 0.25 ? 2 : 1;
    const reason = anchor
      ? spark.id === anchor
        ? "Selected item"
        : `${Math.round(score * 100)}% ${dimension === "all" ? "relationship strength" : dimension + " association"} to selected item`
      : dimension === "all"
        ? `Relationships ${Math.round(association * 100)}% · ${new Set((spark.visits || []).map((t) => Math.floor(t / 1800000))).size} visit periods`
        : dimension === "temporal"
          ? "Proximity to the selected period or latest save"
          : dimension === "behavioral"
            ? `Recurring associations ${Math.round(association * 100)}% · visit history`
            : `${Math.round(score * 100)}% aggregate ${dimension} similarity`;
    result.set(spark.id, { score, tier, reason });
  }
  const tierFor=score=>score>=.75?4:score>=.5?3:score>=.25?2:1;
  // Cluster only the presentation tiers, preserving the actual relationship
  // scores. A narrow band of evidence must not span extreme visual treatments.
  const ordered=[...result.values()].sort((a,b)=>a.score-b.score);
  for(let start=0;start<ordered.length;){let end=start+1;while(end<ordered.length&&ordered[end].score-ordered[start].score<=.08)end++;const group=ordered.slice(start,end),mean=group.reduce((sum,value)=>sum+value.score,0)/group.length,tier=tierFor(mean);for(const value of group)value.tier=tier;start=end;}
  return result;
}
// Place variable-width cards into the lowest contiguous columns. Input order is stable.
export function packCards(cards, columns, unit, gap) {
  const heights = Array(columns).fill(0);
  const positions = cards.map(({ span, height }) => {
    span = Math.min(columns, span);
    let best = 0,
      y = Infinity;
    for (let c = 0; c <= columns - span; c++) {
      const top = Math.max(...heights.slice(c, c + span));
      if (top < y) {
        y = top;
        best = c;
      }
    }
    for (let c = best; c < best + span; c++) heights[c] = y + height + gap;
    return { x: best * (unit + gap), y };
  });
  return { positions, height: Math.max(0, ...heights) - gap };
}
