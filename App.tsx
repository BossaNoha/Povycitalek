import { useEffect, useRef, useState } from 'react';
import { Alert, Button, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { InventoryScreen } from './InventoryScreen';
import {
  addCharacter, adjustValues, loadSession, OPTIONAL, saveCharacter, selectCharacter,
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
  const [name, setName] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);
  const saved = useRef<Session | null>(null);
  const values = session?.character.values;
  const resources = [...RESOURCES, ...OPTIONAL.filter(key => session?.character.enabled[key])];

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
    return (
      <View key={key} style={styles.row}>
        <Text style={styles.label}>{key} · {value}</Text>
        <Button title="−1" disabled={!current || adjustValues(current, key, -1) === current}
          accessibilityLabel={`${key}: odečíst jedna`} onPress={() => change(key, -1)} />
        <Button title="+1" disabled={!current || adjustValues(current, key, 1) === current}
          accessibilityLabel={`${key}: přičíst jedna`} onPress={() => change(key, 1)} />
      </View>
    );
  }

  if (inventoryOpen && session) {
    return (
      <SafeAreaView style={styles.screen}>
        <InventoryScreen name={session.names[session.active]} categories={session.character.inventory}
          close={() => setInventoryOpen(false)}
          change={transform => {
            const current = saved.current;
            if (!current) return false;
            return update(() => saveCharacter(current, {
              ...current.character, inventory: transform(current.character.inventory),
            }));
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
              <Button key={index} disabled={index === session.active}
                title={index === session.active ? item + ' (aktivní)' : item}
                onPress={() => update(() => selectCharacter(session.names, index))} />
            ))}
            <TextInput style={styles.input} placeholder="Jméno postavy"
              accessibilityLabel="Jméno postavy" value={name} onChangeText={setName} maxLength={40} />
            <Button title="Přidat a přepnout" disabled={!name.trim()} onPress={() => {
              if (validName(session.names) && update(() => addCharacter(session.names, name.trim()))) setName('');
            }} />
            <Button title="Přejmenovat aktivní postavu" disabled={!name.trim()} onPress={() => {
              if (!validName(session.names, session.active)) return;
              const names = [...session.names];
              names[session.active] = name.trim();
              if (update(() => selectCharacter(names, session.active))) setName('');
            }} />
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
            {[...ROWS.flat(), ...resources].map((key) => adjustmentRow(key, draft[key]))}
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
            {resources.map((key) => adjustmentRow(key, values[key]))}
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
  content: { padding: 20, gap: 12 },
  heading: { fontSize: 19, fontWeight: '600', marginTop: 8 },
  input: { borderWidth: 1, borderColor: '#777', borderRadius: 6, padding: 12, fontSize: 17 },
  title: { fontSize: 26, fontWeight: '700', marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cell: { flex: 1 },
  label: { flex: 1, fontSize: 17 },
});
