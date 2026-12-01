const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

function load(file, fixtures) {
  const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    fileName: file,
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  });
  const module = { exports: {} };
  new Function('require', 'module', 'exports', outputText)(id => {
    assert.ok(Object.hasOwn(fixtures, id), `Unexpected import ${id} in ${file}`);
    return fixtures[id];
  }, module, module.exports);
  return module.exports;
}

function storage() {
  const entries = new Map();
  return load('src/settings.ts', {
    '@react-native-async-storage/async-storage': {
      getItem: async key => entries.get(key) ?? null,
      setItem: async (key, value) => { entries.set(key, value); },
    },
  });
}

test('server addresses select the protocol and retain explicit URLs', () => {
  const { normalizeServer } = storage();
  for (const [input, expected] of [
    ['192.168.1.10:3000', 'http://192.168.1.10:3000'],
    ['192.168.1.10', 'http://192.168.1.10'],
    ['localhost:3000', 'http://localhost:3000'],
    ['nas.local', 'http://nas.local'],
    ['nas', 'http://nas'],
    ['[::1]:3000', 'http://[::1]:3000'],
    ['2001:db8::1', 'http://[2001:db8::1]'],
    ['praxis.example.com', 'https://praxis.example.com'],
    ['praxis.example.com:3000/room', 'http://praxis.example.com:3000/room'],
    ['https://x.y', 'https://x.y'],
    ['https://nas.local/room', 'https://nas.local/room'],
    ['  ', ''],
  ]) {
    assert.equal(normalizeServer(input), expected);
    console.log(`${JSON.stringify(input)} → ${JSON.stringify(expected)}`);
  }
});

test('replaces identified and legacy review reminders while preserving other schedules', async () => {
  const review = { title: 'Praxis', body: '今天的复习在等你，十分钟就能巩固一遍。', data: { path: 'today' } };
  const unrelated = { identifier: 'another', content: { ...review, body: '另一个通知' }, trigger: { type: 'daily' } };
  const scheduled = [
    unrelated,
    { identifier: 'legacy-ios', content: review, trigger: { type: 'calendar', repeats: true } },
    { identifier: 'legacy-original-name', content: { ...review, title: '知行' }, trigger: { type: 'calendar', repeats: true } },
    { identifier: 'legacy-android', content: review, trigger: { type: 'daily' } },
    { identifier: 'praxis-review-reminder', content: review, trigger: { type: 'daily' } },
  ];
  const cancelled = [];
  const { applyReminder } = load('src/reminder.ts', {
    'expo-notifications': {
      setNotificationHandler() {},
      getAllScheduledNotificationsAsync: async () => [...scheduled],
      cancelScheduledNotificationAsync: async id => {
        cancelled.push(id);
        scheduled.splice(scheduled.findIndex(item => item.identifier === id), 1);
      },
      requestPermissionsAsync: async () => ({ granted: true }),
      scheduleNotificationAsync: async request => { scheduled.push(request); },
      SchedulableTriggerInputTypes: { DAILY: 'daily' },
    },
  });
  assert.equal(await applyReminder(true, 21, 7), 'on');
  assert.deepEqual(cancelled, ['legacy-ios', 'legacy-original-name', 'legacy-android', 'praxis-review-reminder']);
  assert.deepEqual(scheduled, [unrelated, {
    identifier: 'praxis-review-reminder', content: review, trigger: { type: 'daily', hour: 21, minute: 7 },
  }]);
  assert.equal(await applyReminder(false, 21, 7), 'off');
  assert.deepEqual(scheduled, [unrelated]);
});

const jsx = { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) };
const native = {
  StyleSheet: { create: value => value }, Platform: { OS: 'ios' }, Linking: { openURL() {} },
  ActivityIndicator: 'ActivityIndicator', KeyboardAvoidingView: 'KeyboardAvoidingView', Pressable: 'Pressable',
  ScrollView: 'ScrollView', Switch: 'Switch', Text: 'Text', TextInput: 'TextInput', View: 'View',
};
const theme = { usePalette: () => ({}) };

function hooks() {
  const values = [];
  let next = 0;
  return { begin: () => { next = 0; }, values, react: {
    useState(initial) {
      const slot = next++;
      if (!(slot in values)) values[slot] = initial;
      return [values[slot], value => { values[slot] = value; }];
    },
    useEffect() {},
    useCallback: callback => callback,
  } };
}

function* children(node) {
  if (Array.isArray(node)) {
    for (const child of node) yield* children(child);
  } else if (node && typeof node === 'object') {
    yield node;
    yield* children(node.props?.children);
    if (node.props?.value?.type) yield* children(node.props.value);
  }
}

function text(node) {
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(text).join('');
  return node && typeof node === 'object' ? text(node.props?.children) : '';
}

test('setup saves before a failed connection probe, keeps minute 07, and saves a cleared address', async () => {
  const state = hooks();
  const settings = storage();
  const trace = [];
  let online = false;
  const Setup = load('src/SetupScreen.tsx', {
    'react': state.react, 'react/jsx-runtime': jsx, 'react-native': native,
    'expo-constants': { expoConfig: { version: 'fixture' } }, './theme': theme,
    './settings': { ...settings, probeServer: async url => {
      trace.push('probe');
      assert.equal((await settings.loadSettings()).server, url);
      return online ? { ok: true, detail: 'HTTP 200' } : { ok: false, detail: 'Network request failed' };
    } },
    './reminder': { applyReminder: async (_on, hour, minute) => {
      assert.deepEqual([hour, minute], [21, 7]);
      return 'on';
    } },
  }).default;
  const initial = { ...settings.DEFAULTS, server: '192.168.1.10:3000', remind: true, remindHour: 21, keepAwake: false };
  let opened = false;
  const onSave = async next => { await settings.saveSettings(next); trace.push('save'); };
  const render = () => { state.begin(); return Setup({ initial, onSave, onOpen: () => { opened = true; } }); };
  const button = label => [...children(render())].find(node => node.type === 'Pressable' && text(node) === label);
  [...children(render())].find(node => node.props?.accessibilityLabel === '提醒分钟').props.onChangeText('07');
  [...children(render())].filter(node => node.type === 'Switch')[1].props.onValueChange(true);
  await button('保存设置').props.onPress();
  assert.deepEqual(trace, ['save', 'probe']);
  assert.deepEqual(await settings.loadSettings(), { ...initial, server: 'http://192.168.1.10:3000', remindMinute: 7, keepAwake: true });
  assert.match(text(render()), /已保存，连不上：Network request failed/);
  assert.equal(opened, false);
  online = true;
  await button('保存设置').props.onPress();
  assert.match(text(render()), /已连上 Praxis（HTTP 200）/);
  assert.ok(button('进入 Praxis'));
  assert.equal(opened, false);
  [...children(render())].find(node => node.type === 'TextInput' && node.props.keyboardType === 'url').props.onChangeText('');
  await button('保存设置').props.onPress();
  assert.deepEqual(trace, ['save', 'probe', 'save', 'probe', 'save']);
  assert.equal((await settings.loadSettings()).server, '');
  assert.match(text(render()), /地址已清空/);
  assert.equal(button('进入 Praxis'), undefined);
});

test('App keeps initial setup open after saving, waits for Open, and returns to setup on clearing', async () => {
  const state = hooks();
  const settings = storage();
  state.values[0] = settings.DEFAULTS;
  const App = load('App.tsx', {
    'react': state.react, 'react/jsx-runtime': jsx, 'react-native': native,
    'expo-status-bar': { StatusBar: 'StatusBar' }, 'react-native-safe-area-context': { SafeAreaProvider: 'SafeAreaProvider' },
    'expo-notifications': { useLastNotificationResponse: () => null }, 'expo-keep-awake': {},
    './src/SetupScreen': 'SetupScreen', './src/WebScreen': 'WebScreen', './src/settings': settings,
    './src/theme': theme, './src/reminder': {},
  }).default;
  const render = type => { state.begin(); return [...children(App())].find(node => node.type === type); };
  await render('SetupScreen').props.onSave({ ...settings.DEFAULTS, server: 'https://praxis.example.com' });
  assert.equal(render('WebScreen'), undefined);
  render('SetupScreen').props.onOpen();
  const screen = render('WebScreen');
  assert.equal(screen.props.server, 'https://praxis.example.com');
  screen.props.onSettings();
  await render('SetupScreen').props.onSave(settings.DEFAULTS);
  assert.ok(render('SetupScreen'));
  assert.equal((await settings.loadSettings()).server, '');
});

test('gateway sign-in and return stay in the WebView, external documents use Safari', () => {
  const opened = [];
  const state = hooks();
  state.react.useRef = () => ({ current: null });
  const { default: Web } = load('src/WebScreen.tsx', {
    'react': state.react, 'react/jsx-runtime': jsx, 'react-native': { ...native, Linking: { openURL: url => opened.push(url) } },
    'react-native-webview': { WebView: 'WebView' }, 'react-native-safe-area-context': { SafeAreaView: 'SafeAreaView' }, './theme': theme,
  });
  const render = server => [...children(Web({ server, openPath: null, onOpenedPath() {}, onSettings() {} }))].find(node => node.type === 'WebView');
  const gateway = render('https://gateway.example.org/learn/');
  for (const url of ['https://gateway.example.org/c/test/?next=%2Flearn%2F', 'https://gateway.example.org/manager/', 'https://gateway.example.org/learn/today']) {
    assert.equal(gateway.props.onShouldStartLoadWithRequest({ url }), true);
  }
  for (const url of ['https://example.com/paper', 'https://gateway.example.org.evil.example/']) {
    assert.equal(gateway.props.onShouldStartLoadWithRequest({ url }), false);
  }
  const server = 'http://[::1]:3000/praxis';
  const web = render(server);
  assert.equal(web.props.onShouldStartLoadWithRequest({ url: `${server}/today` }), true);
  assert.equal(web.props.onShouldStartLoadWithRequest({ url: 'http://[::2]:3000/praxis' }), false);
  assert.deepEqual(opened, ['https://example.com/paper', 'https://gateway.example.org.evil.example/', 'http://[::2]:3000/praxis']);
  assert.equal(web.props.injectedJavaScriptBeforeContentLoaded, undefined);
  assert.equal(gateway.props.injectedJavaScriptBeforeContentLoaded, undefined);
});
