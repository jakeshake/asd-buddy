import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, Switch, Text, View } from 'react-native';
import { Alert } from '../../lib/alert';
import { DoseList, PulseStrip } from '../../components/DoseList';
import { WeightNote } from '../../components/ProtocolPlan';
import { Button, Card, Chip, Columns, DateTimeField, H2, P, Pill, Progress, Row, Screen, Stat } from '../../components/ui';
import { addDays, formatDay, formatTime12, toISODate } from '../../lib/dates';
import { childWeight } from '../../lib/dosing';
import { cancelProtocolReminders, ensurePermission, refreshReminders, scheduleProtocolReminders } from '../../lib/notifications';
import { adherence, dayStatus, endDate, nextDue, scheduleForDate, totalDays, upcomingPattern, weekDays } from '../../lib/protocolEngine';
import { activeRun, useStore } from '../../store';
import { colors, space } from '../../theme';

export default function ProtocolTab() {
  const s = useStore();
  const a = activeRun(s);
  const today = toISODate();
  const [date, setDate] = useState(today);
  const [editing, setEditing] = useState<{ doseIds: string[]; at: Date } | null>(null);
  const w = childWeight(s.profile);

  if (!a) {
    return (
      <Screen>
        <P sub>Pick a protocol template to get a day-by-day checklist, ON/OFF pulse tracking, reminders and lab tracking.</P>
        {s.templates.map((t) => (
          <Card key={t.id}>
            <H2>{t.name}</H2>
            <P sub small>
              {t.description}
            </P>
            <Button title="Set up" onPress={() => router.push({ pathname: '/protocol/setup', params: { templateId: t.id } })} />
          </Card>
        ))}
        {s.runs.length > 0 && (
          <Card>
            <H2>Past runs</H2>
            {s.runs.map((r) => (
              <Row key={r.id} style={{ justifyContent: 'space-between' }}>
                <P small>
                  {s.templates.find((t) => t.id === r.templateId)?.shortName} · started {formatDay(r.startDate, false)}
                  {r.endedOn ? ` · ended ${formatDay(r.endedOn, false)}` : ''}
                </P>
                <Button
                  small
                  kind="ghost"
                  title="Resume"
                  onPress={() => {
                    s.updateRun(r.id, { endedOn: undefined });
                    useStore.setState({ activeRunId: r.id });
                  }}
                />
              </Row>
            ))}
          </Card>
        )}
        <Button kind="secondary" title="Folinic acid calculator" onPress={() => router.push('/protocol/folinic')} />
        <Button kind="secondary" title="Lab results" onPress={() => router.push('/protocol/labs')} />
      </Screen>
    );
  }

  const { run, template } = a;
  const status = dayStatus(template, run, date);
  const doses = scheduleForDate(template, run, date, w.lb);
  const checks = run.checks[date] ?? {};
  const adh = adherence(template, run, today < endDate(template, run) ? today : endDate(template, run));
  const strip = upcomingPattern(template, run, addDays(date, -3), 7).map(({ date: d, status: st }) => ({
    date: d,
    label: formatDay(d).slice(0, 3),
    on: st.mode === 'pulse' ? st.isOn : st.mode === 'continuous' ? true : null,
    today: d === date,
  }));
  const currentWeek = Math.max(0, Math.min(Math.ceil(dayStatus(template, run, today).day / 7), totalDays(template) / 7));
  const nextMilestone = template.milestones.find((m) => m.week >= currentWeek);

  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const due = date === today && (status.mode === 'pulse' || status.mode === 'continuous') ? nextDue(doses, checks, nowMin) : null;
  const week = Math.max(1, Math.min(status.week || currentWeek || 1, totalDays(template) / 7));
  const days = weekDays(template, run, week);

  const afterToggle = () => {
    // reminders are re-planned from what has actually been given
    setTimeout(() => {
      if (activeRun(useStore.getState())?.run.remindersEnabled) refreshReminders().catch(() => {});
    }, 0);
  };
  const toggle = (id: string) => {
    s.toggleDose(run.id, date, id);
    afterToggle();
  };
  const giveSlot = (ids: string[]) => {
    for (const id of ids) if (!checks[id]) s.toggleDose(run.id, date, id);
    afterToggle();
  };
  const startEdit = (doseIds: string | string[]) => {
    const ids = Array.isArray(doseIds) ? doseIds : [doseIds];
    setEditing({ doseIds: ids, at: new Date(checks[ids[0]] ?? Date.now()) });
  };
  const saveEdit = () => {
    if (!editing) return;
    for (const id of editing.doseIds) s.setDoseTime(run.id, date, id, editing.at.toISOString());
    setEditing(null);
    afterToggle();
  };
  const setLead = (m: number) => {
    s.updateRun(run.id, { leadMin: m });
    setTimeout(() => refreshReminders().catch(() => {}), 0);
  };

  const toggleReminders = async (on: boolean) => {
    if (on) {
      const ok = await ensurePermission();
      if (!ok) {
        Alert.alert('Notifications are off', 'Allow notifications for ASD Buddy in your phone settings to get dose reminders.');
        return;
      }
      s.updateRun(run.id, { remindersEnabled: true });
      const n = await scheduleProtocolReminders(template, { ...run, remindersEnabled: true }, s.profile.name, w.lb);
      Alert.alert('Reminders on', `${n} reminders scheduled for the next week. They refresh each time you open the app.`);
    } else {
      s.updateRun(run.id, { remindersEnabled: false });
      await cancelProtocolReminders();
    }
  };

  const setOverride = (v: 'on' | 'off') => {
    s.setOverride(run.id, date, v === (status.scheduledOn ? 'on' : 'off') ? null : v);
    if (run.remindersEnabled)
      setTimeout(() => {
        const fresh = activeRun(useStore.getState());
        if (fresh) scheduleProtocolReminders(fresh.template, fresh.run, s.profile.name, w.lb).catch(() => {});
      }, 0);
  };

  return (
    <Screen broad>
      <Columns
        left={
          <>
            <Card>
              <Row style={{ justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <H2>{template.shortName}</H2>
                  <P sub small>
                    {formatDay(run.startDate, false)} → {formatDay(endDate(template, run), false)}
                  </P>
                </View>
                {status.mode === 'pulse' || status.mode === 'continuous' ? <Pill text={`Week ${status.week} · ${status.phase?.label}`} /> : null}
              </Row>
              <Progress pct={(Math.min(Math.max(dayStatus(template, run, today).day, 0), totalDays(template)) / totalDays(template)) * 100} />
              <Row gap={3}>
                <Stat label="Adherence" value={`${adh.pct}%`} sub={`${adh.given}/${adh.due} doses`} />
                <Stat label="ON days" value={String(adh.onDays)} />
                <Stat label="OFF days" value={String(adh.offDays)} />
              </Row>
              {nextMilestone && (
                <View style={{ backgroundColor: colors.accentSoft, borderRadius: 10, padding: space(3) }}>
                  <Text style={{ fontWeight: '700', color: colors.ink }}>
                    Week {nextMilestone.week}: {nextMilestone.title}
                  </Text>
                  <P small sub>
                    {nextMilestone.detail}
                  </P>
                </View>
              )}
            </Card>

            {due && (
              <Card style={{ borderColor: colors.primary, borderWidth: 2 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <H2>Next up · {formatTime12(due.time)}</H2>
                  <Pill
                    text={due.inMin > 1 ? `in ${due.inMin >= 90 ? `${Math.round(due.inMin / 6) / 10} h` : `${due.inMin} min`}` : due.inMin >= -1 ? 'now' : `${-due.inMin} min overdue`}
                    color={due.inMin < -1 ? colors.warn : colors.primary}
                    bg={due.inMin < -1 ? colors.warnSoft : colors.primarySoft}
                  />
                </Row>
                {due.slot.map((d) => (
                  <View key={d.id}>
                    <Text style={{ fontWeight: '600', color: colors.ink }}>
                      {d.name} — {d.resolvedAmount}
                    </Text>
                    {d.shiftNote ? <Text style={{ color: colors.warn, fontSize: 13 }}>{d.shiftNote}</Text> : null}
                    {d.instructions ? <Text style={{ color: colors.sub, fontSize: 13 }}>{d.instructions}</Text> : null}
                  </View>
                ))}
                <Row gap={2}>
                  <Button title="Given now ✓" onPress={() => giveSlot(due.slot.map((d) => d.id))} style={{ flex: 2 }} />
                  <Button
                    kind="secondary"
                    title="Given earlier…"
                    onPress={() => {
                      giveSlot(due.slot.map((d) => d.id));
                      startEdit(due.slot.map((d) => d.id));
                    }}
                    style={{ flex: 1.4 }}
                  />
                </Row>
                {due.then && (
                  <P sub small>
                    Then at {formatTime12(due.then.time)}: {due.then.items.map((d) => d.name).join(', ')}
                  </P>
                )}
              </Card>
            )}

            <Card>
              <H2>Week {week}</H2>
              <Row gap={1}>
                {days.map((d) => {
                  const st = d.status;
                  const on = st.mode === 'pulse' ? st.isOn : st.mode === 'continuous';
                  const sel = d.date === date;
                  return (
                    <Pressable
                      key={d.date}
                      onPress={() => setDate(d.date)}
                      style={{
                        flex: 1,
                        alignItems: 'center',
                        paddingVertical: 6,
                        borderRadius: 8,
                        backgroundColor: on ? colors.on : '#EEF0F0',
                        borderWidth: sel ? 2 : 0,
                        borderColor: colors.ink,
                      }}
                    >
                      <Text style={{ fontSize: 10, color: on ? '#fff' : colors.sub }}>{formatDay(d.date).slice(0, 3)}</Text>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: on ? '#fff' : colors.sub }}>{st.mode === 'pulse' ? (on ? 'ON' : 'OFF') : '●'}</Text>
                      <Text style={{ fontSize: 10, color: on ? '#fff' : colors.sub }}>
                        {d.given}/{d.due}
                      </Text>
                    </Pressable>
                  );
                })}
              </Row>
              <P sub small>
                Doses given / due each day. Tap a day to see its checklist.
              </P>
            </Card>
          </>
        }
        right={
          <>
            <Card>
              <Row style={{ justifyContent: 'space-between' }}>
                <Button small kind="ghost" title="‹ Prev" onPress={() => setDate(addDays(date, -1))} />
                <View style={{ alignItems: 'center' }}>
                  <Text style={{ fontWeight: '700', color: colors.ink }}>{date === today ? 'Today' : formatDay(date)}</Text>
                  {date !== today && (
                    <Text onPress={() => setDate(today)} style={{ color: colors.primary, fontSize: 12 }}>
                      Back to today
                    </Text>
                  )}
                </View>
                <Button small kind="ghost" title="Next ›" onPress={() => setDate(addDays(date, 1))} />
              </Row>
              <PulseStrip days={strip} />
              {status.mode === 'notStarted' && <P sub>Protocol starts {formatDay(run.startDate)}.</P>}
              {status.mode === 'finished' && <P sub>Protocol finished. Record your retest in Lab results.</P>}
              {status.phase && (
                <>
                  <Text style={{ fontWeight: '700', color: colors.ink }}>
                    Phase {status.phase.label}: {status.phase.name}
                  </Text>
                  <P sub small>
                    {status.phase.summary}
                  </P>
          </>
        )}
        {status.mode === 'pulse' && (
          <View style={{ gap: space(2) }}>
            <Row gap={2}>
              <Button small kind={status.isOn ? 'primary' : 'secondary'} title="ON day" onPress={() => setOverride('on')} />
              <Button small kind={!status.isOn ? 'primary' : 'secondary'} title="OFF day" onPress={() => setOverride('off')} />
              {status.overridden && <Pill text="changed by you" color={colors.warn} bg={colors.warnSoft} />}
            </Row>
            <P sub small>
              {status.isOn
                ? 'ON day: everything on the list below.'
                : `OFF day: hold ${[...new Set(status.phase!.doses.filter((d) => d.schedule === 'on').map((d) => d.name))].join(', ')}. Everything else continues.`}
            </P>
          </View>
        )}
        <DoseList doses={doses} checks={checks} onToggle={toggle} onEditTime={startEdit} />
        {editing && (
          <View style={{ backgroundColor: colors.primarySoft, borderRadius: 10, padding: space(3), gap: space(2) }}>
            <DateTimeField label="Time given" value={editing.at} onChange={(d) => setEditing({ ...editing, at: d })} mode="time" />
            <Row gap={2}>
              <Button small title="Save time" onPress={saveEdit} />
              <Button small kind="ghost" title="Cancel" onPress={() => setEditing(null)} />
            </Row>
          </View>
        )}
        <WeightNote lb={w.lb} estimated={w.estimated} assumed={w.assumed} />
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <H2>Dose reminders</H2>
            <P sub small>
              A reminder for each dose, following the ON/OFF schedule and your daily times.
            </P>
          </View>
          {Platform.OS !== 'web' && <Switch value={run.remindersEnabled} onValueChange={toggleReminders} trackColor={{ true: colors.primary }} />}
        </Row>
        {Platform.OS === 'web' && <P small>Turn reminders on in the phone app. Doses you check off here sync to it.</P>}
        {Platform.OS !== 'web' && run.remindersEnabled && (
          <View style={{ gap: space(2) }}>
            <P sub small>
              Remind me:
            </P>
            <Row wrap gap={2}>
              {[0, 5, 10, 15].map((m) => (
                <Chip key={m} label={m === 0 ? 'At the time' : `${m} min before`} selected={(run.leadMin ?? 0) === m} onPress={() => setLead(m)} />
              ))}
            </Row>
            <P sub small>
              Each reminder says what to give and what comes next, skips doses you've already checked off, and moves the binder reminder if something was given late.
            </P>
          </View>
        )}
      </Card>

      <Button kind="secondary" title="Plan & shopping list" onPress={() => router.push('/protocol/plan')} />
      <Button kind="secondary" title="Folinic acid calculator" onPress={() => router.push('/protocol/folinic')} />
      <Row gap={2}>
        <Button kind="secondary" title="Protocol guide" onPress={() => router.push('/protocol/guide')} style={{ flex: 1 }} />
        <Button kind="secondary" title="Lab results" onPress={() => router.push('/protocol/labs')} style={{ flex: 1 }} />
      </Row>
      <Button
        kind="danger"
        title="End this protocol"
        onPress={() =>
          Alert.alert('End protocol?', 'Your checklist history is kept. Reminders will stop.', [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'End',
              style: 'destructive',
              onPress: () => {
                cancelProtocolReminders().catch(() => {});
                s.endRun(run.id);
              },
            },
          ])
        }
      />
          </>
        }
      />
    </Screen>
  );
}
