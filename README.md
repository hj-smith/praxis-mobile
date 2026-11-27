# Praxis · iPhone App

Praxis 的手机入口。讲课、练习、复习都在电脑上的 Praxis 网页版里，这个 App 把它装进 iPhone，补上网页做不好的几件事：

- **麦克风：**口语练习、语音作答。App 已带麦克风权限说明，第一次用时 iPhone 会问一次。
- **相机和相册：**拍草图、拍题目作答，上传资料。
- **复习提醒：**每天定时发通知，点开直接进"今日"页。
- **屏幕常亮：**口语练习、听讲时屏幕不自动熄灭，可在设置里关掉。
- **断网提示：**连不上时显示原因，可以重试或改地址。
- **外部链接：**用 Safari 打开，App 里只留 Praxis 自己的页面。

App 里不写死任何地址：第一次打开时填 Praxis 网页版的地址，只存在这台手机上。在家可以填电脑的 Tailscale 地址，在外面填分享网关的地址。想改地址，点屏幕左边缘中间那根小竖条，进设置。

## 先在手机上试（不需要 Apple 开发者账号）

1. iPhone 上从 App Store 装 **Expo Go**。
2. 电脑上在本文件夹运行 `npx expo start --tunnel`，终端里会出现一个二维码。
3. iPhone 相机扫二维码，会在 Expo Go 里打开 Praxis。

## 上 TestFlight（要 Apple 开发者账号）

1. 准备两个账号：Apple 开发者账号（每年 99 美元），Expo 账号（免费，https://expo.dev/signup）。
2. 在本文件夹运行 `npx testflight`，按提示做：
   - 登录 Expo 和 Apple ID，输双重验证码；
   - 确认包名 `com.hjsmith.praxis`，被占用就换一个；
   - 加密问题选"不用非豁免加密"（app.json 里已经声明）。
3. 它在云端构建、签名、上传，十几分钟后，App Store Connect → TestFlight 里就能看到。自己的账号属于内部测试，不用等苹果审核；iPhone 上装 TestFlight App 就能收到。

以后出新版：改 `app.json` 里的 `version`，再跑一次 `npx eas-cli@latest build -p ios --profile production --auto-submit`。

## 开发

- `npx tsc --noEmit` 做类型检查，`npx expo-doctor` 做配置自检。
- `python scripts/make_icons.py` 重新生成图标。
- 用 Expo SDK 58、react-native-webview 14。

## 协议

Praxis 基于 Amos Blomqvist 的开源项目 [LearnHarness](https://github.com/amosblomqvist/learnharness)，遵循 AGPL-3.0。
