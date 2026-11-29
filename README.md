# Turno nocturno · Alejandro Jaufmann

Portfolio interactivo de OCTOSEC. Sala 3D con objetos seleccionables, cámara orbital, herramientas de diagnóstico y un incidente de VPN y DNS que comparte estado.

## Herramientas
- Ticket con devolución adaptada a la evidencia y las intervenciones.
- Terminal de comandos simulados y configuración DNS del cliente.
- Bitácora descargable.
- Validador funcional de inventario CSV y reporte de inconsistencias.
- Puzzle de rotación con propagación de señal.
- Ventanas movibles y accesos equivalentes desde el menú.

Escenario, usuarios, direcciones y resultados ficticios. Los comandos nunca operan sobre sistemas reales. El estado dura la sesión y se reinicia al recargar.

## Abrir y publicar
La carpeta `public` es el sitio estático completo. No necesita build ni instalación de paquetes para publicarse. Three.js 0.180.0 y su licencia MIT están incluidos en `public/vendor`. Google Fonts es el único recurso externo opcional y tiene fuentes del sistema de respaldo.

GitHub Pages debe configurarse con **GitHub Actions** como origen. El workflow publica únicamente `public` desde `main`.

## Desarrollo
`npm test` ejecuta pruebas del motor de simulación. Para servir el sitio se puede usar `python3 -m http.server --directory public 8000`.

La escena usa WebGL y tiene un renderizador SVG alternativo con la misma geometría, cámara y selección. El renderizador alternativo simplifica iluminación y texturas. Las herramientas también pueden abrirse desde el menú.

Las descripciones profesionales y las devoluciones en primera persona son borradores para revisión de Alejandro. El portfolio no incorpora empleadores, fechas, certificaciones ni resultados de clientes.
