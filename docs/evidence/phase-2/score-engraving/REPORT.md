# Diagramação editorial MusicXML — 29/12/2026

Conta Des, dispositivo jefferson, projeto StudioMusic, branch master, HEAD ed49713. Árvore já modificada antes da tarefa. Nenhum commit, push, deploy, alteração de android/ ou ios/, mudança de dependência ou de arquivo musical fonte. A exportação para homologação é isolada em /tmp, sem substituir o serviço existente em 5091.

## Diagnóstico

A versão anterior paginava por dois compassos, usando toda a largura e altura do viewport para pautas por voz. O parser ignorava print, e a apresentação não aproveitava larguras, coordenadas e letras editoriais. As linhas vocais independentes de playback continuam preservadas; a visualização reúne as vozes pelo pentagrama MusicXML original.

## Alterações

- Music-model/types e musicxml/parser: metadados editoriais opcionais, staffId, dimensões/margens, largura de compasso, quebras, coordenadas, stem, acorde, lyrics, beams, acidentes escritos, estilo de barra e créditos. A separação de vozes existente não foi substituída.
- score-pages: compõe sistemas e folhas com geometria estável, preservando quebras de sistema e distribuindo compassos por largura/densidade quando o XML não traz layout. O novo-page é considerado uma quebra de sistema, permitindo recompaginação para a página de leitura: no hino 1, o XML exportado tem duas páginas, o PDF tem uma.
- music-staff: folhas independentes em SVG, margens, título, autoria, numeração, grupos, posições compartilhadas, letras, notas e pausas, marcadores e destaque. Mantém transposição, filtro e modo orquestra; não muda motor de áudio.
- studio: navegação e seguimento de reprodução utilizam as páginas reais, e a abertura compacta posiciona o primeiro sistema no viewport, com título ainda acessível ao rolar para cima.
- studio-pdf-preview foi inspecionado; não precisou ser alterado.

## Evidência visual local

Os PNGs são capturas reais de Chromium headless no aplicativo Web exportado, usando os MusicXML locais já presentes no catálogo. A referência foi rasterizada localmente com pdftoppm e comparada com a implementação. Não foram reconstruídas notas a partir do PDF. hino-1-page-isolated.png é uma captura da árvore SVG real retirada do DOM para inspeção de página inteira; hino-1-full-app.png mostra a página inteira no aplicativo, sem isolamento.

- hino-1-desktop.png: 1920x1080 / 100%.
- hino-1-full-app.png: 1600x1500 / 100%, folha integral.
- hino-1-landscape.png: 844x390 / 75%.
- hino-277-dense.png: 1365x768 / 125%.
- hino-277-next-page.png: navegação para página 2/2.
- visual-measurements.json: geometrias reais, vozes, cabeças de nota e exceções JS.

Comparação observada: hino 1 passa de seis telas para uma folha A4 proporcional, com quatro sistemas iniciando nos compassos 1, 4, 7 e 9 (3/3/2/3), duas pautas vinculadas por sistema, quatro vozes, título/número/compositor e estrofes entre as pautas. Barras e densidade aproximam-se do PDF. A primeira captura mostrou colisão de letras com pauta grave; o espaçamento foi revisto. As capturas finais não são uma reprodução pixel a pixel.

## Limitações (não declarar fidelidade integral)

- Tipografia musical e glifos ainda são vetores próprios; posições de hastes, colchetes, acidentes, segundas simultâneas, ligaduras e alinhamento de sílabas têm diferenças do engraving editorial do PDF.
- O motor customizado não faz resolução completa de colisões, desenho de letras prolongadas/melismas, disposição de todos os sinais gráficos, quebras de ligaduras/voltas/hairpins em todos os fragmentos, combinação de beams complexos/hook e agrupamentos de quiáltera. Sinais de repetição e barras têm variantes não implementadas; os campos parseados continuam no modelo, e eventos não suportados continuam rastreáveis no modelo.
- O PDF de referência do hino 1 tem intervalo de andamento e símbolos que não aparecem de forma equivalente no renderer (ex.: asterisco, ligadura longa e fermata abaixo da pauta). Não preencher lacuna com símbolos inventados.
- Formatos genéricos com muitas pautas, páginas com margens assimétricas ou layout incompleto precisam de avaliação adicional; a decisão foi compactar sistemas com espaço de estrofes em vez de repetir cegamente o new-page do exportador.
- Em paisagem de pouca altura, a folha permanece rolável; não cabe toda simultaneamente junto ao teclado.
- Não houve homologação nativa. Não houve teste audível em dispositivo. O teste de playback já existente foi executado sem modificar seu motor.
- Direitos autorais dos arquivos musicais não foram analisados; evidência apenas no diretório local do projeto.

## Validação

Logs finais e script de captura acompanham este relatório. Testes gerais não verdes: as falhas incluem áreas alheias e expectativas legadas de parser/MXL; não existe uma execução de baseline congelada das alterações locais preexistentes, portanto não atribuir todas as falhas a uma causa específica.
