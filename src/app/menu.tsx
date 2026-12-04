import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { FoodRow } from '../components/FoodRow';
import { Button, Chip, Empty, Field, Label, P, Row, Screen } from '../components/ui';
import { groupFoods, loggable, searchFoods } from '../lib/foodList';
import { useStore } from '../store';
import { colors, space } from '../theme';

/** Pick the foods this child actually eats. */
export default function MyMenu() {
  const s = useStore();
  const [q, setQ] = useState('');
  const foods = loggable(s.ingredients);
  const groups = groupFoods(foods);
  const [cat, setCat] = useState(groups[0]?.category);
  const logged = [...new Set(s.intake.flatMap((e) => e.items.map((i) => i.ingredientId)))].filter(
    (id): id is string => !!id && !s.myFoods.includes(id) && foods.some((f) => f.id === id),
  );
  const count = foods.filter((f) => s.myFoods.includes(f.id)).length;
  const shown = q.trim() ? searchFoods(foods, q, s.myFoods) : (groups.find((g) => g.category === cat)?.foods ?? []);

  return (
    <Screen>
      <P sub>
        Tap ☆ on everything your child eats. The food log then opens to just those. {count} on the menu.
      </P>
      {logged.length > 0 && (
        <Button kind="secondary" small title={`Add the ${logged.length} foods already logged`} onPress={() => s.setMyFood(logged, true)} />
      )}
      <Field placeholder="Search all foods…" value={q} onChangeText={setQ} />
      {!q.trim() && (
        <Row wrap gap={2}>
          {groups.map((g) => {
            const n = g.foods.filter((f) => s.myFoods.includes(f.id)).length;
            return (
              <Chip
                key={g.category}
                label={n ? `${g.category} · ${n}★` : g.category}
                selected={cat === g.category}
                onPress={() => setCat(g.category)}
                color={colors.ink}
              />
            );
          })}
        </Row>
      )}
      <View style={{ gap: space(1) }}>
        {shown.map((f) => (
          <FoodRow key={f.id} f={f} onPress={() => s.setMyFood([f.id], !s.myFoods.includes(f.id))} />
        ))}
        {shown.length === 0 && <Empty text="No match. Add it as a new food from the food log." />}
      </View>
      <Label>Long-press a food to change its score.</Label>
      <Button title="Done" onPress={() => router.back()} />
    </Screen>
  );
}
