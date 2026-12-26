var SoundSettings = (() => {
    const defaults = { master: .8, rain: .18, wind: .85, fly: .9, birds: .65, cinema: .7 };
    const values = { ...defaults };
    try {
        const saved = JSON.parse(localStorage.getItem('ecoquest-sound') || '{}');
        for (const key of Object.keys(defaults)) {
            if (Number.isFinite(saved[key])) values[key] = Math.max(0, Math.min(1, saved[key]));
        }
    } catch {}
    function apply(manager) { manager.setVolume(values.master); }
    function set(key, value, manager) {
        if (!(key in defaults)) return;
        values[key] = Math.max(0, Math.min(1, value));
        if (manager) apply(manager);
        try { localStorage.setItem('ecoquest-sound', JSON.stringify(values)); } catch {}
    }
    function reset(manager) {
        Object.assign(values, defaults);
        if (manager) apply(manager);
        try { localStorage.setItem('ecoquest-sound', JSON.stringify(values)); } catch {}
    }
    function open(scene, targetKey) {
        if (scene.scene.isActive('SoundOptions')) return;
        const target = scene.scene.get(targetKey);
        target?.ambientAudio?.suspend();
        target?.storyAudio?.silence();
        target?.cinematicAudio?.silence();
        scene.sound.pauseAll();
        scene.scene.launch('SoundOptions', { returnScene: targetKey });
        scene.scene.bringToTop('SoundOptions');
        scene.scene.pause(targetKey);
    }
    function addButton(scene, targetKey = scene.sys.settings.key, integrated = false) {
        const x = 957, y = 41;
        const art = scene.add.graphics();
        function draw(active) {
            art.clear().fillStyle(active ? 0x48786a : 0x285553, .96);
            if (integrated) {
                art.fillRoundedRect(x - 21, y - 21, 42, 42, 9);
                art.lineStyle(1.5, 0x80b699).strokeRoundedRect(x - 21, y - 21, 42, 42, 9);
            } else {
                art.fillCircle(x, y, 23);
                art.lineStyle(2, 0x80b699).strokeCircle(x, y, 23);
            }
            art.fillStyle(0xd8edc8);
            for (let i = 0; i < 8; i++) {
                const a = i * Math.PI / 4;
                art.fillCircle(x + Math.cos(a) * 12, y + Math.sin(a) * 12, 3.5);
            }
            art.fillCircle(x, y, 11);
            art.fillStyle(0x173b40).fillCircle(x, y, 4.5);
        }
        draw(false);
        const hit = scene.add.zone(x, y, 48, 48).setDepth(100).setInteractive({ useHandCursor: true });
        art.setDepth(99);
        hit.on('pointerover', () => draw(true));
        hit.on('pointerout', () => draw(false));
        hit.on('pointerup', () => open(scene, targetKey));
        return { art, hit };
    }
    return { values, set, apply, reset, open, addButton };
})();
