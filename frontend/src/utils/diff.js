// Compute a human-readable diff between two JSON Schema objects
export function computeSchemaDiff(oldSchema, newSchema) {
  if (!oldSchema) return [];

  const diffs = [];

  const oldProps = (oldSchema.properties) || {};
  const newProps = (newSchema.properties) || {};

  const allKeys = new Set([...Object.keys(oldProps), ...Object.keys(newProps)]);

  for (const key of allKeys) {
    if (!(key in oldProps) && key in newProps) {
      diffs.push({ type: 'added', key, value: newProps[key] });
    } else if (key in oldProps && !(key in newProps)) {
      diffs.push({ type: 'removed', key, value: oldProps[key] });
    } else {
      const oldStr = JSON.stringify(oldProps[key]);
      const newStr = JSON.stringify(newProps[key]);
      if (oldStr !== newStr) {
        diffs.push({ type: 'modified', key, oldValue: oldProps[key], newValue: newProps[key] });
      }
    }
  }

  // Check title/description changes
  if (oldSchema.title !== newSchema.title) {
    diffs.push({ type: 'modified', key: 'title', oldValue: oldSchema.title, newValue: newSchema.title });
  }

  // Check required changes
  const oldReq = new Set(oldSchema.required || []);
  const newReq = new Set(newSchema.required || []);
  for (const r of newReq) {
    if (!oldReq.has(r)) diffs.push({ type: 'added', key: `required:${r}`, value: r });
  }
  for (const r of oldReq) {
    if (!newReq.has(r)) diffs.push({ type: 'removed', key: `required:${r}`, value: r });
  }

  return diffs;
}
