import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Card, DateTimeField, Field, H1, H2, NumberField, P, Pill, Screen, Row } from '../../components/ui';
import { NutrientList } from '../../components/NutrientList';
import { lifeStageFor, NUTRIENT_BY_ID, STAGE_LABEL } from '../../data/nutrients';
import { formatDay, toISODate } from '../../lib/dates';
import { fmtNum, nutrientRows } from '../../lib/nutrition';
import { childWeight, fmtQty } from '../../lib/dosing';
import { dailyAmount, lbToKg, regimenToday, weightRange } from '../../lib/regimen';
import { useStore } from '../../store';
import { colors, space } from '../../theme';
import { Supplement } from '../../types';

export default function SupplementDetail() {
  const { id, edit } = useLocalSearchParams<{ id: string; edit?: string }>();
  const s = useStore();
  const sup = s.supplements.find((x) => x.id === id);
  const reg = s.regimen.find((r) => r.supplementId === id);
  const [editing, setEditing] = useState(edit === '1');
  const [start, setStart] = useState(new Date());
  if (!sup) return null;
  const ing = sup.ingredientId ? s.ingredients.find((i) => i.id === sup.ingredientId) : undefined;
  const inStack = ing ? s.dailyStack.find((x) => x.ingredientId === ing.id) : undefined;
  const w = childWeight(s.profile);
  const range = weightRange(sup, w.lb);
  const amount = sup.rateEditable ? dailyAmount(sup, w.lb) : null;
  const rate = sup.weightRule?.minMgPerKg;
  const stage = lifeStageFor(s.profile.birthDate, s.profile.sex);
  const refPortion = ing?.portions?.[0];
  const refRows =
    ing && refPortion
      ? nutrientRows(
          Object.fromEntries(Object.entries(ing.perUnit).map(([k, v]) => [k, (v ?? 0) * refPortion.amount])),
          stage,
          { weightKg: s.profile.weightLb ? lbToKg(s.profile.weightLb) : undefined },
        ).filter((r) => r.amount > 0)
      : [];
  const today = toISODate();
  const now = reg ? regimenToday(reg, sup, today, s.profile.weightLb) : null;

  if (editing) return <EditSupplement sup={sup} onDone={() => setEditing(false)} />;

  return (
    <Screen>
      <Stack.Screen options={{ title: sup.category ?? 'Supplement' }} />
      <H1>{sup.name}</H1>
      {sup.product ? <P sub>{sup.product}</P> : null}
      <Card>
        {sup.serving ? <Info label="Serving" value={sup.serving} /> : null}
        {sup.targetRange ? <Info label="Target range" value={sup.targetRange} /> : null}
        {range ? <Info label="For your child" value={range} highlight /> : null}
        {sup.weightRule && !s.profile.weightLb ? (
          <P sub small>
            Add weight in Child profile to see an mg/kg range.
          </P>
        ) : null}
        {sup.fromMultivitamin ? <Info label="Already in SpectrumNeeds" value={sup.fromMultivitamin} /> : null}
        {sup.supplementalTarget ? <Info label="Plan" value={sup.supplementalTarget} /> : null}
      </Card>

      {sup.rateEditable && (
        <Card>
          <H2>Dose by weight</H2>
          <P sub small>
            Enter the mg/kg per day from your own formula. There is no standard pediatric dose, so the app does the arithmetic and does not suggest a rate.
          </P>
          <NumberField
            label="mg per kg per day"
            value={rate}
            placeholder="e.g. your formula"
            onChange={(v) =>
              s.upsert('supplements', {
                ...sup,
                edited: true,
                weightRule: v === undefined ? undefined : { minMgPerKg: v, maxMgPerKg: v, label: 'per day' },
              })
            }
          />
          {amount ? (
            <>
              <Info
                label={`For ${w.lb} lb${w.estimated ? ' (estimated from age)' : ''}`}
                value={`${amount.mg.toFixed(amount.mg < 100 ? 1 : 0)} mg/day${amount.units !== null ? ` ≈ ${fmtQty(amount.units)} ${amount.unitLabel}` : ''}`}
                highlight
              />
              {ing && (
                <Button
                  small
                  kind="secondary"
                  title={`Count ${Math.round(amount.mg * 10) / 10} mg/day in Daily totals`}
                  onPress={() => s.setDailyStack([...s.dailyStack.filter((x) => x.ingredientId !== ing.id), { ingredientId: ing.id, amount: Math.round(amount.mg * 100) / 100 }])}
                />
              )}
            </>
          ) : (
            <P sub small>
              {rate === undefined ? 'Enter a rate to see the amount for your child.' : 'Add a weight or birth date in Child profile.'}
            </P>
          )}
        </Card>
      )}

      {sup.titration.length > 0 && (
        <Card>
          <H2>Titration (ramp up by week)</H2>
          {sup.titration.map((w) => {
            const current = (now && now.week === w.week) || (now && now.atTarget && w.week === sup.titration.length);
            return (
              <View
                key={w.week}
                style={{
                  flexDirection: 'row',
                  gap: space(3),
                  padding: space(2),
                  borderRadius: 8,
                  backgroundColor: current ? colors.primarySoft : 'transparent',
                }}
              >
                <Text style={{ fontWeight: '700', width: 56, color: colors.ink }}>Week {w.week}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.ink }}>
                    AM: {w.am ?? '—'}
                    {w.pm ? `   PM: ${w.pm}` : ''}
                  </Text>
                  {w.total ? <Text style={{ color: colors.sub, fontSize: 12 }}>{w.total}</Text> : null}
                </View>
              </View>
            );
          })}
        </Card>
      )}

      {sup.watchFor.length > 0 && (
        <Card style={{ backgroundColor: colors.warnSoft, borderColor: colors.warnSoft }}>
          <H2>Watch for</H2>
          {sup.watchFor.map((w) => (
            <P key={w} small>
              • {w}
            </P>
          ))}
          <P sub small>
            If these show up, step back to the previous week's dose and check with your clinician.
          </P>
        </Card>
      )}
      {sup.tips.length > 0 && (
        <Card>
          <H2>Tips</H2>
          {sup.tips.map((t) => (
            <P key={t} small>
              • {t}
            </P>
          ))}
        </Card>
      )}

      {ing && (
        <Card>
          <H2>Per {ing.unit}</H2>
          <Row wrap gap={1.5}>
            {Object.entries(ing.perUnit)
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <Pill
                  key={k}
                  text={`${NUTRIENT_BY_ID[k]?.name ?? k} ${fmtNum(v!)} ${NUTRIENT_BY_ID[k]?.unit ?? ''}`}
                  color={colors.ink}
                  bg={colors.bg}
                />
              ))}
          </Row>
          {ing.source ? (
            <P sub small>
              {ing.source}
            </P>
          ) : null}
          {inStack ? (
            <Button
              small
              kind="secondary"
              title={`In Daily totals: ${inStack.amount} ${ing.unit}/day — open`}
              onPress={() => router.push('/totals')}
            />
          ) : (
            <Button
              small
              kind="secondary"
              title="Count in Daily totals"
              onPress={() => s.setDailyStack([...s.dailyStack, { ingredientId: ing.id, amount: ing.portions?.[0]?.amount ?? 1 }])}
            />
          )}
        </Card>
      )}

      {ing && refPortion && refRows.length > 0 && (
        <Card>
          <H2>RDA check for your child</H2>
          <P sub small>
            {refPortion.label} compared with the daily reference for {STAGE_LABEL[stage]}
            {s.profile.weightLb ? ` at ${s.profile.weightLb} lb` : ' (add a weight in Child profile for per-kg ranges)'}. Daily totals adds everything together.
          </P>
          <NutrientList rows={refRows} grouped={false} />
        </Card>
      )}

      <Card>
        <H2>Daily supplements</H2>
        {reg?.active ? (
          <>
            <P small>
              Started {formatDay(reg.startDate)}
              {now && sup.titration.length ? ` · week ${now.week}${now.atTarget ? ' (at target)' : ''}` : ''}
            </P>
            {now && (now.am || now.pm) ? (
              <P small>Today: {[now.am && `AM ${now.am}`, now.pm && `PM ${now.pm}`].filter(Boolean).join(' · ')}</P>
            ) : null}
            <Button kind="secondary" title="Stop giving" onPress={() => s.setRegimen({ ...reg, active: false })} />
          </>
        ) : (
          <>
            <DateTimeField label="Start date" value={start} onChange={setStart} mode="date" />
            <Button
              title={reg ? 'Restart' : 'Add to daily supplements'}
              onPress={() => s.setRegimen({ supplementId: sup.id, startDate: toISODate(start), active: true })}
            />
          </>
        )}
      </Card>
      <Button kind="ghost" title="Edit details" onPress={() => setEditing(true)} />
    </Screen>
  );
}

function Info({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <View>
      <Text style={{ color: colors.sub, fontSize: 12, fontWeight: '600' }}>{label}</Text>
      {highlight ? <Pill text={value} /> : <Text style={{ color: colors.ink, fontSize: 15 }}>{value}</Text>}
    </View>
  );
}

function EditSupplement({ sup, onDone }: { sup: Supplement; onDone: () => void }) {
  const s = useStore();
  const [f, setF] = useState({
    name: sup.name,
    category: sup.category ?? '',
    product: sup.product ?? '',
    serving: sup.serving ?? '',
    targetRange: sup.targetRange ?? '',
    watchFor: sup.watchFor.join('\n'),
    tips: sup.tips.join('\n'),
  });
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const lines = (t: string) =>
    t
      .split('\n')
      .map((x) => x.trim())
      .filter(Boolean);
  return (
    <Screen>
      <Field label="Name" value={f.name} onChangeText={set('name')} />
      <Field label="Category" value={f.category} onChangeText={set('category')} />
      <Field label="Product / brand" value={f.product} onChangeText={set('product')} />
      <Field label="Serving" value={f.serving} onChangeText={set('serving')} />
      <Field label="Target range" value={f.targetRange} onChangeText={set('targetRange')} />
      <Field label="Watch for (one per line)" value={f.watchFor} onChangeText={set('watchFor')} multiline />
      <Field label="Tips (one per line)" value={f.tips} onChangeText={set('tips')} multiline />
      <Button
        title="Save"
        onPress={() => {
          s.upsert('supplements', {
            ...sup,
            ...f,
            edited: sup.custom ? undefined : true,
            category: f.category || 'Other',
            watchFor: lines(f.watchFor),
            tips: lines(f.tips),
          });
          onDone();
        }}
      />
      {sup.custom && (
        <Button
          kind="danger"
          title="Delete supplement"
          onPress={() => {
            s.removeRegimen(sup.id);
            s.remove('supplements', sup.id);
            router.back();
          }}
        />
      )}
    </Screen>
  );
}
