import * as SecureStore from 'expo-secure-store';
import { validInventory, type Category } from './inventory';

const OPTIONS = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
const ROSTER_KEY = 'dnd-roster';
export const OPTIONAL = ['ingredience', 'součástky'] as const;
const DEFAULTS = {
  mana: 0, peníze: 0, 'cestovní jídlo': 0, ingredience: 0, součástky: 0,
};
const INITIAL = {
  ...DEFAULTS,
  síla: 0, obratnost: 0, odolnost: 0, inteligence: 0,
  charisma: 0, zručnost: 0, vůle: 0, postřeh: 0,
};
export type Values = typeof INITIAL;
export type Attribute = keyof Values;
type Character = {
  inventory: Category[];
  values: Values;
  enabled: Record<typeof OPTIONAL[number], boolean>;
};
type Roster = { names: string[]; active: number };
export type Session = Roster & { character: Character };

function freshCharacter(): Character {
  return { inventory: [], values: { ...INITIAL }, enabled: { ingredience: false, součástky: false } };
}

function readCharacter(index: number): Character {
  const stored = SecureStore.getItem(`dnd-character-${index}`, OPTIONS);
  let character: Character;
  if (stored === null && index === 0) {
    // The original single-character save belongs to the first character.
    const legacy = SecureStore.getItem('dnd-attributes', OPTIONS);
    character = freshCharacter();
    if (legacy !== null) character.values = { ...DEFAULTS, ...JSON.parse(legacy) };
  } else {
    if (stored === null) throw new Error('Chybí postava.');
    character = { inventory: [], ...JSON.parse(stored) };
  }
  if (!validInventory(character.inventory)
      || !(Object.keys(INITIAL) as Attribute[]).every(key => Number.isSafeInteger(character.values[key]))
      || !OPTIONAL.every(key => typeof character.enabled[key] === 'boolean')) {
    throw new Error('Neplatná data postavy.');
  }
  return character;
}

export function loadSession(): Session {
  const stored = SecureStore.getItem(ROSTER_KEY, OPTIONS);
  const roster: Roster = stored === null ? { names: ['Postava 1'], active: 0 } : JSON.parse(stored);
  if (!Array.isArray(roster.names) || !roster.names.every(name => typeof name === 'string' && name.trim())
      || !Number.isInteger(roster.active) || !roster.names[roster.active]) {
    throw new Error('Neplatný seznam postav.');
  }
  return { ...roster, character: readCharacter(roster.active) };
}

export function saveCharacter(session: Session, character: Character): Session {
  SecureStore.setItem(`dnd-character-${session.active}`, JSON.stringify(character), OPTIONS);
  return { ...session, character };
}

export function selectCharacter(names: string[], active: number): Session {
  const character = readCharacter(active);
  SecureStore.setItem(ROSTER_KEY, JSON.stringify({ names, active }), OPTIONS);
  return { names, active, character };
}

export function addCharacter(names: string[], name: string): Session {
  const active = names.length;
  const character = freshCharacter();
  // Write the character before publishing its index in the roster.
  const next = saveCharacter({ names: [...names, name], active, character }, character);
  SecureStore.setItem(ROSTER_KEY, JSON.stringify({ names: next.names, active }), OPTIONS);
  return next;
}
