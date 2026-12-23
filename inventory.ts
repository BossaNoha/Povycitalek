export type Item = { name: string; count: number; description?: string };
export type Recipe = { name: string; ingredients: { name: string; count: number }[] };

export function nameKey(name: string) {
  return name.trim().normalize('NFC').toLowerCase();
}

export function ingredientStock(categories: Category[]) {
  const stock = new Map<string, number>();
  const ingredients = categories.find(group => group.resource === 'ingredience');
  for (const item of ingredients?.items ?? []) {
    const key = nameKey(item.name);
    stock.set(key, (stock.get(key) ?? 0) + item.count);
  }
  return stock;
}

export function validRecipes(data: unknown): data is Recipe[] {
  return Array.isArray(data) && data.every(recipe =>
    named(recipe) && 'ingredients' in recipe && Array.isArray(recipe.ingredients)
    && recipe.ingredients.length > 0 && recipe.ingredients.every(item =>
      named(item) && 'count' in item && typeof item.count === 'number'
      && Number.isSafeInteger(item.count) && item.count > 0));
}
export const OPTIONAL = ['ingredience', 'součástky'] as const;
export type Resource = typeof OPTIONAL[number];
export type Category = { name: string; items: Item[]; resource?: Resource };
export const BASIC = { ingredience: 'Basic ingredience', součástky: 'Basic součástky' };

export function total(items: Item[]) {
  return items.reduce((sum, item) => sum + item.count, 0);
}
// User-created category names are nonempty. The empty key holds loose items.
export const UNCATEGORIZED = '';

function named(value: unknown): value is { name: string } {
  return typeof value === 'object' && value !== null && 'name' in value
    && typeof value.name === 'string' && value.name.trim().length > 0;
}

export function validInventory(data: unknown): data is Category[] {
  if (!Array.isArray(data)) return false;
  const resources = new Set<Resource>();
  return data.every(category => {
    if (category?.resource !== undefined) {
      const key: Resource = category.resource;
      if (!OPTIONAL.includes(key) || resources.has(key) || category.items?.[0]?.name !== BASIC[key]) return false;
      resources.add(key);
    }
    return (
    (category?.name === UNCATEGORIZED || named(category)) && Array.isArray(category.items)
    && category.items.every((item: unknown) => named(item) && 'count' in item
      && (!('description' in item) || typeof item.description === 'string')
      && typeof item.count === 'number' && Number.isSafeInteger(item.count) && item.count >= 0)
    );
  });
}

export function adjustCount(items: Item[], name: string, delta: -1 | 1): Item[] {
  return items.map(item => {
    const count = item.count + delta;
    return item.name === name && count >= 0 && Number.isSafeInteger(count)
      ? { ...item, count } : item;
  });
}
