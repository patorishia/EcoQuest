var SoundOptions = new Phaser.Class({
    Extends: Phaser.Scene,
    initialize: function SoundOptions() { Phaser.Scene.call(this, { key: 'SoundOptions' }); },
    create: function (data = {}) {
        this.returnScene = data.returnScene || 'Menu';
        this.activeSlider = null;
        this.soundItems = [];
        this.controlItems = [];
        const bg = this.add.graphics();
        bg.fillStyle(0x10272d, .88).fillRect(0, 0, 1000, 600);
        bg.fillStyle(0x173b40).fillRoundedRect(195, 25, 610, 550, 22);
        bg.lineStyle(2, 0x80b699).strokeRoundedRect(195, 25, 610, 550, 22);
        this.add.text(235, 44, 'Definições', {
            fontFamily: 'Arial', fontSize: '32px', fontStyle: 'bold', color: '#fff2c9'
        });
        const tabs = {};
        for (const [key, x, title] of [['sound', 295, 'Som'], ['controls', 425, 'Controlos']]) {
            const button = this.add.rectangle(x, 109, 120, 35, 0x285553).setInteractive({ useHandCursor: true });
            this.add.text(x, 109, title, { fontFamily: 'Arial', fontSize: '18px', color: '#edf5dc' }).setOrigin(.5);
            button.on('pointerup', () => this.setTab(key));
            tabs[key] = button;
        }
        this.tabs = tabs;
        this.sliders = [];
        const labels = [['master','Volume geral'], ['rain','Chuva'], ['wind','Vento e tornado'],
            ['fly','Mosca'], ['birds','Pássaros'], ['cinema','História e animação']];
        labels.forEach(([key, label], index) => {
            const y = 166 + index * 56;
            const text = this.add.text(235, y, label, { fontFamily: 'Arial', fontSize: '20px', color: '#edf5dc' }).setOrigin(0, .5);
            const bar = this.add.graphics();
            const knob = this.add.circle(0, y, 10, 0xb9df78);
            const value = this.add.text(765, y, '', { fontFamily: 'Arial', fontSize: '17px', color: '#b9df78' }).setOrigin(1, .5);
            const zone = this.add.rectangle(585, y, 290, 40, 0x000000, 0).setInteractive({ useHandCursor: true });
            const slider = { key, y, bar, knob, value, zone };
            this.sliders.push(slider);
            this.soundItems.push(text, bar, knob, value, zone);
            zone.on('pointerdown', pointer => { this.activeSlider = slider; this.setSlider(slider, pointer.x); });
        });
        this.input.on('pointermove', pointer => {
            if (this.activeSlider && pointer.isDown) this.setSlider(this.activeSlider, pointer.x);
        });
        this.input.on('pointerup', () => { this.activeSlider = null; });
        const reset = this.add.text(235, 505, 'Repor volumes', {
            fontFamily: 'Arial', fontSize: '18px', color: '#e0f0dc', backgroundColor: '#285553', padding: { x: 12, y: 7 }
        }).setOrigin(0, .5).setInteractive({ useHandCursor: true });
        this.soundItems.push(reset);
        reset.on('pointerup', () => { SoundSettings.reset(this.sound); this.sliders.forEach(s => this.drawSlider(s)); });
        for (const [i, key, action] of [[0, '←  →', 'Mover'], [1, 'ESPAÇO', 'Saltar'],
            [2, 'ENTER', 'Iniciar ou avançar'], [3, 'ESC', 'Voltar ou saltar a cena']]) {
            const y = 180 + i * 70;
            this.controlItems.push(this.add.rectangle(315, y, 135, 44, 0x285553).setStrokeStyle(2, 0x80b699));
            this.controlItems.push(this.add.text(315, y, key, {
                fontFamily: 'Arial', fontSize: '20px', fontStyle: 'bold', color: '#b9df78'
            }).setOrigin(.5));
            this.controlItems.push(this.add.text(415, y, action, {
                fontFamily: 'Arial', fontSize: '22px', color: '#edf5dc'
            }).setOrigin(0, .5));
        }
        const back = this.add.text(765, 540, 'Voltar', {
            fontFamily: 'Arial', fontSize: '19px', fontStyle: 'bold', color: '#173b40',
            backgroundColor: '#b9df78', padding: { x: 16, y: 7 }
        }).setOrigin(1, .5).setInteractive({ useHandCursor: true });
        const close = () => {
            this.sound.resumeAll();
            const target = this.scene.get(this.returnScene);
            if (target?.storyAudio) target.storyAudio.nextPhrase = 0;
            this.scene.resume(this.returnScene);
            this.scene.stop();
        };
        back.on('pointerup', close);
        this.input.keyboard.once('keydown-ESC', close);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard.off('keydown-ESC', close));
        this.sliders.forEach(slider => this.drawSlider(slider));
        this.setTab('sound');
    },
    setTab: function (tab) {
        this.activeSlider = null;
        this.soundItems.forEach(item => item.setVisible(tab === 'sound'));
        this.controlItems.forEach(item => item.setVisible(tab === 'controls'));
        this.tabs.sound.setFillStyle(tab === 'sound' ? 0x48786a : 0x285553);
        this.tabs.controls.setFillStyle(tab === 'controls' ? 0x48786a : 0x285553);
    },
    setSlider: function (slider, x) {
        SoundSettings.set(slider.key, (x - 450) / 260, this.sound);
        this.drawSlider(slider);
    },
    drawSlider: function (slider) {
        const amount = SoundSettings.values[slider.key];
        slider.bar.clear().fillStyle(0x355d59).fillRoundedRect(450, slider.y - 5, 260, 10, 5);
        if (amount > 0) slider.bar.fillStyle(0x80b699).fillRoundedRect(450, slider.y - 5, 260 * amount, 10, 5);
        slider.knob.x = 450 + 260 * amount;
        slider.value.setText(Math.round(amount * 100) + '%');
    }
});
