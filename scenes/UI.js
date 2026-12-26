var UI = new Phaser.Class({
    Extends: Phaser.Scene,
    initialize: function UI() { Phaser.Scene.call(this, { key: 'UI' }); },
    create: function () {
        this.lastLives = -1;
        this.hintTimer = null;
        const panel = this.add.graphics();
        panel.fillStyle(0x173b40, .94).fillRoundedRect(16, 14, 968, 82, 16);
        panel.lineStyle(2, 0x80b699, .8).strokeRoundedRect(16, 14, 968, 82, 16);
        this.hearts = [0, 1, 2].map(i => this.add.image(42 + i * 36, 42, 'heart-full').setDisplaySize(32, 30));
        const style = { fontFamily: 'Arial', fontSize: '19px', fontStyle: 'bold', color: '#edf5dc' };
        this.items = this.add.text(165, 42, '', style).setOrigin(0, .5);
        this.timer = this.add.text(918, 42, '', { ...style, color: '#b9df78' }).setOrigin(1, .5);
        this.recovery = this.add.text(38, 76, '', { fontFamily: 'Arial', fontSize: '14px', color: '#cde4bd' }).setOrigin(0, .5);
        this.bar = this.add.graphics();
        this.lastProgress = -1;
        this.potionStatus = this.add.text(960, 118, '', {
            fontFamily: 'Arial', fontSize: '18px', fontStyle: 'bold', color: '#f2e7ff',
            backgroundColor: '#563a83', padding: { x: 10, y: 5 }
        }).setOrigin(1, .5).setVisible(false);
        this.hintText = this.add.text(500, 123, '', {
            fontFamily: 'Arial', fontSize: '19px', color: '#f5f5df',
            backgroundColor: '#173b40', padding: { x: 16, y: 9 }, align: 'center',
            wordWrap: { width: 800 }
        }).setOrigin(.5).setVisible(false);
        this.showHint('Recolhe os itens e evita os perigos.');
        SoundSettings.addButton(this, 'Game', true);
    },
    update: function () {
        const game = this.scene.get('Game');
        if (!game.sys.isActive()) return;
        if (this.lastLives !== game.lives) {
            this.lastLives = game.lives;
            this.hearts.forEach((heart, i) => heart.setTexture(i < game.lives ? 'heart-full' : 'heart-empty'));
        }
        const items = 'Embalagens  ' + game.collectedPackaging + '/' + game.totalPackaging +
            '     Lixo  ' + game.collectedTrash + '/' + game.totalTrash;
        const time = 'Tempo  ' + game.totalGameTime + 's';
        if (this.items.text !== items) this.items.setText(items);
        if (this.timer.text !== time) this.timer.setText(time);
        this.potionStatus.setVisible(game.isSmall);
        if (game.isSmall) {
            const seconds = Math.max(0, Math.ceil((game.shrinkUntil - game.time.now) / 1000));
            const status = seconds ? 'Redução  ' + seconds + 's' : 'Sai do túnel para crescer';
            if (this.potionStatus.text !== status) this.potionStatus.setText(status);
        }
        const total = game.totalPackaging + game.totalTrash;
        const progress = total ? Math.floor(100 * (game.collectedPackaging + game.collectedTrash) / total) : 100;
        if (progress !== this.lastProgress) {
            this.lastProgress = progress;
            this.recovery.setText('Recuperação ambiental  ' + progress + '%');
            this.bar.clear().fillStyle(0x355d59).fillRoundedRect(260, 71, 658, 10, 5);
            if (progress > 0) this.bar.fillStyle(0xb9df78).fillRoundedRect(260, 71, 658 * progress / 100, 10, 5);
        }
    },
    showHint: function (message) {
        this.hintTimer?.remove(false);
        this.hintText.setText(message).setVisible(true);
        this.hintTimer = this.time.delayedCall(2800, () => this.hintText.setVisible(false));
    },
    showVictoryBadge: function () {
        this.hintTimer?.remove(false);
        this.hintText.setVisible(false);
        const panel = this.add.graphics();
        panel.fillStyle(0x173b40, .97).fillRoundedRect(-205, -42, 410, 84, 18);
        panel.lineStyle(3, 0xf3cc75).strokeRoundedRect(-205, -42, 410, 84, 18);
        const star = this.add.graphics().fillStyle(0xf3cc75);
        const points = [];
        for (let i = 0; i < 10; i++) {
            const angle = -Math.PI / 2 + i * Math.PI / 5;
            const radius = i % 2 ? 11 : 23;
            points.push({ x: -158 + Math.cos(angle) * radius, y: Math.sin(angle) * radius });
        }
        star.fillPoints(points, true);
        const title = this.add.text(-122, -25, 'VITÓRIA!', {
            fontFamily: 'Arial', fontSize: '29px', fontStyle: 'bold', color: '#fff2c9'
        });
        const detail = this.add.text(-122, 10, 'Missão concluída', {
            fontFamily: 'Arial', fontSize: '17px', color: '#d8edc8'
        });
        const badge = this.add.container(500, 160, [panel, star, title, detail]).setDepth(30).setAlpha(0).setScale(.8);
        this.tweens.add({ targets: badge, alpha: 1, scale: 1, duration: 300, ease: 'Back.Out',
            hold: 1900, yoyo: true, onComplete: () => badge.destroy() });
    },
    showStage: function (title, message) {
        this.stageBanner?.destroy();
        const panel = this.add.graphics();
        panel.fillStyle(0x173b40, .97).fillRoundedRect(-290, -43, 580, 86, 15);
        panel.lineStyle(2, 0xb9df78).strokeRoundedRect(-290, -43, 580, 86, 15);
        const heading = this.add.text(0, -19, title, {
            fontFamily: 'Arial', fontSize: '22px', fontStyle: 'bold', color: '#b9df78'
        }).setOrigin(.5);
        const detail = this.add.text(0, 15, message, {
            fontFamily: 'Arial', fontSize: '17px', color: '#edf5dc'
        }).setOrigin(.5);
        const banner = this.add.container(500, 164, [panel, heading, detail]).setAlpha(0).setDepth(20);
        this.stageBanner = banner;
        this.tweens.add({ targets: banner, alpha: 1, duration: 250, hold: 3500, yoyo: true,
            onComplete: () => banner.destroy() });
    }
});
