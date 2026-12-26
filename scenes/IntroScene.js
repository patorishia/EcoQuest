var Intro = new Phaser.Class({
    Extends: Phaser.Scene,
    initialize: function Intro() { Phaser.Scene.call(this, { key: 'Intro' }); },
    create: function () {
        this.page = 0;
        this.storyAudio = new SceneAudio(this);
        this.leaving = false;
        this.pages = [
            ['01 · ÓRBITA DA TERRA', 'Uma nave fora de controlo',
                'Durante uma viagem pelo espaço, a nave de um pequeno alienígena sofreu uma avaria e começou a cair em direção à Terra.'],
            ['02 · IMPACTO', 'Um planeta em perigo',
                'A nave caiu num deserto de pedra. O lixo e as embalagens abandonadas pelos humanos tinham degradado o ambiente. Tempestades violentas atravessavam o planeta.'],
            ['03 · MISSÃO', 'Reciclar para regressar',
                'O reciclador da nave transforma plástico em peças e energia para sondas ambientais. Recolhe as embalagens e o lixo para recuperar a vegetação e poder voltar ao espaço.']
        ];
        this.storyRain = null;
        this.drawPage();
        this.onNext = event => { if (!event?.repeat) this.nextPage(); };
        this.onBack = event => { if (!event?.repeat && this.page > 0) { this.page--; this.drawPage(); } };
        this.onSkip = () => this.startGame();
        this.input.keyboard.on('keydown-ENTER', this.onNext);
        this.input.keyboard.on('keydown-RIGHT', this.onNext);
        this.input.keyboard.on('keydown-LEFT', this.onBack);
        this.input.keyboard.on('keydown-ESC', this.onSkip);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            this.input.keyboard.off('keydown-ENTER', this.onNext);
            this.input.keyboard.off('keydown-RIGHT', this.onNext);
            this.input.keyboard.off('keydown-LEFT', this.onBack);
            this.input.keyboard.off('keydown-ESC', this.onSkip);
        });
    },
    startGame: function () {
        if (this.leaving) return;
        this.leaving = true;
        this.scene.start('Game', {});
    },
    nextPage: function () {
        if (this.leaving) return;
        if (this.page === this.pages.length - 1) this.startGame();
        else { this.page++; this.drawPage(); }
    },
    drawPage: function () {
        this.storyAudio.storyPage(this.page);
        this.tweens.killAll();
        this.children.list.slice().forEach(object => object.destroy());
        this.storyRain = null;
        if (this.page === 0) {
            this.add.image(0, 0, 'eco-story-space').setOrigin(0).setDisplaySize(1000, 420);
            const trail = this.add.graphics().setDepth(1);
            const ship = this.add.image(320, 112, 'eco-ship').setScale(.7).setAngle(8).setDepth(2);
            this.tweens.add({
                targets: ship, x: 760, y: 250, angle: 35, duration: 2600,
                repeat: -1, repeatDelay: 700, ease: 'Cubic.In',
                onRepeat: () => ship.setPosition(320, 112).setAngle(8)
            });
            this.storyTrail = { ship, trail };
        } else {
            this.storyTrail = null;
            EcoVisuals.mapPreview(this, this.page === 2 ? 7500 : 0, -370);
            if (this.page === 1) {
                this.add.graphics().setDepth(-10).fillStyle(0x364b59, .36).fillRect(0, 0, 1000, 420);
                this.storyRain = this.add.graphics().setDepth(3);
                const ship = this.add.image(865, 60, 'eco-ship').setScale(.65).setAngle(-12).setDepth(1);
                this.tweens.add({ targets: ship, x: 765, y: 320, angle: 18, duration: 1800, ease: 'Cubic.In' });
                const dust = this.add.graphics().setDepth(2).setAlpha(0);
                dust.fillStyle(0xd0a47b,.6);
                for(let i=0;i<12;i++) dust.fillCircle(700+i*12,366-Math.sin(i*.8)*8,5+i%4);
                this.tweens.add({ targets: dust, alpha: 1, duration: 300, delay: 1700 });
                const alien = this.add.sprite(620, 320, 'player', '5.png').setScale(.78).setAlpha(0).setDepth(2);
                this.tweens.add({ targets: alien, alpha: 1, duration: 350, delay: 1500 });
            } else {
                const sun = this.add.graphics().setDepth(-24);
                sun.fillStyle(0xffdf83, .25).fillCircle(900, 65, 48);
                sun.fillStyle(0xffe6a3, .95).fillCircle(900, 65, 26);
                for (let x = 570; x < 1000; x += 65) {
                    this.add.image(x, 390, 'eco-tree').setOrigin(.5, 1).setScale(1.05).setDepth(-25);
                }
                this.add.image(850, 150, 'eco-ship').setScale(.64).setDepth(1);
                const beam=this.add.graphics().setDepth(1);
                beam.lineStyle(2,0xa9e5a5,.65).lineBetween(625,342,838,187);
                this.add.sprite(690, 315, 'player', '5.png').setScale(.78).setDepth(2);
                for (let i = 0; i < 3; i++) {
                    const bottle = this.add.image(600 + i * 15, 350 + i * 8, 'packaging').setScale(.32).setDepth(3);
                    this.tweens.add({
                        targets: bottle, x: 840, y: 160, alpha: .15, angle: 40,
                        duration: 1300, delay: i * 330, repeat: -1, ease: 'Sine.InOut'
                    });
                }
            }
        }
        const [chapter, title, body] = this.pages[this.page];
        const panel = this.add.graphics().setDepth(10);
        panel.fillStyle(0x173b40).fillRect(0, 420, 1000, 180);
        panel.fillStyle(0x80b699).fillRect(0, 420, 1000, 3);
        const label = { fontFamily: 'Arial', fontSize: '15px', color: '#b9df78', fontStyle: 'bold' };
        this.add.text(28, 430, chapter, label).setDepth(11);
        this.add.text(28, 450, title, { fontFamily: 'Arial', fontSize: '26px', color: '#fff2c9', fontStyle: 'bold' }).setDepth(11);
        this.add.text(28, 486, body, {
            fontFamily: 'Arial', fontSize: '18px', color: '#e0f0dc', lineSpacing: 3, wordWrap: { width: 720 }
        }).setDepth(11);
        const next = this.add.rectangle(885, 493, 170, 48, 0xb9df78).setDepth(11).setInteractive({ useHandCursor: true });
        this.add.text(885, 493, this.page === 2 ? 'Jogar' : 'Seguinte', {
            fontFamily: 'Arial', fontSize: '20px', fontStyle: 'bold', color: '#173b40'
        }).setOrigin(.5).setDepth(12);
        next.on('pointerup', () => this.nextPage());
        const skip = this.add.text(885, 532, 'Saltar história', {
            fontFamily: 'Arial', fontSize: '16px', color: '#c7e4c4'
        }).setOrigin(.5).setDepth(11).setInteractive({ useHandCursor: true });
        skip.on('pointerup', () => this.startGame());
        if (this.page > 0) {
            this.add.text(885, 562, '← Anterior', { fontFamily: 'Arial', fontSize: '15px', color: '#c7e4c4' })
                .setOrigin(.5).setDepth(11).setInteractive({ useHandCursor: true })
                .on('pointerup', () => { this.page--; this.drawPage(); });
        }
        this.add.text(915, 27, (this.page + 1) + ' / ' + this.pages.length, {
            fontFamily: 'Arial', fontSize: '17px', color: '#fff2c9', backgroundColor: '#173b40', padding: { x: 9, y: 5 }
        }).setOrigin(1, 0).setDepth(11);
        SoundSettings.addButton(this);
    },
    update: function (time) {
        this.storyAudio.storyMusic(time, this.page);
        if (this.storyTrail) {
            const { ship, trail } = this.storyTrail;
            trail.clear().lineStyle(3, 0x9fe5d6, .5);
            for (let i=0;i<5;i++) {
                const length=20+i*13+Math.sin(time/130+i)*6;
                trail.lineBetween(ship.x-62,ship.y-8+i*5,ship.x-62-length,ship.y-12+i*5);
            }
            if (ship.x > 490) {
                trail.fillStyle(0xffcf78, .85);
                for (let i=0;i<5;i++) {
                    const phase=(time/130+i*1.7)%7;
                    trail.fillCircle(ship.x-45-phase*5,ship.y-10+Math.sin(i*2+phase)*phase*2,2);
                }
            }
        }
        if (this.storyRain) {
            this.storyRain.clear().lineStyle(2, 0xd1e8e5, .5);
            for(let i=0;i<80;i++) {
                const x=((i*137-time*.16+100000)%1100)-50, y=((i*79+time*.6)%420);
                this.storyRain.lineBetween(x,y,x-9,y+19);
            }
        }
    }
});
