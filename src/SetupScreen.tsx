import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import Constants from 'expo-constants';
import { normalizeServer, probeServer, type Settings } from './settings';
import { applyReminder } from './reminder';
import { usePalette, type Palette } from './theme';

type Props = { initial: Settings; onDone: (s: Settings) => void; onCancel?: () => void };

export default function SetupScreen({ initial, onDone, onCancel }: Props) {
  const p = usePalette();
  const s = styles(p);
  const [server, setServer] = useState(initial.server);
  const [remind, setRemind] = useState(initial.remind);
  const [hour, setHour] = useState(initial.remindHour);
  const [minute, setMinute] = useState(initial.remindMinute);
  const [keepAwake, setKeepAwake] = useState(initial.keepAwake);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  async function connect() {
    const url = normalizeServer(server);
    if (!url) { setNote('先填 Praxis 网页版的地址'); return; }
    setBusy(true);
    setNote('');
    const probe = await probeServer(url);
    if (!probe.ok) { setBusy(false); setNote('连不上：' + probe.detail); return; }
    const r = await applyReminder(remind, hour, minute);
    setBusy(false);
    if (r === 'denied') setNote('没有通知权限，复习提醒没开。可以在 iPhone 设置 → Praxis → 通知 里打开。');
    onDone({ server: url, remind: r === 'on', remindHour: hour, remindMinute: minute, keepAwake });
  }

  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
        <Text style={s.title}>Praxis</Text>
        <Text style={s.sub}>讲课、练习、复习，都在电脑上的 Praxis 里；这里是它的手机入口。</Text>

        <Text style={s.label}>Praxis 网页版地址</Text>
        <TextInput
          style={s.input}
          value={server}
          onChangeText={setServer}
          placeholder="https://你的地址/"
          placeholderTextColor={p.muted}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          returnKeyType="go"
          onSubmitEditing={connect}
        />
        <Text style={s.help}>在家可以填电脑的 Tailscale 地址，在外面填分享网关的地址。只存在这台手机上。</Text>

        <View style={s.row}>
          <View style={s.rowText}>
            <Text style={s.rowTitle}>每天提醒复习</Text>
            <Text style={s.help}>到点发一条通知，点开直接进"今日"。</Text>
          </View>
          <Switch value={remind} onValueChange={setRemind} trackColor={{ true: p.accent }} />
        </View>
        {remind && (
          <View style={s.timeRow}>
            <Stepper p={p} value={`${pad(hour)} 时`} onMinus={() => setHour((hour + 23) % 24)} onPlus={() => setHour((hour + 1) % 24)} />
            <Stepper p={p} value={`${pad(minute)} 分`} onMinus={() => setMinute((minute + 45) % 60)} onPlus={() => setMinute((minute + 15) % 60)} />
          </View>
        )}

        <View style={s.row}>
          <View style={s.rowText}>
            <Text style={s.rowTitle}>用的时候屏幕常亮</Text>
            <Text style={s.help}>口语练习、听讲时不自动熄屏。</Text>
          </View>
          <Switch value={keepAwake} onValueChange={setKeepAwake} trackColor={{ true: p.accent }} />
        </View>

        {note ? <Text style={s.note}>{note}</Text> : null}

        <Pressable style={({ pressed }) => [s.btn, pressed && { opacity: 0.85 }]} onPress={connect} disabled={busy}>
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>{initial.server ? '保存并打开' : '连接'}</Text>}
        </Pressable>
        {onCancel && (
          <Pressable style={s.link} onPress={onCancel}><Text style={s.linkText}>返回</Text></Pressable>
        )}
        <Text style={s.version}>Praxis {Constants.expoConfig?.version ?? ''} · 基于开源项目 LearnHarness（AGPL-3.0）</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Stepper({ p, value, onMinus, onPlus }: { p: Palette; value: string; onMinus: () => void; onPlus: () => void }) {
  const s = styles(p);
  return (
    <View style={s.stepper}>
      <Pressable style={s.stepBtn} onPress={onMinus} hitSlop={8}><Text style={s.stepGlyph}>−</Text></Pressable>
      <Text style={s.stepValue}>{value}</Text>
      <Pressable style={s.stepBtn} onPress={onPlus} hitSlop={8}><Text style={s.stepGlyph}>＋</Text></Pressable>
    </View>
  );
}

const styles = (p: Palette) => StyleSheet.create({
  root: { flex: 1, backgroundColor: p.bg },
  body: { padding: 24, paddingTop: 72, gap: 10 },
  title: { fontSize: 40, fontWeight: '700', color: p.ink, letterSpacing: 1 },
  sub: { fontSize: 15, lineHeight: 22, color: p.muted, marginBottom: 18 },
  label: { fontSize: 14, fontWeight: '600', color: p.ink, marginTop: 6 },
  input: { borderWidth: 1, borderColor: p.line, backgroundColor: p.card, color: p.ink, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  help: { fontSize: 13, lineHeight: 18, color: p.muted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: p.line },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 16, color: p.ink },
  timeRow: { flexDirection: 'row', gap: 12 },
  stepper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: p.line, borderRadius: 10, backgroundColor: p.card },
  stepBtn: { paddingHorizontal: 14, paddingVertical: 8 },
  stepGlyph: { fontSize: 18, color: p.accent },
  stepValue: { minWidth: 56, textAlign: 'center', fontSize: 16, color: p.ink },
  note: { marginTop: 14, fontSize: 14, lineHeight: 20, color: p.danger },
  btn: { marginTop: 22, backgroundColor: p.accent, borderRadius: 12, paddingVertical: 15, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 17, fontWeight: '600' },
  link: { alignItems: 'center', paddingVertical: 12 },
  linkText: { color: p.accent, fontSize: 15 },
  version: { marginTop: 28, fontSize: 12, color: p.muted, textAlign: 'center' },
});
