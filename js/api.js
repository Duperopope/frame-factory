/**
 * Warframe API Manager - Gestion complète de l'API avec support multilingue
 */
class WarframeAPI {
    constructor() {
        this.baseURL = 'https://api.warframestat.us';
        this.cdnURL = 'https://cdn.warframestat.us/img';
        this.cache = new Map();
        this.requestVersion = 0;
        this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
    }

    /**
     * Récupère tous les items avec support de langue
     */
    updateStatus(state) {
        this.status = state;
        for (const element of document.querySelectorAll('[data-api-state]')) {
            element.dataset.i18n = 'api_' + state;
            element.textContent = window.translationManager?.t('api_' + state, state) || state;
        }
        const dot = document.querySelector('#apiStatus > div');
        if (dot) { dot.style.backgroundColor = state === 'connected' ? '#15803d' : '#b45309'; dot.classList.remove('animate-pulse'); }
    }

    async fetchAllItems(language = 'en') {
        const version = ++this.requestVersion;
        const update = state => { if (version === this.requestVersion) this.updateStatus(state); };
        const cacheKey = `allItems-${language}`;
        const cached = this.cache.get(cacheKey);
        if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
            update('cached');
            return cached.data;
        }
        update('loading');
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);
        try {
            const response = await fetch(`${this.baseURL}/items?language=${encodeURIComponent(language)}`, {signal: controller.signal});
            if (!response.ok) throw new Error('Catalogue unavailable');
            const data = await response.json();
            if (!Array.isArray(data)) throw new Error('Invalid catalogue');
            const items = data.filter(item => item && typeof item === 'object' && !Array.isArray(item) && typeof item.name === 'string' && typeof item.category === 'string');
            if (data.length && !items.length) throw new Error('Invalid catalogue entries');
            this.cache.set(cacheKey, {data: items, timestamp: Date.now()});
            update('connected');
            return items;
        } catch (error) {
            if (cached) { update('cached'); return cached.data; }
            update('unavailable');
            throw error;
        } finally { clearTimeout(timeout); }
    }

    /**
     * Récupère les données de marché (si disponible)
     */
    async fetchMarketData(language = 'en') {
        const cacheKey = `market-${language}`;
        const cached = this.cache.get(cacheKey);
        
        if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
            return cached.data;
        }

        try {
            const response = await fetch(`${this.baseURL}/rivens?language=${language}`);
            if (!response.ok) throw new Error('Market data not available');
            
            const data = await response.json();
            this.cache.set(cacheKey, {
                data: data,
                timestamp: Date.now()
            });
            
            return data;
        } catch (error) {
            console.warn('Market data not available:', error);
            return null;
        }
    }

    /**
     * Obtient l'URL d'une image
     */
    getImageURL(imageName) {
        if (typeof imageName !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._-]*\.(png|jpe?g|webp)$/i.test(imageName)) return null;
        return `${this.cdnURL}/${encodeURIComponent(imageName)}`;
    }

    /**
     * Obtient le nom localisé d'un item
     */
    getLocalizedName(item, language = 'en') {
        // Priorité : nom localisé > nom par défaut > 'Unknown'
        if (item.localizedName && item.localizedName[language]) {
            return String(item.localizedName[language]);
        }
        return typeof item.name === 'string' ? item.name : 'Unknown';
    }

    /**
     * Obtient la description localisée d'un item
     */
    getLocalizedDescription(item, language = 'en') {
        if (item.localizedDescription && item.localizedDescription[language]) {
            return String(item.localizedDescription[language]);
        }
        return typeof item.description === 'string' ? item.description : '';
    }

    /**
     * Filtre les items par catégorie
     */
    filterByCategory(items, category) {
        return items.filter(item => {
            if (category === 'warframes') {
                return item.category === 'Warframes' && !this.isCosmetic(item);
            }
            if (category === 'primary') {
                return item.category === 'Primary' && !this.isCosmetic(item);
            }
            if (category === 'secondary') {
                return item.category === 'Secondary' && !this.isCosmetic(item);
            }
            if (category === 'melee') {
                return item.category === 'Melee' && !this.isCosmetic(item);
            }
            if (category === 'mods') {
                return item.category === 'Mods' && !this.isCosmetic(item);
            }
            if (category === 'arcanes') {
                return item.category === 'Arcanes' && !this.isCosmetic(item);
            }
            if (category === 'misc') {
                return !['Warframes', 'Primary', 'Secondary', 'Melee', 'Mods', 'Arcanes'].includes(item.category);
            }
            return false;
        });
    }

    /**
     * Détermine si un item est cosmétique
     */
    isCosmetic(item) {
        const cosmeticKeywords = [
            'Skin', 'Syandana', 'Sigil', 'Ephemera', 'Armor', 'Helmet',
            'Decoration', 'Glyph', 'Emblem', 'Color', 'Palette'
        ];
        
        return cosmeticKeywords.some(keyword => 
            String(item.name || '').includes(keyword) || 
            String(item.type || '').includes(keyword) ||
            String(item.productCategory || '').includes(keyword) ||
            String(item.category || '').includes(keyword)
        );
    }

    /**
     * Recherche d'items par nom
     */
    searchItems(items, query, language = 'en') {
        if (!query || !query.trim()) return items;
        
        const searchTerm = query.trim().toLowerCase();
        return items.filter(item => {
            const name = this.getLocalizedName(item, language).toLowerCase();
            const description = this.getLocalizedDescription(item, language).toLowerCase();
            const type = String(item.type || '').toLowerCase();
            
            return name.includes(searchTerm) || 
                   description.includes(searchTerm) || 
                   type.includes(searchTerm);
        });
    }

    /**
     * Obtient les statistiques d'un item
     */
    getItemStats(item) {
        const stats = {};
        
        if (item.damage) {
            stats.damage = item.damage;
        }
        
        if (item.criticalChance) {
            stats.criticalChance = item.criticalChance;
        }
        
        if (item.criticalMultiplier) {
            stats.criticalMultiplier = item.criticalMultiplier;
        }
        
        if (item.statusChance) {
            stats.statusChance = item.statusChance;
        }
        
        if (item.fireRate) {
            stats.fireRate = item.fireRate;
        }
        
        if (item.masteryReq) {
            stats.masteryReq = item.masteryReq;
        }
        
        return stats;
    }

    /**
     * Vide le cache
     */
    clearCache() {
        this.cache.clear();
    }

    /**
     * Obtient les informations de cache
     */
    getCacheInfo() {
        const info = {};
        for (const [key, value] of this.cache.entries()) {
            info[key] = {
                size: JSON.stringify(value.data).length,
                age: Date.now() - value.timestamp,
                expired: Date.now() - value.timestamp > this.cacheTimeout
            };
        }
        return info;
    }

    /**
     * Capitalise la première lettre
     */
    capitalizeFirst(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }
}

// Instance globale
window.warframeAPI = new WarframeAPI();
