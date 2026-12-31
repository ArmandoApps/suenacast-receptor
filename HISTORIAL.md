# Historial del reproductor de SuenaCast

Se publica en GitHub Pages (remoto `github`), que es la dirección que usan los parlantes. Al subir un cambio a `main` la
página se actualiza sola. (GitLab Pages quedó sin uso desde 2026-12-31.)
El respaldo de cada versión es su etiqueta de git; además, `versiones/` guarda un `.zip` con lo publicado
(no va a git): `suenacast-receptor-v<versión>-<código>.zip`.

- **Volver a una versión anterior:** `git checkout v1.0.0 -- index.html receptor.js`, luego un commit nuevo y `git push github main`.
- **Sacar una versión nueva:** anota aquí los cambios, crea el `.zip`, haz un commit con la etiqueta `v<versión>`
  y sube todo a GitHub: `git push github main v<versión>`.

## 1.7.0 · código 8 · 2026-12-31

- Opciones de pantalla enviadas desde SuenaCast 1.14.0 (`DISPLAY`):
  - Mostrar u ocultar reloj y programa fuente.
  - Modo «Solo reloj y clima».
  - Modo noche (atenuar el brillo de la pantalla).
  - Unidad de temperatura `°C` o `°F`.

## 1.6.0 · código 7 · 2026-12-31

- Clima centrado en la barra superior (queda arriba al centro tanto con canción como en la vista de espera).
- Fundido suave al cambiar de canción.
- Muestra el programa fuente (por ejemplo, Plexamp o Spotify) junto a «En vivo» cuando SuenaCast lo informa.
- Brillo ambiental muy suave en la pantalla de espera.

## 1.5.0 · código 6 · 2026-12-31

- Se quitan los botones y la escucha del control remoto (no llegaban desde la TV).
- Carátula y textos un poco más grandes para leerlos mejor desde lejos.
- Muestra temperatura, ícono y ciudad junto al reloj cuando SuenaCast (1.12.0 o posterior) los envía.

## 1.4.0 · código 5 · 2026-12-31

- Muestra el estado **«En vivo»** o **«Pausado»** según lo que informe SuenaCast (1.11.1 o posterior).
- Agrega botones discretos (anterior, pausa/reproducir y siguiente) y escucha teclas del control remoto de la TV, con un aviso
  breve al recibir una tecla para poder probar si la TV las reenvía.
- Desde esta versión solo se publica en GitHub.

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
