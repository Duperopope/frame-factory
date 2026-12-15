/**
 * Main Application - Orchestration principale
 */

// Helper pour échapper le HTML
function escapeHTML(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

class WarframeApp {
    constructor() {
        this.requestVersion = 0;
        this.catalogError = false;
        this.category = "warframes";
        this.allItems = [];
        this.currentItems = [];
        this.displayedItems = 0;
        this.itemsPerPage = 30;
        this.isLoading = false;
        this.intersectionObserver = null;
    }

    /**
     * Initialise l'application
     */
    async initialize() {
        try {
            // Initialiser les gestionnaires
            await this.initializeManagers();
            
            // Configurer les event listeners
            this.setupEventListeners();
            
            // Charger les données initiales
            await this.loadInitialData();
            
            // Configurer le scroll infini
            this.setupInfiniteScroll();
            
            console.log('Warframe Build Optimizer initialized successfully');
        } catch (error) {
            console.error('Failed to initialize application:', error);
            this.showError('Failed to initialize application. Please refresh the page.');
        }
    }

    /**
     * Initialise tous les gestionnaires
     */
    async initializeManagers() {
        // Initialiser le système de traduction
        if (window.translationManager) {
            await window.translationManager.initialize();
            this.updateSelectOptions();
        }

        // Initialiser l'UI Manager
        if (window.uiManager) {
            window.uiManager.updateLanguageSelector();
        }

        // Initialiser l'Optimization Manager
        if (window.optimizationManager) {
            window.optimizationManager.initialize();
        }
    }

    /**
     * Configure les event listeners principaux
     */
    setupEventListeners() {
        // Changement de langue
        document.addEventListener('languageChanged', async (e) => {
            await this.handleLanguageChange(e.detail.language);
        });

        // Changement de catégorie
        document.addEventListener('categoryChanged', (e) => {
            this.loadCategory(e.detail.category);
        });

        // Recherche
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.handleSearch(e.target.value);
            });
        }

        // Bouton de rafraîchissement des données
        const refreshButton = document.getElementById('refreshData');
        if (refreshButton) {
            refreshButton.addEventListener('click', () => {
                this.refreshData();
            });
        }

        document.getElementById('moreItems')?.addEventListener('click', () => this.loadMoreItems(true));

        // Gestion des erreurs globales
        window.addEventListener('error', (e) => {
            console.error('Global error:', e.error);
        });

        window.addEventListener('unhandledrejection', (e) => {
            console.error('Unhandled promise rejection:', e.reason);
        });
    }

    /**
     * Charge les données initiales
     */
    async loadInitialData(language = window.translationManager?.currentLanguage || 'en') {
        const version = ++this.requestVersion;
        this.catalogError = false;
        this.allItems = [];
        window.optimizationManager?.updateItems([]);
        this.updateCategoryCounts();
        this.loadCategory(this.category);
        this.setLoading(true);
        try {
            const items = await window.warframeAPI.fetchAllItems(language);
            if (version !== this.requestVersion) return false;
            this.allItems = items;
            this.updateCategoryCounts();
            this.loadCategory(this.category);
            window.optimizationManager?.updateItems(this.allItems);
            const lastUpdate = document.getElementById('lastUpdate');
            if (lastUpdate) lastUpdate.textContent = new Date().toLocaleString();
            return true;
        } catch (error) {
            if (version !== this.requestVersion) return false;
            this.catalogError = true;
            this.allItems = [];
            this.updateCategoryCounts();
            this.loadCategory(this.category);
            return false;
        } finally {
            if (version === this.requestVersion) this.setLoading(false);
        }
    }

    async handleLanguageChange(language) {
        this.updateSelectOptions();
        await this.loadInitialData(language);
    }

    updateCatalogStatus() {
        const translate = (key, fallback) => window.translationManager?.t(key, fallback) || fallback;
        const status = document.getElementById('catalogStatus');
        if (status) status.textContent = this.isLoading
            ? translate('api_loading', 'Loading…')
            : this.catalogError
                ? translate('data_unavailable', 'Data unavailable. Please try again.')
                : this.currentItems.length
                    ? `${this.displayedItems} / ${this.currentItems.length} ${translate('catalog_count', 'items displayed')}`
                    : translate('catalog_empty', 'No matching items.');
        const more = document.getElementById('moreItems');
        if (more) {
            more.textContent = translate('more_items', 'Show more items');
            more.hidden = this.isLoading || this.displayedItems >= this.currentItems.length;
        }
        document.getElementById('itemsContainer')?.setAttribute('aria-busy', String(this.isLoading));
        const refresh = document.getElementById('refreshData');
        if (refresh) refresh.disabled = this.isLoading;
    }

    /**
     * Met à jour les compteurs de catégories
     */
    updateCategoryCounts() {
        const categories = ['warframes', 'primary', 'secondary', 'melee', 'mods', 'arcanes', 'misc'];
        
        categories.forEach(category => {
            const count = window.warframeAPI.filterByCategory(this.allItems, category).length;
            const element = document.getElementById(`${category}-count`);
            if (element) {
                element.textContent = count;
            }
        });
    }

    /**
     * Charge une catégorie d'items
     */
    loadCategory(category) {
        this.category = category;
        const candidates = window.warframeAPI.filterByCategory(this.allItems, category);
        this.currentItems = window.warframeAPI.searchItems(candidates, document.getElementById('searchInput')?.value || '', window.translationManager?.currentLanguage || 'en');
        this.displayedItems = 0;
        
        // Mettre à jour le titre de la catégorie
        this.updateCategoryTitle(category);
        
        // Vider le conteneur
        const container = document.getElementById('itemsContainer');
        if (container) {
            container.innerHTML = '';
        }
        
        // Charger le premier lot d'items
        this.loadMoreItems();
    }

    /**
     * Met à jour le titre de la catégorie
     */
    updateCategoryTitle(category) {
        const titleElement = document.getElementById('currentCategoryTitle');
        if (titleElement && window.translationManager) {
            const titleKey = `category_${category}`;
            const title = window.translationManager.t(titleKey, 
                window.warframeAPI.capitalizeFirst(category));
            titleElement.textContent = title;
            titleElement.setAttribute('data-i18n-title', titleKey);
        }
    }

    /**
     * Charge plus d'items (scroll infini)
     */
    loadMoreItems(fromButton = false) {
        const container = document.getElementById('itemsContainer');
        if (!container) return;
        
        const itemsToLoad = this.currentItems.slice(
            this.displayedItems, 
            this.displayedItems + this.itemsPerPage
        );
        
        let first = null;
        itemsToLoad.forEach(item => {
            const itemElement = this.createItemElement(item);
            first ||= itemElement;
            container.appendChild(itemElement);
        });
        
        this.displayedItems += itemsToLoad.length;
        this.updateCatalogStatus();
        if (fromButton && first) { first.tabIndex = -1; first.focus(); }
    }

    /**
     * Crée un élément d'item
     */
    createItemElement(item) {
        const div = document.createElement('div');
        div.className = 'item-card rounded-lg p-4';
        
        const language = window.translationManager ? 
            window.translationManager.currentLanguage : 'en';
        
        const imageUrl = window.warframeAPI.getImageURL(item.imageName);
        const itemName = window.warframeAPI.getLocalizedName(item, language);
        const itemDescription = window.warframeAPI.getLocalizedDescription(item, language);
        
        div.innerHTML = `
            <div class="flex items-center space-x-3">
                <div class="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0">
                    ${imageUrl ? 
                        `<img class="w-full h-full object-cover" loading="lazy">` :
                        `<div class="placeholder-image w-full h-full"><i class="fas fa-question"></i></div>`
                    }
                </div>
                <div class="flex-1 min-w-0">
                    <h3 class="font-semibold truncate"></h3>
                    <p class="text-sm text-secondary"></p>
                    ${item.masteryReq ? `<p class="text-xs text-secondary">MR: ${escapeHTML(item.masteryReq)}</p>` : ''}
                    ${itemDescription ? `<p class="text-xs text-secondary truncate"></p>` : ""}
                </div>
            </div>
        `;
        
        const titleEl = div.querySelector('h3');
        titleEl.textContent = itemName;
        titleEl.setAttribute('title', itemName);

        const typeEl = div.querySelector('p.text-sm.text-secondary');
        if (typeEl) {
            typeEl.textContent = item.type || item.category || 'Unknown';
        }

        if (imageUrl) {
            const imgEl = div.querySelector('img');
            if (imgEl) {
                imgEl.alt = "";
                imgEl.src = imageUrl;
                imgEl.onerror = function() {
                    this.parentElement.innerHTML = '<div class="placeholder-image w-full h-full">?</div>';
                };
            }
        }

        if (itemDescription) {
            const descEl = div.querySelector('p.text-xs.text-secondary.truncate');
            if (descEl) {
                descEl.textContent = itemDescription;
                descEl.setAttribute('title', itemDescription);
            }
        }
        // Ajouter un tooltip avec les statistiques
        const stats = window.warframeAPI.getItemStats(item);
        if (Object.keys(stats).length > 0) {
            const statsText = Object.entries(stats)
                .map(([key, value]) => `${key}: ${value}`)
                .join('\n');
            div.setAttribute('data-tooltip', statsText);
        }
        
        return div;
    }

    /**
     * Gère la recherche
     */
    handleSearch() {
        this.loadCategory(this.category);
    }

    /**
     * Configure le scroll infini
     */
    setupInfiniteScroll() {
        const trigger = document.getElementById('loadMoreTrigger');
        if (!trigger || !('IntersectionObserver' in window)) return;

        this.intersectionObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting && 
                    this.displayedItems < this.currentItems.length && 
                    !this.isLoading) {
                    this.loadMoreItems();
                }
            });
        }, {
            rootMargin: '100px'
        });

        this.intersectionObserver.observe(trigger);
    }

    /**
     * Met à jour les options des selects
     */
    updateSelectOptions() {
        if (!window.translationManager) return;

        const levelDisplay = document.getElementById('enemyLevelDisplay');
        if (levelDisplay) levelDisplay.textContent = window.translationManager.t('level', 'Level') + ': ' + document.getElementById('enemyLevel').value;

        // Content Type
        const contentTypeSelect = document.getElementById('contentType');
        if (contentTypeSelect) {
            const currentValue = contentTypeSelect.value;
            contentTypeSelect.innerHTML = '';
            
            const contentTypes = [
                { value: 'steel-path', key: 'steel-path' },
                { value: 'eso', key: 'eso' },
                { value: 'arbitration', key: 'arbitration' },
                { value: 'archon-hunt', key: 'archon-hunt' },
                { value: 'general', key: 'general' }
            ];
            
            contentTypes.forEach(opt => {
                const option = document.createElement('option');
                option.value = opt.value;
                option.textContent = window.translationManager.t(opt.key, opt.value);
                if (opt.value === currentValue) option.selected = true;
                contentTypeSelect.appendChild(option);
            });
        }

        // Target Faction
        const targetFactionSelect = document.getElementById('targetFaction');
        if (targetFactionSelect) {
            const currentValue = targetFactionSelect.value;
            targetFactionSelect.innerHTML = '';
            
            const factions = [
                { value: 'grineer', key: 'grineer' },
                { value: 'corpus', key: 'corpus' },
                { value: 'infested', key: 'infested' },
                { value: 'sentient', key: 'sentient' },
                { value: 'corrupted', key: 'corrupted' }
            ];
            
            factions.forEach(opt => {
                const option = document.createElement('option');
                option.value = opt.value;
                option.textContent = window.translationManager.t(opt.key, opt.value);
                if (opt.value === currentValue) option.selected = true;
                targetFactionSelect.appendChild(option);
            });
        }
    }

    /**
     * Rafraîchit les données
     */
    async refreshData() {
        // Vider le cache de l'API
        if (window.warframeAPI) {
            window.warframeAPI.clearCache();
        }
        
        // Recharger les données
        const loaded = await this.loadInitialData();
        if (loaded === false) return;
        
        // Notification
        if (window.uiManager) {
            const message = window.translationManager ? 
                window.translationManager.t('data_refreshed', 'Data refreshed successfully') : 
                'Data refreshed successfully';
            window.uiManager.showNotification(message, 'success');
        }
    }

    /**
     * Définit l'état de chargement
     */
    setLoading(loading) {
        this.isLoading = loading;
        this.updateCatalogStatus();
        
        const spinner = document.getElementById('loadingSpinner');
        if (spinner) {
            if (loading) {
                spinner.classList.remove('hidden');
            } else {
                spinner.classList.add('hidden');
            }
        }
    }

    /**
     * Affiche une erreur
     */
    showError(message) {
        if (window.uiManager) {
            window.uiManager.showNotification(message, 'error', 5000);
        } else {
            console.error(message);
            alert(message);
        }
    }

    /**
     * Obtient les informations de debug
     */
    getDebugInfo() {
        return {
            itemsLoaded: this.allItems.length,
            currentItems: this.currentItems.length,
            displayedItems: this.displayedItems,
            currentLanguage: window.translationManager ? 
                window.translationManager.currentLanguage : 'unknown',
            currentTheme: window.uiManager ? 
                window.uiManager.currentTheme : 'unknown',
            cacheInfo: window.warframeAPI ? 
                window.warframeAPI.getCacheInfo() : 'unavailable'
        };
    }
}

// Initialisation de l'application au chargement du DOM
document.addEventListener('DOMContentLoaded', async () => {
    try {
        window.warframeApp = new WarframeApp();
        await window.warframeApp.initialize();
    } catch (error) {
        console.error('Failed to start Warframe Build Optimizer:', error);
    }
});

// Exposer des fonctions utiles pour le debug
window.debugWarframe = () => {
    if (window.warframeApp) {
        console.log('Warframe App Debug Info:', window.warframeApp.getDebugInfo());
    }
};

document.addEventListener('DOMContentLoaded', () => {
    const progress = document.getElementById('progressPercent');
    const sync = () => {
        const amount = Math.max(0, Math.min(100, parseFloat(progress.textContent) || 0));
        document.getElementById('orbital-progress').setAttribute('stroke-dasharray', (amount * 8.61) + ' 861');
    };
    new MutationObserver(sync).observe(progress, { childList: true, characterData: true, subtree: true });
    document.getElementById('enemyLevel').addEventListener('input', event => {
        const angle = (Number(event.target.value) / 10) % 35 - 17;
        document.getElementById('orbital-core').setAttribute('transform', 'translate(320 165) rotate(' + angle + ')');
    });
    sync();
});
