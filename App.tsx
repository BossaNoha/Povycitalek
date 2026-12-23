import { useEffect, useRef, useState } from 'react';
import { Alert, Button, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as SecureStore from 'expo-secure-store';

const INITIAL_RESOURCES = { mana: 0, peníze: 0, 'cestovní jídlo': 0 };
const INITIAL_VALUES = {
  ...INITIAL_RESOURCES,
  síla: 0,
  obratnost: 0,
  odolnost: 0,
  inteligence: 0,
  charisma: 0,
  zručnost: 0,
  vůle: 0,
  postřeh: 0,
};

type Attribute = keyof typeof INITIAL_VALUES;
type Values = Record<Attribute, number>;

const ROWS: Attribute[][] = [
  ['síla', 'obratnost'],
  ['odolnost', 'inteligence'],
  ['charisma', 'zručnost'],
  ['vůle', 'postřeh'],
];
const RESOURCES = Object.keys(INITIAL_RESOURCES) as (keyof typeof INITIAL_RESOURCES)[];
const COUNTERS = [...ROWS.flat(), ...RESOURCES];
const STORAGE_KEY = 'dnd-attributes';
const STORAGE_OPTIONS = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

function Counter() {
  const [values, setValues] = useState<Values | null>(null);
  const [draft, setDraft] = useState<Values | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const savedValues = useRef<Values | null>(null);

  function loadValues() {
    try {
      const stored = SecureStore.getItem(STORAGE_KEY, STORAGE_OPTIONS);
      // Older saves contain only the eight roll counters.
      const loaded: Values = stored === null
        ? { ...INITIAL_VALUES }
        : { ...INITIAL_RESOURCES, ...JSON.parse(stored) };
      if (!COUNTERS.every((key) => Number.isSafeInteger(loaded[key]))) {
        throw new Error('Neplatná uložená data.');
      }
      savedValues.current = loaded;
      setValues(loaded);
      setLoadFailed(false);
    } catch {
      setLoadFailed(true);
    }
  }

  useEffect(() => {
    loadValues();
  }, []);

  function saveValues(next: Values) {
    try {
      SecureStore.setItem(STORAGE_KEY, JSON.stringify(next), STORAGE_OPTIONS);
      savedValues.current = next;
      setValues(next);
      return true;
    } catch {
      Alert.alert('Hodnoty se nepodařilo uložit. Zkus to znovu.');
      return false;
    }
  }

  function adjust(key: Attribute, delta: -1 | 1) {
    const current = savedValues.current;
    if (current && Number.isSafeInteger(current[key] + delta)) {
      saveValues({ ...current, [key]: current[key] + delta });
    }
  }

  function adjustDraft(key: Attribute, delta: -1 | 1) {
    setDraft((current) => {
      if (!current || !Number.isSafeInteger(current[key] + delta)) {
        return current;
      }
      return { ...current, [key]: current[key] + delta };
    });
  }

  function adjustmentRow(key: Attribute, value: number) {
    const change = draft ? adjustDraft : adjust;
    return (
      <View key={key} style={styles.row}>
        <Text style={styles.label}>{key} · {value}</Text>
        <Button title="−1" accessibilityLabel={`${key}: odečíst jedna`} onPress={() => change(key, -1)} />
        <Button title="+1" accessibilityLabel={`${key}: přičíst jedna`} onPress={() => change(key, 1)} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>
          {draft ? 'Ruční úprava' : 'Povyčítálek'}
        </Text>
        {loadFailed ? (
          <>
            <Text>Hodnoty se nepodařilo načíst.</Text>
            <Button title="Načíst znovu" onPress={loadValues} />
          </>
        ) : !values ? (
          <Text>Načítám hodnoty…</Text>
        ) : draft ? (
          <>
            {COUNTERS.map((key) => adjustmentRow(key, draft[key]))}
            <Button title="Uložit" onPress={() => {
              if (saveValues(draft)) setDraft(null);
            }} />
            <Button title="Zrušit" onPress={() => setDraft(null)} />
          </>
        ) : (
          <>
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
            {RESOURCES.map((key) => adjustmentRow(key, values[key]))}
            <Button title="Ruční úprava" onPress={() => setDraft(savedValues.current)} />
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
  title: { fontSize: 26, fontWeight: '700', marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cell: { flex: 1 },
  label: { flex: 1, fontSize: 17 },
});
