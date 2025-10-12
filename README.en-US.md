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

## 🔧 Installation & Usage (for Chrome/Edge)

1.  Download the source code from this repository (Click `Code` -> `Download ZIP`).
2.  Unzip the downloaded file.
3.  Open your browser and navigate to `chrome://extensions/` (Chrome) or `edge://extensions/` (Edge).
4.  In the top right, enable "Developer mode".
5.  Click "Load unpacked".
6.  Select the **`extension`** folder from the directory you just unzipped.
7.  Done! The timeline will now appear on the right side of any Gemini conversation.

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