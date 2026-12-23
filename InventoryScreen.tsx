import { useEffect, useState } from 'react';
import { Alert, BackHandler, Button, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { adjustCount, type Category, type Item } from './inventory';

type Props = {
  name: string;
  categories: Category[];
  close: () => void;
  change: (transform: (current: Category[]) => Category[]) => boolean;
};

function confirmRemoval(title: string, message: string, remove: () => void) {
  Alert.alert(title, message, [
    { text: 'Zrušit', style: 'cancel' },
    { text: 'Odstranit', style: 'destructive', onPress: remove },
  ]);
}

export function InventoryScreen({ name, categories, close, change }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [renaming, setRenaming] = useState(false);
  const category = categories.find(entry => entry.name === selected);
  const label = input.trim();
  const placeholder = category && !renaming ? 'Název předmětu' : 'Název kategorie';

  function open(next: string | null) {
    setSelected(next);
    setInput('');
    setRenaming(false);
  }

  function back() {
    if (renaming) open(selected);
    else if (category) open(null);
    else close();
  }

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => subscription.remove();
  });

  function editItems(transform: (items: Item[]) => Item[]) {
    return change(current => current.map(entry => entry.name === selected
      ? { ...entry, items: transform(entry.items) } : entry));
  }

  function submit() {
    if (!label) return;
    const entries = category && !renaming ? category.items : categories.filter(entry => entry !== category);
    if (entries.some(entry => entry.name.toLowerCase() === label.toLowerCase())) {
      Alert.alert('Tento název už používáš.');
      return;
    }
    if (!category) {
      if (change(current => [...current, { name: label, items: [] }])) open(label);
    } else if (renaming) {
      if (change(current => current.map(entry => entry.name === selected
        ? { ...entry, name: label } : entry))) open(label);
    } else if (editItems(items => [...items, { name: label, count: 1 }])) {
      setInput('');
    }
  }

  return (
    <ScrollView key={selected} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text accessibilityRole="header" style={styles.title}>{category?.name ?? 'Inventář'} · {name}</Text>
      <Button title={renaming ? 'Zrušit' : category ? 'Zpět na kategorie' : 'Zpět k počítadlům'} onPress={back} />
      <TextInput style={styles.input} placeholder={placeholder} accessibilityLabel={placeholder}
        value={input} onChangeText={setInput} maxLength={60} onSubmitEditing={submit} />
      <Button title={renaming ? 'Uložit název' : category ? 'Přidat předmět' : 'Vytvořit kategorii'}
        disabled={!label} onPress={submit} />
      {!category ? (
        <>
          <Text style={styles.heading}>Kategorie</Text>
          {!categories.length && <Text>Zatím tu nejsou žádné kategorie.</Text>}
          {categories.map(entry => (
            <Button key={entry.name} title={entry.name + ' (' + entry.items.length + ')'}
              onPress={() => open(entry.name)} />
          ))}
        </>
      ) : !renaming && (
        <>
          {!category.items.length && <Text>Kategorie je prázdná.</Text>}
          {category.items.map(item => (
            <View key={item.name} style={styles.item}>
              <Text style={styles.heading}>{item.name} · {item.count}</Text>
              <View style={styles.row}>
                <Button title="−1" disabled={item.count === 0} accessibilityLabel={item.name + ' odečíst jedna'}
                  onPress={() => editItems(items => adjustCount(items, item.name, -1))} />
                <Button title="+1" disabled={item.count === Number.MAX_SAFE_INTEGER}
                  accessibilityLabel={item.name + ' přičíst jedna'}
                  onPress={() => editItems(items => adjustCount(items, item.name, 1))} />
                <Button title="Odstranit" color="#ad2828" accessibilityLabel={'Odstranit ' + item.name}
                  onPress={() => confirmRemoval('Odstranit předmět?', item.name + ' · ' + item.count,
                    () => editItems(items => items.filter(other => other.name !== item.name)))} />
              </View>
            </View>
          ))}
          <Button title="Přejmenovat kategorii" onPress={() => {
            setInput(category.name);
            setRenaming(true);
          }} />
          <Button title="Odstranit kategorii" color="#ad2828" onPress={() => confirmRemoval(
            'Odstranit kategorii „' + category.name + '“?',
            'Smaže se i celý obsah. Počet položek: ' + category.items.length + '.',
            () => {
              if (change(current => current.filter(entry => entry.name !== selected))) open(null);
            },
          )} />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12 },
  title: { fontSize: 24, fontWeight: '700' },
  heading: { fontSize: 18, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#777', borderRadius: 6, padding: 12, fontSize: 17 },
  item: { gap: 8, paddingVertical: 12, borderBottomWidth: 1, borderColor: '#ddd' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});
