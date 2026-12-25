var Menu = new Phaser.Class({
    Extends: Phaser.Scene,
    initialize: function Menu() { Phaser.Scene.call(this, { key: 'Menu' }); },
    create: function () {
        EcoVisuals.mapPreview(this);
        const shade = this.add.graphics();
        shade.fillStyle(0x344656, .24).fillRect(0,0,1000,600);
        const panel = this.add.graphics();
        panel.fillStyle(0x173b40, .96).fillRoundedRect(48, 62, 505, 470, 24);
        panel.lineStyle(2, 0x80b699).strokeRoundedRect(48, 62, 505, 470, 24);
        this.add.text(84, 98, 'AVENTURA AMBIENTAL', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold', color: '#b5dfa0'
        });
        this.add.text(80, 126, 'EcoQuest', {
            fontFamily: 'Arial', fontSize: '68px', fontStyle: 'bold', color: '#fff2c9'
        });
        this.add.text(84, 225, 'Um alienígena caiu na Terra.\nA missão é recuperar o planeta\ne regressar a casa.', {
            fontFamily: 'Arial', fontSize: '22px', color: '#e0f0dc', lineSpacing: 4
        });
        const button = this.add.rectangle(190, 359, 210, 58, 0xb9df78).setInteractive({ useHandCursor: true });
        this.add.text(190, 359, 'Iniciar missão', {
            fontFamily: 'Arial', fontSize: '22px', fontStyle: 'bold', color: '#173c39'
        }).setOrigin(.5);
        this.add.text(84, 428, 'Setas  ·  mover     Espaço  ·  saltar\nEnter  ·  começar     Esc  ·  menu', {
            fontFamily: 'Arial', fontSize: '17px', color: '#b9d9c9', lineSpacing: 6
        });
        this.add.sprite(760, 340, 'player', '5.png').setScale(1.15);
        this.add.image(850, 170, 'eco-ship').setScale(.8).setAngle(-12);
        const start = () => {
            if (this.starting) return;
            this.starting = true;
            this.scene.start('Intro');
        };
        this.starting = false;
        button.on('pointerover', () => button.setFillStyle(0xd0ee96));
        button.on('pointerout', () => button.setFillStyle(0xb9df78));
        button.on('pointerup', start);
        this.input.keyboard.once('keydown-ENTER', start);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard.off('keydown-ENTER', start));
    }
});
