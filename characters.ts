import * as SecureStore from 'expo-secure-store';
import { BASIC, OPTIONAL, total, validInventory, validRecipes, type Category, type Recipe, type Resource } from './inventory';

const OPTIONS = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
const ROSTER_KEY = 'dnd-roster';
const DEFAULTS = { mana: 0, 'cestovní jídlo': 0, ingredience: 0, součástky: 0 };
const INITIAL = {
  ...DEFAULTS,
  'maximum many': 0,
  zlaté: 0, stříbrné: 0, měděné: 0,
  síla: 0, obratnost: 0, odolnost: 0, inteligence: 0,
  charisma: 0, zručnost: 0, vůle: 0, postřeh: 0,
};
export type Values = typeof INITIAL;
export type Attribute = keyof Values;

const COINS = ['měděné', 'stříbrné', 'zlaté'] as const;

export function adjustValues(values: Values, key: Attribute, delta: -1 | 1): Values {
  if ((key === 'ingredience' || key === 'součástky') && delta < 0 && values[key] <= 0) return values;
  const index = COINS.findIndex(coin => coin === key);
  if (index < 0) {
    const value = values[key] + delta;
    if (key === 'mana' && (value < 0 || value > values['maximum many'])) return values;
    if (key === 'maximum many' && value < 0) return values;
    return Number.isSafeInteger(value) ? { ...values, [key]: value } : values;
  }

  // Carry or borrow one denomination at a time without multiplying the gold balance.
  const next = { ...values };
  for (let i = index; i < COINS.length; i++) {
    const coin = COINS[i];
    const amount = next[coin] + delta;
    if (!Number.isSafeInteger(amount)) return values;
    if (coin === 'zlaté') {
      if (amount < 0 && delta < 0) return values;
      next[coin] = amount;
      break;
    }
    if (amount >= 0 && amount < 10) {
      next[coin] = amount;
      break;
    }
    next[coin] = amount - 10 * delta;
  }
  return next;
}
type Character = {
  bookEnabled: boolean;
  recipes: Recipe[];
  categorized: boolean;
  inventory: Category[];
  values: Values;
  enabled: Record<typeof OPTIONAL[number], boolean>;
};
type Roster = { names: string[]; active: number; ids: number[]; nextId: number };
export type Session = Roster & { character: Character };

// Keep the basic count in values for manual edits. Custom items live only in inventory.
function syncResources(character: Character): Character {
  const inventory = [...character.inventory];
  const values = { ...character.values };
  for (const key of OPTIONAL) {
    values[key] = Math.max(0, values[key]);
    const index = inventory.findIndex(group => group.resource === key);
    if (index < 0 && !character.enabled[key]) continue;
    const group = inventory[index];
    const basic = { ...group?.items[0], name: BASIC[key], count: values[key] };
    const items = [basic, ...(group?.items.slice(1) ?? [])];
    if (!Number.isSafeInteger(total(items))) throw new Error('Příliš mnoho položek.');
    if (group) inventory[index] = { ...group, items };
    else {
      let name = key === 'ingredience' ? 'Ingredience' : 'Součástky';
      const title = name;
      let suffix = 1;
      while (inventory.some(entry => entry.name.toLowerCase() === name.toLowerCase())) {
        name = title + ' (počítadlo ' + suffix++ + ')';
      }
      inventory.push({ name, resource: key, items });
    }
  }
  return { ...character, inventory, values };
}

export function resourceTotal(character: Character, key: Resource) {
  const group = character.inventory.find(entry => entry.resource === key);
  return group ? total(group.items) : character.values[key];
}

export function withInventory(character: Character, inventory: Category[]): Character {
  if (!validInventory(inventory)) throw new Error('Neplatný inventář.');
  const values = { ...character.values };
  for (const previous of character.inventory) {
    if (!previous.resource) continue;
    const group = inventory.find(entry => entry.resource === previous.resource);
    if (!group || group.name !== previous.name) throw new Error('Chráněná kategorie.');
    values[previous.resource] = group.items[0].count;
  }
  return { ...character, inventory, values };
}

function freshCharacter(): Character {
  return { bookEnabled: false, recipes: [], categorized: true, inventory: [],
    values: { ...INITIAL }, enabled: { ingredience: false, součástky: false } };
}

function readCharacter(index: number): Character {
  const stored = SecureStore.getItem(`dnd-character-${index}`, OPTIONS);
  let character: Character;
  if (stored === null && index === 0) {
    // The original single-character save belongs to the first character.
    const legacy = SecureStore.getItem('dnd-attributes', OPTIONS);
    character = freshCharacter();
    if (legacy !== null) character.values = { ...DEFAULTS, peníze: 0, ...JSON.parse(legacy) };
  } else {
    if (stored === null) throw new Error('Chybí postava.');
    character = { bookEnabled: false, recipes: [], categorized: true, inventory: [], ...JSON.parse(stored) };
  }
  // Both older save formats used a single balance.
  if ('peníze' in character.values) {
    const { peníze, ...values } = character.values;
    if (typeof peníze !== 'number') throw new Error('Neplatný zůstatek.');
    character.values = { ...values, zlaté: peníze, stříbrné: 0, měděné: 0 };
  }
  const values = character.values;
  if (values['maximum many'] === undefined && Number.isSafeInteger(values.mana)) {
    values.mana = Math.max(0, values.mana);
    values['maximum many'] = values.mana;
  }
  if (typeof character.categorized !== 'boolean' || !validInventory(character.inventory)
      || typeof character.bookEnabled !== 'boolean' || !validRecipes(character.recipes)
      || values.mana < 0 || values.mana > values['maximum many']
      || !(Object.keys(INITIAL) as Attribute[]).every(key => Number.isSafeInteger(character.values[key]))
      || !OPTIONAL.every(key => typeof character.enabled[key] === 'boolean')) {
    throw new Error('Neplatná data postavy.');
  }
  // Normalize balances saved before automatic exchange was introduced.
  const coins = character.values;
  for (const [small, large] of [['měděné', 'stříbrné'], ['stříbrné', 'zlaté']] as const) {
    const carry = Math.floor(coins[small] / 10);
    coins[large] += carry;
    if (!Number.isSafeInteger(coins[large])) throw new Error('Zůstatek je příliš vysoký.');
    coins[small] = ((coins[small] % 10) + 10) % 10;
  }
  return syncResources(character);
}

export function loadSession(): Session {
  const stored = SecureStore.getItem(ROSTER_KEY, OPTIONS);
  const roster: Roster = stored === null ? { names: ['Postava 1'], active: 0 } : JSON.parse(stored);
  if (!Array.isArray(roster.names) || !roster.names.every(name => typeof name === 'string' && name.trim())
      || !Number.isInteger(roster.active) || !roster.names[roster.active]) {
    throw new Error('Neplatný seznam postav.');
  }
  // Legacy rosters used the list position as the storage key.
  const ids = roster.ids === undefined ? roster.names.map((_, i) => i) : roster.ids;
  const nextId = roster.nextId ?? ids.length;
  if (!Array.isArray(ids) || ids.length !== roster.names.length || new Set(ids).size !== ids.length
      || !Number.isSafeInteger(nextId) || !ids.every(id => Number.isSafeInteger(id) && id >= 0 && id < nextId)) {
    throw new Error('Neplatné identifikátory postav.');
  }
  return { ...roster, ids, nextId, character: readCharacter(ids[roster.active]) };
}

export function saveCharacter(session: Session, character: Character): Session {
  character = syncResources(character);
  // Clamp only on save so temporarily lowering the draft limit doesn't spend mana.
  const { values } = character;
  if (values.mana > values['maximum many']) {
    character = { ...character, values: { ...values, mana: values['maximum many'] } };
  }
  const id = session.ids[session.active];
  SecureStore.setItem(`dnd-character-${id}`, JSON.stringify(character), OPTIONS);
  return { ...session, character };
}

function publish(session: Session): Session {
  const { names, active, ids, nextId } = session;
  SecureStore.setItem(ROSTER_KEY, JSON.stringify({ names, active, ids, nextId }), OPTIONS);
  return session;
}

export function selectCharacter(session: Session, active: number): Session {
  return publish({ ...session, active, character: readCharacter(session.ids[active]) });
}

export function addCharacter(session: Session, name: string): Session {
  const character = freshCharacter();
  return publish(saveCharacter({
    names: [...session.names, name], active: session.names.length, character,
    ids: [...session.ids, session.nextId], nextId: session.nextId + 1,
  }, character));
}

export function removeCharacter(session: Session): Session {
  const { active, ids, names } = session;
  const removed = ids[active];
  // Commit the replacement before deleting anything. Never reuse a retired key.
  const next = names.length === 1
    ? addCharacter({ ...session, names: [], ids: [] }, 'Postava 1')
    : selectCharacter({
        ...session,
        names: names.filter((_, i) => i !== active),
        ids: ids.filter((_, i) => i !== active),
      }, Math.min(active, names.length - 2));
  const keys = [`dnd-character-${removed}`];
  if (removed === 0) keys.push('dnd-attributes');
  for (const key of keys) {
    SecureStore.deleteItemAsync(key, OPTIONS).catch(() => console.warn('Nepodařilo se vyčistit úložiště postavy.'));
  }
  return next;
}
