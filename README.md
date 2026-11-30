# Turno nocturno · Alejandro Jaufmann

Portfolio interactivo de OCTOSEC. Sala 3D con objetos seleccionables, cámara orbital, herramientas de diagnóstico y un incidente de VPN y DNS que comparte estado.

## Criterio aprobado de atención
El turno empieza hablando con la usuaria. La entrevista cubre tarea, síntoma y mensaje, momento del inicio, frecuencia, alcance y reproducción. Las seis preguntas se pueden realizar en cualquier orden. Luego se resume la situación y se confirma con Sofía antes de abrir terminal y configuración de red.

Las preguntas responden al criterio confirmado por Alejandro en esta conversación. Las respuestas de Sofía son ficticias y pertenecen a este escenario.

La terminal comienza vacía. La referencia de sintaxis y las pistas son opcionales. El inventario describe el entorno, sin marcar la causa. Después de la verificación técnica, el cierre requiere que Sofía vuelva a probar la operación original.

## Herramientas
- Ticket con devolución adaptada a la evidencia y las intervenciones.
- Terminal de comandos simulados y configuración DNS del cliente.
- Bitácora descargable.
- Validador funcional de inventario CSV y reporte de inconsistencias.
- Puzzle de rotación con propagación de señal.
- Ventanas movibles y accesos equivalentes desde el menú.

Escenario, usuarios, direcciones y resultados ficticios. Los comandos nunca operan sobre sistemas reales. El estado dura la sesión y se reinicia al recargar.

## Abrir y publicar
`index.html` es la entrada del sitio y `public/` contiene sus recursos. No necesita build ni instalación de paquetes para publicarse. Three.js 0.180.0 y su licencia MIT están incluidos en `public/vendor`. Google Fonts es el único recurso externo opcional y tiene fuentes del sistema de respaldo.

GitHub Pages debe configurarse con **GitHub Actions** como origen. El workflow empaqueta `index.html` y `public/` desde `main`. La misma estructura también funciona si Pages está configurado para publicar `main / (root)`. `.nojekyll` evita que el README sustituya la entrada.

## Desarrollo
`npm test` ejecuta pruebas del motor de simulación. Para servir el sitio se puede usar `python3 -m http.server 8000`.

La escena usa WebGL y tiene un renderizador SVG alternativo con la misma geometría, cámara y selección. El renderizador alternativo simplifica iluminación y texturas. Las herramientas también pueden abrirse desde el menú.

Las descripciones profesionales y las devoluciones en primera persona son borradores para revisión de Alejandro. El portfolio no incorpora empleadores, fechas, certificaciones ni resultados de clientes.
