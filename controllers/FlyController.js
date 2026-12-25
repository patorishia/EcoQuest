var FlyController = new Phaser.Class({
    initialize: function FlyController(scene) {
        this.fly = scene.fly;
        this.elapsed = 0;
        this.origin = this.fly ? { x: this.fly.x, y: this.fly.y } : null;
        this.patrolRadius = 270;
        this.patrolCenter = this.origin ? this.origin.x - 100 : 0;
        this.patrolPhase = Math.asin(100 / this.patrolRadius);
        this.trail = scene.add.graphics().setDepth(2);
    },
    patrolTarget: function (seconds) {
        return {
            x: this.patrolCenter + Math.sin(seconds * .52 + this.patrolPhase) * this.patrolRadius,
            y: this.origin.y + Math.sin(seconds * 2.4) * 10
        };
    },
    update: function (time, delta) {
        if (!this.fly?.active) return;
        this.elapsed += Math.min(delta, 34);
        const t = this.elapsed / 1000;
        const target = this.patrolTarget(t);
        const vx = Phaser.Math.Clamp((target.x - this.fly.x) * .08, -2.8, 2.8);
        this.fly.setVelocity(vx, Phaser.Math.Clamp((target.y - this.fly.y) * .08, -1.2, 1.2));
        if (Math.abs(vx) > .3) this.fly.setFlipX(vx < 0);
        this.trail.clear();
        if (Math.abs(vx) > .3) {
            const side = Math.sign(vx);
            this.trail.lineStyle(2, 0xd7e9d8, .38);
            for (let i = 0; i < 3; i++) {
                const tx = this.fly.x - side * (28 + i * 12);
                const ty = this.fly.y + (i - 1) * 7;
                this.trail.lineBetween(tx, ty, tx - side * (8 - i), ty + 1);
            }
        }
    }
});
