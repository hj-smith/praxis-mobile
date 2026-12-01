import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import SetupScreen from './src/SetupScreen';
import WebScreen from './src/WebScreen';
import { loadSettings, saveSettings, type Settings } from './src/settings';
import { usePalette } from './src/theme';
import './src/reminder';

export default function App() {
  const p = usePalette();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [editing, setEditing] = useState(false);
  const [openPath, setOpenPath] = useState<string | null>(null);

  useEffect(() => { loadSettings().then(setSettings); }, []);

  // 点开复习提醒：记下要去的页面，网页那边跳过去
  const lastResponse = Notifications.useLastNotificationResponse();
  useEffect(() => {
    const path = lastResponse?.notification.request.content.data?.path;
    if (typeof path === 'string') setOpenPath(path);
  }, [lastResponse]);

  useEffect(() => {
    if (!settings?.keepAwake) return;
    activateKeepAwakeAsync('praxis');
    return () => { deactivateKeepAwake('praxis'); };
  }, [settings?.keepAwake]);

  const onOpenedPath = useCallback(() => setOpenPath(null), []);

  async function save(next: Settings) {
    await saveSettings(next);
    setEditing(true);
    setSettings(next);
  }

  let body;
  if (!settings) body = <View style={{ flex: 1, justifyContent: 'center', backgroundColor: p.bg }}><ActivityIndicator color={p.accent} /></View>;
  else if (!settings.server || editing) body = <SetupScreen initial={settings} onSave={save} onOpen={() => setEditing(false)} onCancel={settings.server ? () => setEditing(false) : undefined} />;
  else body = <WebScreen server={settings.server} openPath={openPath} onOpenedPath={onOpenedPath} onSettings={() => setEditing(true)} />;

  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      {body}
    </SafeAreaProvider>
  );
}
