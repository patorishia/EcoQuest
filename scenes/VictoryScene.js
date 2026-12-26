var Victory = new Phaser.Class({
    Extends: Phaser.Scene,
    initialize: function Victory() { Phaser.Scene.call(this, { key: 'Victory' }); },
    create: function (data = {}) {
        SoundSettings.addButton(this);
        if (!data.cinematicComplete) this.sound.play('victorySound', { volume: SoundSettings.values.cinema });
        EcoVisuals.mapPreview(this, 7500);
        const sunlight = this.add.graphics().setDepth(-24).setAlpha(0);
        sunlight.fillStyle(0xffdf83, .25).fillCircle(900, 90, 54);
        sunlight.fillStyle(0xffe6a3, .95).fillCircle(900, 90, 30);
        const trees = [];
        for (let x = 570; x < 1000; x += 48) {
            const tree = this.add.image(x, 470, 'eco-tree').setOrigin(.5, 1)
                .setScale(1.3, .15).setAlpha(.2).setDepth(-25);
            trees.push(tree);
            this.tweens.add({ targets: tree, scaleY: 1.3, alpha: 1, duration: 1700,
                delay: 500 + (x - 570) * 3, ease: 'Sine.Out' });
        }
        this.tweens.add({ targets: sunlight, alpha: 1, duration: 2000, ease: 'Sine.InOut' });
        const space = this.add.image(0, 0, 'eco-story-space').setOrigin(0)
            .setDisplaySize(1000, 600).setDepth(6).setAlpha(0);
        const ship = this.add.image(1030, -80, 'eco-ship').setScale(.9).setDepth(3);
        const alien = this.add.sprite(580, 420, 'player', '5.png').setScale(.55).setDepth(4);
        const caption = this.add.text(500, 60, 'A Terra recupera a luz e a vegetação.', {
            fontFamily: 'Arial', fontSize: '24px', color: '#fff2c9', backgroundColor: '#173b40',
            padding: { x: 16, y: 8 }
        }).setOrigin(.5).setDepth(10);
        const results = [];
        const panel = this.add.graphics().setDepth(20);
        panel.fillStyle(0x173b40, .96).fillRoundedRect(48, 85, 510, 425, 22);
        panel.lineStyle(2, 0x80b699).strokeRoundedRect(48, 85, 510, 425, 22);
        results.push(panel);
        const label = (x, y, text, style) => this.add.text(x, y, text, {
            fontFamily: 'Arial', ...style
        }).setDepth(21);
        results.push(label(82, 120, 'MISSÃO CONCLUÍDA', { fontSize: '16px', color: '#b9df78', fontStyle: 'bold' }));
        results.push(label(82, 150, 'Regresso a casa', { fontSize: '39px', color: '#fff2c9', fontStyle: 'bold' }));
        results.push(label(82, 215, 'A Terra recuperou a luz e a vegetação. O alienígena regressa ao espaço com a nave reparada.', {
            fontSize: '22px', color: '#e0f0dc', lineSpacing: 6, wordWrap: { width: 435 }
        }));
        results.push(...addEndButtons(this, 185, 450, 21));
        results.forEach(item => item.setVisible(false));
        if (data.cinematicComplete) {
            this.tweens.killAll();
            space.setAlpha(1);
            ship.setDepth(7).setPosition(785, 250).setScale(.7);
            alien.destroy();
            caption.destroy();
            results.forEach(item => item.setVisible(true));
            return;
        }
        const skip = this.add.text(950, 565, 'Saltar', {
            fontFamily: 'Arial', fontSize: '18px', color: '#e0f0dc', backgroundColor: '#173b40', padding: { x: 12, y: 6 }
        }).setOrigin(1, .5).setDepth(12).setInteractive({ useHandCursor: true });
        let shown = false;
        const reveal = () => {
            if (shown) return;
            shown = true;
            this.tweens.killAll();
            sunlight.setAlpha(1);
            trees.forEach(tree => tree.setScale(1.3).setAlpha(1));
            alien.setVisible(false);
            space.setAlpha(1);
            ship.setDepth(7).setPosition(785, 250).setScale(.7);
            caption.destroy();
            skip.destroy();
            results.forEach(item => item.setVisible(true));
        };
        skip.once('pointerup', reveal);
        this.input.keyboard.once('keydown-ESC', reveal);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard.off('keydown-ESC', reveal));
        this.tweens.add({
            targets: ship, x: 780, y: 390, duration: 2200, delay: 1400, ease: 'Sine.InOut',
            onStart: () => caption.setText('A nave reparada aproxima-se.'),
            onComplete: () => {
                caption.setText('O alienígena regressa à nave.');
                const boarding = { t: 0 };
                this.tweens.add({
                    targets: boarding, t: 1, duration: 2100, ease: 'Sine.InOut',
                    onUpdate: () => {
                        const t = boarding.t;
                        if (t < .7) {
                            alien.setPosition(580 + 190 * t / .7, 420 + Math.sin(t * 45) * 2);
                            alien.play('player-walk', true);
                        } else {
                            const jump = (t - .7) / .3;
                            alien.setPosition(770 + 10 * jump, 420 - 55 * jump - Math.sin(jump * Math.PI) * 25);
                        }
                    },
                    onComplete: () => {
                        alien.setVisible(false);
                        caption.setText('Até breve, Terra!');
                        this.tweens.add({
                            targets: ship, y: 80, x: 850, scaleX: .55, scaleY: .55, duration: 2400, ease: 'Cubic.In',
                            onComplete: () => {
                                ship.setDepth(7).setPosition(600, 310).setScale(.7);
                                caption.setText('Regresso ao espaço…');
                                this.tweens.add({ targets: space, alpha: 1, duration: 1300, ease: 'Sine.InOut' });
                                this.tweens.add({ targets: ship, x: 785, y: 250, duration: 2100, ease: 'Sine.Out',
                                    onComplete: reveal });
                            }
                        });
                    }
                });
            }
        });
    }
});

function addEndButtons(scene, x, y, depth = 0) {
    const buttons = [];
    for (const [offset, title, fill, textColor, action] of [
        [0, 'Jogar outra vez', 0xb9df78, '#173b40', () => scene.scene.start('Game', {})],
        [230, 'Menu', 0x285553, '#edf5dc', () => scene.scene.start('Menu')]
    ]) {
        const button = scene.add.rectangle(x + offset, y, 210, 54, fill)
            .setStrokeStyle(2, 0x80b699).setDepth(depth).setInteractive({ useHandCursor: true });
        const label = scene.add.text(x + offset, y, title, {
            fontFamily: 'Arial', fontSize: '20px', fontStyle: 'bold', color: textColor
        }).setOrigin(.5).setDepth(depth + 1);
        button.on('pointerup', action);
        buttons.push(button, label);
    }
    return buttons;
}

function drawEndScreen(scene, title, color) {
    const { width } = scene.scale;
    EcoVisuals.mapPreview(scene);
    const panel = scene.add.graphics();
    panel.fillStyle(0x173b40, .95).fillRoundedRect(245, 100, 510, 400, 24);
    panel.lineStyle(2, 0x80b699).strokeRoundedRect(245, 100, 510, 400, 24);
    scene.add.text(width / 2, 143, 'ECOQUEST', {
        fontFamily: 'Arial', fontSize: '16px', color: '#b9df78', fontStyle: 'bold'
    }).setOrigin(.5);
    scene.add.text(width / 2, 205, title, {
        fontFamily: 'Arial', fontSize: '52px', color: '#fff2c9', fontStyle: 'bold'
    }).setOrigin(.5);
    addEndButtons(scene, width / 2 - 115, 355);
}
