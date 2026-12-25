var Victory = new Phaser.Class({
    Extends: Phaser.Scene,
    initialize: function Victory() { Phaser.Scene.call(this, { key: 'Victory' }); },
    create: function (data = {}) {
        this.sound.play('victorySound');
        drawEndScreen(this, 'Vitória!', data.time || 0, 0xa5efba);
    }
});

function drawEndScreen(scene, title, time, color) {
    const { width, height } = scene.scale;
    scene.cameras.main.setBackgroundColor('#173b40');
    scene.add.text(width / 2, height * 0.32, title, {
        fontFamily: 'Arial', fontSize: '52px', color: '#ffffff', fontStyle: 'bold'
    }).setOrigin(0.5);
    scene.add.text(width / 2, height * 0.46, 'Tempo de jogo: ' + time + 's', {
        fontFamily: 'Arial', fontSize: '26px', color: '#ffffff'
    }).setOrigin(0.5);
    const button = scene.add.rectangle(width / 2, height * 0.65, 220, 62, color)
        .setInteractive({ useHandCursor: true });
    scene.add.text(button.x, button.y, 'Jogar outra vez', {
        fontFamily: 'Arial', fontSize: '22px', color: '#173b40'
    }).setOrigin(0.5);
    button.once('pointerup', () => scene.scene.start('Game'));
}
