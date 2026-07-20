/**
 * BigQuery Release Notes Hub - Frontend Controller
 * Plain Vanilla JavaScript for instant loading and high-fidelity interactions
 */

document.addEventListener('DOMContentLoaded', () => {
    // State Store
    const state = {
        allNotes: [],
        filteredNotes: [],
        activeTypeFilter: 'all',
        searchQuery: '',
        sortBy: 'newest',
        lastSyncTime: null,
        selectedNoteForTweet: null
    };

    // DOM Elements
    const elements = {
        notesGrid: document.getElementById('notes-grid'),
        emptyState: document.getElementById('empty-state'),
        refreshBtn: document.getElementById('refresh-btn'),
        syncTimeText: document.getElementById('sync-time-text'),
        syncStatus: document.querySelector('.status-indicator'),
        searchInput: document.getElementById('search-input'),
        typeFilters: document.getElementById('type-filters'),
        sortSelect: document.getElementById('sort-select'),
        totalCount: document.getElementById('total-count'),
        showingCount: document.getElementById('showing-count'),
        clearFiltersBtn: document.getElementById('clear-filters-btn'),
        
        // Modal elements
        tweetModal: document.getElementById('tweet-modal'),
        modalClose: document.getElementById('modal-close'),
        tweetTextarea: document.getElementById('tweet-textarea'),
        charCounter: document.getElementById('char-counter'),
        progressCircle: document.getElementById('progress-circle'),
        btnCopyTweet: document.getElementById('btn-copy-tweet'),
        btnShareTweet: document.getElementById('btn-share-tweet'),
        
        // Toast
        toast: document.getElementById('toast'),
        toastMessage: document.getElementById('toast-message')
    };

    // Constant parameters
    const MAX_TWEET_LENGTH = 280;
    const CIRCLE_CIRCUMFERENCE = 94; // 2 * pi * r (r=15)

    // Initial Fetch
    fetchNotes(false);

    // Event Listeners
    elements.refreshBtn.addEventListener('click', () => fetchNotes(true));
    elements.clearFiltersBtn.addEventListener('click', clearAllFilters);
    
    // Filtering & Searching
    elements.searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value.toLowerCase().trim();
        applyFiltersAndRender();
    });

    elements.typeFilters.addEventListener('click', (e) => {
        const targetChip = e.target.closest('.filter-chip');
        if (!targetChip) return;

        // Update active class
        document.querySelectorAll('.filter-chip').forEach(chip => chip.classList.remove('active'));
        targetChip.classList.add('active');

        state.activeTypeFilter = targetChip.getAttribute('data-type');
        applyFiltersAndRender();
    });

    elements.sortSelect.addEventListener('change', (e) => {
        state.sortBy = e.target.value;
        applyFiltersAndRender();
    });

    // Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
        // Focus search on '/'
        if (e.key === '/' && document.activeElement !== elements.searchInput) {
            e.preventDefault();
            elements.searchInput.focus();
            elements.searchInput.select();
        }
        
        // Close modal on 'Escape'
        if (e.key === 'Escape' && !elements.tweetModal.classList.contains('hidden')) {
            closeModal();
        }
    });

    // Modal Close
    elements.modalClose.addEventListener('click', closeModal);
    elements.tweetModal.addEventListener('click', (e) => {
        if (e.target === elements.tweetModal) closeModal();
    });

    // Tweet Input Handler (Character Counter + Progress Ring)
    elements.tweetTextarea.addEventListener('input', updateTweetDetails);

    // Modal Action Buttons
    elements.btnCopyTweet.addEventListener('click', () => {
        const text = elements.tweetTextarea.value;
        copyToClipboard(text);
        showToast('Tweet content copied!');
    });

    elements.btnShareTweet.addEventListener('click', (e) => {
        const text = encodeURIComponent(elements.tweetTextarea.value);
        elements.btnShareTweet.href = `https://twitter.com/intent/tweet?text=${text}`;
    });

    /* ==========================================================================
       API Operations
       ========================================================================== */

    function fetchNotes(forceRefresh = false) {
        setLoadingState(true);
        
        let url = '/api/notes';
        if (forceRefresh) {
            url += '?refresh=true';
        }

        fetch(url)
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    state.allNotes = data.notes;
                    state.lastSyncTime = new Date(data.last_fetched * 1000);
                    
                    updateSyncTimeText();
                    applyFiltersAndRender();
                    
                    if (forceRefresh) {
                        showToast('Release notes updated successfully!');
                    }
                } else {
                    console.error('Error fetching notes:', data.error);
                    showToast('Failed to fetch latest notes', true);
                    renderErrorState(data.error);
                }
            })
            .catch(err => {
                console.error('Network error fetching notes:', err);
                showToast('Network error, please check connection', true);
                renderErrorState('A connection error occurred while communicating with the server.');
            })
            .finally(() => {
                setLoadingState(false);
            });
    }

    /* ==========================================================================
       UI States & Skeletons
       ========================================================================== */

    function setLoadingState(isLoading) {
        if (isLoading) {
            elements.refreshBtn.classList.add('loading');
            elements.refreshBtn.disabled = true;
            elements.syncStatus.className = 'status-indicator loading';
            elements.syncTimeText.textContent = 'Syncing...';
            
            // Show Loading skeletons
            elements.notesGrid.innerHTML = `
                <div class="skeleton-card">
                    <div class="skeleton-header"><div class="skeleton-badge"></div><div class="skeleton-date"></div></div>
                    <div class="skeleton-body"><div class="skeleton-line short"></div><div class="skeleton-line"></div><div class="skeleton-line mid"></div></div>
                    <div class="skeleton-footer"><div class="skeleton-btn"></div><div class="skeleton-btn"></div></div>
                </div>
                <div class="skeleton-card">
                    <div class="skeleton-header"><div class="skeleton-badge"></div><div class="skeleton-date"></div></div>
                    <div class="skeleton-body"><div class="skeleton-line"></div><div class="skeleton-line short"></div><div class="skeleton-line"></div></div>
                    <div class="skeleton-footer"><div class="skeleton-btn"></div><div class="skeleton-btn"></div></div>
                </div>
                <div class="skeleton-card">
                    <div class="skeleton-header"><div class="skeleton-badge"></div><div class="skeleton-date"></div></div>
                    <div class="skeleton-body"><div class="skeleton-line mid"></div><div class="skeleton-line"></div><div class="skeleton-line short"></div></div>
                    <div class="skeleton-footer"><div class="skeleton-btn"></div><div class="skeleton-btn"></div></div>
                </div>
            `;
            elements.emptyState.classList.add('hidden');
        } else {
            elements.refreshBtn.classList.remove('loading');
            elements.refreshBtn.disabled = false;
            elements.syncStatus.className = 'status-indicator online';
        }
    }

    function updateSyncTimeText() {
        if (!state.lastSyncTime) return;
        
        const now = new Date();
        const diffMs = now - state.lastSyncTime;
        const diffMins = Math.floor(diffMs / 60000);
        
        if (diffMins < 1) {
            elements.syncTimeText.textContent = 'Synced just now';
        } else if (diffMins === 1) {
            elements.syncTimeText.textContent = 'Synced 1 min ago';
        } else {
            elements.syncTimeText.textContent = `Synced ${diffMins} mins ago`;
        }
    }

    // Auto-update the "Synced X mins ago" text every minute
    setInterval(updateSyncTimeText, 60000);

    /* ==========================================================================
       Filtering & Sorting Engine
       ========================================================================== */

    function applyFiltersAndRender() {
        // 1. Filter by Note Type
        let result = state.allNotes;
        if (state.activeTypeFilter !== 'all') {
            result = result.filter(note => note.type.toLowerCase() === state.activeTypeFilter);
        }

        // 2. Filter by Search Query
        if (state.searchQuery) {
            result = result.filter(note => {
                const titleMatch = note.date.toLowerCase().includes(state.searchQuery);
                const typeMatch = note.type.toLowerCase().includes(state.searchQuery);
                const bodyMatch = note.plain_text.toLowerCase().includes(state.searchQuery);
                return titleMatch || typeMatch || bodyMatch;
            });
        }

        // 3. Sort by Date
        result.sort((a, b) => {
            const dateA = new Date(a.timestamp || a.date);
            const dateB = new Date(b.timestamp || b.date);
            return state.sortBy === 'newest' ? dateB - dateA : dateA - dateB;
        });

        state.filteredNotes = result;
        
        // Update stats
        elements.totalCount.textContent = state.allNotes.length;
        elements.showingCount.textContent = state.filteredNotes.length;
        
        renderNotes();
    }

    function clearAllFilters() {
        elements.searchInput.value = '';
        state.searchQuery = '';
        
        // Reset type chips
        document.querySelectorAll('.filter-chip').forEach(chip => chip.classList.remove('active'));
        const allChip = document.querySelector('.filter-chip[data-type="all"]');
        if (allChip) allChip.classList.add('active');
        state.activeTypeFilter = 'all';

        applyFiltersAndRender();
    }

    /* ==========================================================================
       Rendering Engine
       ========================================================================== */

    function renderNotes() {
        elements.notesGrid.innerHTML = '';
        
        if (state.filteredNotes.length === 0) {
            elements.emptyState.classList.remove('hidden');
            return;
        }
        
        elements.emptyState.classList.add('hidden');
        
        state.filteredNotes.forEach(note => {
            const card = document.createElement('article');
            const typeClass = `card-${note.type.toLowerCase()}`;
            card.className = `note-card ${typeClass}`;
            
            // Format content description to target blank links
            let processedBody = note.body;
            // Force links inside description to open in new tab
            processedBody = processedBody.replace(/<a /g, '<a target="_blank" rel="noopener noreferrer" ');
            
            card.innerHTML = `
                <div class="card-header">
                    <span class="note-badge badge-${note.type.toLowerCase()}">${note.type}</span>
                    <time class="note-date" datetime="${note.timestamp || ''}">${note.date}</time>
                </div>
                <div class="card-body">
                    ${processedBody}
                </div>
                <div class="card-footer">
                    <div class="card-actions-left">
                        <button class="btn btn-secondary btn-icon btn-copy-card" data-note-id="${note.id}" title="Copy description text">
                            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                            </svg>
                        </button>
                        
                        <button class="btn btn-secondary btn-icon btn-tweet-trigger" data-note-id="${note.id}" title="Share on X (Twitter)">
                            <svg class="icon" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                            </svg>
                        </button>
                    </div>
                    
                    ${note.link ? `
                        <a href="${note.link}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-icon" title="View official release notes source page">
                            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                                <polyline points="15 3 21 3 21 9"></polyline>
                                <line x1="10" y1="14" x2="21" y2="3"></line>
                            </svg>
                        </a>
                    ` : ''}
                </div>
            `;
            
            // Wire up card actions
            card.querySelector('.btn-copy-card').addEventListener('click', () => {
                copyToClipboard(note.plain_text);
                showToast('Description text copied!');
            });
            
            card.querySelector('.btn-tweet-trigger').addEventListener('click', () => {
                openTweetModal(note);
            });
            
            elements.notesGrid.appendChild(card);
        });
    }

    function renderErrorState(message) {
        elements.notesGrid.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon" style="color: var(--color-security);">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"></polygon>
                        <line x1="12" y1="8" x2="12" y2="12"></line>
                        <line x1="12" y1="16" x2="12.01" y2="16"></line>
                    </svg>
                </div>
                <h3>Failed to load release notes</h3>
                <p>${message}</p>
                <button onclick="window.location.reload()" class="btn btn-primary">Reload App</button>
            </div>
        `;
    }

    /* ==========================================================================
       Tweet Modal Functionality
       ========================================================================== */

    function openTweetModal(note) {
        state.selectedNoteForTweet = note;
        
        // Draft clean pre-filled tweet:
        // Format: [Emoji] BigQuery Update ([Date]): [Snippet]... #GoogleCloud #BigQuery [Link]
        const typeEmoji = {
            'feature': '🚀 Feature:',
            'security': '🛡️ Security:',
            'announcement': '📢 Announcement:',
            'change': '🔄 Change:',
            'deprecation': '⚠️ Deprecation:',
            'update': '🔔 Update:'
        }[note.type.toLowerCase()] || '🔔 Update:';

        const tag = note.type;
        const date = note.date;
        const bodyText = note.plain_text;
        
        let linkUrl = note.link || '';
        // If link url contains #anchor, let's keep it
        
        // Construct tweet base
        const prefix = `${typeEmoji} BigQuery Update (${date}): `;
        const hashtags = "\n\n#GoogleCloud #BigQuery";
        const suffix = `\nSource: ${linkUrl}`;
        
        // Calculate max body length
        const baseLength = prefix.length + hashtags.length + suffix.length;
        const allowedBodyLength = MAX_TWEET_LENGTH - baseLength;
        
        let truncatedBody = bodyText;
        if (bodyText.length > allowedBodyLength) {
            truncatedBody = bodyText.substring(0, allowedBodyLength - 3) + '...';
        }
        
        const fullTweetText = `${prefix}${truncatedBody}${hashtags}${suffix}`;
        
        elements.tweetTextarea.value = fullTweetText;
        elements.tweetModal.classList.remove('hidden');
        // Simple micro-animation delay
        setTimeout(() => elements.tweetModal.classList.add('active'), 10);
        
        elements.tweetTextarea.focus();
        elements.tweetTextarea.setSelectionRange(prefix.length, prefix.length + truncatedBody.length);
        
        updateTweetDetails();
    }

    function closeModal() {
        elements.tweetModal.classList.remove('active');
        setTimeout(() => elements.tweetModal.classList.add('hidden'), 250);
        state.selectedNoteForTweet = null;
    }

    function updateTweetDetails() {
        const text = elements.tweetTextarea.value;
        const textLength = text.length;
        const charsLeft = MAX_TWEET_LENGTH - textLength;
        
        elements.charCounter.textContent = charsLeft;
        
        // Update character counter warnings
        elements.charCounter.className = 'char-counter';
        if (charsLeft <= 20 && charsLeft > 0) {
            elements.charCounter.classList.add('warning');
        } else if (charsLeft <= 0) {
            elements.charCounter.classList.add('danger');
        }
        
        // Update progress circle ring
        const progressPercentage = Math.min(textLength / MAX_TWEET_LENGTH, 1);
        const strokeOffset = CIRCLE_CIRCUMFERENCE - (progressPercentage * CIRCLE_CIRCUMFERENCE);
        elements.progressCircle.style.strokeDashoffset = strokeOffset;
        
        // Set circular bar color
        if (charsLeft <= 0) {
            elements.progressCircle.style.stroke = 'var(--color-security)';
        } else if (charsLeft <= 20) {
            elements.progressCircle.style.stroke = 'var(--color-announcement)';
        } else {
            elements.progressCircle.style.stroke = 'var(--accent-cyan)';
        }
        
        // Disable post button if length is exceeded or empty
        if (textLength === 0 || charsLeft < 0) {
            elements.btnShareTweet.style.pointerEvents = 'none';
            elements.btnShareTweet.style.opacity = '0.5';
        } else {
            elements.btnShareTweet.style.pointerEvents = 'auto';
            elements.btnShareTweet.style.opacity = '1';
        }
    }

    /* ==========================================================================
       Helper Functions
       ========================================================================== */

    function copyToClipboard(text) {
        // Fallback for older browsers
        if (!navigator.clipboard) {
            const textarea = document.createElement('textarea');
            textarea.value = text;
            textarea.style.position = 'fixed'; // Avoid scrolling to bottom
            document.body.appendChild(textarea);
            textarea.focus();
            textarea.select();
            try {
                document.execCommand('copy');
            } catch (err) {
                console.error('Fallback copy failed', err);
            }
            document.body.removeChild(textarea);
            return;
        }
        
        navigator.clipboard.writeText(text).catch(err => {
            console.error('Clipboard API copy failed', err);
        });
    }

    function showToast(message, isError = false) {
        elements.toastMessage.textContent = message;
        
        if (isError) {
            elements.toast.style.backgroundColor = 'var(--color-security)';
            elements.toast.style.boxShadow = '0 8px 30px rgba(244, 63, 94, 0.4)';
        } else {
            elements.toast.style.backgroundColor = 'var(--color-feature)';
            elements.toast.style.boxShadow = '0 8px 30px rgba(16, 185, 129, 0.4)';
        }
        
        elements.toast.classList.remove('hidden');
        
        // Reset timer if already visible
        if (elements.toastTimeout) {
            clearTimeout(elements.toastTimeout);
        }
        
        elements.toastTimeout = setTimeout(() => {
            elements.toast.classList.add('hidden');
        }, 3000);
    }
});
