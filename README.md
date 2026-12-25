# EcoQuest

Jogo de plataformas em Phaser inspirado nas aventuras clássicas de exploração. Um alienígena perde o controlo da nave e cai numa Terra devastada pela poluição humana. Para regressar ao espaço, recicla as embalagens abandonadas e ajuda a recuperar o ambiente.

O reciclador da nave aproveita o plástico para fabricar peças e alimentar sondas de recuperação. À medida que o jogador recolhe embalagens e lixo, a chuva diminui, surge o sol e aparece vegetação. A bandeira final exige a recolha de todos os itens.

O mapa e os sprites originais foram preservados.

## Recuperação ambiental

A barra superior mostra a recuperação ambiental e os itens recolhidos. A chuva, a poeira e a vegetação mudam com o progresso. Ao terminar, o alienígena embarca e a nave parte antes de aparecerem os resultados.

O ecrã inicial permite começar com o botão Jogar ou com Enter. Durante a aventura, Esc regressa ao menu. Um toque curto na barra de espaço produz um salto mais baixo. Manter a tecla premida permite saltar mais alto.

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
