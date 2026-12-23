import { useEffect, useState } from 'react';
import { Alert, BackHandler, Button, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { ingredientStock, nameKey, type Category, type Recipe } from './inventory';

type Props = {
  name: string;
  recipes: Recipe[];
  inventory?: Category[];
  close: () => void;
  save: (recipes: Recipe[]) => boolean;
};

const blank = () => ({ name: '', quantity: '1' });

export function RecipeBook({ name, recipes, inventory, close, save }: Props) {
  const [editing, setEditing] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [rows, setRows] = useState([blank()]);
  const stock = inventory && ingredientStock(inventory);

  function back() {
    if (editing === null) close();
    else setEditing(null);
  }

  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => listener.remove();
  });

  function edit(index: number) {
    const recipe = recipes[index];
    setTitle(recipe?.name ?? '');
    setRows(recipe?.ingredients.map(item => ({ name: item.name, quantity: String(item.count) })) ?? [blank()]);
    setEditing(index);
  }

  function changeRow(index: number, patch: Partial<typeof rows[number]>) {
    setRows(current => current.map((row, i) => i === index ? { ...row, ...patch } : row));
  }

  function submit() {
    if (editing === null) return;
    if (!title.trim()) return Alert.alert('Zadej název lektvaru.');
    if (recipes.some((recipe, i) => i !== editing && nameKey(recipe.name) === nameKey(title))) {
      return Alert.alert('Recept s tímto názvem už existuje.');
    }
    const ingredients: Recipe['ingredients'] = [];
    const seen = new Set<string>();
    for (const row of rows) {
      const key = nameKey(row.name);
      const count = Number(row.quantity);
      if (!key || !/^\d+$/.test(row.quantity) || !Number.isSafeInteger(count) || count < 1) {
        return Alert.alert('U každé ingredience zadej název a kladný celý počet kusů.');
      }
      if (seen.has(key)) return Alert.alert('Každou ingredienci zadej jen jednou.');
      seen.add(key);
      ingredients.push({ name: row.name.trim(), count });
    }
    const next = [...recipes];
    next[editing] = { name: title.trim(), ingredients };
    if (save(next)) setEditing(null);
  }

  if (editing !== null) {
    return (
      <ScrollView key="edit" contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={styles.title}>{recipes[editing] ? 'Úprava receptu' : 'Nový recept'}</Text>
        <TextInput style={styles.input} placeholder="Název lektvaru" accessibilityLabel="Název lektvaru"
          value={title} onChangeText={setTitle} maxLength={60} />
        <Text style={styles.heading}>Ingredience a počet kusů</Text>
        {rows.map((row, i) => (
          <View key={i} style={styles.row}>
            <TextInput style={[styles.input, styles.fill]} placeholder="Ingredience" maxLength={60}
              accessibilityLabel={'Ingredience ' + (i + 1)} value={row.name} onChangeText={text => changeRow(i, { name: text })} />
            <TextInput style={[styles.input, styles.amount]} keyboardType="number-pad"
              accessibilityLabel={'Potřebuji kusů pro ' + (row.name || (i + 1))}
              value={row.quantity} onChangeText={quantity => changeRow(i, { quantity })} />
            {rows.length > 1 && <Button title="−" color="#ad2828" accessibilityLabel={'Odebrat řádek ' + (i + 1)}
              onPress={() => setRows(current => current.filter((_, n) => n !== i))} />}
          </View>
        ))}
        <Button title="Přidat ingredienci" onPress={() => setRows(current => [...current, blank()])} />
        <Button title="Uložit recept" onPress={submit} />
        <Button title="Zrušit" onPress={back} />
      </ScrollView>
    );
  }

  return (
    <ScrollView key="list" contentContainerStyle={styles.content}>
      <Text accessibilityRole="header" style={styles.title}>Kniha receptů · {name}</Text>
      <Button title="Zpět k počítadlům" onPress={back} />
      <Button title="Nový recept" onPress={() => edit(recipes.length)} />
      {!recipes.length && <Text>Zatím tu nejsou žádné recepty.</Text>}
      {recipes.map((recipe, index) => (
        <View key={recipe.name} style={styles.recipe}>
          <Text accessibilityRole="header" style={styles.heading}>{recipe.name}</Text>
          <Text style={styles.caption}>{stock ? 'Mám / potřebuji' : 'Potřebuji'}</Text>
          {recipe.ingredients.map(item => {
            const have = stock?.get(nameKey(item.name)) ?? 0;
            return (
              <View key={item.name} style={styles.row}>
                <Text style={[styles.fill, styles.text]}>{item.name}</Text>
                <Text style={[styles.text, stock && have < item.count && styles.shortage]}>
                  {stock ? have + ' / ' + item.count : item.count}
                </Text>
              </View>
            );
          })}
          <View style={styles.row}>
            <Button title="Upravit" onPress={() => edit(index)} />
            <Button title="Odstranit" color="#ad2828" onPress={() =>
              Alert.alert('Odstranit recept „' + recipe.name + '“?', 'Ingredience v inventáři zůstanou.', [
                { text: 'Zrušit', style: 'cancel' },
                { text: 'Odstranit', style: 'destructive', onPress: () => save(recipes.filter((_, i) => i !== index)) },
              ])} />
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12 },
  title: { fontSize: 24, fontWeight: '700' },
  heading: { fontSize: 19, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#777', borderRadius: 6, padding: 10, fontSize: 16 },
  amount: { width: 76 },
  fill: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  recipe: { gap: 10, borderBottomWidth: 1, borderColor: '#ddd', paddingVertical: 12 },
  text: { fontSize: 17 },
  caption: { textAlign: 'right', color: '#555' },
  shortage: { color: '#ad2828', fontWeight: '600' },
});
