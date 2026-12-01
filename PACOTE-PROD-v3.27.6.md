# Full Body Tracker v3.27.6 · Web PROD

Pacote completo para publicação manual na raiz de `gugasaito/trainning_app`, sobre a produção v3.26.0. Inclui os filtros da FB051 v3.26.1, a experiência de treino da FB052 v3.27.5 BETA e a busca de atualização em Backup.

Nesta primeira entrega, o service worker pode assumir automaticamente assim que concluir o download dos arquivos. Ele limpa o cache antigo de arquivos de produção. O comando de busca pede confirmação antes de recarregar e adia o recarregamento se houver treino ativo ou pausado. A atualização mantém o armazenamento local de treinos.

182 testes aprovados. A instalação, o isolamento do cache e a ativação foram conferidos por simulação. O fluxo no iPhone aguarda validação após a publicação manual.
