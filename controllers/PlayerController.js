var PlayerController = new Phaser.Class({
    initialize: function PlayerController(scene) {
        this.scene = scene;
        this.player = scene.player;
        this.cursors = scene.cursors;
        this.spaceBar = scene.spaceBar;
        this.coyote = 0;
        this.jumpBuffer = 0;
        this.runVelocity = 0;
        this.windVelocity = 0;
        this.springBoostUntil = 0;
        this.wasGrounded = true;
        this.lastFallSpeed = 0;
        const anims = scene.anims;
        if (!anims.exists('player-idle')) anims.create({ key: 'player-idle', frames: [{ key: 'player', frame: '5.png' }] });
        if (!anims.exists('player-jump')) anims.create({ key: 'player-jump', frames: [{ key: 'player', frame: '4.png' }] });
        if (!anims.exists('player-walk')) anims.create({
            key: 'player-walk', frames: ['6.png','5.png','7.png','5.png'].map(frame => ({ key: 'player', frame })),
            frameRate: 15, repeat: -1
        });
    },
    update: function (time, delta) {
        const step = Math.min(delta || 16.67, 33.34) / 16.67;
        const grounded = this.scene.isGrounded();
        if (grounded && !this.wasGrounded && this.lastFallSpeed > 4) {
            this.scene.landEffect?.(this.lastFallSpeed);
        }
        if (!grounded) this.lastFallSpeed = Math.max(this.lastFallSpeed, this.player.body.velocity.y);
        else this.lastFallSpeed = 0;
        this.wasGrounded = grounded;
        this.coyote = grounded ? 110 : Math.max(0, this.coyote - step * 16.67);
        this.jumpBuffer = Phaser.Input.Keyboard.JustDown(this.spaceBar) ? 130 : Math.max(0, this.jumpBuffer - step * 16.67);
        const direction = Number(this.cursors.right.isDown) - Number(this.cursors.left.isDown);
        const target = direction * 7.2;
        const reversing = direction && this.runVelocity * direction < 0;
        const rate = (direction ? (grounded ? (reversing ? 1.8 : 1.2) : .65) : (grounded ? 2.4 : .35)) * step;
        this.runVelocity += Math.max(-rate, Math.min(rate, target - this.runVelocity));
        const wind = this.scene.tornadoController?.windAt(this.player.x, this.player.y, this.player.flipX) || 0;
        const response = Math.min(1, (wind ? .28 : .20) * step);
        this.windVelocity += (wind - this.windVelocity) * response;
        const next = Math.max(-12, Math.min(12, this.runVelocity + this.windVelocity));
        if (next && this.scene.isBlockedOnSide?.(Math.sign(next))) {
            this.runVelocity = 0;
            this.windVelocity = 0;
            this.player.setVelocityX(0);
        } else this.player.setVelocityX(next);
        if (direction) this.player.setFlipX(direction < 0);
        if (this.jumpBuffer > 0 && this.coyote > 0) {
            this.player.setVelocityY(-15.5);
            this.coyote = 0;
            this.jumpBuffer = 0;
        }
        if (Phaser.Input.Keyboard.JustUp(this.spaceBar) && time >= this.springBoostUntil && this.player.body.velocity.y < -6) {
            this.player.setVelocityY(this.player.body.velocity.y * .52);
        }
        const walking = grounded && direction !== 0 && next * direction > .5;
        this.player.play(!grounded ? 'player-jump' : walking ? 'player-walk' : 'player-idle', true);
        if (this.player.anims) this.player.anims.timeScale = walking ? Math.max(.35, Math.min(1.25, Math.abs(next) / 7.2)) : 1;
    },
    handleCollision: function (object) {
        if (!object.active || !object.getData) return;
        switch (object.getData('type')) {
            case 'shrinkPotion':
                this.scene.drinkPotion();
                break;
            case 'jump':
                if (this.player.body.velocity.y > 0 &&
                    this.player.body.bounds.max.y <= object.body.bounds.min.y + 35) {
                    this.player.setVelocityY(-22);
                    this.springBoostUntil = this.scene.time.now + 200;
                    this.coyote = this.jumpBuffer = 0;
                    this.scene.animateSpring();
                }
                break;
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
        this.player.setAlpha(.5);
        scene.time.delayedCall(1500, () => { if (this.player.active) this.player.setAlpha(1); });
    }
});
