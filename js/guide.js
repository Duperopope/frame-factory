(() => {
    const dialog = document.getElementById('guideDialog');
    const entry = document.getElementById('openGuide');
    const faction = document.getElementById('guideFaction');
    const status = document.getElementById('guideStatus');
    let previousFocus;
    const example = () => ({
        kind: 'frame-factory-demo-parameters', calculatedResults: false,
        parameters: {contentType:'general', enemyLevel:150, targetFaction:faction.value, seed:'guided-example'}
    });
    function update() {
        document.getElementById('guideJson').textContent = JSON.stringify(example().parameters, null, 2);
        status.textContent = '';
    }
    function open() {
        if (dialog.open) return;
        previousFocus = document.activeElement;
        faction.value = 'grineer';
        update();
        dialog.showModal();
        faction.focus();
    }
    entry.addEventListener('click', open);
    document.getElementById('closeGuide').addEventListener('click', () => dialog.close());
    faction.addEventListener('change', update);
    document.getElementById('guideDownload').addEventListener('click', () => {
        window.optimizationManager.exportParameters(example());
        status.textContent = window.translationManager.t('guide_done');
    });
    dialog.addEventListener('close', () => {
        if (location.hash === '#demo') history.replaceState(null, '', location.pathname + location.search);
        (previousFocus && previousFocus !== document.body ? previousFocus : entry).focus();
    });
    window.addEventListener('hashchange', () => { if (location.hash === '#demo') open(); });
    if (location.hash === '#demo') open();
})();
