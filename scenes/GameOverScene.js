var GameOver = new Phaser.Class({
    Extends: Phaser.Scene,
    initialize: function GameOver() { Phaser.Scene.call(this, { key: 'GameOver' }); },
    create: function (data = {}) {
        this.sound.play('gameOverSound');
        drawEndScreen(this, 'Fim do jogo', data.time || 0, 0xffb3a5);
    }
});
