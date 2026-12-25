# EcoQuest

Jogo de plataformas em Phaser inspirado nas aventuras clássicas de exploração. O personagem recolhe lixo e embalagens enquanto evita perigos e procura a bandeira final.

O mapa atual inclui garrafas descartadas, lixo, espinhos, uma mosca e um tornado. A primeira bandeira desbloqueia a passagem depois de recolher as embalagens. A bandeira final exige a recolha de todos os itens.

## Executar

Na pasta do projeto, inicia um servidor HTTP local com Python.

```sh
python -m http.server 8000
```

Abre [http://localhost:8000](http://localhost:8000). Usa as setas para mover e a barra de espaço para saltar.

## Testes

Com Node.js 18 ou superior

```sh
npm test
```

Os testes verificam os recursos, o mapa e parte da lógica do jogo.

## Organização

- `scenes/` contém o carregamento, o jogo, a interface e os ecrãs finais.
- `controllers/` contém o movimento e o comportamento dos perigos.
- `Assets/` contém os mapas, imagens e sons.
- `tests/` contém os testes automatizados.

## Próximos mundos

Podem ser acrescentados novos mapas, chuvas fortes, ventos e outros desafios ambientais.
