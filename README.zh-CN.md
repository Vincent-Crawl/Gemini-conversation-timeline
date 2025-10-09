# Gemini 对话时间轴

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

一个非官方的浏览器扩展程序，它会在Google Gemini对话页面的右侧添加一个可交互的时间轴，让你能高效地管理和回顾长对话。

![Gemini时间轴扩展程序正在运行，展示了已收藏聚合点的交互式子菜单。](https://github.com/user-attachments/assets/ccbd7400-9e19-4f4b-963d-23380ead08aa)

---

### 🌟 为什么需要它？

当与Gemini的对话变得越来越长、细节越来越多时，反复拖动滚动条来寻找特定信息不仅效率低下，还容易打断思路。本工具通过提供一个持久的、鸟瞰式的对话结构视图来解决这个问题，让你能够即时跳转到任何一个你的提问。

### ✨ 主要功能

-   **交互式时间轴**：在Gemini界面右侧添加一个简洁的时间轴，你的每一次提问都会生成一个标记点。
-   **瞬间跳转**：只需单击时间轴上的任意标记点，即可立即跳转到对话中的相应位置。
-   **智能聚合**：为保持界面在密集对话中的清爽，邻近的标记点会自动合并成一个空心的“聚合点”。
    ![聚合功能展示，工具提示中带有消息计数。](https://github.com/user-attachments/assets/324d66f2-0f72-42d5-8821-bab15b7a3084)
-   **聚合点子菜单**：点击一个聚合点可以展开一个子菜单，允许你精确地导航到该组内的任何一条消息。
-   **收藏关键消息**：长按任何标记点（或子菜单中的任何一项）即可“收藏”它。被收藏的消息及其所属的聚合点会在时间轴上以金色高亮显示，便于快速找到。
-   **自适应主题**：扩展程序的UI会自动适配Gemini的浅色和深色主题，提供无缝的视觉体验。
    ![扩展程序在Gemini的浅色主题下运行。](https://github.com/user-attachments/assets/ed8b1cee-2e24-46f9-9e91-9db97a53cd3f)

### 🚀 安装与使用 (适用于 Chrome/Edge)

1.  下载本仓库的源代码（点击 `Code` -> `Download ZIP`）。
2.  解压下载的文件。
3.  打开你的浏览器，访问 `chrome://extensions/`。
4.  在页面右上角，开启“开发者模式”。
5.  点击“加载已解压的扩展程序”按钮。
6.  选择刚才解压出来的文件夹中的 **`extension`** 文件夹。
7.  完成！现在打开任意一个Gemini对话，时间轴就会出现在右侧。

### 🙏 致谢

本项目的灵感来源于优秀的开源项目 [chatgpt-conversation-timeline](https://github.com/Reborn14/chatgpt-conversation-timeline)，并在此基础上针对Google Gemini的界面进行了重构和功能增强。

### 📄 开源协议

本项目采用 [MIT License](LICENSE) 协议。