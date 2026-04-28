// === 扩展加载确认日志 ===
console.log("🚀 Gemini Timeline Extension Loaded");
console.log("📍 Current URL:", location.href);
console.log("📂 Pathname:", location.pathname);

/**
 * 全局错误处理器
 * 捕获浏览器内部错误，避免中断扩展运行
 * 使用最外层的包裹确保所有错误都被捕获
 */
(function setupGlobalErrorHandlers() {
    const originalConsoleError = console.error;
    console.error = function(...args) {
        try {
            const errorStr = args.join(' ');
            if (errorStr.includes('storage') || 
                errorStr.includes('Internal error') ||
                errorStr.includes('calculating storage usage')) {
                console.warn('⚠️ 已捕获并抑制错误:', args[0]?.message || errorStr);
                return;
            }
        } catch (e) {}
        return originalConsoleError.apply(console, args);
    };

    window.addEventListener('unhandledrejection', (event) => {
        try {
            const reason = event.reason;
            const errorMsg = reason?.message || String(reason) || '';
            
            if (errorMsg.includes('storage') || 
                errorMsg.includes('Internal error') ||
                errorMsg.includes('calculating storage usage')) {
                console.warn('⚠️ 已捕获并抑制 Promise 拒绝:', errorMsg);
                event.preventDefault();
                event.stopPropagation();
                event.stopImmediatePropagation();
                return;
            }
            
            console.warn('⚠️ 捕获到未处理的 Promise 拒绝:', errorMsg);
            event.preventDefault();
        } catch (e) {
            console.warn('⚠️ 处理 unhandledrejection 时出错:', e);
        }
    }, true);

    window.addEventListener('error', (event) => {
        try {
            const errorMsg = event.message || '';
            
            if (errorMsg.includes('storage') || 
                errorMsg.includes('Internal error') ||
                errorMsg.includes('calculating storage usage')) {
                console.warn('⚠️ 已捕获并抑制错误:', errorMsg);
                event.preventDefault();
                event.stopPropagation();
                event.stopImmediatePropagation();
                return;
            }
            
            console.warn('⚠️ 捕获到全局错误:', errorMsg);
        } catch (e) {
            console.warn('⚠️ 处理 error 事件时出错:', e);
        }
    }, true);

    console.log('✅ 全局错误处理器已设置');
})();

/**
 * 存储管理器 - 纯内存存储
 * 完全避免使用 localStorage/sessionStorage
 * 解决浏览器存储配额计算的内部错误
 * 
 * 注意：页面刷新后收藏数据会丢失
 * 但扩展功能仍然可用
 */
class StorageManager {
    static _memoryStorage = new Set();
    
    static _initialized = false;
    
    /**
     * 初始化存储管理器
     */
    static init() {
        if (this._initialized) return;
        
        this._memoryStorage = new Set();
        this._initialized = true;
        
        console.log('💾 使用纯内存存储（页面刷新后数据会丢失）');
    }
    
    /**
     * 加载收藏数据
     * @returns {Set<string>}
     */
    static load() {
        try {
            this.init();
            return new Set(this._memoryStorage);
        } catch (e) {
            console.warn('⚠️ 加载收藏数据失败:', e.message);
            return new Set();
        }
    }
    
    /**
     * 保存收藏数据
     * @param {Set<string>} stars 收藏集合
     */
    static save(stars) {
        try {
            this.init();
            
            const data = stars instanceof Set ? stars : new Set();
            this._memoryStorage = new Set(data);
            
            console.log(`💾 已保存 ${data.size} 个收藏项到内存`);
        } catch (e) {
            console.warn('⚠️ 保存收藏数据失败:', e.message);
        }
    }
    
    /**
     * 清除所有存储
     */
    static clear() {
        try {
            this._memoryStorage = new Set();
            console.log('🗑️ 内存存储已清除');
        } catch (e) {
            console.warn('⚠️ 清除存储失败:', e.message);
        }
    }
}

/**
 * 平台接口 - 定义不同平台需要实现的方法
 * 这是抽象层，允许 TimelineManager 与不同平台解耦
 */
class Platform {
    /**
     * 检查是否是聊天页面
     * @param {string} pathname URL 路径名
     * @returns {boolean}
     */
    static isChatRoute(pathname) {
        throw new Error("isChatRoute must be implemented by subclass");
    }

    /**
     * 从 URL 路径中提取会话 ID
     * @param {string} pathname URL 路径名
     * @returns {string} 会话 ID 或 'new-chat'
     */
    static extractConversationId(pathname) {
        throw new Error("extractConversationId must be implemented by subclass");
    }

    /**
     * 获取滚动容器选择器
     * @returns {string} CSS 选择器
     */
    static getScrollContainerSelector() {
        throw new Error("getScrollContainerSelector must be implemented by subclass");
    }

    /**
     * 获取对话容器选择器
     * @returns {string} CSS 选择器
     */
    static getConversationContainerSelector() {
        throw new Error("getConversationContainerSelector must be implemented by subclass");
    }

    /**
     * 获取用户消息选择器列表（按优先级排序）
     * @returns {Array<string>} CSS 选择器数组
     */
    static getUserTurnSelectors() {
        throw new Error("getUserTurnSelectors must be implemented by subclass");
    }

    /**
     * 获取目标元素（用于滚动定位）
     * @param {HTMLElement} userQueryElement 用户消息元素
     * @returns {HTMLElement} 目标元素
     */
    static getTargetElement(userQueryElement) {
        throw new Error("getTargetElement must be implemented by subclass");
    }

    /**
     * 获取时间轴容器类名
     * @returns {string} CSS 类名
     */
    static getTimelineBarClass() {
        throw new Error("getTimelineBarClass must be implemented by subclass");
    }

    /**
     * 获取主题类名
     * @returns {string|null} CSS 类名或 null
     */
    static getThemeClass() {
        throw new Error("getThemeClass must be implemented by subclass");
    }

    /**
     * 获取滚动偏移量
     * @returns {number} 像素值
     */
    static getScrollOffset() {
        throw new Error("getScrollOffset must be implemented by subclass");
    }

    /**
     * 等待关键元素加载
     * @param {Function} waitForElement 等待元素的函数
     * @returns {Promise<HTMLElement|null>}
     */
    static async waitForCriticalElements(waitForElement) {
        throw new Error("waitForCriticalElements must be implemented by subclass");
    }

    /**
     * 检测当前是否是此平台
     * @returns {boolean}
     */
    static isCurrentPlatform() {
        throw new Error("isCurrentPlatform must be implemented by subclass");
    }

    /**
     * 检测消息元素是否是用户消息
     * @param {HTMLElement} element 消息元素
     * @returns {boolean}
     */
    static isUserMessage(element) {
        throw new Error("isUserMessage must be implemented by subclass");
    }

    /**
     * 获取消息内容摘要
     * @param {HTMLElement} element 消息元素
     * @returns {string}
     */
    static getMessageSummary(element) {
        throw new Error("getMessageSummary must be implemented by subclass");
    }
}

/**
 * Gemini 平台适配器 - 实现 Gemini 网页的所有平台特定逻辑
 * 保持原有 Gemini 识别逻辑不变
 */
class GeminiPlatform extends Platform {
    /**
     * 检测当前是否是 Gemini 平台
     * @returns {boolean}
     */
    static isCurrentPlatform() {
        return location.hostname.includes('gemini.google.com');
    }

    /**
     * 检查是否是 Gemini 聊天页面
     * @param {string} pathname URL 路径名
     * @returns {boolean}
     */
    static isChatRoute(pathname) {
        return pathname.match(/^\/u\/\d+\/(app|gem)/) || pathname.startsWith('/app') || pathname.startsWith('/gem');
    }

    /**
     * 从 URL 路径中提取 Gemini 会话 ID
     * @param {string} pathname URL 路径名
     * @returns {string} 会话 ID 或 'new-chat'
     */
    static extractConversationId(pathname) {
        const match = pathname.match(/(?:\/app|\/gem\/[^/]+)\/([^/?]+)/);
        return match ? match[1] : 'new-chat';
    }

    /**
     * 获取 Gemini 滚动容器选择器
     * @returns {string} CSS 选择器
     */
    static getScrollContainerSelector() {
        return 'main';
    }

    /**
     * 获取 Gemini 对话容器选择器
     * @returns {string} CSS 选择器
     */
    static getConversationContainerSelector() {
        return 'main';
    }

    /**
     * 获取 Gemini 用户消息选择器列表
     * @returns {Array<string>} CSS 选择器数组
     */
    static getUserTurnSelectors() {
        return ['div.user-query-container', 'user-query'];
    }

    /**
     * 检测消息元素是否是用户消息
     * @param {HTMLElement} element 消息元素
     * @returns {boolean}
     */
    static isUserMessage(element) {
        return element.classList.contains('user-query-container') || 
               element.tagName.toLowerCase() === 'user-query';
    }

    /**
     * 获取 Gemini 目标元素
     * @param {HTMLElement} userQueryElement 用户消息元素
     * @returns {HTMLElement} 目标元素
     */
    static getTargetElement(userQueryElement) {
        return userQueryElement.closest('message-content') || userQueryElement;
    }

    /**
     * 获取 Gemini 时间轴容器类名
     * @returns {string} CSS 类名
     */
    static getTimelineBarClass() {
        return 'gemini-timeline-bar';
    }

    /**
     * 获取 Gemini 主题类名
     * @returns {string|null} CSS 类名或 null
     */
    static getThemeClass() {
        return document.body.classList.contains('dark-theme') ? 'dark-theme' : null;
    }

    /**
     * 获取 Gemini 滚动偏移量
     * @returns {number} 像素值
     */
    static getScrollOffset() {
        return -80;
    }

    /**
     * 等待 Gemini 关键元素加载
     * @param {Function} waitForElement 等待元素的函数
     * @returns {Promise<HTMLElement|null>}
     */
    static async waitForCriticalElements(waitForElement) {
        return await waitForElement('main', 8000);
    }

    /**
     * 获取消息内容摘要
     * @param {HTMLElement} element 消息元素
     * @returns {string}
     */
    static getMessageSummary(element) {
        const text = element.textContent || '';
        return text.substring(0, 100).replace(/\s+/g, ' ').trim() + (text.length > 100 ? '...' : '');
    }
}

/**
 * 豆包平台适配器 - 实现豆包网页的所有平台特定逻辑
 * 豆包 URL: https://www.doubao.com/chat/
 */
class DoubaoPlatform extends Platform {
    /**
     * 检测当前是否是豆包平台
     * @returns {boolean}
     */
    static isCurrentPlatform() {
        return location.hostname.includes('doubao.com');
    }

    /**
     * 检查是否是豆包聊天页面
     * 豆包路由格式: /chat/, /chat/{threadId}
     * @param {string} pathname URL 路径名
     * @returns {boolean}
     */
    static isChatRoute(pathname) {
        return pathname.startsWith('/chat') || pathname === '/' || pathname === '';
    }

    /**
     * 从 URL 路径中提取豆包会话 ID
     * 豆包 URL 格式: /chat/{threadId} 或 /chat
     * @param {string} pathname URL 路径名
     * @returns {string} 会话 ID 或 'new-chat'
     */
    static extractConversationId(pathname) {
        const match = pathname.match(/\/chat\/([^/?]+)/);
        if (match) {
            return match[1];
        }
        const activeChat = document.querySelector('[data-testid="chat_list_thread_item"][aria-current="page"]');
        if (activeChat) {
            const href = activeChat.getAttribute('href') || activeChat.dataset.threadId;
            if (href) {
                const threadMatch = href.match(/\/chat\/([^/?]+)/);
                if (threadMatch) return threadMatch[1];
            }
        }
        return 'new-chat';
    }

    /**
     * 获取豆包滚动容器选择器
     * 豆包使用 .flow-scrollbar 作为滚动容器
     * @returns {string} CSS 选择器
     */
    static getScrollContainerSelector() {
        return '.flow-scrollbar, [class*="scrollbar"], main, body';
    }

    /**
     * 获取豆包对话容器选择器
     * @returns {string} CSS 选择器
     */
    static getConversationContainerSelector() {
        return 'main, [class*="chat-container"], [class*="conversation-container"], body';
    }

    /**
     * 获取豆包用户消息选择器列表
     * 根据搜索结果，豆包消息块选择器:
     * - .message-block-container-PggqdK
     * - [data-testid="message-block-container"]
     * 
     * 用户消息通常有特定的样式或位置
     * @returns {Array<string>} CSS 选择器数组
     */
    static getUserTurnSelectors() {
        return [
            '[data-testid="message-block-container"]',
            '.message-block-container-PggqdK',
            '[class*="message-block"]',
            '[class*="user-message"]',
            '[class*="assistant-message"]'
        ];
    }

    /**
     * 检测消息元素是否是用户消息
     * 豆包用户消息和 AI 消息的区分:
     * - 用户消息: 通常有不同的背景色、靠右对齐、或有特定的 class
     * - AI 消息: 靠左对齐、有不同的样式
     * 
     * 备选策略: 按奇偶顺序判断（因为对话是交替的）
     * @param {HTMLElement} element 消息元素
     * @returns {boolean}
     */
    static isUserMessage(element) {
        const classList = element.className || '';
        
        if (classList.includes('user') || 
            classList.includes('User') ||
            element.dataset.role === 'user' ||
            element.getAttribute('role') === 'user') {
            return true;
        }
        
        if (classList.includes('assistant') || 
            classList.includes('Assistant') ||
            classList.includes('ai-') ||
            classList.includes('AI-') ||
            element.dataset.role === 'assistant') {
            return false;
        }
        
        const style = element.getAttribute('style') || '';
        const parent = element.parentElement;
        const parentStyle = parent ? parent.getAttribute('style') : '';
        
        if (style.includes('margin-left: auto') || 
            style.includes('justify-content: flex-end') ||
            style.includes('align-self: flex-end') ||
            parentStyle?.includes('justify-content: flex-end')) {
            return true;
        }
        
        const allMessages = this.getAllMessages();
        const index = allMessages.indexOf(element);
        if (index >= 0) {
            return index % 2 === 0;
        }
        
        return false;
    }

    /**
     * 获取所有消息元素
     * @returns {Array<HTMLElement>}
     */
    static getAllMessages() {
        const selectors = this.getUserTurnSelectors();
        const messages = [];
        for (const selector of selectors) {
            const elements = document.querySelectorAll(selector);
            elements.forEach(el => {
                if (!messages.includes(el)) {
                    messages.push(el);
                }
            });
        }
        messages.sort((a, b) => {
            const rectA = a.getBoundingClientRect();
            const rectB = b.getBoundingClientRect();
            return rectA.top - rectB.top;
        });
        return messages;
    }

    /**
     * 获取豆包目标元素
     * @param {HTMLElement} messageElement 消息元素
     * @returns {HTMLElement} 目标元素
     */
    static getTargetElement(messageElement) {
        return messageElement;
    }

    /**
     * 获取豆包时间轴容器类名
     * @returns {string} CSS 类名
     */
    static getTimelineBarClass() {
        return 'doubao-timeline-bar';
    }

    /**
     * 获取豆包主题类名
     * 豆包可能使用 html.dark 或 body.dark 来标记暗色主题
     * @returns {string|null} CSS 类名或 null
     */
    static getThemeClass() {
        if (document.documentElement.classList.contains('dark')) {
            return 'dark-theme';
        }
        if (document.body.classList.contains('dark')) {
            return 'dark-theme';
        }
        const metaTheme = document.querySelector('meta[name="theme-color"]');
        if (metaTheme) {
            const content = metaTheme.getAttribute('content') || '';
            if (content.includes('#000') || content.includes('#1a1a1a') || content.includes('#121212')) {
                return 'dark-theme';
            }
        }
        return null;
    }

    /**
     * 获取豆包滚动偏移量
     * @returns {number} 像素值
     */
    static getScrollOffset() {
        return -60;
    }

    /**
     * 等待豆包关键元素加载
     * 豆包需要等待消息容器加载
     * @param {Function} waitForElement 等待元素的函数
     * @returns {Promise<HTMLElement|null>}
     */
    static async waitForCriticalElements(waitForElement) {
        const selectors = [
            '[data-testid="message-block-container"]',
            '.message-block-container-PggqdK',
            'main',
            '[class*="chat-container"]'
        ];
        
        for (const selector of selectors) {
            const element = await waitForElement(selector, 10000);
            if (element) {
                return element;
            }
        }
        return null;
    }

    /**
     * 获取消息内容摘要
     * @param {HTMLElement} element 消息元素
     * @returns {string}
     */
    static getMessageSummary(element) {
        const text = element.textContent || '';
        const cleanText = text.replace(/\s+/g, ' ').trim();
        return cleanText.substring(0, 100) + (cleanText.length > 100 ? '...' : '');
    }
}

/**
 * 平台检测工具类
 * 自动检测当前平台并返回对应的适配器
 */
class PlatformDetector {
    /**
     * 所有支持的平台
     */
    static platforms = [GeminiPlatform, DoubaoPlatform];

    /**
     * 检测当前平台
     * @returns {typeof Platform|null} 平台适配器类或 null
     */
    static detect() {
        for (const platform of this.platforms) {
            if (platform.isCurrentPlatform()) {
                console.log(`✅ 检测到平台: ${platform.name}`);
                return platform;
            }
        }
        console.log('⚠️ 未检测到支持的平台');
        return null;
    }

    /**
     * 检查当前页面是否是聊天页面
     * @param {typeof Platform} platform 平台适配器
     * @returns {boolean}
     */
    static isChatPage(platform) {
        if (!platform) return false;
        return platform.isChatRoute(location.pathname);
    }
}

/**
 * 时间轴管理器 - 管理时间轴所有功能
 * 负责 UI 管理、事件处理、状态跟踪、数据持久化
 */
class TimelineManager {
    /**
     * @param {typeof Platform} platform 平台适配器
     */
    constructor(platform) {
        this.platform = platform;
        this.conversationId = platform.extractConversationId(location.pathname);
        this.timelineBar = null;
        this.tooltip = null;
        this.clusterMenu = null;
        this.markers = [];
        this.stars = this.loadStars();
        this.observer = null;
        this.mutationObserver = null;
        this.isInitialized = false;
        this.activeMarkerIndex = -1;
        
        console.log(`✨ TimelineManager 初始化 - 会话ID: ${this.conversationId}`);
    }

    /**
     * 初始化时间轴
     */
    async init() {
        if (this.isInitialized) return;

        try {
            await this.platform.waitForCriticalElements(this.waitForElement.bind(this));
            this.injectTimelineUI();
            this.setupEventListeners();
            this.setupIntersectionObserver();
            this.setupMutationObserver();
            await this.recalculateAndRenderMarkers();
            this.setupThemeListener();
            
            this.isInitialized = true;
            console.log('✅ TimelineManager 初始化完成');
        } catch (error) {
            console.error('❌ TimelineManager 初始化失败:', error);
        }
    }

    /**
     * 等待元素出现
     * @param {string} selector CSS 选择器
     * @param {number} timeout 超时时间（毫秒）
     * @returns {Promise<HTMLElement|null>}
     */
    async waitForElement(selector, timeout = 5000) {
        return new Promise((resolve) => {
            const startTime = Date.now();
            
            const check = () => {
                const element = document.querySelector(selector);
                if (element) {
                    resolve(element);
                    return;
                }
                
                if (Date.now() - startTime > timeout) {
                    resolve(null);
                    return;
                }
                
                setTimeout(check, 100);
            };
            
            check();
        });
    }

    /**
     * 注入时间轴 UI
     */
    injectTimelineUI() {
        this.removeTimelineUI();

        const timelineBarClass = this.platform.getTimelineBarClass();
        
        this.timelineBar = document.createElement('div');
        this.timelineBar.className = timelineBarClass;
        this.timelineBar.setAttribute('aria-label', '对话时间轴');
        this.timelineBar.setAttribute('role', 'navigation');

        this.tooltip = document.createElement('div');
        this.tooltip.className = 'timeline-tooltip';
        document.body.appendChild(this.tooltip);

        this.clusterMenu = document.createElement('div');
        this.clusterMenu.className = 'cluster-menu';
        this.clusterMenu.style.display = 'none';
        document.body.appendChild(this.clusterMenu);

        document.body.appendChild(this.timelineBar);
        
        console.log('🎨 时间轴 UI 已注入');
    }

    /**
     * 移除时间轴 UI
     */
    removeTimelineUI() {
        if (this.timelineBar) {
            this.timelineBar.remove();
            this.timelineBar = null;
        }
        if (this.tooltip) {
            this.tooltip.remove();
            this.tooltip = null;
        }
        if (this.clusterMenu) {
            this.clusterMenu.remove();
            this.clusterMenu = null;
        }
    }

    /**
     * 设置事件监听器
     */
    setupEventListeners() {
        document.addEventListener('click', (e) => {
            if (this.clusterMenu && !this.clusterMenu.contains(e.target)) {
                this.clusterMenu.style.display = 'none';
            }
        });

        document.addEventListener('scroll', () => {
            this.hideTooltip();
            this.hideClusterMenu();
        }, true);
    }

    /**
     * 设置交叉观察器
     * 用于自动检测用户正在查看的对话回合
     */
    setupIntersectionObserver() {
        if (this.observer) {
            this.observer.disconnect();
        }

        const scrollContainerSelector = this.platform.getScrollContainerSelector();
        const scrollContainer = document.querySelector(scrollContainerSelector) || window;

        const options = {
            root: scrollContainer === window ? null : scrollContainer,
            rootMargin: '-30% 0px -50% 0px',
            threshold: 0.1
        };

        this.observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    const index = parseInt(entry.target.dataset.markerIndex, 10);
                    if (!isNaN(index)) {
                        this.setActiveMarker(index);
                    }
                }
            });
        }, options);
    }

    /**
     * 设置变化观察器
     * 用于监听 DOM 变化，自动更新时间轴
     */
    setupMutationObserver() {
        if (this.mutationObserver) {
            this.mutationObserver.disconnect();
        }

        const containerSelector = this.platform.getConversationContainerSelector();
        const container = document.querySelector(containerSelector);

        if (!container) return;

        this.mutationObserver = new MutationObserver((mutations) => {
            let shouldUpdate = false;
            
            for (const mutation of mutations) {
                if (mutation.type === 'childList') {
                    if (mutation.addedNodes.length > 0 || mutation.removedNodes.length > 0) {
                        shouldUpdate = true;
                        break;
                    }
                }
            }

            if (shouldUpdate) {
                this.debounceUpdateMarkers();
            }
        });

        this.mutationObserver.observe(container, {
            childList: true,
            subtree: true
        });
    }

    /**
     * 设置主题变化监听器
     */
    setupThemeListener() {
        const themeClass = this.platform.getThemeClass();
        if (themeClass) {
            document.documentElement.classList.add(themeClass);
        }

        const observer = new MutationObserver(() => {
            const newThemeClass = this.platform.getThemeClass();
            document.documentElement.classList.remove('dark-theme');
            if (newThemeClass) {
                document.documentElement.classList.add(newThemeClass);
            }
        });

        observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['class']
        });

        observer.observe(document.body, {
            attributes: true,
            attributeFilter: ['class']
        });
    }

    /**
     * 防抖更新标记
     */
    debounceUpdateMarkers = (() => {
        let timeoutId = null;
        return () => {
            if (timeoutId) {
                clearTimeout(timeoutId);
            }
            timeoutId = setTimeout(() => {
                this._safeRecalculate();
            }, 300);
        };
    })();
    
    /**
     * 安全地重新计算标记
     */
    _safeRecalculate() {
        try {
            this.recalculateAndRenderMarkers();
        } catch (error) {
            console.warn('⚠️ 重新计算标记失败:', error.message);
        }
    }

    /**
     * 重新计算并渲染标记点
     */
    recalculateAndRenderMarkers() {
        if (!this.timelineBar) return;

        try {
            const userTurnElements = this.getUserTurnElements();
            
            if (userTurnElements.length === 0) {
                console.log('⚠️ 未找到用户消息元素');
                return;
            }

            console.log(`📊 找到 ${userTurnElements.length} 个用户消息回合`);

            if (this.observer) {
                this.observer.disconnect();
            }

            this.markers = [];
            this.timelineBar.innerHTML = '';

            let barHeight = 500;
            try {
                const timelineBarRect = this.timelineBar.getBoundingClientRect();
                barHeight = Math.max(timelineBarRect.height, 100);
            } catch (e) {
                console.warn('⚠️ 获取时间轴尺寸失败:', e.message);
            }
            
            const padding = 20;
            const availableHeight = Math.max(barHeight - padding * 2, 100);

            const allElements = this.getAllMessageElements();
            
            userTurnElements.forEach((element, userTurnIndex) => {
                const globalIndex = allElements.indexOf(element);
                const position = padding + (globalIndex / Math.max(allElements.length - 1, 1)) * availableHeight;
                
                let summary = '';
                try {
                    summary = this.platform.getMessageSummary(element);
                } catch (e) {
                    summary = `消息 ${userTurnIndex + 1}`;
                }
                
                const isStarred = this.stars.has(`${this.conversationId}-${userTurnIndex}`);
                
                element.dataset.markerIndex = userTurnIndex;

                if (this.observer) {
                    try {
                        this.observer.observe(element);
                    } catch (e) {
                        console.warn('⚠️ 观察元素失败:', e.message);
                    }
                }

                this.markers.push({
                    index: userTurnIndex,
                    globalIndex: globalIndex,
                    element: element,
                    position: position,
                    summary: summary,
                    isStarred: isStarred
                });
            });

            this.renderMarkers();
        } catch (error) {
            console.error('❌ recalculateAndRenderMarkers 失败:', error);
        }
    }

    /**
     * 获取所有用户消息回合元素
     * @returns {Array<HTMLElement>}
     */
    getUserTurnElements() {
        const selectors = this.platform.getUserTurnSelectors();
        const allMessages = [];

        for (const selector of selectors) {
            try {
                const elements = document.querySelectorAll(selector);
                elements.forEach(el => {
                    if (!allMessages.includes(el)) {
                        allMessages.push(el);
                    }
                });
            } catch (e) {
                console.warn('⚠️ 查询元素失败:', selector, e.message);
            }
        }

        try {
            allMessages.sort((a, b) => {
                try {
                    const rectA = a.getBoundingClientRect();
                    const rectB = b.getBoundingClientRect();
                    return rectA.top - rectB.top;
                } catch (e) {
                    return 0;
                }
            });
        } catch (e) {
            console.warn('⚠️ 排序消息元素失败:', e.message);
        }

        try {
            return allMessages.filter(el => {
                try {
                    return this.platform.isUserMessage(el);
                } catch (e) {
                    return false;
                }
            });
        } catch (e) {
            console.warn('⚠️ 过滤用户消息失败:', e.message);
            return [];
        }
    }

    /**
     * 获取所有消息元素
     * @returns {Array<HTMLElement>}
     */
    getAllMessageElements() {
        const selectors = this.platform.getUserTurnSelectors();
        const allMessages = [];

        for (const selector of selectors) {
            try {
                const elements = document.querySelectorAll(selector);
                elements.forEach(el => {
                    if (!allMessages.includes(el)) {
                        allMessages.push(el);
                    }
                });
            } catch (e) {
                console.warn('⚠️ 查询元素失败:', selector, e.message);
            }
        }

        try {
            allMessages.sort((a, b) => {
                try {
                    const rectA = a.getBoundingClientRect();
                    const rectB = b.getBoundingClientRect();
                    return rectA.top - rectB.top;
                } catch (e) {
                    return 0;
                }
            });
        } catch (e) {
            console.warn('⚠️ 排序消息元素失败:', e.message);
        }

        return allMessages;
    }

    /**
     * 渲染标记点
     * 实现密集消息聚合逻辑
     */
    renderMarkers() {
        if (!this.timelineBar || this.markers.length === 0) return;

        this.timelineBar.innerHTML = '';

        const minDistance = 15;
        const clusters = [];
        let currentCluster = null;

        this.markers.forEach((marker, index) => {
            if (!currentCluster) {
                currentCluster = {
                    markers: [marker],
                    startPosition: marker.position,
                    endPosition: marker.position
                };
                clusters.push(currentCluster);
            } else {
                const lastMarker = currentCluster.markers[currentCluster.markers.length - 1];
                const distance = marker.position - lastMarker.position;

                if (distance < minDistance && currentCluster.markers.length < 5) {
                    currentCluster.markers.push(marker);
                    currentCluster.endPosition = marker.position;
                } else {
                    currentCluster = {
                        markers: [marker],
                        startPosition: marker.position,
                        endPosition: marker.position
                    };
                    clusters.push(currentCluster);
                }
            }
        });

        clusters.forEach((cluster, clusterIndex) => {
            if (cluster.markers.length === 1) {
                this.createSingleMarker(cluster.markers[0]);
            } else {
                this.createClusterMarker(cluster, clusterIndex);
            }
        });
    }

    /**
     * 创建单个标记点
     * @param {Object} marker 标记数据
     */
    createSingleMarker(marker) {
        const dot = document.createElement('button');
        dot.className = 'timeline-dot';
        dot.style.top = `${marker.position}px`;
        dot.dataset.markerIndex = marker.index;
        dot.setAttribute('aria-label', `跳转到第 ${marker.index + 1} 条消息`);
        dot.setAttribute('title', marker.summary);

        if (marker.isStarred) {
            dot.classList.add('starred');
        }

        if (marker.index === this.activeMarkerIndex) {
            dot.classList.add('active');
        }

        this.setupMarkerEvents(dot, marker);
        this.timelineBar.appendChild(dot);
    }

    /**
     * 创建聚合标记点
     * @param {Object} cluster 聚合数据
     * @param {number} clusterIndex 聚合索引
     */
    createClusterMarker(cluster, clusterIndex) {
        const centerPosition = (cluster.startPosition + cluster.endPosition) / 2;
        
        const dot = document.createElement('button');
        dot.className = 'timeline-dot clustered';
        dot.style.top = `${centerPosition}px`;
        dot.dataset.clusterIndex = clusterIndex;
        dot.setAttribute('aria-label', `${cluster.markers.length} 条消息聚合`);

        const hasStarred = cluster.markers.some(m => m.isStarred);
        if (hasStarred) {
            dot.classList.add('starred');
        }

        dot.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.showClusterMenu(cluster, e.clientX, e.clientY);
        });

        dot.addEventListener('mouseenter', (e) => {
            const summary = cluster.markers.map((m, i) => 
                `${i + 1}. ${m.summary}`
            ).join('\n');
            this.showTooltip(e.clientX, e.clientY, `${cluster.markers.length} 条消息聚合:\n${summary}`);
        });

        dot.addEventListener('mouseleave', () => {
            this.hideTooltip();
        });

        this.timelineBar.appendChild(dot);
    }

    /**
     * 设置标记点事件
     * @param {HTMLElement} dot 标记点元素
     * @param {Object} marker 标记数据
     */
    setupMarkerEvents(dot, marker) {
        let pressTimer = null;
        let isLongPress = false;

        const startPress = (e) => {
            isLongPress = false;
            pressTimer = setTimeout(() => {
                isLongPress = true;
                this.toggleStar(marker.index);
            }, 500);
        };

        const endPress = (e) => {
            if (pressTimer) {
                clearTimeout(pressTimer);
                pressTimer = null;
            }
            if (!isLongPress) {
                this.jumpToMarker(marker.index);
            }
        };

        dot.addEventListener('mousedown', startPress);
        dot.addEventListener('mouseup', endPress);
        dot.addEventListener('mouseleave', () => {
            if (pressTimer) {
                clearTimeout(pressTimer);
                pressTimer = null;
            }
        });

        dot.addEventListener('touchstart', startPress);
        dot.addEventListener('touchend', endPress);

        dot.addEventListener('mouseenter', (e) => {
            this.showTooltip(e.clientX, e.clientY, marker.summary);
        });

        dot.addEventListener('mouseleave', () => {
            this.hideTooltip();
        });
    }

    /**
     * 跳转到指定标记
     * @param {number} index 标记索引
     */
    jumpToMarker(index) {
        try {
            const marker = this.markers[index];
            if (!marker) return;

            const targetElement = this.platform.getTargetElement(marker.element);
            const scrollOffset = this.platform.getScrollOffset();

            const scrollContainerSelector = this.platform.getScrollContainerSelector();
            const scrollContainer = document.querySelector(scrollContainerSelector);

            if (scrollContainer) {
                try {
                    const rect = targetElement.getBoundingClientRect();
                    const containerRect = scrollContainer.getBoundingClientRect();
                    const scrollTop = scrollContainer.scrollTop + (rect.top - containerRect.top) + scrollOffset;
                    
                    scrollContainer.scrollTo({
                        top: scrollTop,
                        behavior: 'smooth'
                    });
                } catch (e) {
                    console.warn('⚠️ 滚动到元素失败:', e.message);
                    scrollContainer.scrollIntoView({ behavior: 'smooth' });
                }
            } else {
                try {
                    const rect = targetElement.getBoundingClientRect();
                    const scrollTop = window.scrollY + rect.top + scrollOffset;
                    
                    window.scrollTo({
                        top: scrollTop,
                        behavior: 'smooth'
                    });
                } catch (e) {
                    console.warn('⚠️ 窗口滚动失败:', e.message);
                    targetElement.scrollIntoView({ behavior: 'smooth' });
                }
            }

            this.setActiveMarker(index);
        } catch (error) {
            console.error('❌ jumpToMarker 失败:', error);
        }
    }

    /**
     * 设置当前活动标记
     * @param {number} index 标记索引
     */
    setActiveMarker(index) {
        try {
            if (this.activeMarkerIndex === index) return;
            
            this.activeMarkerIndex = index;
            
            if (!this.timelineBar) return;
            
            const dots = this.timelineBar.querySelectorAll('.timeline-dot:not(.clustered)');
            dots.forEach((dot) => {
                const dotIndex = parseInt(dot.dataset.markerIndex, 10);
                dot.classList.toggle('active', dotIndex === index);
            });
        } catch (error) {
            console.warn('⚠️ setActiveMarker 失败:', error.message);
        }
    }

    /**
     * 切换收藏状态
     * @param {number} index 标记索引
     */
    toggleStar(index) {
        try {
            const key = `${this.conversationId}-${index}`;
            
            if (this.stars.has(key)) {
                this.stars.delete(key);
                console.log(`⭐ 取消收藏: 消息 ${index + 1}`);
            } else {
                this.stars.add(key);
                console.log(`⭐ 添加收藏: 消息 ${index + 1}`);
            }

            this.saveStars();
            
            if (this.markers[index]) {
                this.markers[index].isStarred = this.stars.has(key);
            }
            
            this.renderMarkers();
        } catch (error) {
            console.error('❌ toggleStar 失败:', error);
        }
    }

    /**
     * 加载收藏数据
     * @returns {Set<string>}
     */
    loadStars() {
        return StorageManager.load();
    }

    /**
     * 保存收藏数据
     */
    saveStars() {
        StorageManager.save(this.stars);
    }

    /**
     * 显示工具提示
     * @param {number} x X 坐标
     * @param {number} y Y 坐标
     * @param {string} text 提示文本
     */
    showTooltip(x, y, text) {
        try {
            if (!this.tooltip) return;

            this.tooltip.textContent = text;
            this.tooltip.style.display = 'block';
            this.tooltip.style.opacity = '1';
            this.tooltip.style.transform = 'scale(1)';

            let tooltipWidth = 200;
            let tooltipHeight = 40;
            
            try {
                const tooltipRect = this.tooltip.getBoundingClientRect();
                tooltipWidth = tooltipRect.width || 200;
                tooltipHeight = tooltipRect.height || 40;
            } catch (e) {
                console.warn('⚠️ 获取提示框尺寸失败:', e.message);
            }
            
            const margin = 10;
            
            let left = x + margin;
            let top = y - tooltipHeight / 2;

            if (left + tooltipWidth > window.innerWidth) {
                left = x - tooltipWidth - margin;
            }
            if (top < 0) {
                top = margin;
            }
            if (top + tooltipHeight > window.innerHeight) {
                top = window.innerHeight - tooltipHeight - margin;
            }

            this.tooltip.style.left = `${left}px`;
            this.tooltip.style.top = `${top}px`;
        } catch (error) {
            console.warn('⚠️ showTooltip 失败:', error.message);
        }
    }

    /**
     * 隐藏工具提示
     */
    hideTooltip() {
        try {
            if (this.tooltip) {
                this.tooltip.style.opacity = '0';
                this.tooltip.style.transform = 'scale(0.9)';
            }
        } catch (error) {
            console.warn('⚠️ hideTooltip 失败:', error.message);
        }
    }

    /**
     * 显示聚合菜单
     * @param {Object} cluster 聚合数据
     * @param {number} x X 坐标
     * @param {number} y Y 坐标
     */
    showClusterMenu(cluster, x, y) {
        try {
            if (!this.clusterMenu) return;

            this.clusterMenu.innerHTML = '';
            this.clusterMenu.style.display = 'flex';

            cluster.markers.forEach((marker, index) => {
                try {
                    const item = document.createElement('button');
                    item.className = 'cluster-menu-item';
                    item.textContent = marker.summary;
                    item.dataset.markerIndex = marker.index;

                    if (marker.isStarred) {
                        item.classList.add('starred');
                    }

                    item.addEventListener('click', (e) => {
                        e.stopPropagation();
                        this.jumpToMarker(marker.index);
                        this.hideClusterMenu();
                    });

                    this.clusterMenu.appendChild(item);
                } catch (e) {
                    console.warn('⚠️ 创建菜单项失败:', e.message);
                }
            });

            let menuWidth = 250;
            let menuHeight = 100;
            
            try {
                const menuRect = this.clusterMenu.getBoundingClientRect();
                menuWidth = menuRect.width || 250;
                menuHeight = menuRect.height || 100;
            } catch (e) {
                console.warn('⚠️ 获取菜单尺寸失败:', e.message);
            }
            
            const margin = 10;
            
            let left = x + margin;
            let top = y;

            if (left + menuWidth > window.innerWidth) {
                left = x - menuWidth - margin;
            }
            if (top < 0) {
                top = margin;
            }
            if (top + menuHeight > window.innerHeight) {
                top = window.innerHeight - menuHeight - margin;
            }

            this.clusterMenu.style.left = `${left}px`;
            this.clusterMenu.style.top = `${top}px`;
        } catch (error) {
            console.error('❌ showClusterMenu 失败:', error);
        }
    }

    /**
     * 隐藏聚合菜单
     */
    hideClusterMenu() {
        try {
            if (this.clusterMenu) {
                this.clusterMenu.style.display = 'none';
            }
        } catch (error) {
            console.warn('⚠️ hideClusterMenu 失败:', error.message);
        }
    }

    /**
     * 销毁时间轴管理器
     */
    destroy() {
        console.log('🔥 TimelineManager 销毁中...');

        if (this.observer) {
            this.observer.disconnect();
            this.observer = null;
        }

        if (this.mutationObserver) {
            this.mutationObserver.disconnect();
            this.mutationObserver = null;
        }

        this.removeTimelineUI();
        this.markers = [];
        this.isInitialized = false;

        console.log('✅ TimelineManager 已销毁');
    }

    /**
     * 刷新会话
     * 当会话切换时调用
     */
    async refresh() {
        try {
            const newConversationId = this.platform.extractConversationId(location.pathname);
            
            if (newConversationId !== this.conversationId) {
                console.log(`🔄 会话切换: ${this.conversationId} -> ${newConversationId}`);
                this.conversationId = newConversationId;
                this.activeMarkerIndex = -1;
                this.stars = this.loadStars();
                this.setupIntersectionObserver();
                this.recalculateAndRenderMarkers();
            }
        } catch (error) {
            console.error('❌ refresh 失败:', error);
        }
    }
}

/**
 * 守护进程
 * 通过 setInterval 周期性运行
 * 负责页面检测、生命周期管理
 */
class GuardianProcess {
    constructor() {
        this.currentPlatform = null;
        this.currentManager = null;
        this.intervalId = null;
        this.lastPathname = location.pathname;
        this.lastConversationId = null;
        
        console.log('🛡️ GuardianProcess 初始化');
    }

    /**
     * 启动守护进程
     */
    start() {
        if (this.intervalId) {
            console.log('⚠️ GuardianProcess 已在运行');
            return;
        }

        this.checkAndUpdate();
        
        this.intervalId = setInterval(() => {
            this.checkAndUpdate();
        }, 500);

        this.setupRouteListener();
        
        console.log('✅ GuardianProcess 已启动');
    }

    /**
     * 停止守护进程
     */
    stop() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }

        if (this.currentManager) {
            this.currentManager.destroy();
            this.currentManager = null;
        }

        this.currentPlatform = null;
        console.log('🛑 GuardianProcess 已停止');
    }

    /**
     * 检查并更新状态
     */
    checkAndUpdate() {
        try {
            const platform = PlatformDetector.detect();
            
            if (!platform) {
                if (this.currentManager) {
                    this.currentManager.destroy();
                    this.currentManager = null;
                    this.currentPlatform = null;
                }
                return;
            }

            const isChatPage = PlatformDetector.isChatPage(platform);
            
            if (!isChatPage) {
                if (this.currentManager) {
                    this.currentManager.destroy();
                    this.currentManager = null;
                    this.currentPlatform = null;
                }
                return;
            }

            if (platform !== this.currentPlatform) {
                if (this.currentManager) {
                    this.currentManager.destroy();
                }
                
                this.currentPlatform = platform;
                this.currentManager = new TimelineManager(platform);
                this._safeInitManager(this.currentManager);
                this.lastConversationId = platform.extractConversationId(location.pathname);
                return;
            }

            if (this.currentManager) {
                const currentConversationId = platform.extractConversationId(location.pathname);
                
                if (currentConversationId !== this.lastConversationId) {
                    console.log(`🔄 检测到会话变化: ${this.lastConversationId} -> ${currentConversationId}`);
                    this.lastConversationId = currentConversationId;
                    this._safeRefreshManager(this.currentManager);
                }
            }

        } catch (error) {
            console.error('❌ GuardianProcess 检查出错:', error);
        }
    }
    
    /**
     * 安全初始化 TimelineManager
     * @param {TimelineManager} manager
     */
    _safeInitManager(manager) {
        if (!manager) return;
        
        Promise.resolve()
            .then(() => manager.init())
            .catch((error) => {
                console.error('❌ TimelineManager 初始化失败:', error);
            });
    }
    
    /**
     * 安全刷新 TimelineManager
     * @param {TimelineManager} manager
     */
    _safeRefreshManager(manager) {
        if (!manager) return;
        
        Promise.resolve()
            .then(() => manager.refresh())
            .catch((error) => {
                console.error('❌ TimelineManager 刷新失败:', error);
            });
    }

    /**
     * 设置路由监听器
     * 兼容单页应用（SPA）的导航模式
     */
    setupRouteListener() {
        const originalPushState = history.pushState;
        const originalReplaceState = history.replaceState;

        const handleRouteChange = () => {
            const currentPathname = location.pathname;
            
            if (currentPathname !== this.lastPathname) {
                console.log(`🔄 路由变化: ${this.lastPathname} -> ${currentPathname}`);
                this.lastPathname = currentPathname;
                this.checkAndUpdate();
            }
        };

        history.pushState = function(...args) {
            const result = originalPushState.apply(this, args);
            handleRouteChange();
            return result;
        };

        history.replaceState = function(...args) {
            const result = originalReplaceState.apply(this, args);
            handleRouteChange();
            return result;
        };

        window.addEventListener('popstate', () => {
            console.log('🔄 popstate 事件触发');
            handleRouteChange();
        });

        const documentObserver = new MutationObserver(() => {
            if (location.pathname !== this.lastPathname) {
                handleRouteChange();
            }
        });

        documentObserver.observe(document.documentElement, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['href']
        });
    }
}

/**
 * 主入口
 * 启动守护进程
 */
(function main() {
    try {
        console.log('🚀 启动 Gemini Timeline Extension');
        
        const guardian = new GuardianProcess();
        guardian.start();

        window.addEventListener('beforeunload', () => {
            try {
                guardian.stop();
            } catch (e) {
                console.warn('⚠️ 停止守护进程时出错:', e.message);
            }
        });
    } catch (error) {
        console.error('❌ 主入口函数失败:', error);
    }
})();
