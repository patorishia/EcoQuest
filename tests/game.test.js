const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');

function loadClass(file, name) {
    const Phaser = {
        Class: function (definition) {
            const Constructor = definition.initialize;
            Object.assign(Constructor.prototype, definition);
            return Constructor;
        },
        Scene: function () {},
        Input: { Keyboard: { JustDown: key => !!key.justDown, JustUp: key => !!key.justUp } }
    };
    const context = vm.createContext({ Phaser });
    vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context);
    return context[name];
}

function existsWithExactCase(relative) {
    let dir = root;
    for (const part of relative.split('/')) {
        if (!fs.readdirSync(dir).includes(part)) return false;
        dir = path.join(dir, part);
    }
    return true;
}

test('todos os recursos carregados existem com a capitalização correta', () => {
    const loader = fs.readFileSync(path.join(root, 'scenes/LoadingGameScene.js'), 'utf8');
    const assets = [...loader.matchAll(/'(Assets\/[^']+)'/g)].map(match => match[1]);
    assert.ok(assets.length > 10);
    for (const asset of assets) assert.ok(existsWithExactCase(asset), asset);
});

test('o mapa contém os objetivos e camadas esperados', () => {
    const map = JSON.parse(fs.readFileSync(path.join(root, 'Assets/Map/mapaTeste7.json')));
    for (const name of ['Background', 'Ground', 'Plataforms', 'Box', 'Objects']) {
        assert.ok(map.layers.some(layer => layer.name === name), name);
    }
    const objects = map.layers.find(layer => layer.name === 'Objects').objects;
    assert.ok(objects.some(o => o.name === 'packaging'));
    assert.ok(objects.some(o => o.name === 'trash'));
    assert.ok(objects.some(o => o.name === 'greenFlag'));
});

test('os atlas usados pelo carregador têm frames válidos', () => {
    const expected = {
        PlayerSprite: ['4.png', '5.png', '6.png', '7.png'],
        FlySprite: ['fly_1.png', 'fly_2.png'],
        TornadoSprite: ['tornado-1.png'],
        bombSprite: ['bomb1.png', 'bomb2.png'],
        explosionSprite: ['explosion_0.png', 'explosion_9.png'],
        boxSprite: ['box_1.png', 'box_3.png'],
        yellowFlagSprite: ['flagYellow1.png', 'flagYellow2.png'],
        greenFlagSprite: ['flagGreen1.png', 'flagGreen2.png']
    };
    for (const [atlas, names] of Object.entries(expected)) {
        const data = JSON.parse(fs.readFileSync(path.join(root, 'Assets/Sprites', atlas + '.json')));
        for (const name of names) assert.ok(data.frames.some(frame => frame.filename === name), atlas + ': ' + name);
    }
});

test('colisões funcionam nas duas ordens e ignoram pares sem jogador', () => {
    const Game = loadClass('scenes/GameScene.js', 'Game');
    const game = new Game();
    let callback;
    const player = {};
    const item = {};
    const hits = [];
    game.player = player;
    game.playerController = { handleCollision: o => hits.push(o) };
    game.matter = { world: { on: (event, fn) => { callback = fn; } } };
    game.setupCollisionEvents();
    callback({ pairs: [
        { bodyA: { gameObject: player }, bodyB: { gameObject: item } },
        { bodyA: { gameObject: item }, bodyB: { parent: { gameObject: player } } },
        { bodyA: { gameObject: item }, bodyB: { gameObject: {} } }
    ] });
    assert.deepEqual(hits, [item, item]);
});

test('dano respeita a invulnerabilidade e termina o jogo sem vidas', () => {
    const Player = loadClass('controllers/PlayerController.js', 'PlayerController');
    const scene = {
        lives: 3, invulnerableUntil: 0, time: { now: 100, delayedCall() {} },
        finish(key) { this.finished = true; this.result = key; },
        anims: { exists: () => true }
    };
    scene.player = { setAlpha() {} };
    const controller = new Player(scene);
    controller.loseLife(1);
    controller.loseLife(1);
    assert.equal(scene.lives, 2);
    scene.time.now = 1700;
    controller.loseLife(2);
    assert.equal(scene.lives, 0);
    assert.equal(scene.result, 'GameOver');
});

test('movimento acelera gradualmente e aceita saltos logo após sair da plataforma', () => {
    const Player = loadClass('controllers/PlayerController.js', 'PlayerController');
    let grounded = true;
    const player = {
        body: { velocity: { x: 0, y: 0 } },
        texture: { key: 'eco-hero-0' },
        setVelocityX(x) { this.body.velocity.x = x; },
        setVelocityY(y) { this.body.velocity.y = y; },
        setFlipX() {},
        setTexture(key) { this.texture.key = key; },
        play(key) { this.animation = key; }
    };
    const scene = {
        player, cursors: { left: { isDown: false }, right: { isDown: true } },
        spaceBar: {}, isGrounded: () => grounded, anims: { exists: () => true }
    };
    const controller = new Player(scene);
    controller.update(0, 16.67);
    assert.ok(player.body.velocity.x > 0 && player.body.velocity.x < 8.5);
    grounded = false;
    scene.spaceBar.justDown = true;
    controller.update(16.67, 16.67);
    assert.equal(player.body.velocity.y, -15.5);
    scene.spaceBar.justDown = false;
    scene.spaceBar.justUp = true;
    controller.update(33.34, 16.67);
    assert.ok(player.body.velocity.y > -15.5);
});

test('o vento afasta o jogador dos dois lados e desaparece fora do alcance', () => {
    const Tornado = loadClass('controllers/TornadoController.js', 'TornadoController');
    const tornado = Object.create(Tornado.prototype);
    tornado.radius = 520;
    tornado.tornado = { active: true, x: 1000, y: 800 };
    const near = tornado.windAt(1100, 800);
    const far = tornado.windAt(1450, 800);
    assert.ok(near > far && far > 0);
    assert.ok(tornado.windAt(900, 800) < 0);
    assert.equal(tornado.windAt(1600, 800), 0);
    assert.equal(tornado.windAt(1100, 1200), 0);
});

test('o vento move o jogador mesmo sem input e deixa de o empurrar ao sair', () => {
    const Player = loadClass('controllers/PlayerController.js', 'PlayerController');
    const player = {
        x: 100, y: 100, body: { velocity: { x: 0, y: 0 } },
        setVelocityX(x) { this.body.velocity.x = x; }, setFlipX() {}, play() {}
    };
    let wind = 5;
    const scene = {
        player, cursors: { left: { isDown: false }, right: { isDown: false } },
        spaceBar: {}, isGrounded: () => true, anims: { exists: () => true },
        tornadoController: { windAt: () => wind }
    };
    const controller = new Player(scene);
    controller.update(0, 16.67);
    assert.ok(player.body.velocity.x > 0);
    wind = 0;
    for (let i=0; i<60; i++) controller.update(i * 16.67, 16.67);
    assert.ok(Math.abs(player.body.velocity.x) < .001);
});

test('a mola impulsiona o jogador ao cair sobre ela', () => {
    const Player = loadClass('controllers/PlayerController.js', 'PlayerController');
    let bounces = 0;
    const player = {
        body: { velocity: { y: 3 }, bounds: { max: { y: 955 } } },
        setVelocityY(y) { this.body.velocity.y = y; }
    };
    const scene = {
        player, cursors: {}, spaceBar: {}, anims: { exists: () => true },
        time: { now: 100 }, animateSpring() { bounces++; }
    };
    const spring = { active: true, getData: () => 'jump', body: { bounds: { min: { y: 944 } } } };
    const controller = new Player(scene);
    controller.handleCollision(spring);
    assert.equal(player.body.velocity.y, -22);
    assert.equal(bounces, 1);
    controller.handleCollision(spring);
    assert.equal(bounces, 1);
});

test('a mosca percorre uma zona larga e regressa ao ponto inicial', () => {
    const Fly = loadClass('controllers/FlyController.js', 'FlyController');
    const fly = new Fly({
        fly: { x: 6009, y: 300 },
        add: { graphics: () => ({ setDepth() { return this; } }) }
    });
    const period = 2 * Math.PI / .52;
    const positions = Array.from({ length: 121 }, (_, i) => fly.patrolTarget(i * period / 120).x);
    assert.ok(Math.max(...positions) - Math.min(...positions) > 530);
    assert.ok(Math.abs(positions[0] - 6009) < .001);
    assert.ok(Math.abs(positions[120] - 6009) < .001);
    assert.ok(Math.max(...positions) < 6190);
});

test('a poção preserva os pés e impede crescer sob o teto do túnel', () => {
    const Game = loadClass('scenes/GameScene.js', 'Game');
    const game = new Game();
    const player = {
        x: 6400, y: 440, body: { velocity: { x: 2, y: 1 } },
        setScale(scale) { this.scale = scale; return this; },
        setPosition(x, y) { this.x = x; this.y = y; return this; },
        setVelocity(x, y) { this.body.velocity = { x, y }; return this; }
    };
    game.player = player;
    game.terrainBodies = [{ bounds: { min: { x: 6300, y: 326 }, max: { x: 6678, y: 378 } } }];
    game.resizePlayer(true);
    assert.equal(player.y, 472);
    assert.equal(player.scale, .35);
    assert.equal(game.canGrow(), false);
    player.x = 7000;
    assert.equal(game.canGrow(), true);
    game.resizePlayer(false);
    assert.equal(player.y, 440);
    assert.equal(player.scale, .7);
});

test('a bandeira recupera as vidas uma vez e fica disponível se já estiverem completas', () => {
    const Game = loadClass('scenes/GameScene.js', 'Game');
    const game = new Game();
    Object.assign(game, {
        lives: 3, recoveryFlagUsed: false, hint() {}, drawRecoveryFlag() {},
        sound: { play() {} }, scene: { get: () => ({ sys: { isActive: () => false } }) }
    });
    game.useRecoveryFlag();
    assert.equal(game.recoveryFlagUsed, false);
    game.lives = 1;
    game.useRecoveryFlag();
    assert.equal(game.lives, 3);
    assert.equal(game.recoveryFlagUsed, true);
    game.lives = 2;
    game.useRecoveryFlag();
    assert.equal(game.lives, 2);
});

test('os sons locais desaparecem fora do alcance', () => {
    const Ambient = loadClass('controllers/AmbientAudioController.js', 'AmbientAudioController');
    const audio = Object.create(Ambient.prototype);
    assert.equal(audio.proximity(0, 0, 0, 0, 430), 1);
    assert.equal(audio.proximity(500, 0, 0, 0, 430), 0);
    assert.ok(audio.proximity(200, 0, 0, 0, 430) < audio.proximity(50, 0, 0, 0, 430));
    assert.equal(audio.stormProximity(2450), 1);
    assert.equal(audio.stormProximity(8000), 0);
});
