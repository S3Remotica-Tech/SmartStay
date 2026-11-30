// Shared pure helpers for the Lists & categories v2 screens.

export const fold = (text) => String(text || "").trim().toLowerCase();

/** True when `name` is already used by another item (case and spaces ignored). */
export function isDuplicateName(name, items, exceptId) {
  const wanted = fold(name);
  return items.some((item) => item.id !== exceptId && fold(item.name) === wanted);
}

/** Items whose name contains the query (case-insensitive). */
export const filterByName = (items, query) => {
  const wanted = fold(query);
  return wanted ? items.filter((item) => fold(item.name).includes(wanted)) : items;
};

/** Starter names not yet used. */
export const unusedNames = (names, items) => names.filter((name) => !isDuplicateName(name, items));

/** "1 vendor category", "3 vendor categories". */
export const countLabel = (count, one, many) => `${count} ${count === 1 ? one : many}`;
