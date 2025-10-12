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

## 🔧 安装与使用 (适用于 Chrome/Edge)

1.  下载本仓库的源代码（点击页面右上角的 `Code` -> `Download ZIP`）。
2.  解压下载的文件。
3.  打开你的浏览器，访问 `chrome://extensions/` (Chrome) 或 `edge://extensions/` (Edge)。
4.  在页面右上角，开启“开发者模式”。
5.  点击“加载已解压的扩展程序”。
6.  选择刚才解压出来的文件夹中的 **`extension`** 文件夹。
7.  完成！现在打开任意一个 Gemini 对话，时间轴就会出现在右侧。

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