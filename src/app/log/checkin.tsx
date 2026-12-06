import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, Card, Field, H2, P, Progress, Row, Screen } from '../../components/ui';
import { MILESTONE_ITEM_BY_ID, MILESTONE_SECTIONS } from '../../data/milestones';
import { formatDay, toISODate, uid } from '../../lib/dates';
import { monthLabel, monthlyReviews, NEXT_STATE, summary, weekStart } from '../../lib/milestones';
import { useStore } from '../../store';
import { colors, space, themed } from '../../theme';
import { MilestoneState } from '../../types';

const GLYPH = themed((): Record<'none' | MilestoneState, { color: string; label: string }> => ({
  none: { color: colors.faint, label: 'Not yet' },
  emerging: { color: colors.warn, label: 'Emerging' },
  mastered: { color: colors.primary, label: 'Mastered' },
}));

/** drawn (not a font glyph) so it looks the same on every phone: empty ring / ring with dot / filled with tick */
function StatusDot({ st }: { st: 'none' | MilestoneState }) {
  const c = GLYPH[st].color;
  return (
    <View
      style={{
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: c,
        backgroundColor: st === 'mastered' ? c : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 1,
      }}
    >
      {st === 'mastered' && <Text style={{ color: '#fff', fontWeight: '800', fontSize: 14 }}>✓</Text>}
      {st === 'emerging' && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c }} />}
    </View>
  );
}

export default function CheckIn() {
  const progress = useStore((s) => s.milestones);
  const log = useStore((s) => s.milestoneLog);
  const notes = useStore((s) => s.milestoneNotes);
  const focus = useStore((s) => s.milestoneFocus);
  const setMilestone = useStore((s) => s.setMilestone);
  const setFocus = useStore((s) => s.setMilestoneFocus);
  const upsert = useStore((s) => s.upsert);
  const [open, setOpen] = useState<string | null>(MILESTONE_SECTIONS[0].id);
  const [openMonth, setOpenMonth] = useState<string | null>(null);

  const sum = summary(progress);
  const today = toISODate();
  const wk = weekStart(today);
  const thisWeek = notes.find((n) => weekStart(n.date) === wk);
  const [draft, setDraft] = useState({
    wins: thisWeek?.wins ?? '',
    support: thisWeek?.support ?? '',
    behaviors: thisWeek?.behaviors ?? '',
    questions: thisWeek?.questions ?? '',
  });
  const [saved, setSaved] = useState(false);
  const reviews = monthlyReviews(log, today.slice(0, 7));
  const pastNotes = notes.filter((n) => weekStart(n.date) !== wk).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);

  return (
    <Screen>
      <Card>
        <H2>Milestones</H2>
        <P sub small>
          Social, language, play and thinking skills for ages 3–4. Tap a skill as it changes: not yet → emerging (ring with a dot) → mastered (tick).
        </P>
        <Progress pct={(sum.mastered / sum.total) * 100} />
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={{ color: colors.primary, fontWeight: '700' }}>{sum.mastered} mastered</Text>
          <Text style={{ color: colors.warn, fontWeight: '700' }}>{sum.emerging} emerging</Text>
          <Text style={{ color: colors.sub }}>{sum.total - sum.mastered - sum.emerging} not yet</Text>
        </Row>
      </Card>

      {MILESTONE_SECTIONS.map((sec) => {
        const ids = sec.groups.flatMap((g) => g.items.map((i) => i.id));
        const m = ids.filter((id) => progress[id]?.status === 'mastered').length;
        const e = ids.filter((id) => progress[id]?.status === 'emerging').length;
        const isOpen = open === sec.id;
        return (
          <Card key={sec.id}>
            <Pressable onPress={() => setOpen(isOpen ? null : sec.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: space(2) }}>
              <Text style={{ fontSize: 22 }}>{sec.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: colors.ink, fontSize: 16 }}>{sec.title}</Text>
                <Text style={{ color: colors.sub, fontSize: 12 }}>
                  {m} mastered{e ? ` · ${e} emerging` : ''} · {ids.length} total
                </Text>
              </View>
              <Text style={{ color: colors.sub, fontSize: 18 }}>{isOpen ? '▾' : '▸'}</Text>
            </Pressable>
            {isOpen && (
              <View style={{ gap: space(3) }}>
                {sec.blurb ? <P sub small>{sec.blurb}</P> : null}
                {sec.groups.map((g) => (
                  <View key={g.id} style={{ gap: 2 }}>
                    <Text style={{ fontWeight: '700', color: colors.ink }}>{g.title}</Text>
                    {g.items.map((it) => {
                      const st = progress[it.id]?.status ?? 'none';
                      const gl = GLYPH[st];
                      return (
                        <Pressable
                          key={it.id}
                          onPress={() => setMilestone(it.id, NEXT_STATE[st])}
                          accessibilityLabel={`${it.text}: ${gl.label}`}
                          style={({ pressed }) => ({ flexDirection: 'row', gap: space(2), paddingVertical: 6, opacity: pressed ? 0.6 : 1 })}
                        >
                          <StatusDot st={st} />
                          <View style={{ flex: 1 }}>
                            <Text style={{ color: colors.ink, fontSize: 15 }}>{it.text}</Text>
                            {progress[it.id] ? (
                              <Text style={{ color: gl.color, fontSize: 12 }}>
                                {gl.label} · {formatDay(progress[it.id].since, false)}
                              </Text>
                            ) : null}
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
              </View>
            )}
          </Card>
        );
      })}

      <Card>
        <H2>Notes for the week of {formatDay(wk, false)}</H2>
        <Field label="Biggest wins this week" value={draft.wins} onChangeText={(t) => (setDraft({ ...draft, wins: t }), setSaved(false))} multiline />
        <Field label="Areas needing more support" value={draft.support} onChangeText={(t) => (setDraft({ ...draft, support: t }), setSaved(false))} multiline />
        <Field label="New behaviors observed" value={draft.behaviors} onChangeText={(t) => (setDraft({ ...draft, behaviors: t }), setSaved(false))} multiline />
        <Field label="Questions for specialists" value={draft.questions} onChangeText={(t) => (setDraft({ ...draft, questions: t }), setSaved(false))} multiline />
        <Button
          title={saved ? 'Saved ✓' : 'Save notes'}
          onPress={() => {
            const clean = (x: string) => x.trim() || undefined;
            upsert('milestoneNotes', {
              id: thisWeek?.id ?? uid(),
              date: thisWeek?.date ?? today,
              wins: clean(draft.wins),
              support: clean(draft.support),
              behaviors: clean(draft.behaviors),
              questions: clean(draft.questions),
            });
            setSaved(true);
          }}
        />
        {pastNotes.map((n) => (
          <View key={n.id} style={{ borderTopWidth: 1, borderColor: colors.line, paddingTop: space(2), gap: 2 }}>
            <Text style={{ fontWeight: '700', color: colors.ink }}>Week of {formatDay(weekStart(n.date), false)}</Text>
            {n.wins ? <P small>Wins: {n.wins}</P> : null}
            {n.support ? <P small>Needs support: {n.support}</P> : null}
            {n.behaviors ? <P small>New: {n.behaviors}</P> : null}
            {n.questions ? <P small>Ask: {n.questions}</P> : null}
          </View>
        ))}
      </Card>

      <Card>
        <H2>Monthly review</H2>
        <P sub small>
          Built from the skills you mark above — what was mastered and what started emerging each month. Write the focus areas yourself.
        </P>
        {reviews.map((r) => {
          const isOpen = openMonth === r.month || (openMonth === null && r.month === today.slice(0, 7));
          const list = (ids: string[]) => ids.map((id) => MILESTONE_ITEM_BY_ID[id]?.text).filter(Boolean);
          return (
            <View key={r.month} style={{ borderTopWidth: 1, borderColor: colors.line, paddingTop: space(2), gap: space(2) }}>
              <Pressable onPress={() => setOpenMonth(isOpen ? '' : r.month)} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontWeight: '700', color: colors.ink }}>{monthLabel(r.month)}</Text>
                <Text style={{ color: colors.sub, fontSize: 13 }}>
                  {r.mastered.length} mastered · {r.emerging.length} emerging {isOpen ? '▾' : '▸'}
                </Text>
              </Pressable>
              {isOpen && (
                <>
                  <P small>Skills mastered: {r.mastered.length ? '' : 'none yet'}</P>
                  {list(r.mastered).map((t) => (
                    <P key={t} small sub>
                      ✓ {t}
                    </P>
                  ))}
                  <P small>Skills emerging: {r.emerging.length ? '' : 'none yet'}</P>
                  {list(r.emerging).map((t) => (
                    <P key={t} small sub>
                      • {t}
                    </P>
                  ))}
                  <Field label="Focus areas" value={focus[r.month] ?? ''} onChangeText={(t) => setFocus(r.month, t)} multiline placeholder="What to work on next month" />
                </>
              )}
            </View>
          );
        })}
      </Card>

      <Button kind="secondary" title="Mood & symptoms (daily)" onPress={() => router.push('/log/mood')} />
      <P sub small>
        Based on a parent-made checklist. It is a way to notice and share progress with your child's care team — not a diagnostic or clinical assessment.
      </P>
    </Screen>
  );
}
