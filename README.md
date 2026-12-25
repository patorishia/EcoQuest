# NutriDash

Jogo de plataformas em Phaser. Na versão atual, o jogador recolhe água e lixo, evita perigos e chega à bandeira final.

## Executar

Na pasta do projeto, inicia um servidor HTTP local com Python.

```sh
python -m http.server 8000
```

Abre [http://localhost:8000](http://localhost:8000). Usa as setas para mover e a barra de espaço para saltar.

## Testes

Com Node.js 18 ou superior:

```sh
npm test
```

Os testes verificam os recursos, o mapa e parte da lógica do jogo. A jogabilidade completa ainda requer um teste no navegador.

## Organização

- `scenes/` contém o carregamento, o jogo, a interface e os ecrãs finais.
- `controllers/` contém o movimento e o comportamento dos perigos.
- `Assets/` contém os mapas, imagens e sons.
- `tests/` contém os testes automatizados.

O mapa atual usa água e lixo como objetivos. A transformação em recolha de alimentos saudáveis com penalização por alimentos menos saudáveis é uma evolução proposta.

