/**
 * Optimization Manager - Interface avec le vrai moteur d'optimisation et Supabase
 */
class OptimizationManager {
    constructor() {
        this.isOptimizing = false;
        this.optimizationStartTime = 0;
        this.totalCombinations = 0;
        this.testedCombinations = 0;
        this.optimizationInterval = null;
        this.allItems = [];
        this.currentResults = [];
        this.realEngine = null;
    }

    /**
     * Formate les grands nombres avec notation scientifique
     */
    formatLargeNumber(num) {
        if (num < 1000) return num.toString();
        if (num < 1000000) return (num / 1000).toFixed(1) + 'K';
        if (num < 1000000000) return (num / 1000000).toFixed(1) + 'M';
        if (num < 1000000000000) return (num / 1000000000).toFixed(1) + 'B';
        if (num < 1000000000000000) return (num / 1000000000000).toFixed(1) + 'T';
        
        // Notation scientifique pour les très grands nombres
        const exponent = Math.floor(Math.log10(num));
        const mantissa = (num / Math.pow(10, exponent)).toFixed(2);
        return `${mantissa}e${exponent}`;
    }

    /**
     * Génère une graine aléatoire
     */
    generateRandomSeed() {
        return Math.random().toString(36).substring(2, 15) + 
               Math.random().toString(36).substring(2, 15);
    }

    /**
     * Calcule le nombre total de combinaisons
     */
    calculateTotalCombinations(items) {
        if (!items || items.length === 0) return 0;

        const warframes = items.filter(item => 
            window.warframeAPI.filterByCategory([item], 'warframes').length > 0
        ).length;
        
        const weapons = items.filter(item => 
            ['Primary', 'Secondary', 'Melee'].includes(item.category) && 
            !window.warframeAPI.isCosmetic(item)
        ).length;
        
        const mods = items.filter(item => 
            item.category === 'Mods' && !window.warframeAPI.isCosmetic(item)
        ).length;
        
        // Calcul simplifié : Warframes × Armes³ × Mods⁸ (8 slots de mods)
        const combinations = warframes * Math.pow(weapons, 3) * Math.pow(mods, 8);
        return combinations;
    }

    /**
     * Met à jour l'affichage ETA
     */
    updateETA() {
        const etaDisplay = document.getElementById('etaDisplay');
        if (!etaDisplay) return;

        if (!this.isOptimizing || this.testedCombinations === 0) {
            etaDisplay.textContent = '--:--:--';
            return;
        }

        const elapsed = Date.now() - this.optimizationStartTime;
        const rate = this.testedCombinations / (elapsed / 1000); // combinaisons par seconde
        const remaining = this.totalCombinations - this.testedCombinations;
        const etaSeconds = remaining / rate;

        const hours = Math.floor(etaSeconds / 3600);
        const minutes = Math.floor((etaSeconds % 3600) / 60);
        const seconds = Math.floor(etaSeconds % 60);

        etaDisplay.textContent = 
            `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }

    /**
     * Met à jour les statistiques d'optimisation
     */
    updateOptimizationStats() {
        const totalCombinationsEl = document.getElementById('totalCombinations');
        const testedCombinationsEl = document.getElementById('testedCombinations');
        const progressBarEl = document.getElementById('progressBar');
        const progressPercentEl = document.getElementById('progressPercent');

        if (totalCombinationsEl) {
            totalCombinationsEl.textContent = this.formatLargeNumber(this.totalCombinations);
        }

        if (testedCombinationsEl) {
            testedCombinationsEl.textContent = this.formatLargeNumber(this.testedCombinations);
        }

        if (progressBarEl && progressPercentEl) {
            const progress = this.totalCombinations > 0 ? 
                (this.testedCombinations / this.totalCombinations) * 100 : 0;
            
            progressBarEl.style.width = `${Math.min(progress, 100)}%`;
            progressPercentEl.textContent = `${Math.min(progress, 100).toFixed(2)}%`;
        }

        this.updateETA();
    }

    /**
     * Démarre l'optimisation
     */
    async startOptimization() {
        if (this.isOptimizing) { this.stopOptimization(true); return; }

        // Récupérer les paramètres
        const contentType = document.getElementById('contentType')?.value || 'general';
        const enemyLevel = document.getElementById('enemyLevel')?.value || 150;
        const targetFaction = document.getElementById('targetFaction')?.value || 'grineer';
        const seed = document.getElementById('optimizationSeed')?.value || this.generateRandomSeed();

        this.isOptimizing = true;
        this.optimizationStartTime = Date.now();
        this.testedCombinations = 0;

        // Mettre à jour l'interface
        const startButton = document.getElementById('startOptimization');
        if (startButton) {
            startButton.disabled = false;
            startButton.innerHTML = '<i class="fas fa-pause mr-2"></i>' + 
                (window.translationManager ? window.translationManager.t('stop_demo', 'Stop demonstration') : 'Stop demonstration');
        }

        // Calculer le total de combinaisons
        this.totalCombinations = 30;

        // Simuler l'optimisation
        this.optimizationInterval = setInterval(() => {
            if (!this.isOptimizing) {
                clearInterval(this.optimizationInterval);
                return;
            }

            // Simuler le test de combinaisons
            const increment = 1;
            this.testedCombinations += increment;

            if (this.testedCombinations >= this.totalCombinations) {
                this.testedCombinations = this.totalCombinations;
                this.stopOptimization();
            }

            this.updateOptimizationStats();
        }, 100);

        // Afficher une notification
        if (window.uiManager) {
            window.uiManager.showNotification(
                window.translationManager ? 
                    window.translationManager.t('optimization_started', 'Optimization started') : 
                    'Optimization started',
                'info'
            );
        }
    }

    /**
     * Arrête l'optimisation
     */
    stopOptimization(cancelled = false) {
        this.isOptimizing = false;
        
        if (this.optimizationInterval) {
            clearInterval(this.optimizationInterval);
            this.optimizationInterval = null;
        }

        // Restaurer le bouton
        const startButton = document.getElementById('startOptimization');
        if (startButton) {
            startButton.disabled = false;
            startButton.innerHTML = '<i class="fas fa-play mr-2"></i>' + 
                (window.translationManager ? window.translationManager.t('start_optimization', 'Start Optimization') : 'Start Optimization');
        }

        // Afficher les résultats
        if (!cancelled) this.showOptimizationResults();

        // Notification
        if (window.uiManager) {
            window.uiManager.showNotification(
                window.translationManager ? 
                    window.translationManager.t(cancelled ? 'demo_stopped' : 'optimization_completed', cancelled ? 'Demonstration stopped' : 'Demonstration completed') :
                    'Optimization completed',
                'success'
            );
        }
    }

    /**
     * Affiche les résultats d'optimisation
     */
    showOptimizationResults() {
        const resultsContainer = document.getElementById('optimizationResults');
        if (!resultsContainer) return;

        const t = window.translationManager ? window.translationManager.t.bind(window.translationManager) : (key, fallback) => fallback || key;

        resultsContainer.replaceChildren();
        const heading = document.createElement('h3');
        heading.textContent = t('demo_result', 'Demonstration completed');
        const note = document.createElement('p');
        note.textContent = t('demo_notice', 'Interface demonstration. No build performance is calculated or submitted.');
        resultsContainer.append(heading, note);
    }

    /**
     * Recherche parallèle et export JSON
     */
    startParallelSearch() {
        const contentType = document.getElementById('contentType')?.value || 'general';
        const seed = document.getElementById('optimizationSeed')?.value || this.generateRandomSeed();

        const data = {
            kind: 'frame-factory-demo-parameters',
            calculatedResults: false,
            parameters: {
                contentType,
                enemyLevel: Number(document.getElementById('enemyLevel')?.value || 150),
                targetFaction: document.getElementById('targetFaction')?.value || 'grineer',
                seed
            }
        };

        // Créer et télécharger le fichier JSON
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `frame-factory-parameters-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        // Notification
        if (window.uiManager) {
            window.uiManager.showNotification(
                window.translationManager ? 
                    window.translationManager.t('export_completed', 'Top 100 builds exported successfully!') : 
                    'Top 100 builds exported successfully!',
                'success'
            );
        }
    }

    /**
     * Met à jour les données d'items
     */
    updateItems(items) {
        this.allItems = items;
        this.totalCombinations = 30;
        this.updateOptimizationStats();
    }

    /**
     * Initialise les event listeners
     */
    setupEventListeners() {
        // Bouton de démarrage d'optimisation
        const startButton = document.getElementById('startOptimization');
        if (startButton) {
            startButton.addEventListener('click', () => this.startOptimization());
        }

        // Bouton de recherche parallèle
        const parallelButton = document.getElementById('parallelSearch');
        if (parallelButton) {
            parallelButton.addEventListener('click', () => this.startParallelSearch());
        }

        // Bouton de graine aléatoire
        const randomSeedButton = document.getElementById('randomSeed');
        if (randomSeedButton) {
            randomSeedButton.addEventListener('click', () => {
                const seedInput = document.getElementById('optimizationSeed');
                if (seedInput) {
                    seedInput.value = this.generateRandomSeed();
                }
            });
        }

        // Slider de niveau d'ennemi
        const enemyLevelSlider = document.getElementById('enemyLevel');
        if (enemyLevelSlider) {
            enemyLevelSlider.addEventListener('input', (e) => {
                const display = document.getElementById('enemyLevelDisplay');
                if (display) {
                    const levelText = window.translationManager ? 
                        window.translationManager.t('level', 'Level') : 'Level';
                    display.textContent = `${levelText}: ${e.target.value}`;
                }
            });
        }
    }

    /**
     * Initialise le gestionnaire d'optimisation
     */
    initialize() {
        this.setupEventListeners();
        
        // Générer une graine initiale
        const seedInput = document.getElementById('optimizationSeed');
        if (seedInput && !seedInput.value) {
            seedInput.value = this.generateRandomSeed();
        }
    }
}

// Instance globale
window.optimizationManager = new OptimizationManager();
