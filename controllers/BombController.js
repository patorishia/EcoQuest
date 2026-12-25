var BombController = new Phaser.Class({
    initialize: function BombController(scene) {
        this.scene = scene;
        this.bomb = null;
        this.activated = false;
        const anims = scene.anims;
        if (!anims.exists('bomb')) anims.create({
            key: 'bomb', frames: anims.generateFrameNames('bomb', { start: 1, end: 2, prefix: 'bomb', suffix: '.png' }),
            frameRate: 5, repeat: -1
        });
        if (!anims.exists('explosion')) anims.create({
            key: 'explosion', frames: anims.generateFrameNames('explosion', { start: 0, end: 9, prefix: 'explosion_', suffix: '.png' }),
            frameRate: 20
        });
    },
    activate: function () {
        if (this.activated || !this.scene.bombPosition) return;
        this.activated = true;
        const { x, y } = this.scene.bombPosition;
        this.bomb = this.scene.matter.add.sprite(x, y, 'bomb').setScale(0.7).setBounce(0).play('bomb');
        this.scene.boxExplosive?.play('box');
        this.scene.sound.play('fuseSound');
        this.scene.time.delayedCall(4000, () => this.explode());
    },
    update: function () {
        if (this.bomb?.active) this.bomb.setVelocityX(3);
    },
    explode: function () {
        if (!this.bomb?.active || this.scene.finished) return;
        const { x, y } = this.bomb;
        this.bomb.destroy();
        this.bomb = null;
        const explosion = this.scene.add.sprite(x, y, 'explosion').setScale(8).play('explosion');
        this.scene.sound.play('explosionSound2');
        if (Phaser.Math.Distance.Between(this.scene.player.x, this.scene.player.y, x, y) <= 400) {
            this.scene.playerController.loseLife(2);
        }
        explosion.once('animationcomplete', () => explosion.destroy());
    }
});
