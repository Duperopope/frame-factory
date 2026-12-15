/**
 * Demonstration controller and local parameter import/export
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

        this.resetDemo();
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
                    window.translationManager.t('optimization_started', 'Demonstration started') :
                    'Demonstration started',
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
                (window.translationManager ? window.translationManager.t('start_optimization', 'Run demonstration') : 'Run demonstration');
        }

        // Afficher les résultats
        if (cancelled) this.resetDemo();
        else this.showOptimizationResults();
        this.updateOptimizationStats();

        // Notification
        if (window.uiManager) {
            window.uiManager.showNotification(
                window.translationManager ?
                    window.translationManager.t(cancelled ? 'demo_stopped' : 'optimization_completed', cancelled ? 'Demonstration stopped' : 'Demonstration completed') :
                    'Demonstration completed',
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
        const seedField = document.getElementById('optimizationSeed');
        const seed = seedField.value.replace(/[\u0000-\u001f\u007f]/g, '').trim() || this.generateRandomSeed();
        seedField.value = seed;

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

        this.exportParameters(data);
    }

    exportParameters(data) {
        this.validateParameters(data);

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
                    window.translationManager.t('export_completed', 'Parameters exported') :
                    'Parameters exported',
                'success'
            );
        }
    }

    /**
     * Met à jour les données d'items
     */
    updateItems(items) {
        this.allItems = items;
    }

    resetDemo() {
        clearInterval(this.optimizationInterval);
        this.optimizationInterval = null;
        this.isOptimizing = false;
        this.optimizationStartTime = 0;
        this.totalCombinations = 30;
        this.testedCombinations = 0;
        this.currentResults = [];
        const t = window.translationManager?.t.bind(window.translationManager) || ((key, fallback) => fallback);
        const button = document.getElementById('startOptimization');
        if (button) {
            button.disabled = false;
            const label = document.createElement('span');
            label.dataset.i18n = 'start_optimization';
            label.textContent = t('start_optimization', 'Run demonstration');
            button.replaceChildren(label);
        }
        const results = document.getElementById('optimizationResults');
        if (results) {
            const message = document.createElement('p');
            message.dataset.i18n = 'click_start_optimization';
            message.textContent = t('click_start_optimization', 'Run the demonstration to explore the interface.');
            results.replaceChildren(message);
        }
        this.updateOptimizationStats();
    }

    validateParameters(data) {
        const exactKeys = (object, keys) => object !== null && typeof object === 'object' && !Array.isArray(object)
            && Object.keys(object).length === keys.length && keys.every(key => Object.hasOwn(object, key));
        if (!exactKeys(data, ['kind', 'calculatedResults', 'parameters'])
            || data.kind !== 'frame-factory-demo-parameters' || data.calculatedResults !== false
            || !exactKeys(data.parameters, ['contentType', 'enemyLevel', 'targetFaction', 'seed'])) {
            throw new Error('Invalid parameter document');
        }
        const params = data.parameters;
        if (!['steel-path', 'eso', 'arbitration', 'archon-hunt', 'general'].includes(params.contentType)
            || !['grineer', 'corpus', 'infested', 'sentient', 'corrupted'].includes(params.targetFaction)
            || !Number.isInteger(params.enemyLevel) || params.enemyLevel < 1 || params.enemyLevel > 9999
            || typeof params.seed !== 'string' || params.seed.length > 256 || !params.seed.trim()
            || /[\u0000-\u001f\u007f]/.test(params.seed)) {
            throw new Error('Invalid parameter values');
        }
        return params;
    }

    async importSettingsFile(file) {
        const attempt = this.importAttempt = (this.importAttempt || 0) + 1;
        const status = document.getElementById('importStatus');
        const setStatus = success => {
            if (!status) return;
            const key = success ? 'import_success' : 'import_error';
            const fallback = success ? 'Parameters imported.' : 'Invalid parameter file. No settings were changed.';
            status.dataset.i18n = key;
            status.textContent = window.translationManager?.t(key, fallback) || fallback;
        };
        try {
            if (!file || file.size < 1 || file.size > 65536) throw new Error('Invalid file size');
            const parameters = this.validateParameters(JSON.parse(await file.text()));
            if (attempt !== this.importAttempt) return false;
            const controls = {
                contentType: document.getElementById('contentType'),
                enemyLevel: document.getElementById('enemyLevel'),
                targetFaction: document.getElementById('targetFaction'),
                seed: document.getElementById('optimizationSeed')
            };
            if (Object.values(controls).some(control => !control)
                || ![...controls.contentType.options].some(option => option.value === parameters.contentType)
                || ![...controls.targetFaction.options].some(option => option.value === parameters.targetFaction)) {
                throw new Error('Controls unavailable');
            }
            // Every check precedes the first mutation of the parameter controls.
            for (const [key, control] of Object.entries(controls)) control.value = String(parameters[key]);
            this.resetDemo();
            controls.enemyLevel.dispatchEvent(new Event('input', { bubbles: true }));
            setStatus(true);
            return true;
        } catch {
            if (attempt === this.importAttempt) setStatus(false);
            return false;
        }
    }

    /**
     * Initialise les event listeners
     */
    setupEventListeners() {
        document.addEventListener('languageChanged', () => this.resetDemo());
        const importButton = document.getElementById('importSettings');
        const fileInput = document.getElementById('settingsFile');
        if (importButton && fileInput) {
            importButton.addEventListener('click', () => fileInput.click());
            fileInput.addEventListener('change', async () => {
                const file = fileInput.files?.[0];
                if (!file) return;
                await this.importSettingsFile(file);
                fileInput.value = '';
                importButton.focus();
            });
        }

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
        this.resetDemo();

        // Générer une graine initiale
        const seedInput = document.getElementById('optimizationSeed');
        if (seedInput && !seedInput.value) {
            seedInput.value = this.generateRandomSeed();
        }
    }
}

// Instance globale
window.optimizationManager = new OptimizationManager();
