# Historial del reproductor de SuenaCast

Se publica en GitHub Pages (remoto `github`), que es la dirección que usan los parlantes. GitLab Pages (remoto `origin`,
`.gitlab-ci.yml`) queda como respaldo. En ambos, al subir un cambio a `main` la página se actualiza sola.
El respaldo de cada versión es su etiqueta de git; además, `versiones/` guarda un `.zip` con lo publicado
(no va a git): `suenacast-receptor-v<versión>-<código>.zip`.

- **Volver a una versión anterior:** `git checkout v1.0.0 -- index.html receptor.js`, luego un commit nuevo y `git push`.
- **Sacar una versión nueva:** anota aquí los cambios, crea el `.zip`, haz un commit con la etiqueta `v<versión>`
  y sube todo a los dos: `git push github main v<versión>` y `git push origin main v<versión>`.

## 1.3.0 · código 4 · 2026-12-31

- Reloj y fecha en la esquina superior derecha cuando suena una canción, y reloj grande cuando no hay canción.
- Fondo ambiental sutil con la carátula difuminada detrás del texto.
- Indicador discreto «SuenaCast · En vivo» arriba a la izquierda.
- Desplazamiento mínimo cada 3 minutos para cuidar pantallas OLED o LED.

## 1.2.0 · código 3 · 2026-12-31

- Muestra en la pantalla (TVs) la canción, el artista, el álbum y la carátula que informa SuenaCast.
- Si no hay canción o la imagen no se puede cargar, mantiene un diseño limpio sin íconos rotos.

## 1.1.0 · código 2 · 2026-12-26

- Muestra en el teléfono la canción, el artista y la carátula que informa SuenaCast (1.6.0 o posterior).
- La carátula la entrega el PC por la red local: por esta página no pasa ningún dato.

## 1.0.0 · código 1 · 2026-12-26

- Primera versión: nombre SuenaCast y botones anterior, pausa y siguiente.
