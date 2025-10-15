// === 扩展加载确认日志 ===
console.log("🚀 Gemini Timeline Extension Loaded");
console.log("📍 Current URL:", location.href);
console.log("📂 Pathname:", location.pathname);

/**
 * Manages the entire lifecycle of the timeline feature.
 * This includes creating the UI, tracking conversation turns,
 * handling user interactions, and cleaning up when done.
 */
class TimelineManager {
    /**
     * Initializes the state of the TimelineManager.
     */
    constructor() {
        /** @type {HTMLElement|null} The element that scrolls the conversation. */
        this.scrollContainer = null;
        /** @type {HTMLElement|null} The element containing the conversation messages. */
        this.conversationContainer = null;
        /** @type {Array<Object>} An array of all markers, including clustered ones. */
        this.markers = [];
        /** @type {Array<Object>} An array of markers to be displayed on the timeline (after clustering). */
        this.displayMarkers = [];
        /** @type {string|null} The ID of the currently active (visible) conversation turn. */
        this.activeTurnId = null;
        /** @type {{timelineBar: HTMLElement|null, tooltip: HTMLElement|null}} UI elements. */
        this.ui = { timelineBar: null, tooltip: null };
        /** @type {IntersectionObserver|null} Observer to detect which turn is visible. */
        this.intersectionObserver = null;
        /** @type {string|null} The ID of the current conversation. */
        this.conversationId = null;
        /** @type {Set<string>} A set of IDs for starred turns. */
        this.starred = new Set();
        /** @type {Map<string, Object>} A map from turn ID to marker object for quick lookups. */
        this.markerMap = new Map();
        /** @type {number|null} Timer for long-press actions. */
        this.longPressTimer = null;
        /** @type {boolean} Flag to indicate if a long-press was triggered. */
        this.longPressTriggered = false;
        /** @type {number} The last known count of user turns to detect changes. */
        this.lastUserTurnCount = -1;
        /** @type {number|null} Interval ID for polling for new messages. */
        this.pollingInterval = null;
        /** @type {string|null} The CSS selector for user turn elements. */
        this.userTurnSelector = null;
        /** @type {boolean} Flag to prevent the intersection observer from firing during programmatic scrolling. */
        this.isProgrammaticScroll = false;
        /** @type {Function} A debounced version of the recalculateAndRenderMarkers method. */
        this.debouncedRecalculate = this.debounce(this.recalculateAndRenderMarkers, 750);
        /** @type {Function|null} A bound event listener for closing the cluster menu. */
        this.boundCloseMenuOnClickOutside = null;
    }

    /**
     * The main entry point to start the timeline feature.
     * It finds critical elements, injects UI, sets up listeners,
     * and starts the process of rendering markers.
     * @returns {Promise<void>}
     */
    async init() {
        console.log("✨ Timeline: Initializing...");
        const elementsFound = await this.findCriticalElements();
        if (!elementsFound) {
            console.log("⚠️ Timeline: Critical elements not found. Aborting initialization for now.");
            if (window.timelineManagerInstance) {
                window.timelineManagerInstance.destroy();
                window.timelineManagerInstance = null;
            }
            return;
        }
        this.injectTimelineUI();
        this.setupEventListeners();
        this.setupIntersectionObserver();
        this.conversationId = this.extractConversationIdFromPath(location.pathname);
        this.loadStars();
        this.debouncedRecalculate();
        this.startPolling();
        console.log(`✅ Timeline: Initialized successfully using selector: '${this.userTurnSelector}'`);
    }

    /**
     * Finds and sets the critical DOM elements required for the timeline to function.
     * @returns {Promise<boolean>} A promise that resolves to true if all elements are found, false otherwise.
     */
    async findCriticalElements() {
        console.log("🔍 Timeline: Searching for critical elements...");
        
        const mainContainer = await this.waitForElement('main', 8000);
        if (!mainContainer) {
            console.error("❌ Timeline: Could not find the main content container of the page.");
            return false;
        }

        console.log("✓ Timeline: Found main container");

        this.scrollContainer = mainContainer; 
        this.conversationContainer = mainContainer;

        const potentialSelectors = ['div.user-query-container', 'user-query'];
        for (const selector of potentialSelectors) {
            if (document.querySelector(selector)) {
                this.userTurnSelector = selector;
                console.log(`✓ Timeline: Found user message selector: '${selector}'`);
                break;
            }
        }

        if (!this.userTurnSelector) {
            this.userTurnSelector = potentialSelectors[0];
            console.log(`ℹ️ Timeline: No messages yet, defaulting to selector: '${this.userTurnSelector}'`);
        }
        
        console.log("✓ Timeline: Found page structure. Ready to initialize.");
        return true; 
    }
    
    /**
     * Scans the DOM for user messages, calculates their positions,
     * clusters them if necessary, and renders the timeline markers.
     */
    recalculateAndRenderMarkers() {
        if (!this.conversationContainer || !this.ui.timelineBar || !this.userTurnSelector) return;
        const userTurnElements = Array.from(this.conversationContainer.querySelectorAll(this.userTurnSelector));
        const totalTurns = userTurnElements.length;

        if (totalTurns === this.lastUserTurnCount) return; 
        
        this.lastUserTurnCount = totalTurns;
        
        if (totalTurns === 0) { 
            this.ui.timelineBar.innerHTML = '';
            console.log("📭 Timeline: No user messages found yet. Timeline is ready and waiting.");
            return; 
        }

        console.log(`📊 Timeline: Detected ${totalTurns} turns. Re-rendering markers.`);
        this.ui.timelineBar.innerHTML = '';
        this.markerMap.clear();
        this.markers = userTurnElements.map((el, index) => {
            const container = el.closest('message-content') || el;
            if (!container) return null;
            let id = container.id || `marker-${Math.random().toString(36).substr(2, 9)}`;
            container.id = id;
            let n = 0.5;
            if (totalTurns > 1) { const ratio = index / (totalTurns - 1); n = 0.05 + (ratio * 0.90); }
            const summaryText = el.textContent || '';
            const m = { id, element: el, summary: this.normalizeText(summaryText), n, dotElement: null, starred: this.starred.has(id), clusterSize: 1, clusteredMarkers: [] };
            this.markerMap.set(m.id, m);
            return m;
        }).filter(Boolean);
        
        const displayMarkers = [];
        let lastN = -Infinity;
        const minVSeparation = 0.035;

        this.markers.forEach(marker => {
            if ((lastN === -Infinity) || (marker.n - lastN > minVSeparation)) {
                marker.clusterSize = 1;
                marker.clusteredMarkers = [];
                displayMarkers.push(marker);
                lastN = marker.n;
            } else {
                const lastDisplayMarker = displayMarkers[displayMarkers.length - 1];
                if (lastDisplayMarker) {
                    if (lastDisplayMarker.clusterSize === 1) {
                        lastDisplayMarker.clusteredMarkers.push(lastDisplayMarker);
                    }
                    lastDisplayMarker.clusteredMarkers.push(marker);
                    lastDisplayMarker.clusterSize++;
                }
            }
        });
        
        this.displayMarkers = displayMarkers;

        this.displayMarkers.forEach(marker => {
            const dot = document.createElement('button');
            dot.className = 'timeline-dot';
            dot.dataset.targetTurnId = marker.id;
            dot.style.top = `calc(${marker.n * 100}% - var(--timeline-dot-size) / 2)`;
            
            if (marker.clusterSize > 1) dot.classList.add('clustered');
            
            this.ui.timelineBar.appendChild(dot);
            
            marker.dotElement = dot;
        });
        this.updateIntersectionObserverTargets();
        this.updateAllMarkersUI();
    }

    /**
     * Starts a polling mechanism to periodically check for new messages in the conversation.
     */
    startPolling() {
        this.stopPolling();
        this.pollingInterval = setInterval(() => {
            if (!this.conversationContainer || !this.userTurnSelector) return;
            const currentTurnCount = this.conversationContainer.querySelectorAll(this.userTurnSelector).length;
            if (currentTurnCount !== this.lastUserTurnCount) {
                this.debouncedRecalculate();
            }
        }, 1000);
    }
    
    /**
     * Sets up all necessary event listeners for the timeline UI.
     * This includes clicks, hover, and long-press actions on the timeline dots.
     */
    setupEventListeners() {
        this.onTimelineBarClick = (e) => {
            const dot = e.target.closest('.timeline-dot');
            if (dot && !this.longPressTriggered) {
                const targetId = dot.dataset.targetTurnId;
                const marker = this.displayMarkers.find(m => m.id === targetId);

                if (!marker) return;

                if (marker.clusterSize > 1) {
                    this.hideTooltip();
                    this.showClusterMenu(marker, dot);
                    return;
                }
                
                const userQueryElement = marker.element;
                const targetElement = userQueryElement ? (userQueryElement.closest('message-content') || userQueryElement) : null;

                if (targetElement && document.body.contains(targetElement)) {
                    this.isProgrammaticScroll = true;
                    this.activeTurnId = targetId;
                    this.updateAllMarkersUI();
                    targetElement.scrollIntoView({ behavior: 'instant', block: 'start' });
                    if (this.scrollContainer) {
                        this.scrollContainer.scrollBy({ top: -80, behavior: 'instant' });
                    }
                    setTimeout(() => { this.isProgrammaticScroll = false; }, 100);
                } else {
                   console.warn(`⚠️ Timeline: Could not find target element for ID ${targetId}. Forcing a recalculation.`);
                   this.lastUserTurnCount = -1;
                   this.recalculateAndRenderMarkers();
                }
            }
        };

        this.ui.timelineBar.addEventListener('pointerdown', (e) => {
            const dot = e.target.closest('.timeline-dot');
            if (dot) {
                this.longPressTriggered = false;

                const targetId = dot.dataset.targetTurnId;
                const marker = this.displayMarkers.find(m => m.id === targetId);
                
                if (marker && marker.clusterSize > 1) {
                    this.longPressTimer = setTimeout(() => {
                        this.longPressTriggered = true;
                        this.hideTooltip();
                        this.showClusterMenu(marker, dot);
                    }, 500);
                    return;
                }

                this.longPressTimer = setTimeout(() => {
                    this.longPressTriggered = true;
                    this.toggleStar(targetId);
                }, 500);
            }
        });
        
        this.onPointerUp = () => clearTimeout(this.longPressTimer);
        this.ui.timelineBar.addEventListener('click', this.onTimelineBarClick);
        this.ui.timelineBar.addEventListener('pointerup', this.onPointerUp);
        this.ui.timelineBar.addEventListener('pointerleave', this.onPointerUp);
        this.ui.timelineBar.addEventListener('mouseover', (e) => { if (e.target.closest('.timeline-dot')) this.showTooltipForDot(e.target.closest('.timeline-dot')); });
        this.ui.timelineBar.addEventListener('mouseout', () => this.hideTooltip());
        window.addEventListener('resize', this.debouncedRecalculate);
    }
    
    /**
     * Creates a debounced function that delays invoking `func` until after `wait` milliseconds
     * have elapsed since the last time the debounced function was invoked.
     * @param {Function} func The function to debounce.
     * @param {number} wait The number of milliseconds to delay.
     * @returns {Function} Returns the new debounced function.
     */
    debounce(func, wait) {
        let timeout;
        return (...args) => {
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(this, args), wait);
        };
    }

    /**
     * Sets up the IntersectionObserver to track which conversation turn is currently visible on the screen.
     */
    setupIntersectionObserver() {
        if (!this.scrollContainer) { console.error("❌ Timeline: Cannot setup IntersectionObserver, scroll container not found."); return; }
        this.intersectionObserver = new IntersectionObserver(entries => {
            if (this.isProgrammaticScroll) return;
            let topMostVisibleEntry = null;
            let minTop = Infinity;
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const top = entry.boundingClientRect.top;
                    if (top < minTop) { minTop = top; topMostVisibleEntry = entry; }
                }
            });
            if (topMostVisibleEntry) {
                const visibleElement = topMostVisibleEntry.target;
                let newActiveId = null;
                for (const [id, marker] of this.markerMap.entries()) {
                    if (marker.element === visibleElement) { newActiveId = id; break; }
                }
                if (newActiveId && newActiveId !== this.activeTurnId) {
                    this.activeTurnId = newActiveId;
                    this.updateAllMarkersUI();
                }
            }
        }, { root: this.scrollContainer, threshold: 0.1 });
        this.updateIntersectionObserverTargets();
    }
    
    /**
     * Displays a context menu for a clustered marker, allowing the user to select an individual message.
     * @param {Object} marker The clustered marker object.
     * @param {HTMLElement} dotElement The DOM element of the marker dot.
     */
    showClusterMenu(marker, dotElement) {
        this.closeClusterMenu();

        const menu = document.createElement('div');
        menu.className = 'cluster-menu';

        const markersToShow = marker.clusteredMarkers.length > 0 ? marker.clusteredMarkers : [marker];

        markersToShow.forEach(itemMarker => {
            const menuItem = document.createElement('button');
            menuItem.className = 'cluster-menu-item';
            menuItem.textContent = itemMarker.summary.substring(0, 50) + (itemMarker.summary.length > 50 ? '...' : '');
            if (this.starred.has(itemMarker.id)) {
                menuItem.classList.add('starred');
            }

            let itemLongPressTimer = null;
            let itemLongPressTriggered = false;

            menuItem.addEventListener('pointerdown', () => {
                itemLongPressTriggered = false;
                itemLongPressTimer = setTimeout(() => {
                    itemLongPressTriggered = true;
                    this.toggleStar(itemMarker.id);
                    menuItem.classList.toggle('starred', this.starred.has(itemMarker.id));
                }, 500);
            });

            menuItem.addEventListener('pointerup', () => {
                clearTimeout(itemLongPressTimer);
            });
            
            menuItem.addEventListener('click', () => {
                if (itemLongPressTriggered) return;

                const targetElement = itemMarker.element.closest('message-content') || itemMarker.element;
                if (targetElement) {
                    this.isProgrammaticScroll = true;
                    this.activeTurnId = itemMarker.id;
                    this.updateAllMarkersUI();
                    targetElement.scrollIntoView({ behavior: 'instant', block: 'start' });
                    if (this.scrollContainer) {
                        this.scrollContainer.scrollBy({ top: -80, behavior: 'instant' });
                    }
                    setTimeout(() => { this.isProgrammaticScroll = false; }, 100);
                }
                this.closeClusterMenu();
            });
            menu.appendChild(menuItem);
        });

        document.body.appendChild(menu);

        const dotRect = dotElement.getBoundingClientRect();
        const menuRect = menu.getBoundingClientRect();
        menu.style.top = `${dotRect.top + dotRect.height / 2 - menuRect.height / 2}px`;
        menu.style.left = `${dotRect.left - menuRect.width - 12}px`;
        
        this.boundCloseMenuOnClickOutside = (event) => {
            if (!menu.contains(event.target) && event.target !== dotElement) {
                this.closeClusterMenu();
            }
        };
        setTimeout(() => window.addEventListener('click', this.boundCloseMenuOnClickOutside), 0);
    }
    
    /**
     * Closes the cluster menu if it's open and removes its event listeners.
     */
    closeClusterMenu() {
        const existingMenu = document.querySelector('.cluster-menu');
        if (existingMenu) {
            existingMenu.remove();
        }
        if (this.boundCloseMenuOnClickOutside) {
            window.removeEventListener('click', this.boundCloseMenuOnClickOutside);
            this.boundCloseMenuOnClickOutside = null;
        }
    }

    /**
     * Updates the IntersectionObserver to observe the current set of user message elements.
     */
    updateIntersectionObserverTargets() {
        if (!this.intersectionObserver || !this.conversationContainer || !this.userTurnSelector) return;
        this.intersectionObserver.disconnect();
        this.conversationContainer.querySelectorAll(this.userTurnSelector).forEach(el => this.intersectionObserver.observe(el));
    }

    /**
     * Stops the polling mechanism.
     */
    stopPolling() { if (this.pollingInterval) clearInterval(this.pollingInterval); this.pollingInterval = null; }

    /**
     * Injects the timeline bar and tooltip elements into the page's DOM.
     */
    injectTimelineUI() {
        if (document.querySelector('.gemini-timeline-bar')) return;
        let timelineBar = document.createElement('div');
        timelineBar.className = 'gemini-timeline-bar';
        document.body.appendChild(timelineBar);
        this.ui.timelineBar = timelineBar;
        let tooltip = document.createElement('div');
        tooltip.className = 'timeline-tooltip';
        document.body.appendChild(tooltip);
        this.ui.tooltip = tooltip;
        console.log("✓ Timeline: UI injected successfully");
    }
    
    /**
     * Updates the visual state of all markers (e.g., active, starred) based on the current state.
     */
    updateAllMarkersUI() {
        if (!this.ui.timelineBar || !this.displayMarkers) return;

        this.displayMarkers.forEach(marker => {
            if (marker.dotElement) {
                const isActive = marker.id === this.activeTurnId ||
                                 (marker.clusterSize > 1 && marker.clusteredMarkers.some(m => m.id === this.activeTurnId));
                marker.dotElement.classList.toggle('active', isActive);

                const isStarred = this.starred.has(marker.id) ||
                                  (marker.clusterSize > 1 && marker.clusteredMarkers.some(m => this.starred.has(m.id)));
                marker.dotElement.classList.toggle('starred', isStarred);
            }
        });
    }

    /**
     * Waits for a specific element to appear in the DOM.
     * @param {string} selector The CSS selector of the element to wait for.
     * @param {number} [timeout=15000] The maximum time to wait in milliseconds.
     * @returns {Promise<Element|null>} A promise that resolves with the element or null if it times out.
     */
    waitForElement(selector, timeout = 15000) {
        return new Promise((resolve) => {
            let el = document.querySelector(selector);
            if (el) return resolve(el);
            const observer = new MutationObserver(() => {
                el = document.querySelector(selector);
                if (el) { observer.disconnect(); resolve(el); }
            });
            observer.observe(document.body, { childList: true, subtree: true });
            setTimeout(() => { observer.disconnect(); resolve(document.querySelector(selector)); }, timeout);
        });
    }

    /**
     * Normalizes a string by replacing multiple whitespace characters with a single space and trimming.
     * @param {string} text The text to normalize.
     * @returns {string} The normalized text.
     */
    normalizeText(text) { return text.replace(/\s+/g, ' ').trim(); }
    
    // ====================================================================================
    // --- MODIFICATION START: 增强 extractConversationIdFromPath 以适应多种 URL 格式 ---
    // ====================================================================================
    /**
     * Extracts the conversation ID from the window's pathname.
     * Handles various URL structures used by Gemini.
     * @param {string} pathname The URL pathname to parse.
     * @returns {string} The extracted conversation ID or 'new-chat' if not found.
     */
    extractConversationIdFromPath(pathname) {
        // 这个正则表达式现在可以匹配:
        // 1. /app/c/some-id
        // 2. /u/0/app/c/some-id
        // 3. /gem/some-name/some-id (新增)
        // 4. /u/0/gem/some-name/some-id (新增)
        // 它会捕获最后一部分作为 ID
        const match = pathname.match(/(?:\/app|\/gem\/[^/]+)\/([^/?]+)/);
        return match ? match[1] : 'new-chat';
    }
    // ====================================================================================
    // --- MODIFICATION END ---
    // ====================================================================================
    
    /**
     * Shows a tooltip with a summary for a given timeline dot.
     * @param {HTMLElement} dot The timeline dot element being hovered over.
     */
    showTooltipForDot(dot) {
        const id = dot.dataset.targetTurnId;
        const marker = this.displayMarkers.find(m => m.id === id);
        if (marker && marker.summary) {
            let tooltipText = marker.summary;
            let prefix = '';

            const isStarred = this.starred.has(marker.id) ||
                              (marker.clusterSize > 1 && marker.clusteredMarkers.some(m => this.starred.has(m.id)));

            if (isStarred) {
                prefix += '⭐ ';
            }

            if (marker.clusterSize > 1) {
                prefix += `[${marker.clusterSize} messages]\n`;
            }

            this.ui.tooltip.textContent = prefix + tooltipText;
            this.ui.tooltip.style.opacity = '1';
            const dotRect = dot.getBoundingClientRect();
            this.ui.tooltip.style.top = `${dotRect.top + (dotRect.height / 2) - (this.ui.tooltip.offsetHeight / 2)}px`;
            this.ui.tooltip.style.left = `${dotRect.left - this.ui.tooltip.offsetWidth - 10}px`;
        }
    }

    /**
     * Hides the tooltip.
     */
    hideTooltip() { this.ui.tooltip.style.opacity = '0'; }
    
    /**
     * Toggles the "starred" state for a given message ID.
     * @param {string} id The ID of the message to star or unstar.
     */
    toggleStar(id) {
        const markerToStar = this.markerMap.get(id);
        if (!markerToStar) return;

        if (this.starred.has(id)) {
            this.starred.delete(id);
            markerToStar.starred = false;
        } else {
            this.starred.add(id);
            markerToStar.starred = true;
        }
        this.saveStars();
        this.updateAllMarkersUI();
    }

    /**
     * Loads starred message IDs from localStorage for the current conversation.
     */
    loadStars() { try { const saved = localStorage.getItem(`geminiTimelineStars:${this.conversationId}`); if (saved) { this.starred = new Set(JSON.parse(saved)); } } catch (e) { this.starred = new Set(); } }
    
    /**
     * Saves the current set of starred message IDs to localStorage.
     */
    saveStars() { try { localStorage.setItem(`geminiTimelineStars:${this.conversationId}`, JSON.stringify(Array.from(this.starred))); } catch (e) { console.error("❌ Failed to save stars:", e); } }
    
    /**
     * Cleans up all UI elements, event listeners, and observers created by this instance.
     */
    destroy() {
        console.log("🔥 Timeline: Destroying instance.");
        this.stopPolling();
        this.intersectionObserver?.disconnect();
        this.ui.timelineBar?.remove();
        this.ui.tooltip?.remove();
        window.removeEventListener('resize', this.debouncedRecalculate);
        this.closeClusterMenu();
    }
}

// --- Guardian Process ---

/** @type {TimelineManager|null} The global instance of the timeline manager. */
let timelineManagerInstance = null;
/** @type {string} The last known URL path to detect navigation changes. */
let currentPathForGuardian = location.pathname;

// ====================================================================================
// --- MODIFICATION START: 增强 isChatRoute 以适应多种 URL 格式 ---
// ====================================================================================
/**
 * Checks if the current URL path is a Gemini chat page.
 * @param {string} [pathname=location.pathname] The pathname to check.
 * @returns {boolean} True if the path is a chat route, false otherwise.
 */
function isChatRoute(pathname = location.pathname) { 
    // 这个正则表达式现在可以匹配:
    // 1. /app/...
    // 2. /u/0/app/...
    // 3. /gem/... (新增)
    // 4. /u/0/gem/... (新增)
    return pathname.match(/^\/u\/\d+\/(app|gem)/) || pathname.startsWith('/app') || pathname.startsWith('/gem');
}
// ====================================================================================
// --- MODIFICATION END ---
// ====================================================================================

/**
 * Initializes a new timeline instance. If one already exists, it's destroyed first.
 * This ensures a clean state on re-initialization.
 */
function initializeTimeline() {
    if (timelineManagerInstance) {
        timelineManagerInstance.destroy();
        timelineManagerInstance = null;
    }
    document.querySelector('.gemini-timeline-bar')?.remove();
    document.querySelector('.timeline-tooltip')?.remove();
    
    window.timelineManagerInstance = new TimelineManager();
    window.timelineManagerInstance.init().catch(err => console.error("❌ Timeline initialization failed:", err));
}

/**
 * The main "guardian" process that runs periodically.
 * It checks if the user is on a chat page and manages the lifecycle of the
 * timeline manager instance, creating or destroying it as needed based on the URL.
 */
function guardianProcess() {
    const onChatPage = isChatRoute(location.pathname);
    const instanceExists = window.timelineManagerInstance != null;
    const pathChanged = location.pathname !== currentPathForGuardian;

    if (onChatPage) {
        if (!instanceExists || pathChanged) {
            console.log("🔄 Guardian: Detected a new or missing chat context. Initializing timeline.");
            initializeTimeline();
        }
    } else {
        if (instanceExists) {
            console.log("👋 Guardian: Navigated away from chat routes. Destroying timeline.");
            window.timelineManagerInstance.destroy();
            window.timelineManagerInstance = null;
        }
    }
    
    currentPathForGuardian = location.pathname;
}

console.log("🛡️ Timeline Guardian: Starting state synchronization loop.");
setInterval(guardianProcess, 1500);