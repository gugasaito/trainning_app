# FB-056 · Atualização visual

Atualização da interface do Full Body Tracker baseada nas telas aprovadas em dezembro de 2026.

## Incluído

- Tema escuro com acentos laranja em treino, histórico, evolução, saúde e backup.
- 35 fotografias otimizadas (21 de exercício e 14 de descanso), incluídas no cache offline.
- Rotação automática a cada 30 segundos durante o treino, lembrando a última imagem no aparelho.
- Foto em tela inteira no exercício e no descanso, com painel translúcido sobreposto.
- Confirmação antes de interromper um exercício.
- Resumo semanal com gradiente diagonal azul e laranja e cards de treino com fotografia.

## Verificação

`npm test` passou com 182 testes. A sintaxe dos módulos e do service worker foi verificada com Node.js.

## Publicação

Esta branch é para revisão. A aplicação publicada não é alterada até que a atualização seja incorporada à branch principal.
