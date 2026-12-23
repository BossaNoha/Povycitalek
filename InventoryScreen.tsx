import { useEffect, useState } from 'react';
import { Alert, BackHandler, Button, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { adjustCount, BASIC, total, UNCATEGORIZED, type Category, type Item, type Resource } from './inventory';

type Props = {
  name: string;
  categories: Category[];
  enabled: Record<Resource, boolean>;
  categorized: boolean;
  close: () => void;
  change: (transform: (current: Category[]) => Category[]) => boolean;
};

function confirmRemoval(title: string, message: string, remove: () => void) {
  Alert.alert(title, message, [
    { text: 'Zrušit', style: 'cancel' },
    { text: 'Odstranit', style: 'destructive', onPress: remove },
  ]);
}

export function InventoryScreen({ name, categories, categorized, enabled, close, change }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const [newCategory, setNewCategory] = useState('');
  const [input, setInput] = useState('');
  const [description, setDescription] = useState('');
  const [editing, setEditing] = useState<{ group: string; name: string; text: string } | null>(null);
  const [renaming, setRenaming] = useState(false);
  const category = categories.find(entry => entry.name === selected);
  const label = input.trim();
  const placeholder = renaming ? 'Název kategorie' : 'Název předmětu';
  const groups = categories.filter(entry => entry.resource ? enabled[entry.resource] : categorized && entry.name !== UNCATEGORIZED);
  const target = selected ?? UNCATEGORIZED;
  const visible = categories.filter(entry => category ? entry.name === target
    : !entry.resource && (!categorized || entry.name === UNCATEGORIZED));

  function open(next: string | null) {
    setSelected(next);
    setNewCategory('');
    setDescription('');
    setEditing(null);
    setInput('');
    setRenaming(false);
  }

  function back() {
    if (editing) setEditing(null);
    else if (renaming) open(selected);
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

  function editItems(group: string, transform: (items: Item[]) => Item[]) {
    return change(current => {
      if (group === UNCATEGORIZED && !current.some(entry => entry.name === group)) {
        return [...current, { name: group, items: transform([]) }];
      }
      return current.map(entry => entry.name === group
        ? { ...entry, items: transform(entry.items) } : entry);
    });
  }

  function saveCategory() {
    const title = renaming ? label : newCategory.trim();
    if (!title) return;
    if (categories.some(entry => entry !== category && entry.name.toLowerCase() === title.toLowerCase())) {
      Alert.alert('Tento název už používáš.');
      return;
    }
    if (change(current => renaming
      ? current.map(entry => entry.name === selected ? { ...entry, name: title } : entry)
      : [...current, { name: title, items: [] }] )) open(title);
  }

  function submit() {
    if (renaming) return saveCategory();
    if (!label) return;
    if (visible.some(entry => entry.items.some(item => item.name.toLowerCase() === label.toLowerCase()))) {
      Alert.alert('Tento název už používáš.');
      return;
    }
    if (editItems(target, items => [...items, { name: label, count: 1, description: description.trim() }])) {
      setInput('');
      setDescription('');
    }
  }

  if (editing) {
    return (
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={styles.title}>{editing.name}</Text>
        <TextInput style={[styles.input, styles.description]} multiline autoFocus
          placeholder="Popis předmětu" accessibilityLabel="Popis předmětu"
          value={editing.text} onChangeText={text => setEditing({ ...editing, text })} />
        <Button title="Uložit popis" onPress={() => {
          if (editItems(editing.group, items => items.map(item => item.name === editing.name
            ? { ...item, description: editing.text.trim() } : item))) setEditing(null);
        }} />
        <Button title="Zrušit" onPress={back} />
      </ScrollView>
    );
  }

  return (
    <ScrollView key={selected} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text accessibilityRole="header" style={styles.title}>{category?.name ?? 'Inventář'} · {name}</Text>
      <Button title={renaming ? 'Zrušit' : category ? 'Zpět na kategorie' : 'Zpět k počítadlům'} onPress={back} />
      {!category && (categorized || groups.length > 0) && (
        <>
          <Text style={styles.heading}>Kategorie</Text>
          {groups.map(entry => (
            <Button key={entry.name} title={entry.name + ' (' + (entry.resource ? total(entry.items) : entry.items.length) + ')'}
              onPress={() => open(entry.name)} />
          ))}
          {categorized && <>
          <TextInput style={styles.input} placeholder="Název kategorie" accessibilityLabel="Název kategorie"
            value={newCategory} onChangeText={setNewCategory} maxLength={60} onSubmitEditing={saveCategory} />
          <Button title="Vytvořit kategorii" disabled={!newCategory.trim()} onPress={saveCategory} />
          <Text style={styles.heading}>Bez kategorie</Text>
          </>}
        </>
      )}
      <TextInput style={styles.input} placeholder={placeholder} accessibilityLabel={placeholder}
        value={input} onChangeText={setInput} maxLength={60} onSubmitEditing={submit} />
      {!renaming && (
        <TextInput style={[styles.input, styles.description]} multiline
          placeholder="Popis předmětu (volitelný)" accessibilityLabel="Popis předmětu"
          value={description} onChangeText={setDescription} />
      )}
      <Button title={renaming ? 'Uložit název' : !category && categorized ? 'Přidat bez kategorie' : 'Přidat předmět'}
        disabled={!label} onPress={submit} />
      {!renaming && visible.map(group => (
        <View key={group.name}>
          {group.items.map(item => (
            <View key={item.name} style={styles.item}>
              {!categorized && !category && !!group.name && <Text style={styles.note}>{group.name}</Text>}
              <Text style={styles.heading}>{item.name} · {item.count}</Text>
              {!!item.description && <Text selectable style={styles.note}>{item.description}</Text>}
              <View style={styles.row}>
                <Button title="−1" disabled={item.count === 0} accessibilityLabel={item.name + ' odečíst jedna'}
                  onPress={() => editItems(group.name, items => adjustCount(items, item.name, -1))} />
                <Button title="+1" disabled={item.count === Number.MAX_SAFE_INTEGER}
                  accessibilityLabel={item.name + ' přičíst jedna'}
                  onPress={() => editItems(group.name, items => adjustCount(items, item.name, 1))} />
                <Button title={item.description ? 'Upravit popis' : 'Přidat popis'}
                  onPress={() => setEditing({ group: group.name, name: item.name, text: item.description ?? '' })} />
                {(!group.resource || item.name !== BASIC[group.resource]) && <Button title="Odstranit" color="#ad2828" accessibilityLabel={'Odstranit ' + item.name}
                  onPress={() => confirmRemoval('Odstranit předmět?', item.name + ' · ' + item.count,
                    () => editItems(group.name, items => items.filter(other => other.name !== item.name)))} />}
              </View>
            </View>
          ))}
        </View>
      ))}
      {category && !category.resource && !renaming && (
        <>
          {!category.items.length && <Text>Kategorie je prázdná.</Text>}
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
  description: { minHeight: 88, textAlignVertical: 'top' },
  note: { fontSize: 16, lineHeight: 22, color: '#444' },
  input: { borderWidth: 1, borderColor: '#777', borderRadius: 6, padding: 12, fontSize: 17 },
  item: { gap: 8, paddingVertical: 12, borderBottomWidth: 1, borderColor: '#ddd' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});
