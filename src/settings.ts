import AsyncStorage from '@react-native-async-storage/async-storage';

// 用户在手机上填的东西：Praxis 网页版的地址、复习提醒、屏幕常亮。只存在本机。
export type Settings = {
  server: string;          // 例如 https://example.com/ ；空 = 还没设置
  remind: boolean;         // 每天提醒复习
  remindHour: number;
  remindMinute: number;
  keepAwake: boolean;      // 打开 App 时屏幕不自动熄灭（口语练习、长时间讲课）
};

export const DEFAULTS: Settings = { server: '', remind: false, remindHour: 20, remindMinute: 0, keepAwake: true };
const KEY = 'praxis.settings.v1';

export async function loadSettings(): Promise<Settings> {
  const raw = await AsyncStorage.getItem(KEY);
  return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : DEFAULTS;
}

export async function saveSettings(s: Settings): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(s));
}

// 用户可能只填了域名、机器名或 IP。明确写出的协议和路径按输入使用。
export function normalizeServer(input: string): string {
  const address = input.trim();
  if (!address || /^[a-z][a-z\d+.-]*:\/\//i.test(address)) return address;

  const authority = address.split(/[/?#]/, 1)[0]!;
  const bareIpv6 = !authority.startsWith('[') && (authority.match(/:/g)?.length ?? 0) > 1;
  if (bareIpv6) return `http://[${authority}]${address.slice(authority.length)}`;

  const hostname = authority.split(':', 1)[0]!.replace(/\.$/, '').toLowerCase();
  const local = authority.startsWith('[') || /:\d+$/.test(authority)
    || /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)
    || !hostname.includes('.') || /\.(local|lan|home\.arpa)$/.test(hostname);
  return `${local ? 'http://' : 'https://'}${address}`;
}

// 能连上就算通：登录页、跳转也算（分享网关会先要登录），只有网络错误和服务器 5xx 算不通
export async function probeServer(url: string): Promise<{ ok: boolean; detail: string }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(url, { method: 'GET', signal: ctrl.signal });
    return res.status < 500 ? { ok: true, detail: `HTTP ${res.status}` } : { ok: false, detail: `服务器出错（HTTP ${res.status}）` };
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, detail: ctrl.signal.aborted ? '8 秒没有回应' : msg };
  } finally {
    clearTimeout(timer);
  }
}
