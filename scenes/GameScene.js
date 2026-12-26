var Game = new Phaser.Class({
    Extends: Phaser.Scene,
    initialize: function Game() { Phaser.Scene.call(this, { key: 'Game' }); },
    create: function () {
        this.recoveryFlagUsed = false;
        this.recoveryFlagInside = false;
        this.recoveryFlagPosition = { x: 5350, y: 930 };
        this.collectedPackaging = 0;
        this.collectedTrash = 0;
        this.lives = 3;
        this.totalGameTime = 0;
        this.startedAt = null;
        this.invulnerableUntil = 0;
        this.finished = false;
        this.celebrating = false;
        this.victoryTransitioning = false;
        this.lastHintAt = -Infinity;
        this.nearHazard = null;
        this.firstFlagMessageShown = false;
        this.secondStageUnlocked = false;
        this.passedTunnel = false;
        this.springHintShown = false;
        this.hazards = [];
        this.lastRegrowth = -1;
        this.floraTween = null;
        this.cameraLead = 0;
        this.regrowth = [];
        this.yellowFlag = this.greenFlag = this.fly = this.tornado = this.boxExplosive = null;
        this.bombPosition = null;
        this.spring = this.springVisual = null;
        this.isSmall = false;
        this.shrinkUntil = 0;
        const map = this.make.tilemap({ key: 'map' });
        const tiles = map.addTilesetImage('spritesheet', 'tiles', 126, 126);
        const desert = map.addTilesetImage('desert', 'backgroundDesert', 126, 126);
        const grass = map.addTilesetImage('grass', 'backgroundGrass', 126, 126);
        map.createLayer('Background', [desert, grass], 0, 0).setDepth(-30);
        for (const name of ['Ground', 'Plataforms', 'Box']) {
            const layer = map.createLayer(name, tiles, 0, 0).setDepth(-20);
            layer.setCollisionByProperty({ colides: true });
            this.matter.world.convertTilemapLayer(layer);
            if (name !== 'Ground') continue;
            layer.forEachTile(tile => {
                if (tile.index < 0 || !tile.properties.colides) return;
                const above = layer.getTileAt(tile.x, tile.y - 1);
                if (above && above.index >= 0) return;
                if ((tile.x * 13 + tile.y * 11) % 3 !== 0) return;
                const variant = Math.abs(tile.x * 17 + tile.y * 7) % 4;
                this.regrowth.push(this.add.image(tile.pixelX + 30 + variant * 19, tile.pixelY + 3, 'eco-flora-' + variant)
                    .setOrigin(.5, 1).setDepth(-4).setAlpha(0));
                if (tile.pixelX > 6500 && tile.x % 2 === 0) {
                    this.regrowth.push(this.add.image(tile.pixelX + 65, tile.pixelY + 4, 'eco-tree')
                        .setOrigin(.5, 1).setScale(1.7).setDepth(-25).setAlpha(0));
                }
            });
        }
        this.terrainBodies = this.matter.world.localWorld.bodies.filter(body => body.isStatic && !body.isSensor);
        // Match the collider to the visible underside of the original tunnel tiles.
        const tunnelCeiling = this.matter.add.rectangle(6489, 352, 378, 52, { isStatic: true });
        this.terrainBodies.push(tunnelCeiling);
        this.updateAtmosphere = EcoVisuals.atmosphere(this);
        this.player = this.matter.add.sprite(100, 930, 'player')
            .setScale(.7).setRectangle(56, 128, { chamfer: { radius: 9 } })
            .setFixedRotation().setFriction(0).setFrictionStatic(0).setFrictionAir(.01).setBounce(0).setDepth(5);
        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceBar = this.cursors.space;
        this.escapeKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
        const objects = map.getObjectLayer('Objects').objects;
        this.totalPackaging = objects.filter(o => o.name === 'packaging').length;
        this.totalTrash = objects.filter(o => o.name === 'trash').length;
        this.createObjectsFromLayer(objects);
        this.createShrinkPotion();
        this.createRecoveryFlag();
        for (const [key, prefix, end] of [['Yflag','flagYellow',2],['Gflag','flagGreen',2],['box','box_',3]]) {
            if (!this.anims.exists(key)) this.anims.create({
                key, frames: this.anims.generateFrameNames(key, { start: 1, end, prefix, suffix: '.png' }),
                frameRate: 5, repeat: key === 'box' ? 0 : -1
            });
        }
        if (!this.anims.exists('fly')) this.anims.create({
            key: 'fly', frames: this.anims.generateFrameNames('fly', { start: 1, end: 2, prefix: 'fly_', suffix: '.png' }),
            frameRate: 10, repeat: -1
        });
        if (!this.anims.exists('tornado')) this.anims.create({
            key: 'tornado', frames: this.textures.get('tornado').getFrameNames()
                .filter(name => /^tornado-\d+\.png$/.test(name))
                .sort((a,b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]))
                .map(frame => ({ key: 'tornado', frame })), frameRate: 8, repeat: -1
        });
        this.playerController = new PlayerController(this);
        this.flyController = new FlyController(this);
        this.tornadoController = new TornadoController(this);
        this.bombController = new BombController(this);
        this.ambientAudio = new AmbientAudioController(this);
        this.player.play('player-idle');
        this.fly?.play('fly');
        this.tornado?.play('tornado');
        this.levelSize = { width: map.widthInPixels, height: map.heightInPixels };
        this.cameras.main.setBounds(0, 0, this.yellowFlag ? this.yellowFlag.x + 65 : map.widthInPixels, map.heightInPixels);
        this.cameras.main.startFollow(this.player, true, .12, .12);
        this.cameras.main.setZoom(.8);
        this.matter.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
        this.setupCollisionEvents();
        this.scene.launch('UI');
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scene.stop('UI'));
    },
    createObjectsFromLayer: function (objects) {
        const sensor = { isStatic: true, isSensor: true };
        for (const { x, y, name, width, height } of objects) {
            let sprite;
            switch (name) {
                case 'packaging': sprite = this.matter.add.sprite(x + 10, y + 30, 'packaging', null, sensor); break;
                case 'trash': sprite = this.matter.add.sprite(x, y, 'garbage', null, sensor); break;
                case 'spike': sprite = this.matter.add.sprite(x + 62, y + 62, 'spike', null, sensor); break;
                case 'jump': {
                    const centerX = x + (width || 134) / 2;
                    const bottom = y + (height || 124);
                    this.springVisual = this.add.image(centerX, bottom, 'eco-spring').setOrigin(.5, 1).setDepth(2);
                    this.spring = sprite = this.matter.add.sprite(centerX, bottom - 32, 'eco-spring', null, sensor)
                        .setVisible(false);
                    break;
                }
                case 'box':
                    this.boxExplosive = sprite = this.matter.add.sprite(x + 62, y + 62, 'box');
                    sprite.setStatic(true); break;
                case 'yellowFlag': this.yellowFlag = sprite = this.matter.add.sprite(x + 62, y + 62, 'YflagDown', null, sensor); break;
                case 'greenFlag': this.greenFlag = sprite = this.matter.add.sprite(x + 62, y + 62, 'GflagDown', null, sensor); break;
                case 'fly-spawm':
                    this.fly = sprite = this.matter.add.sprite(x, y, 'fly')
                        .setScale(1.5).setIgnoreGravity(true).setFixedRotation().setSensor(true); break;
                case 'tornado':
                    this.tornado = sprite = this.matter.add.sprite(x, y, 'tornado')
                        .setScale(1.5).setIgnoreGravity(true).setFixedRotation().setSensor(true); break;
                case 'bomb': this.bombPosition = { x: x + 62, y }; break;
            }
            if (sprite) {
                sprite.setDepth(3).setData('type', name === 'fly-spawm' ? 'fly' : name);
                if (['spike', 'fly-spawm', 'tornado', 'box'].includes(name)) this.hazards.push(sprite);
            }
        }
    },
    createRecoveryFlag: function () {
        this.recoveryFlagArt = this.add.graphics().setDepth(3);
        const x = this.recoveryFlagPosition.x;
        this.recoveryFlagLabel = this.add.text(x + 24, 878, 'BANDEIRA DE VIDAS', {
            fontFamily: 'Arial', fontSize: '22px', fontStyle: 'bold', color: '#fff2df',
            backgroundColor: '#603e50', padding: { x: 10, y: 6 }
        }).setOrigin(.5, 1).setDepth(4);
        this.drawRecoveryFlag();
    },
    drawRecoveryFlag: function () {
        const x = this.recoveryFlagPosition.x;
        const art = this.recoveryFlagArt.clear();
        const color = this.recoveryFlagUsed ? 0x82918d : 0xe87580;
        art.fillStyle(color, .3).fillEllipse(x, 1005, 64, 13);
        art.fillStyle(0x293d48).fillRoundedRect(x - 5, 897, 10, 106, 3);
        art.fillStyle(0xb7c9c4).fillRect(x - 2, 899, 4, 99);
        art.fillStyle(0xf1c77d).fillCircle(x, 896, 7);
        art.fillStyle(color).fillRoundedRect(x + 4, 904, 68, 43, 5);
        art.fillStyle(this.recoveryFlagUsed ? 0x566967 : 0xb94f63).fillRect(x + 4, 939, 65, 6);
        art.fillStyle(0xffe6dc).fillCircle(x + 30, 918, 8).fillCircle(x + 43, 918, 8);
        art.fillTriangle(x + 22, 919, x + 51, 919, x + 36.5, 936);
        art.fillStyle(0x293d48).fillRoundedRect(x - 18, 998, 36, 7, 3);
        this.recoveryFlagLabel.setText(this.recoveryFlagUsed ? 'BANDEIRA USADA' : 'BANDEIRA DE VIDAS');
    },
    useRecoveryFlag: function () {
        if (this.recoveryFlagUsed) return;
        if (this.lives >= 3) {
            this.hint('Vidas completas. A bandeira fica disponível.');
            return;
        }
        this.recoveryFlagUsed = true;
        this.lives = 3;
        this.drawRecoveryFlag();
        this.sound.play('popSound');
        const ui = this.scene.get('UI');
        if (ui.sys.isActive()) ui.showStage('Vidas recuperadas!', 'A bandeira já foi utilizada.');
    },
    createShrinkPotion: function () {
        this.potionGlow = this.add.circle(6050, 598, 34, 0xb58aff, .22).setDepth(2);
        this.potion = this.matter.add.sprite(6050, 598, 'eco-shrink-potion', null, { isStatic: true, isSensor: true })
            .setScale(1.2).setDepth(3).setData('type', 'shrinkPotion');
        this.tweens.add({ targets: this.potionGlow, alpha: .55, scale: 1.18, duration: 750,
            yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    },
    drinkPotion: function () {
        if (this.isSmall || !this.potion?.active) return;
        this.isSmall = true;
        this.shrinkUntil = this.time.now + 3000;
        this.resizePlayer(true);
        this.potion.destroy();
        this.tweens.killTweensOf(this.potionGlow);
        this.potionGlow.destroy();
        this.sound.play('popSound');
        this.hint('Poção de redução! Tens 3 segundos para passar.');
    },
    resizePlayer: function (small) {
        const player = this.player;
        const bottom = player.y + (small ? 64 : 32);
        const velocity = { x: player.body.velocity.x, y: player.body.velocity.y };
        player.setScale(small ? .35 : .7);
        player.setPosition(player.x, bottom - (small ? 64 : 128) / 2).setVelocity(velocity.x, velocity.y);
    },
    canGrow: function () {
        const x = this.player.x, bottom = this.player.y + 32;
        return !this.terrainBodies.some(body => {
            const t = body.bounds;
            return t.min.x < x + 28 && t.max.x > x - 28 &&
                t.min.y < bottom - 3 && t.max.y > bottom - 128;
        });
    },
    setupCollisionEvents: function () {
        this.matter.world.on('collisionstart', event => {
            if (this.finished || this.celebrating) return;
            for (const { bodyA, bodyB } of event.pairs) {
                const a = bodyA.gameObject || bodyA.parent?.gameObject;
                const b = bodyB.gameObject || bodyB.parent?.gameObject;
                if (a === this.player && b) this.playerController.handleCollision(b);
                else if (b === this.player && a) this.playerController.handleCollision(a);
                if (this.finished || this.celebrating) break;
            }
        });
    },
    animateSpring: function () {
        if (!this.springVisual?.active) return;
        this.tweens.killTweensOf(this.springVisual);
        this.springVisual.setScale(1);
        this.tweens.add({ targets: this.springVisual, scaleY: .55, duration: 85, yoyo: true, ease: 'Sine.InOut' });
        this.sound.play('popSound', { volume: .45, rate: 1.35 });
    },
    isGrounded: function () {
        const body = this.player.body;
        if (!body || body.velocity.y < -1) return false;
        const bounds = body.bounds;
        const bodies = this.matter.world.localWorld.bodies.filter(other =>
            other !== body && other.isStatic && !other.isSensor &&
            other.bounds.max.x >= bounds.min.x && other.bounds.min.x <= bounds.max.x &&
            other.bounds.max.y >= bounds.max.y - 3 && other.bounds.min.y <= bounds.max.y + 9
        );
        const x = (bounds.min.x + bounds.max.x) / 2;
        return bodies.length > 0 && [-15, 15].some(offset => Phaser.Physics.Matter.Matter.Query.ray(
            bodies, { x: x + offset, y: bounds.max.y - 3 }, { x: x + offset, y: bounds.max.y + 9 }, 4
        ).length > 0);
    },
    isBlockedOnSide: function (direction) {
        const b = this.player.body.bounds;
        const edge = direction > 0 ? b.max.x : b.min.x;
        return this.terrainBodies.some(body => {
            const t = body.bounds;
            return t.min.y < b.max.y - 12 && t.max.y > b.min.y + 12 &&
                (direction > 0 ? t.min.x >= edge - 5 && t.min.x <= edge + 5 :
                    t.max.x <= edge + 5 && t.max.x >= edge - 5);
        });
    },
    landEffect: function (speed) {
        const x = this.player.x;
        const y = this.player.body.bounds.max.y;
        const dust = this.add.graphics().setDepth(4);
        dust.fillStyle(0xd5b586, .65);
        for (let i = 0; i < 6; i++) {
            const side = i % 2 ? 1 : -1;
            dust.fillEllipse(x + side * (12 + i * 4), y - 2 - i % 3 * 3, 5 + i % 3 * 3, 4);
        }
        this.tweens.add({ targets: dust, y: -Math.min(14, speed), alpha: 0, duration: 300,
            onComplete: () => dust.destroy() });
    },
    findGroundY: function (x, minY, maxY) {
        let floor = Infinity;
        for (const body of this.terrainBodies) {
            const b = body.bounds;
            if (x >= b.min.x && x <= b.max.x && b.min.y >= minY && b.min.y <= maxY) {
                floor = Math.min(floor, b.min.y);
            }
        }
        return Number.isFinite(floor) ? floor : null;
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
    beginVictory: function () {
        if (this.finished || this.celebrating) return;
        this.celebrating = true;
        const player = this.player;
        const landingX = this.greenFlag.x - 230;
        const floor = this.findGroundY(landingX, player.y - 20, player.y + 250) ?? (player.y + 64);
        const halfHeight = this.isSmall ? 32 : 64;
        const groundY = floor - halfHeight;
        player.setVelocity(0, 0).setStatic(true);
        const ui = this.scene.get('UI');
        if (ui.sys.isActive()) ui.showVictoryBadge();
        this.ambientAudio.suspend();
        this.sound.stopAll();
        this.cinematicAudio = new SceneAudio(this);
        this.cinematicAudio.victoryCue('badge');
        this.sound.play('victorySound', { volume: SoundSettings.values.cinema });
        const ship = this.add.image(landingX + 260, floor - 550, 'eco-ship').setScale(.9).setDepth(4);
        const settle = { x: player.x, y: player.y };
        this.tweens.add({
            targets: settle, y: groundY, duration: 450, ease: 'Sine.InOut',
            onUpdate: () => player.setPosition(settle.x, settle.y)
        });
        this.tweens.add({
            targets: ship, x: landingX, y: floor - 67, duration: 2000, delay: 500, ease: 'Sine.InOut',
            onComplete: () => {
                this.cinematicAudio.victoryCue('landing');
                const walk = { x: player.x };
                player.setFlipX(true).play('player-walk', true);
                this.tweens.add({
                    targets: walk, x: landingX, duration: Math.max(900, Math.abs(walk.x - landingX) * 5),
                    ease: 'Linear', onUpdate: () => player.setPosition(walk.x, groundY),
                    onComplete: () => {
                        this.cinematicAudio.victoryCue('boarding');
                        const jump = { t: 0 };
                        this.tweens.add({
                            targets: jump, t: 1, duration: 850, ease: 'Sine.InOut',
                            onUpdate: () => {
                                player.setPosition(landingX - 18 * jump.t,
                                    groundY - 55 * jump.t - Math.sin(jump.t * Math.PI) * 28);
                                player.setAlpha(1 - jump.t);
                            },
                            onComplete: () => {
                                this.cinematicAudio.victoryCue('launch');
                                player.setVisible(false);
                                this.cameras.main.stopFollow();
                                this.tweens.add({ targets: ship, x: landingX + 100, y: floor - 600,
                                    scaleX: .55, scaleY: .55, duration: 2400, ease: 'Cubic.In',
                                    onComplete: () => this.completeVictory() });
                            }
                        });
                    }
                });
            }
        });
    },
    completeVictory: function () {
        if (this.victoryTransitioning) return;
        this.victoryTransitioning = true;
        this.tweens.killAll();
        this.cameras.main.stopFollow().fadeOut(600, 16, 29, 42);
        this.time.delayedCall(650, () => {
            this.finished = true;
            this.scene.start('Victory', { cinematicComplete: true, time: this.totalGameTime });
        });
    },
    unlockSecondStage: function () {
        if (!this.secondStageUnlocked) {
            this.secondStageUnlocked = true;
            this.cameras.main.setBounds(0, 0, this.levelSize.width, this.levelSize.height);
        }
        if (this.firstFlagMessageShown) return;
        const ui = this.scene.get('UI');
        if (ui.sys.isActive()) {
            this.firstFlagMessageShown = true;
            ui.showStage('Primeira etapa concluída!', 'O caminho está aberto. Continua até à bandeira verde.');
        }
    },
    update: function (time, delta) {
        if (this.finished) return;
        if (this.celebrating) {
            if (Phaser.Input.Keyboard.JustDown(this.escapeKey)) this.completeVictory();
            return;
        }
        if (Phaser.Input.Keyboard.JustDown(this.escapeKey)) { this.finish('Menu'); return; }
        const atRecoveryFlag = this.secondStageUnlocked && !this.recoveryFlagUsed &&
            Math.abs(this.player.x - this.recoveryFlagPosition.x) < 55 &&
            Math.abs(this.player.y - this.recoveryFlagPosition.y) < 100;
        if (atRecoveryFlag && !this.recoveryFlagInside) this.useRecoveryFlag();
        this.recoveryFlagInside = atRecoveryFlag;
        if (this.isSmall && time >= this.shrinkUntil && this.canGrow()) {
            this.resizePlayer(false);
            this.isSmall = false;
        }
        const total = this.totalPackaging + this.totalTrash;
        const progress = total ? (this.collectedPackaging + this.collectedTrash) / total : 1;
        if (this.player.x > 6678) this.passedTunnel = true;
        this.ambientAudio.update(time, progress);
        this.updateAtmosphere(time, progress, this.secondStageUnlocked);
        if (progress !== this.lastRegrowth) {
            this.lastRegrowth = progress;
            const flora = Math.max(0, Math.min(1, (progress - .25) / .6));
            this.floraTween?.stop();
            if (this.regrowth.length) {
                this.floraTween = this.tweens.add({
                    targets: this.regrowth, alpha: flora, duration: 700, ease: 'Sine.InOut'
                });
            }
        }
        if (this.startedAt === null && (this.cursors.left.isDown || this.cursors.right.isDown || this.spaceBar.isDown)) this.startedAt = time;
        if (this.startedAt !== null) this.totalGameTime = Math.floor((time - this.startedAt) / 1000);
        this.tornadoController.update(time, delta);
        this.playerController.update(time, delta);
        const leadTarget = this.playerController.runVelocity * 9;
        this.cameraLead += (leadTarget - this.cameraLead) * Math.min(1, (delta || 16.67) / 180);
        this.cameras.main.setFollowOffset(-this.cameraLead, 0);
        this.flyController.update(time, delta);
        this.bombController.update(time, delta);
        if (this.spring && !this.springHintShown &&
            Math.abs(this.player.x - this.spring.x) < 280 && Math.abs(this.player.y - this.spring.y) < 220) {
            this.springHintShown = true;
            this.hint('A mola dá um salto mais alto. Cai sobre ela para ganhar impulso.');
        }
        const hazard = this.hazards.find(object => object.active &&
            Math.abs(object.x - this.player.x) < 180 && Math.abs(object.y - this.player.y) < 135);
        if (hazard && hazard !== this.nearHazard) {
            const warnings = { spike: 'Atenção aos espinhos!', fly: 'A mosca anda de um lado para o outro.',
                tornado: 'O vento do tornado empurra-te para longe.', box: 'A caixa pode explodir!' };
            this.hint(warnings[hazard.getData('type')] || 'Atenção ao perigo!');
        }
        this.nearHazard = hazard || null;
        if (this.yellowFlag && this.collectedPackaging === this.totalPackaging && !this.yellowFlag.getData('raised')) {
            this.yellowFlag.setData('raised', true).play('Yflag');
        }
        if (this.yellowFlag && !this.firstFlagMessageShown &&
            this.player.x >= this.yellowFlag.x - 150 && this.player.x <= this.yellowFlag.x + 100) {
            if (this.collectedPackaging === this.totalPackaging) {
                this.unlockSecondStage();
            } else if (this.collectedPackaging < this.totalPackaging) {
                this.hint('Faltam embalagens nesta etapa. Recolhe-as para avançar.');
            }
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
