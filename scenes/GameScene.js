var Game = new Phaser.Class({
    Extends: Phaser.Scene,
    initialize: function Game() {
        Phaser.Scene.call(this, { key: 'Game' });
    },

    create: function () {
        this.collectedPackaging = 0;
        this.collectedTrash = 0;
        this.lives = 3;
        this.totalGameTime = 0;
        this.startedAt = null;
        this.invulnerableUntil = 0;
        this.finished = false;
        this.lastHintAt = -Infinity;
        this.yellowFlag = this.greenFlag = this.fly = this.tornado = this.bomb = this.boxExplosive = null;
        this.bombPosition = null;
        for (const [key, prefix, end] of [
            ['Yflag', 'flagYellow', 2], ['Gflag', 'flagGreen', 2], ['box', 'box_', 3]
        ]) {
            if (!this.anims.exists(key)) this.anims.create({
                key,
                frames: this.anims.generateFrameNames(key, { start: 1, end, prefix, suffix: '.png' }),
                frameRate: 5,
                repeat: key === 'box' ? 0 : -1
            });
        }
        const map = this.make.tilemap({ key: 'map' });
        const tiles = map.addTilesetImage('spritesheet', 'tiles', 126, 126);
        const desert = map.addTilesetImage('desert', 'backgroundDesert', 126, 126);
        const grass = map.addTilesetImage('grass', 'backgroundGrass', 126, 126);
        map.createLayer('Background', [desert, grass], 0, 0);
        for (const name of ['Ground', 'Plataforms', 'Box']) {
            const layer = map.createLayer(name, tiles, 0, 0);
            layer.setCollisionByProperty({ colides: true });
            this.matter.world.convertTilemapLayer(layer);
        }
        this.player = this.matter.add.sprite(100, 200, 'player')
            .setScale(0.7).setFixedRotation();
        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceBar = this.cursors.space;
        const objects = map.getObjectLayer('Objects').objects;
        this.totalPackaging = objects.filter(o => o.name === 'packaging').length;
        this.totalTrash = objects.filter(o => o.name === 'trash').length;
        this.createObjectsFromLayer(objects);
        this.playerController = new PlayerController(this);
        this.flyController = new FlyController(this);
        this.tornadoController = new TornadoController(this);
        this.bombController = new BombController(this);
        this.player.play('player-idle');
        this.fly?.play('fly');
        this.tornado?.play('tornado');
        this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
        this.cameras.main.startFollow(this.player);
        this.cameras.main.setZoom(0.5);
        this.matter.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
        this.setupCollisionEvents();
        this.scene.launch('UI');
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            this.scene.stop('UI');
        });
    },

    createObjectsFromLayer: function (objects) {
        const sensor = { isStatic: true, isSensor: true };
        for (const { x, y, name } of objects) {
            let sprite;
            switch (name) {
                case 'packaging':
                    sprite = this.matter.add.sprite(x + 10, y + 30, 'packaging', null, sensor);
                    break;
                case 'trash':
                    sprite = this.matter.add.sprite(x, y, 'garbage', null, sensor);
                    break;
                case 'spike':
                    sprite = this.matter.add.sprite(x + 62, y + 62, 'spike', null, sensor);
                    break;
                case 'box':
                    this.boxExplosive = sprite = this.matter.add.sprite(x + 62, y + 62, 'box');
                    sprite.setStatic(true);
                    break;
                case 'yellowFlag':
                    this.yellowFlag = sprite = this.matter.add.sprite(x + 62, y + 62, 'YflagDown', null, sensor);
                    break;
                case 'greenFlag':
                    this.greenFlag = sprite = this.matter.add.sprite(x + 62, y + 62, 'GflagDown', null, sensor);
                    break;
                case 'fly-spawm':
                    this.fly = sprite = this.matter.add.sprite(x, y, 'fly')
                        .setScale(1.5).setIgnoreGravity(true).setFixedRotation().setSensor(true);
                    break;
                case 'tornado':
                    this.tornado = sprite = this.matter.add.sprite(x, y, 'tornado')
                        .setScale(1.5).setFixedRotation().setSensor(true);
                    break;
                case 'bomb':
                    this.bombPosition = { x: x + 62, y };
                    break;
            }
            if (sprite) sprite.setData('type', name === 'fly-spawm' ? 'fly' : name);
        }
    },

    setupCollisionEvents: function () {
        this.matter.world.on('collisionstart', event => {
            if (this.finished) return;
            for (const { bodyA, bodyB } of event.pairs) {
                const a = bodyA.gameObject || bodyA.parent?.gameObject;
                const b = bodyB.gameObject || bodyB.parent?.gameObject;
                if (a === this.player && b) this.playerController.handleCollision(b);
                else if (b === this.player && a) this.playerController.handleCollision(a);
                if (this.finished) break;
            }
        });
    },

    isGrounded: function () {
        const body = this.player.body;
        if (!body) return false;
        const bounds = body.bounds;
        const bodies = this.matter.world.localWorld.bodies;
        const ray = Phaser.Physics.Matter.Matter.Query.ray(
            bodies,
            { x: bounds.min.x + 8, y: bounds.max.y - 2 },
            { x: bounds.max.x - 8, y: bounds.max.y + 8 },
            6
        );
        return ray.some(hit => {
            const other = hit.body;
            return other !== body && other.isStatic && !other.isSensor;
        });
    },

    hint: function (message) {
        if (this.time.now - this.lastHintAt < 2500) return;
        this.lastHintAt = this.time.now;
        const ui = this.scene.get('UI');
        if (ui.sys.isActive()) ui.showHint(message);
    },

    finish: function (sceneKey) {
        if (this.finished) return;
        this.finished = true;
        this.scene.start(sceneKey, { time: this.totalGameTime });
    },

    update: function (time, delta) {
        if (this.finished) return;
        if (this.startedAt === null && (this.cursors.left.isDown || this.cursors.right.isDown || this.spaceBar.isDown)) {
            this.startedAt = time;
        }
        if (this.startedAt !== null) this.totalGameTime = Math.floor((time - this.startedAt) / 1000);
        this.playerController.update(time, delta);
        this.flyController.update(time, delta);
        this.tornadoController.update(time, delta);
        this.bombController.update(time, delta);
        if (this.yellowFlag && this.collectedPackaging === this.totalPackaging && !this.yellowFlag.getData('raised')) {
            this.yellowFlag.setData('raised', true).play('Yflag');
        }
        if (this.greenFlag && this.collectedTrash === this.totalTrash && !this.greenFlag.getData('raised')) {
            this.greenFlag.setData('raised', true).play('Gflag');
        }
        if (this.yellowFlag && this.collectedPackaging < this.totalPackaging && this.player.x > this.yellowFlag.x) {
            this.player.setPosition(this.yellowFlag.x - 70, this.player.y);
            this.player.setVelocityX(0);
            this.hint('Recolhe todas as embalagens para avançar.');
        }
    }
});
