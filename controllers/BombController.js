// The fuse stays at the crate, so the blast remains predictable and on the map.
var BombController = new Phaser.Class({
    initialize: function BombController(scene) {
        this.scene = scene;
        this.bomb = null;
        this.fuse = null;
        this.duration = 1800;
        this.activated = false;
        if (!scene.anims.exists('bomb')) scene.anims.create({
            key: 'bomb', frames: scene.anims.generateFrameNames('bomb', { start: 1, end: 2, prefix: 'bomb', suffix: '.png' }),
            frameRate: 5, repeat: -1
        });
        if (!scene.anims.exists('explosion')) scene.anims.create({
            key: 'explosion', frames: scene.anims.generateFrameNames('explosion', { start: 0, end: 9, prefix: 'explosion_', suffix: '.png' }),
            frameRate: 20
        });
    },
    activate: function () {
        if (this.activated || !this.scene.bombPosition) return;
        this.activated = true;
        const { x, y } = this.scene.bombPosition;
        this.bomb = this.scene.matter.add.sprite(x, y, 'bomb')
            .setScale(.7).setSensor(true).setIgnoreGravity(true).setDepth(4).play('bomb');
        const box = this.scene.boxExplosive;
        if (box) this.bomb.setPosition(box.x, box.y - box.displayHeight / 2 - this.bomb.displayHeight / 2 + 5);
        this.bomb.setVelocity(0, 0);
        this.startedAt = this.scene.time.now;
        this.fuse = this.scene.add.graphics().setDepth(6);
        this.scene.boxExplosive?.play('box');
        this.scene.sound.play('fuseSound', { volume: .35 });
        this.scene.time.delayedCall(this.duration, () => this.explode());
    },
    update: function (time) {
        if (!this.bomb?.active) return;
        this.bomb.setVelocity(0, 0);
        const progress = Math.min(1, (this.scene.time.now - this.startedAt) / this.duration);
        this.bomb.setAngle(Math.sin(time / (110 - 65 * progress)) * (2 + 5 * progress));
        if (this.fuse) {
            this.fuse.clear().lineStyle(4, 0xffc46a, .9);
            this.fuse.beginPath();
            this.fuse.arc(this.bomb.x, this.bomb.y, 52, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
            this.fuse.strokePath();
        }
    },
    explode: function () {
        if (!this.bomb?.active || this.scene.finished) return;
        const { x, y } = this.bomb;
        this.fuse?.destroy();
        this.fuse = null;
        this.bomb.destroy();
        this.bomb = null;
        const explosion = this.scene.add.sprite(x, y, 'explosion').setScale(5).setDepth(6).play('explosion');
        explosion.once('animationcomplete', () => explosion.destroy());
        this.scene.sound.play('explosionSound2', { volume: .25 });
        if (Phaser.Math.Distance.Between(this.scene.player.x, this.scene.player.y, x, y) <= 260) {
            this.scene.playerController.loseLife(2);
        }
    }
});
