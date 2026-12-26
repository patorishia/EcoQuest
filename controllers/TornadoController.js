var TornadoController = new Phaser.Class({
    initialize: function TornadoController(scene) {
        this.scene = scene;
        this.tornado = scene.tornado;
        this.elapsed = 0;
        this.radius = 520;
        this.warned = false;
        this.wind = scene.add.graphics().setDepth(4);
        this.sound = null;
        if (!this.tornado) return;
        this.originX = this.tornado.x;
        this.floor = scene.findGroundY(this.originX, this.tornado.y - 80, this.tornado.y + 600);
        if (this.floor === null) this.floor = this.tornado.y + this.tornado.displayHeight / 2;
        this.tornado.setPosition(this.originX, this.floor - this.tornado.displayHeight / 2 + 2);
        this.tornado.setVelocity(0, 0);
        if (scene.cache.audio.exists('tornadoSound')) {
            this.sound = scene.sound.add('tornadoSound', { loop: true, volume: 0 });
        }
        scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            this.sound?.destroy();
            this.sound = null;
        });
    },
    windAt: function (x, y, facingLeft = false) {
        if (!this.tornado?.active) return 0;
        const dx = x - this.tornado.x;
        const vertical = Math.abs(y - this.tornado.y);
        const horizontalStrength = Math.max(0, 1 - Math.abs(dx) / this.radius);
        const verticalStrength = Math.max(0, Math.min(1, (300 - vertical) / 100));
        const strength = Math.pow(horizontalStrength, 1.25) * verticalStrength;
        const away = dx === 0 ? (facingLeft ? -1 : 1) : Math.sign(dx);
        return away * 6.2 * strength;
    },
    update: function (time, delta) {
        this.wind.clear();
        if (!this.tornado?.active) return;
        this.elapsed += Math.min(delta || 16.67, 34);
        const target = this.originX + Math.sin(this.elapsed / 1000 * .7) * 145;
        const floor = this.scene.findGroundY(target, this.floor - 80, this.floor + 140);
        if (floor !== null) {
            this.floor = floor;
            this.tornado.setPosition(target, floor - this.tornado.displayHeight / 2 + 2);
        }
        this.tornado.setVelocity(0, 0);
        const strength = Math.abs(this.windAt(this.scene.player.x, this.scene.player.y));
        if (strength > .4 && !this.warned) {
            this.warned = true;
            this.scene.hint('O vento do tornado empurra-te para longe.');
        }
        if (this.sound) {
            if (strength > .1 && !this.sound.isPlaying) this.sound.play();
            this.sound.setVolume(.65 * Math.sqrt(Math.min(1, strength / 6.2)) * SoundSettings.values.wind);
            if (strength <= .1 && this.sound.isPlaying) this.sound.stop();
        }
        for (const side of [-1, 1]) for (let i=0;i<13;i++) {
            const distance = 55 + ((this.elapsed * (.12 + (i % 3) * .025) + i * 37) % (this.radius - 55));
            const x = this.tornado.x + side * distance;
            const y = this.floor - 24 - (i % 5) * 36;
            const alpha = .48 * (1 - distance / this.radius);
            this.wind.lineStyle(3, 0xd7f0eb, alpha);
            this.wind.lineBetween(x - side * 22, y + 3, x, y);
            this.wind.lineBetween(x, y, x + side * 12, y - 2);
        }
    }
});
