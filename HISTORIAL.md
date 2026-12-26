# Historial del reproductor de SuenaCast

Se publica en GitLab Pages: al subir un cambio a `main`, GitLab actualiza la página solo (`.gitlab-ci.yml`).
El respaldo de cada versión es su etiqueta de git; además, `versiones/` guarda un `.zip` con lo publicado
(no va a git): `suenacast-receptor-v<versión>-<código>.zip`.

- **Volver a una versión anterior:** `git checkout v1.0.0 -- index.html receptor.js`, luego un commit nuevo y `git push`.
- **Sacar una versión nueva:** anota aquí los cambios, crea el `.zip`, haz un commit con la etiqueta `v<versión>`
  y sube todo con `git push --follow-tags`.

## 1.1.0 · código 2 · 2026-12-26

- Muestra en el teléfono la canción, el artista y la carátula que informa SuenaCast (1.6.0 o posterior).
- La carátula la entrega el PC por la red local: por esta página no pasa ningún dato.

## 1.0.0 · código 1 · 2026-12-26

- Primera versión: nombre SuenaCast y botones anterior, pausa y siguiente.
