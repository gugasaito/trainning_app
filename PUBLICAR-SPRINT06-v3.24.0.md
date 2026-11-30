# Sprint 06 — produção v3.24.0

FB-044 a FB-049: remoção dos dois textos explicativos de Evolução; título Registrar Atividade em laranja, descrição Cadastre as atividades extras e botão laranja; remoção da entrada de cadastro de atividades do Histórico. Atividades salvas continuam nas semanas e sua edição permanece disponível.

A identificação repetida de treino/data/hora após os intervalos era o cabeçalho do aviso de sincronização. No Histórico, ele foi removido, preservando a mensagem, ícone, estado e botão de nova tentativa. A aba Saúde mantém a identificação para contextualizar a pendência.

Destino: raiz de gugasaito/trainning_app, https://gugasaito.github.io/trainning_app/. Substituir os arquivos Web da raiz, incluindo módulos, estilo, sw.js, testes e arquivos ocultos. Sem alteração Swift, Firebase, OAuth, regras ou migração de dados. Cache full-body-prod-v3240-20261129-1.

Antes de publicar, preserve os arquivos atuais. Após publicar confira v3.24.0, Treinar, Evolução e Histórico no iPhone. Dados fictícios utilizados nos testes; a validação real após publicação fica com o usuário.

Retorno: restaurar os arquivos Web anteriores e usar um novo identificador de cache em sw.js. Não restaurar dados antigos sobre registros novos nem desinstalar o aplicativo.

A geração do pacote não faz push, PR, merge ou deploy.
