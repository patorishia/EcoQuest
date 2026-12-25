var PlayerController = new Phaser.Class({
    initialize: function PlayerController(scene) {
        this.scene = scene;
        this.player = scene.player;
        this.cursors = scene.cursors;
        this.spaceBar = scene.spaceBar;
        const anims = scene.anims;
        if (!anims.exists('player-idle')) anims.create({ key: 'player-idle', frames: [{ key: 'player', frame: '5.png' }] });
        if (!anims.exists('player-jump')) anims.create({ key: 'player-jump', frames: [{ key: 'player', frame: '4.png' }] });
        if (!anims.exists('player-walk')) anims.create({
            key: 'player-walk', frames: anims.generateFrameNames('player', { start: 6, end: 7, suffix: '.png' }),
            frameRate: 10, repeat: -1
        });
    },
    update: function () {
        const grounded = this.scene.isGrounded();
        const direction = Number(this.cursors.right.isDown) - Number(this.cursors.left.isDown);
        this.player.setVelocityX(direction * 10);
        if (direction) this.player.setFlipX(direction < 0);
        if (Phaser.Input.Keyboard.JustDown(this.spaceBar) && grounded) this.player.setVelocityY(-12);
        this.player.play(!grounded ? 'player-jump' : direction ? 'player-walk' : 'player-idle', true);
    },
    handleCollision: function (object) {
        if (!object.active || !object.getData) return;
        switch (object.getData('type')) {
            case 'packaging':
                this.scene.collectedPackaging++;
                object.destroy();
                this.scene.sound.play('popSound');
                break;
            case 'trash':
                this.scene.collectedTrash++;
                object.destroy();
                this.scene.sound.play('popSound');
                break;
            case 'spike':
                this.loseLife(1);
                break;
            case 'fly':
            case 'tornado':
                this.loseLife(1);
                break;
            case 'box':
                this.scene.bombController.activate();
                break;
            case 'greenFlag':
                if (this.scene.collectedTrash === this.scene.totalTrash && this.scene.collectedPackaging === this.scene.totalPackaging) {
                    this.scene.finish('Victory');
                } else {
                    this.scene.hint('Recolhe todos os itens antes de terminar.');
                }
                break;
        }
    },
    loseLife: function (amount) {
        const scene = this.scene;
        if (scene.finished || scene.time.now < scene.invulnerableUntil) return;
        scene.lives = Math.max(0, scene.lives - amount);
        scene.invulnerableUntil = scene.time.now + 1500;
        if (scene.lives === 0) {
            scene.finish('GameOver');
            return;
        }
        this.player.setAlpha(0.5);
        scene.time.delayedCall(1500, () => { if (this.player.active) this.player.setAlpha(1); });
    }
});
