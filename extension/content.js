class TimelineManager {
    constructor() {
        this.scrollContainer = null;
        this.conversationContainer = null;
        this.markers = [];
        this.displayMarkers = [];
        this.activeTurnId = null;
        this.ui = { timelineBar: null, tooltip: null };
        this.intersectionObserver = null;
        this.conversationId = null;
        this.starred = new Set();
        this.markerMap = new Map();
        this.longPressTimer = null;
        this.longPressTriggered = false;
        this.lastUserTurnCount = -1;
        this.pollingInterval = null;
        this.userTurnSelector = null;
        this.isProgrammaticScroll = false;
        this.debouncedRecalculate = this.debounce(this.recalculateAndRenderMarkers, 750);
        this.boundCloseMenuOnClickOutside = null;
    }

    async init() {
        console.log("Timeline: Initializing...");
        const elementsFound = await this.findCriticalElements();
        if (!elementsFound) {
            console.log("Timeline: Critical elements not found. Aborting initialization for now.");
            // Self-destruct if initialization fails to allow re-initialization by the guardian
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
        this.debouncedRecalculate(); // This will run once, and render an empty timeline if no messages exist yet
        this.startPolling(); // The polling will pick up the first message when it appears
        console.log(`Timeline: Initialized successfully using selector: '${this.userTurnSelector}'`);
    }

    // ====================================================================================
    // --- MODIFICATION START: Rewriting findCriticalElements for robustness ---
    // The original function required a user message to exist, which failed on new chats.
    // This new version first finds the main chat containers which are always present,
    // ensuring the timeline can initialize even on an empty chat page.
    // ====================================================================================
    async findCriticalElements() {
        // First, we find the main scrolling container. It's more stable and appears earlier.
        // The 'main' tag is a good candidate for Gemini's layout.
        const mainContainer = await this.waitForElement('main', 8000);
        if (!mainContainer) {
            console.error("Timeline: Could not find the main content container of the page.");
            return false;
        }

        // We assume the main container is the scrollable one, or a close parent of it.
        // We will traverse up from a known inner element later if needed, but this is a solid start.
        this.scrollContainer = mainContainer; 
        
        // The conversation container is where message elements will be added.
        // Let's assume it's the same as the scroll container for simplicity,
        // as the polling mechanism will query within this element.
        this.conversationContainer = mainContainer;

        // Now, we determine the correct selector for user messages, but we DON'T require one to exist yet.
        const potentialSelectors = ['div.user-query-container', 'user-query'];
        for (const selector of potentialSelectors) {
            // We just check if this selector might be the right one for the future.
            // A quick query is enough. If nothing is found, that's okay.
            if (document.querySelector(selector)) {
                this.userTurnSelector = selector;
                break;
            }
        }

        // If no messages exist yet, default to the most likely selector. The polling will use it.
        if (!this.userTurnSelector) {
            this.userTurnSelector = potentialSelectors[0];
        }
        
        console.log("Timeline: Found page structure. Ready to initialize.");
        // We return true because we've found the essential page structure.
        // The timeline can now be injected and wait for messages to appear.
        return true; 
    }
    // ====================================================================================
    // --- MODIFICATION END ---
    // ====================================================================================
    
    recalculateAndRenderMarkers() {
        if (!this.conversationContainer || !this.ui.timelineBar || !this.userTurnSelector) return;
        const userTurnElements = Array.from(this.conversationContainer.querySelectorAll(this.userTurnSelector));
        const totalTurns = userTurnElements.length;

        // This check is important. If the number of turns hasn't changed, do nothing.
        // On first load with 0 turns, it will run once, then wait.
        if (totalTurns === this.lastUserTurnCount) return; 
        
        this.lastUserTurnCount = totalTurns;
        
        if (totalTurns === 0) { 
            this.ui.timelineBar.innerHTML = ''; // Clear the timeline if there are no messages
            console.log("Timeline: No user messages found yet. Timeline is ready and waiting.");
            return; 
        }

        console.log(`Timeline: Detected ${totalTurns} turns. Re-rendering markers.`);
        this.ui.timelineBar.innerHTML = '';
        this.markerMap.clear();
        this.markers = userTurnElements.map((el, index) => {
            const container = el.closest('message-content') || el; // Adjusted selector for robustness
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
                   console.warn(`Timeline: Could not find target element for ID ${targetId}. Forcing a recalculation.`);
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
    
    debounce(func, wait) {
        let timeout;
        return (...args) => {
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(this, args), wait);
        };
    }

    setupIntersectionObserver() {
        if (!this.scrollContainer) { console.error("Timeline: Cannot setup IntersectionObserver, scroll container not found."); return; }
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

    updateIntersectionObserverTargets() {
        if (!this.intersectionObserver || !this.conversationContainer || !this.userTurnSelector) return;
        this.intersectionObserver.disconnect();
        this.conversationContainer.querySelectorAll(this.userTurnSelector).forEach(el => this.intersectionObserver.observe(el));
    }

    stopPolling() { if (this.pollingInterval) clearInterval(this.pollingInterval); this.pollingInterval = null; }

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
    }
    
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

    normalizeText(text) { return text.replace(/\s+/g, ' ').trim(); }
    
    extractConversationIdFromPath(pathname) { return (pathname.match(/\/app\/c\/([^/]+)/) || [])[1] || 'new-chat'; }
    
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

    hideTooltip() { this.ui.tooltip.style.opacity = '0'; }
    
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

    loadStars() { try { const saved = localStorage.getItem(`geminiTimelineStars:${this.conversationId}`); if (saved) { this.starred = new Set(JSON.parse(saved)); } } catch (e) { this.starred = new Set(); } }
    
    saveStars() { try { localStorage.setItem(`geminiTimelineStars:${this.conversationId}`, JSON.stringify(Array.from(this.starred))); } catch (e) { console.error("Failed to save stars:", e); } }
    
    destroy() {
        console.log("Timeline: Destroying instance.");
        this.stopPolling();
        this.intersectionObserver?.disconnect();
        this.ui.timelineBar?.remove();
        this.ui.tooltip?.remove();
        window.removeEventListener('resize', this.debouncedRecalculate);
        this.closeClusterMenu();
    }
}

// --- Guardian Process (No changes needed here, it's already robust) ---

let timelineManagerInstance = null;
let currentPathForGuardian = location.pathname;

function isChatRoute(pathname = location.pathname) { 
    return pathname.startsWith('/app');
}

function initializeTimeline() {
    if (timelineManagerInstance) {
        timelineManagerInstance.destroy();
        timelineManagerInstance = null;
    }
    document.querySelector('.gemini-timeline-bar')?.remove();
    document.querySelector('.timeline-tooltip')?.remove();
    
    // Use a global instance to prevent multiple initializations
    window.timelineManagerInstance = new TimelineManager();
    window.timelineManagerInstance.init().catch(err => console.error("Timeline initialization failed:", err));
}

// The Guardian Process: Ensures the timeline's state is always correct.
function guardianProcess() {
    const onChatPage = isChatRoute(location.pathname);
    const instanceExists = window.timelineManagerInstance != null;
    const pathChanged = location.pathname !== currentPathForGuardian;

    if (onChatPage) {
        // If we are on a chat page but the instance doesn't exist, OR
        // if the path has changed (e.g., switched to a different chat), we initialize.
        if (!instanceExists || pathChanged) {
            console.log("Guardian: Detected a new or missing chat context. Initializing timeline.");
            initializeTimeline();
        }
    } else {
        // If we are NOT on a chat page but an instance still exists, destroy it.
        if (instanceExists) {
            console.log("Guardian: Navigated away from chat routes. Destroying timeline.");
            window.timelineManagerInstance.destroy();
            window.timelineManagerInstance = null;
        }
    }
    
    // Always update the path for the next check.
    currentPathForGuardian = location.pathname;
}

console.log("Timeline Guardian: Starting state synchronization loop.");
setInterval(guardianProcess, 1500);