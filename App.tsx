import { useEffect, useRef, useState } from 'react';
import { Alert, Button, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { InventoryScreen } from './InventoryScreen';
import { RecipeBook } from './RecipeBook';
import { BASIC, OPTIONAL } from './inventory';
import {
  addCharacter, adjustValues, loadSession, removeCharacter, resourceTotal, saveCharacter, selectCharacter, withInventory,
  type Attribute, type Session, type Values,
} from './characters';

const ROWS: Attribute[][] = [
  ['síla', 'obratnost'],
  ['odolnost', 'inteligence'],
  ['charisma', 'zručnost'],
  ['vůle', 'postřeh'],
];
const RESOURCES: Attribute[] = ['mana', 'zlaté', 'stříbrné', 'měděné', 'cestovní jídlo'];

function Counter() {
  const [session, setSession] = useState<Session | null>(null);
  const [draft, setDraft] = useState<Values | null>(null);
  const [settings, setSettings] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [bookOpen, setBookOpen] = useState(false);
  const [name, setName] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);
  const saved = useRef<Session | null>(null);
  const values = session?.character.values;
  const optional = OPTIONAL.filter(key => session?.character.enabled[key]);
  const editable: Attribute[] = [...ROWS.flat(), 'maximum many', ...optional];

  function apply(operation: () => Session) {
    try {
      const next = operation();
      saved.current = next;
      setSession(next);
      return true;
    } catch {
      return false;
    }
  }

  function loadValues() {
    setLoadFailed(!apply(loadSession));
  }

  useEffect(() => {
    loadValues();
  }, []);

  function update(operation: () => Session) {
    if (apply(operation)) return true;
    Alert.alert('Změnu se nepodařilo provést. Zkus to znovu.');
    return false;
  }

  function saveValues(next: Values) {
    const current = saved.current;
    return current && update(() => saveCharacter(current, { ...current.character, values: next }));
  }

  function adjust(key: Attribute, delta: -1 | 1) {
    const current = saved.current?.character.values;
    if (!current) return;
    const next = adjustValues(current, key, delta);
    if (next !== current) saveValues(next);
  }

  function adjustDraft(key: Attribute, delta: -1 | 1) {
    setDraft(current => current && adjustValues(current, key, delta));
  }

  function confirmRemoval(target: Session) {
    const title = target.names[target.active];
    const cancel = { text: 'Zrušit', style: 'cancel' as const };
    Alert.alert('Odstranit postavu „' + title + '“?',
      'Smažou se všechna její počítadla, nastavení i inventář.' +
        (target.names.length === 1 ? ' Vznikne nová prázdná postava.' : ''),
      [cancel, { text: 'Pokračovat', onPress: () => {
        Alert.alert('Opravdu odstranit postavu „' + title + '“?', 'Tuto akci nelze vrátit.',
          [cancel, { text: 'Trvale odstranit', style: 'destructive', onPress: () => {
            if (saved.current === target && update(() => removeCharacter(target))) setName('');
          } }]);
      } }]);
  }

  function validName(names: string[], except?: number) {
    if (names.some((item, index) => index !== except && item.toLowerCase() === name.trim().toLowerCase())) {
      Alert.alert('Postava s tímto jménem už existuje.');
      return false;
    }
    return !!name.trim();
  }

  function adjustmentRow(key: Attribute, value: number) {
    const change = draft ? adjustDraft : adjust;
    const current = draft ?? values;
    const resource = key === 'ingredience' || key === 'součástky' ? key : null;
    const label = resource && draft ? BASIC[resource] : key;
    const count = resource && !draft && session ? resourceTotal(session.character, resource) : value;
    return (
      <View key={key} style={styles.row}>
        <Text style={styles.label}>
          {label} · {count}{key === 'mana' && current ? ' / ' + current['maximum many'] : ''}
        </Text>
        <Button title="−1" disabled={!current || adjustValues(current, key, -1) === current}
          accessibilityLabel={`${key}: odečíst jedna`} onPress={() => change(key, -1)} />
        <Button title="+1" disabled={!current || count === Number.MAX_SAFE_INTEGER || adjustValues(current, key, 1) === current}
          accessibilityLabel={`${key}: přičíst jedna`} onPress={() => change(key, 1)} />
      </View>
    );
  }

  if (bookOpen && session) {
    const { character } = session;
    return (
      <SafeAreaView style={styles.screen}>
        <RecipeBook name={session.names[session.active]} recipes={character.recipes}
          inventory={character.enabled.ingredience ? character.inventory : undefined}
          close={() => setBookOpen(false)}
          save={recipes => update(() => saveCharacter(session, { ...character, recipes }))} />
      </SafeAreaView>
    );
  }

  if (inventoryOpen && session) {
    return (
      <SafeAreaView style={styles.screen}>
        <InventoryScreen name={session.names[session.active]} categories={session.character.inventory}
          enabled={session.character.enabled}
          categorized={session.character.categorized}
          close={() => setInventoryOpen(false)}
          change={transform => {
            const current = saved.current;
            if (!current) return false;
            return update(() => saveCharacter(current,
              withInventory(current.character, transform(current.character.inventory))));
          }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView key={settings ? "settings" : draft ? "edit" : "home"} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>
          {settings ? 'Nastavení' : draft ? 'Ruční úprava' : 'Povyčítálek'}
        </Text>
        {loadFailed ? (
          <>
            <Text>Hodnoty se nepodařilo načíst.</Text>
            <Button title="Načíst znovu" onPress={loadValues} />
          </>
        ) : !session || !values ? (
          <Text>Načítám hodnoty…</Text>
        ) : settings ? (
          <>
            <Button title="Zpět k počítadlům" onPress={() => { setSettings(false); setName(''); }} />
            <Text style={styles.heading}>Postavy</Text>
            {session.names.map((item, index) => (
              <Pressable key={session.ids[index]} accessibilityRole="button"
                accessibilityState={{ selected: index === session.active }}
                style={[styles.character, index === session.active && styles.selected]}
                onPress={() => {
                  if (index !== session.active) update(() => selectCharacter(session, index));
                }}>
                <Text style={[styles.characterName, index === session.active && styles.selectedName]}>{item}</Text>
              </Pressable>
            ))}
            <TextInput style={styles.input} placeholder="Jméno postavy"
              accessibilityLabel="Jméno postavy" value={name} onChangeText={setName} maxLength={40} />
            <Button title="Přidat a přepnout" disabled={!name.trim()} onPress={() => {
              if (validName(session.names) && update(() => addCharacter(session, name.trim()))) setName('');
            }} />
            <Button title="Přejmenovat aktivní postavu" disabled={!name.trim()} onPress={() => {
              if (!validName(session.names, session.active)) return;
              const names = [...session.names];
              names[session.active] = name.trim();
              if (update(() => selectCharacter({ ...session, names }, session.active))) setName('');
            }} />
            <Button title="Odstranit vybranou postavu" color="#ad2828" onPress={() => confirmRemoval(session)} />
            <View style={styles.row}>
              <Text style={styles.label}>Kategorizovat inventář</Text>
              <Switch accessibilityLabel="Kategorizovat inventář" value={session.character.categorized}
                onValueChange={categorized => {
                  const current = saved.current;
                  if (current) update(() => saveCharacter(current, { ...current.character, categorized }));
                }} />
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Kniha receptů na lektvary</Text>
              <Switch accessibilityLabel="Kniha receptů na lektvary" value={session.character.bookEnabled}
                onValueChange={bookEnabled => {
                  const current = saved.current;
                  if (current) update(() => saveCharacter(current, { ...current.character, bookEnabled }));
                }} />
            </View>
            <Text style={styles.heading}>Počítadla · {session.names[session.active]}</Text>
            {OPTIONAL.map(key => (
              <View key={key} style={styles.row}>
                <Text style={styles.label}>{key}</Text>
                <Switch accessibilityLabel={key} value={session.character.enabled[key]}
                  onValueChange={value => {
                    const current = saved.current;
                    if (current) update(() => saveCharacter(current, {
                      ...current.character, enabled: { ...current.character.enabled, [key]: value },
                    }));
                  }} />
              </View>
            ))}
          </>
        ) : draft ? (
          <>
            {editable.map((key) => adjustmentRow(key, draft[key]))}
            <Button title="Uložit" onPress={() => {
              if (saveValues(draft)) setDraft(null);
            }} />
            <Button title="Zrušit" onPress={() => setDraft(null)} />
          </>
        ) : (
          <>
            <View style={styles.row}>
              <Text style={styles.label}>{session.names[session.active]}</Text>
              <Button title="Nastavení" onPress={() => setSettings(true)} />
            </View>
            <Button title="Inventář" onPress={() => setInventoryOpen(true)} />
            {session.character.bookEnabled && <Button title="Kniha receptů na lektvary" onPress={() => setBookOpen(true)} />}
            {ROWS.map((row) => (
              <View key={row[0]} style={styles.row}>
                {row.map((key) => (
                  <View key={key} style={styles.cell}>
                    <Button
                      title={`${key} · ${values[key]}`}
                      accessibilityLabel={`${key}: ${values[key]}, přičíst jedna`}
                      onPress={() => adjust(key, 1)}
                    />
                  </View>
                ))}
              </View>
            ))}
            {[...RESOURCES, ...optional].map((key) => adjustmentRow(key, values[key]))}
            {values['maximum many'] === 0 && <Text>Maximum many nastavíš v ruční úpravě.</Text>}
            <Button title="Ruční úprava" onPress={() => setDraft(values)} />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Counter />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#ffffff' },
  character: { backgroundColor: '#dfdfdf', borderRadius: 2, padding: 12 },
  selected: { backgroundColor: '#2196F3' },
  characterName: { color: '#505050', fontWeight: '500', textAlign: 'center', textTransform: 'uppercase' },
  selectedName: { color: '#ffffff' },
  content: { padding: 20, gap: 12 },
  heading: { fontSize: 19, fontWeight: '600', marginTop: 8 },
  input: { borderWidth: 1, borderColor: '#777', borderRadius: 6, padding: 12, fontSize: 17 },
  title: { fontSize: 26, fontWeight: '700', marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cell: { flex: 1 },
  label: { flex: 1, fontSize: 17 },
});
