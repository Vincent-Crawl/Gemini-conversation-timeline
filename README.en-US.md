# Gemini Conversation Timeline

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

An unofficial browser extension that adds an interactive timeline to your Google Gemini conversations, enabling effortless navigation and review of long dialogues.

![Gemini Timeline Extension in action, showing the interactive sub-menu for a starred cluster.](https://github.com/user-attachments/assets/ccbd7400-9e19-4f4b-963d-23380ead08aa)

---

### Why?

As conversations with Gemini become longer and more detailed, scrolling back to find a specific piece of information can be tedious and disrupt your flow. This tool solves that problem by providing a persistent, bird's-eye view of the entire conversation structure, allowing you to jump to any of your prompts instantly.

### ✨ Features

-   **Interactive Timeline**: A sleek timeline is added to the right side of the Gemini interface, with a dot marking each of your prompts.
-   **Instant Jumping**: Simply click any dot on the timeline to immediately jump to that point in the conversation.
-   **Smart Clustering**: To keep the UI clean in dense conversations, nearby dots automatically group into a single, hollow "cluster dot".
    ![Clustering feature showing a tooltip with a message count.](https://github.com/user-attachments/assets/324d66f2-0f72-42d5-8821-bab15b7a3084)
-   **Cluster Sub-Menus**: Click a cluster dot to open a sub-menu, allowing for precise navigation to any message within that group.
-   **Star Important Messages**: Long-press any dot (or any item in a sub-menu) to "star" it. Starred items and their clusters are highlighted in gold on the timeline for easy access.
-   **Adaptive Theme**: The extension's UI automatically adapts to both Gemini's light and dark themes for a seamless experience.
    ![The extension running in Gemini's light theme.](https://github.com/user-attachments/assets/ed8b1cee-2e24-46f9-9e91-9db97a53cd3f)

### 🚀 Installation (for Chrome/Edge)

1.  Download this repository by clicking `Code` -> `Download ZIP`.
2.  Unzip the downloaded file.
3.  Open your browser and navigate to `chrome://extensions/`.
4.  Enable "Developer mode" using the toggle in the top-right corner.
5.  Click the "Load unpacked" button.
6.  Select the **`extension`** folder from the unzipped directory.
7.  Done! Open any Gemini conversation, and the timeline will appear on the right.

### 🙏 Acknowledgements

This project is inspired by the excellent open-source project [chatgpt-conversation-timeline](https://github.com/Reborn14/chatgpt-conversation-timeline) and has been re-engineered and enhanced for the Google Gemini interface.

### 📄 License

This project is licensed under the [MIT License](LICENSE).
