# Decisiones

Decisiones tomadas por el propietario, con su porqué.

**Cómo se registra una decisión.** Un archivo por decisión en esta carpeta, `NNN-AAAA-MM-DD-titulo.md`: el número de orden total (el siguiente al más alto), la fecha del registro y el título sin tildes ni signos. Se registra con `cola.py decision "Título" --archivo RUTA` (`tools/` del plugin `sf`), que da el número y el nombre, rehace los catálogos y hace el commit en `develop` sin cambiar la rama activa. La plantilla está en la skill `definicion_tecnica` del plugin (`assets/plantilla-decision.md`). Empieza por `# Título`, que dice la regla decidida y no el tema, y sigue con:

- lo decidido, en párrafos cortos o en lista;
- «Opciones:», solo si hubo alternativas reales;
- si cambia otra, «Sustituye a «Título» (NNN), que queda deprecada» o, si de la otra sigue valiendo algo, «Recoge lo que sigue valiendo de «Título» (NNN), que queda deprecada»;
- «Porqué:», el problema y la razón, con las palabras del propietario cuando las hay;
- «Aplicada en:», dónde se recoge y lo pendiente.

Mientras está vigente no lleva estado. Una decisión superada no se borra ni se reescribe: se depreca entera, con una línea bajo su título, «Estado: deprecada el AAAA-MM-DD por «Título» (NNN)», y lo que siga valiendo va a una decisión nueva, que lo dice.

Los catálogos no se escriben a mano: se regeneran con `python -I -X utf8 tools/indice_decisiones.py sf/decisiones` (`tools/` del plugin `sf`) al añadir una decisión y al juntar ramas. De este archivo se conserva lo que hay antes de «Índice».

## Índice

- [Vigentes](vigentes.md): las decisiones que se aplican.
- [Deprecadas](deprecadas.md): las superadas, con las que las sustituyen.
