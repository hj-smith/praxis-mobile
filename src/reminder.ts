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
const REMINDER_ID = 'praxis-review-reminder';
const REMINDER_TITLE = 'Praxis';
const REMINDER_BODY = '今天的复习在等你，十分钟就能巩固一遍。';

function isReviewReminder({ identifier, content, trigger }: Notifications.NotificationRequest): boolean {
  if (identifier === REMINDER_ID) return true;
  // 旧版由系统分配标识，iOS 把每日触发器读回为重复的日历时间。
  const daily = trigger && 'type' in trigger
    && (trigger.type === 'daily' || (trigger.type === 'calendar' && trigger.repeats === true));
  return !!daily && (content.title === REMINDER_TITLE || content.title === '知行') && content.body === REMINDER_BODY
    && content.data?.path === REMINDER_PATH;
}

export async function applyReminder(on: boolean, hour: number, minute: number): Promise<'on' | 'off' | 'denied'> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const request of scheduled) {
    if (isReviewReminder(request)) await Notifications.cancelScheduledNotificationAsync(request.identifier);
  }
  if (!on) return 'off';
  const perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return 'denied';
  await Notifications.scheduleNotificationAsync({
    identifier: REMINDER_ID,
    content: { title: REMINDER_TITLE, body: REMINDER_BODY, data: { path: REMINDER_PATH } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute },
  });
  return 'on';
}
