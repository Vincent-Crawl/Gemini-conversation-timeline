#  Gemini 对话时间轴 🕰️

![License](https://img.shields.io/badge/license-MIT-blue.svg)

一个非官方的浏览器扩展程序，它会在 Google Gemini 对话页面的右侧添加一个可交互的时间轴，让您能高效地管理和回顾长对话，再也不会迷失在信息的海洋中。

## 💡 功能预览 (Features Showcase)

<table width="100%">
  <tr>
    <td width="33%" align="center"><b>简洁的浅色主题</b></td>
    <td width="33%" align="center"><b>沉浸的深色主题 & 收藏高亮</b></td>
    <td width="33%" align="center"><b>智能的消息聚合</b></td>
  </tr>
  <tr>
    <td width="33%"><img src="./assets/eg1.png" alt="浅色主题预览"></td>
    <td width="33%"><img src="./assets/eg2.png" alt="深色主题与收藏功能预览"></td>
    <td width="33%"><img src="./assets/eg3.png" alt="消息聚合预览"></td>
  </tr>
</table>

## ✨ 核心功能

- 📍 **精准跳转**：时间轴上的每个标记都对应一条用户消息，点击即可“瞬间移动”到对话的相应位置。
- ⭐ **一键收藏**：觉得某条信息特别重要？长按即可收藏！被收藏的消息会在时间轴上以金色高亮显示，方便随时回顾。
- 🎨 **主题无缝自适应**： 无论你喜欢明亮的浅色主题还是护眼的深色主题，时间轴的界面都会自动匹配，提供最舒适的视觉体验。
- 📦 **智能消息聚合**： 当对话变得非常长，消息点过于密集时，时间轴会自动将邻近的标记点“打包”成一个簇，保持界面的整洁与优雅。

## ✅ 更新日志 (Changelog)

- **v1.0.3** (2025-10-12): 修复了在特殊路径（如 /gem/）下，时间轴不加载的兼容性问题。
- **v1.0.2** (2025-10-12): 修复了 Google 多账户（`/u/1/app` 等路径）下时间轴不加载的 Bug。
- **v1.0.1** (2025-10-11): 扩大了 URL 匹配范围，解决了在部分页面（如新开会话）下插件不激活的问题。

## 🔧 安装与使用

### 普通用户

1.  访问本项目的 [Releases 页面](https://github.com/Cologler/gemini-conversation-timeline/releases)。
2.  下载最新版本的 `gemini-timeline-extension.zip` 文件。
3.  解压下载的文件。
4.  打开你的浏览器，访问 `chrome://extensions/` (Chrome) 或 `edge://extensions/` (Edge)。
5.  在页面右上角，开启“开发者模式”。
6.  将解压后的 **`extension`** 文件夹整个拖拽到浏览器窗口中进行安装。
7.  完成！现在打开任意一个 Gemini 对话，时间轴就会出现在右侧。

### 开发者

如果你想修改或贡献代码，请遵循以下步骤：

1.  **克隆仓库**:
    ```bash
    git clone https://github.com/Cologler/gemini-conversation-timeline.git
    ```
2.  **加载扩展**:
    -   打开浏览器，访问 `chrome://extensions/` 或 `edge://extensions/`。
    -   开启“开发者模式”。
    -   点击“加载已解压的扩展程序”。
    -   选择克隆到本地的仓库中的 **`extension`** 文件夹。
3.  **开发**: 对 `extension` 文件夹内的代码进行修改。修改 `content.js` 或 `styles.css` 后，通常需要返回扩展管理页面，点击该扩展下方的“刷新”按钮来使更改生效。

## 👨‍💻 开发者指南

### 项目结构

```
.
├── assets/              # 存放 README 中的图片、Logo 等静态资源
├── extension/           # 扩展的核心代码
│   ├── content.js       # 主要的逻辑脚本，负责 DOM 操作和时间轴功能
│   ├── manifest.json    # 扩展的清单文件，定义了名称、权限、脚本等
│   └── styles.css       # 时间轴的样式文件
├── .gitignore
├── LICENSE
├── README.en-US.md
└── README.md
```

### 核心逻辑详解

本扩展的核心逻辑位于 `extension/content.js` 文件中。

-   **`TimelineManager` Class**: 这是管理时间轴所有功能的核心类。它负责：
    -   **UI 管理**: 注入时间轴和工具提示的 DOM 元素 (`injectTimelineUI`)，并根据对话内容动态渲染标记点 (`recalculateAndRenderMarkers`)。
    -   **事件处理**: 设置所有用户交互的事件监听，包括点击跳转、长按收藏、悬停显示摘要等 (`setupEventListeners`)。
    -   **状态跟踪**: 使用 `IntersectionObserver` 自动检测用户正在查看的对话回合，并在时间轴上高亮显示对应的标记点 (`setupIntersectionObserver`)。
    -   **数据持久化**: 将用户的收藏（“starred”）信息存储在 `localStorage` 中，以便在不同会话间保持状态 (`loadStars`, `saveStars`)。

-   **`guardianProcess` Function**: 这是一个守护进程函数，它通过 `setInterval` 周期性地运行。它的主要职责是：
    -   **页面检测**: 判断当前页面是否为 Gemini 的对话页面 (`isChatRoute`)。
    -   **生命周期管理**: 当用户导航到对话页面时，创建并初始化 `TimelineManager` 实例；当用户离开时，则销
      毁实例以释放资源。这个机制保证了扩展在单页应用（SPA）的导航模式下能够正确地加载和卸载，避免了内存泄漏和不必要的后台计算。

-   **代码风格**:
    -   所有函数、方法和类都遵循 **JSDoc** 规范进行了详细注释，描述了其功能、参数和返回值。这有助于开发者快速理解代码库。
    -   代码中的日志输出使用了 Emoji，以区分不同类型的消息（如初始化 ✨, 成功 ✅, 警告 ⚠️, 销毁 🔥）。

欢迎通过提交 PR 或 Issue 来一起改进这个项目！

## 🙏 致谢

本项目的灵感来源于优秀的开源项目 [chatgpt-conversation-timeline](https://github.com/Reborn14/chatgpt-conversation-timeline)，并在此基础上针对 Google Gemini 的界面进行了重构和功能增强。

## 📄 开源协议

本项目采用 [MIT License](LICENSE) 协议。

---

## ☕️ 请我喝杯咖啡 (Buy Me a Coffee)

如果这个项目对你有帮助，欢迎请我喝杯咖啡来鼓励我，非常感谢！

If you find this project helpful, consider buying me a coffee to show your support. Thank you!

<div align="center">
  <table style="width: 60%; border: none;">
    <tr style="border: none;">
      <td style="text-align: center; border: none; padding: 10px;">
        <img src="./assets/wechat_pay.jpg" alt="微信支付" width="200">
        <p><b>微信支付 (WeChat Pay)</b></p>
      </td>
      <td style="text-align: center; border: none; padding: 10px;">
        <img src="./assets/alipay.jpg" alt="支付宝" width="200">
        <p><b>支付宝 (AliPay)</b></p>
      </td>
    </tr>
  </table>
</div>