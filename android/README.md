# 安卓离线版

应用名为五子棋汪，包名为 `com.wuziqiwang.offline`。最低 Android 8.0，目标 API 35。请保持 Android System WebView 更新。应用不申请网络或存储权限。HTML、插画及引擎全部内置，存档由 WebView 的本地存储管理。

安装时用手机浏览器登录有私有仓库访问权限的 GitHub 账号，在 [v1.1.0 的 Release](https://github.com/lYC92/wuziqi-wang/releases/tag/v1.1.0) 中下载 `WuziqiWang-v1.1.0.apk`。该版本的 versionCode 为 2，可覆盖安装同签名的 v1.0.0。

## 构建

在 Linux 上准备 JDK 17 或 21、Android SDK Platform 35、Build Tools 35.0.0、zip、unzip、Node.js 22 以上。设置 JAVA_HOME、PATH 和 ANDROID_HOME，或者用 WW_ANDROID_JAR 和 WW_BUILD_TOOLS 分别指向平台 android.jar 与构建工具目录。

打包脚本从仓库外的 WW_SIGNING_DIR 读取 wang.p12（别名 wang）和仅含一行密码的 password 文件。已有签名时请使用原来的目录。只有需要新签名时才执行下面的初始化命令。

```sh
export WW_SIGNING_DIR="$HOME/.wuziqi-wang-signing"
(
  set -eu
  umask 077
  mkdir "$WW_SIGNING_DIR"
  cd "$WW_SIGNING_DIR"
  openssl rand -hex 32 > password
  keytool -genkeypair -storetype PKCS12 -keystore wang.p12 -alias wang \
    -storepass:file password -keyalg RSA -keysize 3072 -validity 10000 \
    -dname 'CN=Wuziqi Wang Offline'
)
```

在项目根目录运行以下命令。

```sh
npm ci
./android/build.sh
node tests/ui.mjs dist/WuziqiWang-v1.1.0.apk
```

脚本重新构建网页，编译、对齐、签名并核验 APK。界面测试直接读取包内页面，在断网 Chromium 中运行。安装、系统返回手势、WebView 兼容性及设备旋转还要在目标设备上核验。

后续覆盖安装须沿用同一签名、包名，并递增 AndroidManifest.xml 的 versionCode。请安全备份签名文件与密码，勿提交到 Git 或发布到下载区。
