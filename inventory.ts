export type Item = { name: string; count: number; description?: string };
export type Category = { name: string; items: Item[] };
// User-created category names are nonempty. The empty key holds loose items.
export const UNCATEGORIZED = '';

function named(value: unknown): value is { name: string } {
  return typeof value === 'object' && value !== null && 'name' in value
    && typeof value.name === 'string' && value.name.trim().length > 0;
}

export function validInventory(data: unknown): data is Category[] {
  return Array.isArray(data) && data.every(category =>
    (category?.name === UNCATEGORIZED || named(category)) && Array.isArray(category.items)
    && category.items.every((item: unknown) => named(item) && 'count' in item
      && (!('description' in item) || typeof item.description === 'string')
      && typeof item.count === 'number' && Number.isSafeInteger(item.count) && item.count >= 0));
}

export function adjustCount(items: Item[], name: string, delta: -1 | 1): Item[] {
  return items.map(item => {
    const count = item.count + delta;
    return item.name === name && count >= 0 && Number.isSafeInteger(count)
      ? { ...item, count } : item;
  });
}
