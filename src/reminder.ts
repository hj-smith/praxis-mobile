import * as Notifications from 'expo-notifications';

// 每天固定时间提醒复习（本机定时，不经服务器）。点开提醒直接进"今日"页。
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export const REMINDER_PATH = 'today';

export async function applyReminder(on: boolean, hour: number, minute: number): Promise<'on' | 'off' | 'denied'> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!on) return 'off';
  const perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return 'denied';
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Praxis', body: '今天的复习在等你，十分钟就能巩固一遍。', data: { path: REMINDER_PATH } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute },
  });
  return 'on';
}
