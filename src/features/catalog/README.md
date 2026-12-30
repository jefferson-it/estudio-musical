# Catálogo e cache do Estúdio Musical

O manifesto é consultado em segundo plano ao abrir o aplicativo pela URL HTTPS `https://sm-cdn.jefferson.app.br/manifest.json`. `EXPO_PUBLIC_HYMN_CDN_BASE_URL` pode substituir a URL em uma configuração de build. O catálogo contém sete tonalidades, 3.402 hinos, oito PDFs e seis timbres, com tamanho e SHA-256 por asset. O pacote não inclui manifesto local nem catálogo de contingência; partituras e PDFs não são empacotados. Se não houver rede nem manifesto previamente validado em cache, a estante informa o erro e não abre vazia.

## Partituras e cache

MSCX/MXL e a interpretação são obtidos ao abrir a peça. O cache fica separado por versão do manifesto e caminho do asset, que identifica tonalidade e número. Tamanho e SHA-256 são conferidos antes do uso. Um asset usado tem sua validade renovada por 30 dias. Depois de expirado, a peça é buscada na CDN; sem rede, a abertura retorna uma mensagem explícita e preserva os demais arquivos.

O download de PDF de hinário completo é iniciado somente após uma ação explícita, mostra o tamanho do manifesto antes de começar, reporta progresso e aceita cancelamento. Configurações informa o espaço usado e permite apagar os PDFs baixados sem remover partituras ou manifestos. No Web, o cache usa OPFS; a limpeza gerenciada está disponível no aplicativo instalado.

## Cache do manifesto

O manifesto remoto é validado estruturalmente e seus assets carregados são verificados por tamanho e SHA-256. A última versão verificada fica em cache local para inicializações offline. A interface da estante permanece responsiva enquanto a verificação remota ocorre e mantém uma mensagem honesta quando não existe cópia utilizável.

## Assets essenciais

As amostras CC0 dos timbres continuam em `assets/audio/instruments/` e são empacotadas pelo Metro. Os arquivos musicais e PDFs são servidos como conteúdo estático e baixados sob demanda; nenhum serviço de escrita ou API proprietária é necessário no aplicativo.
