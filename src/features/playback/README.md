# Reprodução da partitura

`PlaybackEngine` consome a linha do tempo do modelo musical, uma porta de áudio e o relógio monotônico. O Estúdio observa o estado, envia comandos e destaca a posição musical. O motor executa as vozes selecionadas com seus timbres e desvios de oitava, respeita pausas e ligações contíguas, usa as dinâmicas e o andamento resolvidos e sinaliza elementos marcados sem suporte. O BPM escolhido escala o andamento resolvido pelo BPM inicial.

O cursor fica na posição atual ao pausar. O salto ao início limpa o cursor. A repetição reaproveita a mesma linha do tempo. A edição de timbre afeta os próximos ataques e mantém as caudas em andamento. Transposição e ajuste de BPM preservam a posição de estudo. A partitura derivada do MusicXML e o motor recebem o mesmo modelo interpretado.

A reprodução depende do JavaScript em execução. A sessão contínua nativa para bloqueio de tela e notificação, a precisão auditiva e a fidelidade de um catálogo real precisam de validação e, no caso da notificação, de implementação.
