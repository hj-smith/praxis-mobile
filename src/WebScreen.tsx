import React, { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView as RNWebView, type WebViewNavigation, type WebViewProps } from 'react-native-webview';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePalette, type Palette } from './theme';

// react-native-webview 的类型声明默认 P = undefined，在 TypeScript 6 下 WebViewProps & undefined 会变成 never；这里按 P = {} 用
type WebViewHandle = RNWebView<{}>;
const WebView = RNWebView as unknown as React.ComponentClass<WebViewProps> & (new (props: WebViewProps) => WebViewHandle);

type Props = { server: string; openPath: string | null; onOpenedPath: () => void; onSettings: () => void };

function webHost(url: string): string | undefined {
  // RN 的 URL polyfill 会把 IPv6 主机截断，直接读取完整的 HTTP(S) authority。
  const match = /^https?:\/\/(?:[^@/?#]+@)?(\[[\da-f:.]+\]|[^@:\s\\/?#]+)(?::(\d+))?(?=[/?#]|$)/i.exec(url);
  if (!match) return undefined;
  const [, host, port] = match;
  const defaultPort = /^https:/i.test(url) ? '443' : '80';
  return `${host!.toLowerCase()}${port && port !== defaultPort ? `:${port}` : ''}`;
}

export function staysInWebView(url: string, server: string): boolean {
  if (/^(about|blob|data):/i.test(url)) return true;
  const host = webHost(url);
  // 分享网关的登录页和 Praxis 公网地址同一个主机，按主机相同留在 App 里即可（不写死任何域名）。
  return !!host && host === webHost(server);
}

// Praxis 网页版装在原生外壳里：麦克风、相机/相册（网页里的上传按钮）、下拉刷新、左右滑动前进后退。
// 网页的地址不在 App 里写死，用户在设置页填。
export default function WebScreen({ server, openPath, onOpenedPath, onSettings }: Props) {
  const p = usePalette();
  const s = styles(p);
  const web = useRef<WebViewHandle>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const host = webHost(server);
  const failure = host ? failed : '地址格式不正确，请修改 Praxis 网页版地址。';

  // 从复习提醒点进来，保留分享网关的挂载路径。
  useEffect(() => {
    if (!openPath || !host) return;
    const base = server.split(/[?#]/, 1)[0]!.replace(/\/?$/, '/');
    web.current?.injectJavaScript(`window.location.assign(new URL(${JSON.stringify(openPath)}, ${JSON.stringify(base)}).href); true;`);
    onOpenedPath();
  }, [host, openPath, server, onOpenedPath]);

  // Praxis 和分享网关的登录页使用同一个 WebView 会话。
  function allow(req: WebViewNavigation): boolean {
    if (staysInWebView(req.url, server)) return true;
    Linking.openURL(req.url);
    return false;
  }

  return (
    <SafeAreaView style={s.root} edges={['top']}>
      {host && <WebView
        ref={web}
        source={{ uri: server }}
        style={s.web}
        originWhitelist={['*']}
        sharedCookiesEnabled
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        mediaCapturePermissionGrantType="grantIfSameHostElsePrompt"
        allowsBackForwardNavigationGestures
        hideKeyboardAccessoryView
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        pullToRefreshEnabled
        allowsLinkPreview={false}
        onShouldStartLoadWithRequest={allow}
        onLoadStart={() => setFailed(null)}
        onError={(e: { nativeEvent: { description: string } }) => setFailed(e.nativeEvent.description || '网络错误')}
        onHttpError={(e: { nativeEvent: { statusCode: number } }) => { if (e.nativeEvent.statusCode >= 500) setFailed(`服务器出错（HTTP ${e.nativeEvent.statusCode}）`); }}
        onContentProcessDidTerminate={() => web.current?.reload()}
      />}
      {/* 左边缘的小把手：打开设置（改地址、提醒、常亮） */}
      <Pressable style={s.handle} onPress={onSettings} hitSlop={{ top: 16, bottom: 16, left: 0, right: 12 }} accessibilityLabel="Praxis 设置">
        <View style={s.handleBar} />
      </Pressable>
      {failure !== null && (
        <View style={s.overlay}>
          <Text style={s.oTitle}>连不上 Praxis</Text>
          <Text style={s.oText}>{failure}</Text>
          <Text style={s.oHelp}>看看电脑上的 Praxis 有没有开、手机有没有联网（在外面要开 Tailscale 或走分享网关）。</Text>
          {host && <Pressable style={s.oBtn} onPress={() => { setFailed(null); web.current?.reload(); }}><Text style={s.oBtnText}>重试</Text></Pressable>}
          <Pressable style={s.oLink} onPress={onSettings}><Text style={s.oLinkText}>改地址</Text></Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = (p: Palette) => StyleSheet.create({
  root: { flex: 1, backgroundColor: p.bg },
  web: { flex: 1, backgroundColor: p.bg },
  handle: { position: 'absolute', left: 0, top: '45%', width: 14, height: 64, justifyContent: 'center' },
  handleBar: { width: 4, height: 40, borderRadius: 2, marginLeft: 3, backgroundColor: p.muted, opacity: 0.35 },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: p.bg, padding: 28, justifyContent: 'center', gap: 12 },
  oTitle: { fontSize: 24, fontWeight: '700', color: p.ink },
  oText: { fontSize: 15, color: p.danger },
  oHelp: { fontSize: 14, lineHeight: 20, color: p.muted },
  oBtn: { marginTop: 12, backgroundColor: p.accent, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  oBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  oLink: { alignItems: 'center', paddingVertical: 10 },
  oLinkText: { color: p.accent, fontSize: 15 },
});
