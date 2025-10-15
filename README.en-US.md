# Gemini Conversation Timeline 🕰️

![License](https://img.shields.io/badge/license-MIT-blue.svg)

An unofficial browser extension that adds an interactive timeline to the Google Gemini conversation page, helping you to efficiently manage and review long conversations without getting lost in a sea of text.

## 💡 Features Showcase

<table width="100%">
  <tr>
    <td width="33%" align="center"><b>Clean Light Mode</b></td>
    <td width="33%" align="center"><b>Immersive Dark Mode & Highlighting</b></td>
    <td width="33%" align="center"><b>Smart Message Clustering</b></td>
  </tr>
  <tr>
    <td width="33%"><img src="./assets/eg1.png" alt="Light Mode Preview"></td>
    <td width="33%"><img src="./assets/eg2.png" alt="Dark Mode & Starred Message Preview"></td>
    <td width="33%"><img src="./assets/eg3.png" alt="Message Clustering Preview"></td>
  </tr>
</table>

## ✨ Core Features

- 📍 **Precision Jump**: Every marker on the timeline corresponds to a user message. Click one to "teleport" instantly to that part of the conversation.
- ⭐ **One-Click Starring**: Found a gem? Long-press to star it! Starred messages are highlighted in gold on the timeline for easy access anytime.
- 🎨 **Seamless Theme Adaption**: Whether you prefer a bright light theme or an eye-friendly dark theme, the timeline's UI will automatically match for the most comfortable viewing experience.
- 📦 **Smart Clustering**: When a conversation gets very long and markers become too dense, the timeline automatically "bundles" nearby markers into a single cluster, keeping the interface clean and elegant.

## ✅ Changelog

- **v1.0.3** (Oct 12, 2025): Fixed a compatibility issue where the timeline would not load on special paths (e.g., /gem/).
- **v1.0.2** (Oct 12, 2025): Fixed a bug where the timeline failed to load on Google's multi-account URLs (e.g., `/u/1/app`).
- **v1.0.1** (Oct 11, 2025): Widened the URL matching pattern to fix an activation issue on certain pages (like new chat sessions).

## 🔧 Installation & Usage

### For Standard Users

1.  Visit the [Releases Page](https://github.com/Cologler/gemini-conversation-timeline/releases) of this project.
2.  Download the latest `gemini-timeline-extension.zip` file.
3.  Unzip the downloaded file.
4.  Open your browser and navigate to `chrome://extensions/` (Chrome) or `edge://extensions/` (Edge).
5.  In the top right, enable "Developer mode".
6.  Drag and drop the entire unzipped **`extension`** folder into the browser window to install it.
7.  Done! The timeline will now appear on the right side of any Gemini conversation.

### For Developers

If you want to modify or contribute to the code, follow these steps:

1.  **Clone the repository**:
    ```bash
    git clone https://github.com/Cologler/gemini-conversation-timeline.git
    ```
2.  **Load the extension**:
    -   Open your browser and navigate to `chrome://extensions/` or `edge://extensions/`.
    -   Enable "Developer mode".
    -   Click "Load unpacked".
    -   Select the **`extension`** folder from the cloned repository.
3.  **Development**: Make your changes to the files within the `extension` folder. After modifying `content.js` or `styles.css`, you'll typically need to go back to the extensions page and click the "reload" icon for this extension to apply the changes.

## 👨‍💻 Developer's Guide

### Project Structure

```
.
├── assets/              # Static assets for README, logos, etc.
├── extension/           # The core source code of the extension
│   ├── content.js       # Main logic script for DOM manipulation and timeline features
│   ├── manifest.json    # The extension's manifest file (defines name, permissions, scripts)
│   └── styles.css       # Stylesheet for the timeline
├── .gitignore
├── LICENSE
├── README.en-US.md
└── README.md
```

### Core Logic Explained

The core logic resides in `extension/content.js`.

-   **`TimelineManager` Class**: This is the central class managing all timeline functionalities. It is responsible for:
    -   **UI Management**: Injecting the timeline and tooltip DOM elements (`injectTimelineUI`) and dynamically rendering markers based on the conversation (`recalculateAndRenderMarkers`).
    -   **Event Handling**: Setting up listeners for all user interactions, including click-to-jump, long-press-to-star, and hover-to-preview (`setupEventListeners`).
    -   **State Tracking**: Using an `IntersectionObserver` to automatically detect which conversation turn the user is viewing and highlighting the corresponding marker on the timeline (`setupIntersectionObserver`).
    -   **Data Persistence**: Storing the user's "starred" messages in `localStorage` to maintain state across sessions (`loadStars`, `saveStars`).

-   **`guardianProcess` Function**: This is a guardian process that runs periodically via `setInterval`. Its main responsibilities are:
    -   **Page Detection**: Checking if the current page is a Gemini conversation page (`isChatRoute`).
    -   **Lifecycle Management**: Creating and initializing a `TimelineManager` instance when the user navigates to a chat page, and destroying it upon leaving to free up resources. This mechanism ensures the extension loads and unloads correctly in a Single Page Application (SPA) navigation model, preventing memory leaks and unnecessary background processing.

-   **Code Style**:
    -   All functions, methods, and classes are thoroughly documented using the **JSDoc** standard, describing their purpose, parameters, and return values. This helps developers quickly get up to speed with the codebase.
    -   Log messages in the console use emojis to differentiate message types (e.g., ✨ for init, ✅ for success, ⚠️ for warnings, 🔥 for destruction).

Feel free to contribute by submitting PRs or opening issues!

## 🙏 Acknowledgements

This project was inspired by the excellent open-source project [chatgpt-conversation-timeline](https://github.com/Reborn14/chatgpt-conversation-timeline) and has been re-engineered and enhanced for the Google Gemini interface.

## 📄 License

This project is licensed under the [MIT License](LICENSE).

---

## ☕️ Buy Me a Coffee

If you find this project helpful, consider buying me a coffee to show your support. Thank you!

<div align="center">
  <table style="width: 60%; border: none;">
    <tr style="border: none;">
      <td style="text-align: center; border: none; padding: 10px;">
        <img src="./assets/wechat_pay.jpg" alt="WeChat Pay" width="200">
        <p><b>WeChat Pay</b></p>
      </td>
      <td style="text-align: center; border: none; padding: 10px;">
        <img src="./assets/alipay.jpg" alt="AliPay" width="200">
        <p><b>AliPay</b></p>
      </td>
    </tr>
  </table>
</div>