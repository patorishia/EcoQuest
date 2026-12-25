var UI = new Phaser.Class({
    Extends: Phaser.Scene,
    initialize: function UI() { Phaser.Scene.call(this, { key: 'UI' }); },
    create: function () {
        this.lastLives = -1;
        this.hintTimer = null;
        this.add.rectangle(500, 35, 1000, 70, 0x173b40, 0.9);
        this.hearts = [0, 1, 2].map(i => this.add.image(30 + i * 44, 35, 'heart-full').setDisplaySize(36, 36));
        this.status = this.add.text(180, 35, '', { fontFamily: 'Arial', fontSize: '22px', color: '#ffffff' }).setOrigin(0, 0.5);
        this.hintText = this.add.text(500, 92, '', {
            fontFamily: 'Arial', fontSize: '20px', color: '#ffffff',
            backgroundColor: '#173b40', padding: { x: 14, y: 8 }, align: 'center',
            wordWrap: { width: 800 }
        }).setOrigin(0.5).setVisible(false);
        this.showHint('Setas para mover • Espaço para saltar');
    },
    update: function () {
        const game = this.scene.get('Game');
        if (!game.sys.isActive()) return;
        if (this.lastLives !== game.lives) {
            this.lastLives = game.lives;
            this.hearts.forEach((heart, i) => heart.setTexture(i < game.lives ? 'heart-full' : 'heart-empty'));
        }
        const text = 'Embalagens ' + game.collectedPackaging + '/' + game.totalPackaging +
            '     Lixo ' + game.collectedTrash + '/' + game.totalTrash + '     ' + game.totalGameTime + 's';
        if (this.status.text !== text) this.status.setText(text);
    },
    showHint: function (message) {
        this.hintTimer?.remove(false);
        this.hintText.setText(message).setVisible(true);
        this.hintTimer = this.time.delayedCall(2800, () => this.hintText.setVisible(false));
    }
});
