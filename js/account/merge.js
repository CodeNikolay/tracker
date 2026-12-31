/*
 * Combines two versions of a document that were changed independently, for example a meal logged
 * on the phone and a habit ticked on the laptop. Used for the account and for backups.
 */

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const isListWithIds = (value) =>
  Array.isArray(value) && value.every((item) => isPlainObject(item) && item.id !== undefined);

/** Compares contents, the order of the fields does not matter. */
function isEqual(first, second) {
  if (first === second) return true;
  if (Array.isArray(first) && Array.isArray(second)) {
    return first.length === second.length && first.every((item, i) => isEqual(item, second[i]));
  }
  if (!isPlainObject(first) || !isPlainObject(second)) return false;
  const names = Object.keys(first);
  return (
    names.length === Object.keys(second).length &&
    names.every((name) => Object.hasOwn(second, name) && isEqual(first[name], second[name]))
  );
}

/**
 * `base` is the last version that both have in common, undefined if there is none. What only one
 * side has changed is taken over. If both changed the same value, `preferred` wins; something
 * deleted on one side and changed on the other stays.
 */
function mergeVersions(base, preferred, other) {
  if (isEqual(preferred, other) || isEqual(other, base)) return preferred;
  if (isEqual(preferred, base)) return other;
  if (preferred === undefined) return other;
  if (other === undefined) return preferred;

  if (isPlainObject(preferred) && isPlainObject(other)) {
    return mergeObjects(isPlainObject(base) ? base : {}, preferred, other);
  }
  if (isListWithIds(preferred) && isListWithIds(other)) {
    const byId = (list) => Object.fromEntries(list.map((item) => [`#${item.id}`, item]));
    const merged = mergeObjects(
      byId(isListWithIds(base) ? base : []),
      byId(preferred),
      byId(other),
    );
    return Object.values(merged);
  }
  return preferred;
}

function mergeObjects(base, preferred, other) {
  const merged = {};
  for (const name of new Set([...Object.keys(other), ...Object.keys(preferred)])) {
    const value = mergeVersions(base[name], preferred[name], other[name]);
    if (value !== undefined) merged[name] = value;
  }
  return merged;
}

/** A running study session is one unit, half of one and half of another would make no sense. */
function mergeDocuments(id, base, preferred, other) {
  if (id === 'timer') return isEqual(preferred, base) ? other : preferred;
  return mergeVersions(base, preferred, other);
}
