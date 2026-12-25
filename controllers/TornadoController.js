var TornadoController = new Phaser.Class({
    initialize: function TornadoController(scene) {
        this.tornado = scene.tornado;
        this.elapsed = 0;
        if (!scene.anims.exists('tornado')) scene.anims.create({
            key: 'tornado', frames: scene.textures.get('tornado').getFrameNames()
                .filter(name => /^tornado-\d+\.png$/.test(name))
                .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]))
                .map(frame => ({ key: 'tornado', frame })),
            frameRate: 5, repeat: -1
        });
    },
    update: function (time, delta) {
        if (!this.tornado?.active) return;
        this.elapsed += delta;
        this.tornado.setVelocityX(Math.floor(this.elapsed / 5000) % 2 ? 5 : -5);
    }
});
