var FlyController = new Phaser.Class({
    initialize: function FlyController(scene) {
        this.fly = scene.fly;
        this.elapsed = 0;
        if (!scene.anims.exists('fly')) scene.anims.create({
            key: 'fly', frames: scene.anims.generateFrameNames('fly', { start: 1, end: 2, prefix: 'fly_', suffix: '.png' }),
            frameRate: 10, repeat: -1
        });
    },
    update: function (time, delta) {
        if (!this.fly?.active) return;
        this.elapsed += delta;
        const horizontal = Math.floor(this.elapsed / 4000) % 2 ? 1 : -1;
        const vertical = Math.floor(this.elapsed / 5000) % 2 ? 1 : -1;
        this.fly.setVelocity(horizontal * 3, vertical * 3).setFlipX(horizontal > 0);
    }
});
