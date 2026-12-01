# Full Body Tracker v3.26.0 · Web PROD

A FB-051 adiciona Composição corporal à Evolução. O atleta pode registrar peso,
percentual de gordura ou ambos por data, alternar a métrica e iniciar correções
pelo histórico. O Perfil físico usa o mesmo histórico de peso.

Base conferida: FB-050 Web PROD v3.25.1. Configuração e regras do Firebase
preservadas. Dependências locais seguem no cache offline do PWA.

A pasta diferencial contém somente arquivos novos e alterados em relação à
v3.25.1. Ao aplicar o diferencial, mantenha os caminhos relativos à raiz Web
e inclua o novo módulo junto com o service worker atualizado.

Validação local: `npm test` (177 testes) e verificação sintática do app e do
service worker. A validação de interface no iPhone e a sincronização real
ficam para a verificação no ambiente de destino.

Ao iniciar o uso, atualize as abas e instalações PWA para a v3.26.0. Clientes
anteriores validam o perfil no formato antigo, que exige peso e altura juntos
e desconhece o percentual de gordura.
