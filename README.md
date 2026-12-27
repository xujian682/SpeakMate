# SpeakMate · 雅思口语练习助手

在 Chrome 里播放一道英语口语题，右侧会先显示听到的问题，再逐句显示英文示范回答和中文思路。适合自己练习时找开头、练展开，也可以直接输入文字题。

**Windows x64 · Chrome 116+ · 本地英语识别 · 自备 DeepSeek API Key**

## 第一次使用

1. 在 GitHub 仓库首页点 **Releases**，打开最新版本，在 **Assets** 里下载 SpeakMate-0.1.0-win-x64.exe。Source code 是开发用源码。
2. 双击安装。安装位置为 %LOCALAPPDATA%\Programs\SpeakMate，预留约 600 MB。安装包自带 Python 和 base.en 模型，无需安装 Python 或配置环境变量。
3. 双击桌面 SpeakMate，看到 Ready 后保持窗口开启。首次加载可能需要一点时间。
4. Chrome 地址栏打开 `chrome://extensions`，开启开发者模式，点「加载已解压的扩展程序」。选择安装目录中的 **extension** 文件夹。可以在选择窗口直接粘贴下面的路径。

       %LOCALAPPDATA%\Programs\SpeakMate\extension

5. 在练习网页点扩展图标，展开设置，填写[自己的 DeepSeek API Key](https://platform.deepseek.com/)，保存。先在侧栏下方输入 **What do you usually do at weekends?** 测试回答，再点击「开始听题」并播放网页题目。
6. 以后只需启动桌面程序，在练习页点扩展并开始听题。结束时点暂停，关闭服务窗口。

## 怎么练

先用自己的话回答，卡住时看示范开头。Part 1 练短答，Part 2 练连续描述，Part 3 练观点和例子。可填写简短背景，示范中的虚构细节请换成真实经历。目标分数仅调节回答风格，不是评分。

## 数据与限制

- 仅捕获所选标签页的播放声音，包括网页回放的录音。不使用麦克风，不写入录音文件。音频发往本机 127.0.0.1:18765，关闭最后一个侧栏会请求停止捕获。
- 识别文字、手动题目、个人背景及最近两轮问答发送给 DeepSeek，按个人账户计费。等待停顿、识别和生成均有延迟。密钥保存在 Chrome 扩展本地存储中，未单独加密，清空密钥并保存可删除。
- 长题被切开时将停顿改为 1.6 秒，暂停后再开始。28 秒以上连续音频会分段。网页回放时先暂停。仅用于日常练习，与 IELTS 官方无关联。
- 安装包未签名。若系统策略阻止加载组件，请记录错误并联系设备管理员。请勿在 Issue 中粘贴密钥或私人内容。
- 侧栏打不开时检查扩展文件夹是否被移动。已启动旧版助手时请先关闭旧窗口以释放端口。卸载时先退出助手，在 Chrome 移除扩展，再删除安装目录和桌面快捷方式。更新时先将旧目录改名备份，安装后到扩展管理页点重新加载。

## 开发与构建

源码运行使用 Windows x64 和 Python 3.13，在仓库根目录的 cmd 中逐行执行。首次启动会下载模型。

```bat
py -3.13 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.lock
.venv\Scripts\python.exe server.py
```

开发时加载仓库下的 extension。使用 Node 20+ 运行 `node tests/extension.cjs` 检查模拟音频与流式返回。构建安装包使用 `py -3.13 build.py`，需网络、pip 和 Windows .NET Framework 4.x 编译器。输出在 dist 下。构建前确保 dist/bundle 不存在。requirements.txt 是直接依赖，requirements.lock 固定完整版本。模型和嵌入式 Python 在构建时按 SHA-256 校验。

欢迎提交复现步骤和改进建议。项目代码采用 [MIT](LICENSE)，第三方组件见 [NOTICE](NOTICE.md)。
