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

## Diálogo opcional y medición
La entrevista escrita es la fuente del caso. El servicio de Cloudflare sólo agrega una breve reacción de Sofía a cada respuesta factual, sin controlar diagnóstico ni progresión. Está desactivado hasta configurar `public/services.js` con la URL pública del Worker. Si la red, la cuota o el modelo fallan, las seis preguntas y el cierre funcionan igual. La respuesta del modelo se muestra como texto, nunca como HTML. No enviar datos reales de usuarios al modelo.

El código del Worker está en `worker/`. Sólo acepta identificadores de las seis preguntas, JSON pequeño, origen del sitio y un modelo que termine en `:free`. Usa el limitador por IP de Cloudflare (4/minuto, aproximado por ubicación). El proveedor gratuito tiene además su propia cuota. El origen HTTP no autentica visitantes: alguien puede falsificarlo. Si se abusa del endpoint se puede agotar la cuota diaria, pero el laboratorio continúa con diálogo escrito. No presentar esta configuración como un límite mundial estricto.

**Puesta en marcha por el dueño de la cuenta, sin compartir claves:**

1. Crear una clave independiente de OpenRouter con límite de crédito bajo; revisar política del proveedor y elegir un modelo concreto `:free`. No usar el enrutador automático para conversaciones de visitantes si importa conocer el proveedor. No copiar la clave al repositorio ni a `services.js`.
2. Desde `worker/`, desplegar con Wrangler (`npx wrangler deploy`) usando la propia sesión de Cloudflare. Configurar `OPENROUTER_MODEL` en `wrangler.toml` con ese ID. El nombre `OPENROUTER_API_KEY` debe agregarse como **Secret** del Worker en Cloudflare. Después de agregar el secret, verificar que el Worker conserve el limitador y que responde en `/reply` únicamente al origen configurado. Si se usa otra URL de GitHub Pages, actualizar `ALLOWED_ORIGIN`.
3. En Cloudflare Web Analytics agregar el hostname `gardentauren.github.io` como sitio no proxied y copiar su token de 32 caracteres hexadecimales. Configurar `dialogueEndpoint` con `https://<tu-worker>.workers.dev/reply` y `analyticsToken` en `public/services.js`. Ambos valores son públicos; ninguna clave privada va ahí. El navegador carga el beacon de Cloudflare sólo cuando hay token válido.
4. Probar una pregunta y observar una respuesta escrita incluso si el Worker devuelve 429/503. Revisar consumo en OpenRouter y métricas de Cloudflare antes de ampliar el uso.

El contador de visitas está en el panel de Web Analytics; las visitas y visitantes son métricas diferentes. No hay un número público incrustado en la página. El código de un repositorio público y el JavaScript servido en el navegador pueden inspeccionarse y copiarse. Las claves, límites y validación de peticiones viven fuera de GitHub Pages.

## Abrir y publicar
`index.html` es la entrada del sitio y `public/` contiene sus recursos. No necesita build ni instalación de paquetes para publicarse. Three.js 0.180.0 y su licencia MIT están incluidos en `public/vendor`. Google Fonts es el único recurso externo opcional y tiene fuentes del sistema de respaldo.

GitHub Pages debe configurarse con **GitHub Actions** como origen. El workflow empaqueta `index.html` y `public/` desde `main`. La misma estructura también funciona si Pages está configurado para publicar `main / (root)`. `.nojekyll` evita que el README sustituya la entrada.

## Desarrollo
`npm test` ejecuta pruebas del motor de simulación. Para servir el sitio se puede usar `python3 -m http.server 8000`.

La escena usa WebGL y tiene un renderizador SVG alternativo con la misma geometría, cámara y selección. El renderizador alternativo simplifica iluminación y texturas. Las herramientas también pueden abrirse desde el menú.

Las descripciones profesionales y las devoluciones en primera persona son borradores para revisión de Alejandro. El portfolio no incorpora empleadores, fechas, certificaciones ni resultados de clientes.
