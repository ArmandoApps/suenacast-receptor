// Reproductor de SuenaCast para parlantes y TVs Google Cast.
// El audio llega directo desde el PC por la red local. Los botones del teléfono no actúan sobre el
// parlante: se avisa a SuenaCast en el PC, que pulsa la tecla multimedia correspondiente.
(function () {
  'use strict';

  // Reloj y desplazamiento suave funcionan incluso fuera del SDK, para que la TV siempre tenga hora.
  var clockTime = document.getElementById('clock-time');
  var clockDate = document.getElementById('clock-date');
  var idleTime = document.getElementById('idle-time');
  var idleDate = document.getElementById('idle-date');
  var shell = document.getElementById('shell');

  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function updateClock() {
    var now = new Date();
    var hhmm = pad(now.getHours()) + ':' + pad(now.getMinutes());
    var dateText = '';
    try {
      dateText = now.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
    } catch (e) {
      dateText = pad(now.getDate()) + '/' + pad(now.getMonth() + 1);
    }
    if (clockTime) clockTime.textContent = hhmm;
    if (clockDate) clockDate.textContent = dateText;
    if (idleTime) idleTime.textContent = hhmm;
    if (idleDate) idleDate.textContent = dateText;
  }
  updateClock();
  setInterval(updateClock, 15000);

  // Desplazamiento mínimo para cuidar pantallas OLED/LED si la música queda puesta por horas.
  var shiftStep = 0;
  var shifts = [[0, 0], [5, 3], [2, -5], [-5, -2], [-3, 5]];
  setInterval(function () {
    if (!shell) return;
    shiftStep = (shiftStep + 1) % shifts.length;
    shell.style.transform = 'translate(' + shifts[shiftStep][0] + 'px, ' + shifts[shiftStep][1] + 'px)';
  }, 180000);

  if (!window.cast || !cast.framework) return; // sin internet o fuera de un equipo Cast

  // Debe ser igual a NsSuenaCast en CastClient.cs.
  var CHANNEL = 'urn:x-cast:com.armandoapps.suenacast';

  var context = cast.framework.CastReceiverContext.getInstance();
  var player = context.getPlayerManager();
  var messages = cast.framework.messages;
  var types = messages.MessageType;
  var commands = messages.Command;
  var supported = commands.PAUSE | commands.STREAM_VOLUME | commands.STREAM_MUTE |
                  commands.QUEUE_NEXT | commands.QUEUE_PREV;

  function press(key) {
    // Sin destinatario: les llega a todos los conectados, pero solo SuenaCast usa este canal.
    context.sendCustomMessage(CHANNEL, undefined, { type: 'MEDIA_KEY', key: key });
  }

  // Devolver null evita que el parlante haga la pausa por su cuenta: si dejara de leer el audio en
  // vivo, al volver sonaría cada vez más atrasado.
  player.setMessageInterceptor(types.PAUSE, function () {
    press('playpause');
    return null;
  });
  player.setMessageInterceptor(types.PLAY, function (request) {
    // Si el propio parlante quedó en pausa (por ejemplo, por una llamada), que siga normalmente.
    if (player.getPlayerState() === messages.PlayerState.PAUSED) return request;
    press('playpause');
    return null;
  });
  // «Siguiente» y «anterior» llegan como un salto en la lista de reproducción.
  player.setMessageInterceptor(types.QUEUE_UPDATE, function (request) {
    if (!request || !request.jump) return request;
    press(request.jump > 0 ? 'next' : 'previous');
    return null;
  });

  // Elementos de la pantalla (se ven en TVs y pantallas con navegador).
  var titleEl = document.getElementById('track-title');
  var artistEl = document.getElementById('track-artist');
  var albumEl = document.getElementById('track-album');
  var coverWrap = document.getElementById('cover-wrap');
  var coverEl = document.getElementById('cover');
  var bgCover = document.getElementById('bg-cover');
  var liveText = document.getElementById('live-text');
  var btnPrev = document.getElementById('btn-prev');
  var btnPlay = document.getElementById('btn-play');
  var btnNext = document.getElementById('btn-next');
  var keyToast = document.getElementById('key-toast');
  var toastTimer = null;

  function flashControl(btn, label) {
    if (btn) {
      btn.classList.add('active');
      setTimeout(function () { btn.classList.remove('active'); }, 260);
    }
    if (keyToast && label) {
      keyToast.textContent = label;
      keyToast.classList.add('visible');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { keyToast.classList.remove('visible'); }, 2200);
    }
  }

  function trigger(action, label) {
    press(action);
    var btn = action === 'previous' ? btnPrev : action === 'next' ? btnNext : btnPlay;
    flashControl(btn, label);
  }

  if (btnPrev) btnPrev.addEventListener('click', function () { trigger('previous', 'Anterior'); });
  if (btnPlay) btnPlay.addEventListener('click', function () { trigger('playpause', 'Pausa / Reproducir'); });
  if (btnNext) btnNext.addEventListener('click', function () { trigger('next', 'Siguiente'); });

  // Prueba de control remoto: si la TV reenvía teclas a la página Cast, se mandan al PC y se muestran.
  window.addEventListener('keydown', function (e) {
    var k = e.key || '';
    var code = e.keyCode || 0;
    if (k === 'MediaPlayPause' || k === 'MediaPlay' || k === 'MediaPause' || k === ' ' || k === 'Enter' ||
        code === 179 || code === 13 || code === 32) {
      trigger('playpause', 'Control remoto: pausa / reproducir (' + (k || code) + ')');
      e.preventDefault();
    } else if (k === 'MediaTrackNext' || k === 'ArrowRight' || code === 176 || code === 39) {
      trigger('next', 'Control remoto: siguiente (' + (k || code) + ')');
      e.preventDefault();
    } else if (k === 'MediaTrackPrevious' || k === 'ArrowLeft' || code === 177 || code === 37) {
      trigger('previous', 'Control remoto: anterior (' + (k || code) + ')');
      e.preventDefault();
    } else {
      flashControl(null, 'Tecla recibida: ' + (k || code));
    }
  });

  var track = null;
  var currentCover = '';
  function text(value) { return typeof value === 'string' ? value.trim() : ''; }
  function validImage(url) { return /^https?:\/\//.test(url) ? url : ''; }

  function setCoverVisible(visible) {
    if (!coverWrap) return;
    coverWrap.classList.toggle('visible', visible);
    document.body.classList.toggle('no-cover', !visible);
    document.body.classList.toggle('has-cover', visible);
    if (bgCover) {
      bgCover.style.backgroundImage = visible && currentCover ? 'url("' + currentCover.replace(/"/g, '%22') + '")' : '';
    }
  }
  if (coverEl) {
    coverEl.addEventListener('load', function () { setCoverVisible(true); });
    // Si la TV bloquea la imagen local o falla la red, oculta el recuadro para no mostrar un ícono roto.
    coverEl.addEventListener('error', function () { setCoverVisible(false); });
  }

  // Canción que informa SuenaCast. Se cambian los datos en el teléfono y también en la pantalla de la TV:
  // el audio sigue igual. La carátula es una dirección del PC en la red local; por esta página no pasa.
  function renderScreen() {
    if (!titleEl || !artistEl || !albumEl) return;
    var title = track ? text(track.title) : '';
    var artist = track ? text(track.artist) : '';
    var album = track ? text(track.album) : '';
    var image = track ? validImage(text(track.image)) : '';
    var playing = !track || track.playing !== false;
    document.body.classList.toggle('paused', !playing);
    if (liveText) liveText.textContent = playing ? 'SuenaCast · En vivo' : 'SuenaCast · Pausado';
    if (btnPlay) btnPlay.textContent = playing ? '❚❚' : '▶';
    // Cuando ningún programa informa una canción, SuenaCast manda «Audio de <PC>» con artista «SuenaCast».
    var isRealTrack = title && !(artist === 'SuenaCast' && !album && !image);
    document.body.classList.toggle('has-track', !!isRealTrack);
    if (!isRealTrack) {
      currentCover = '';
      if (coverEl) coverEl.removeAttribute('src');
      setCoverVisible(false);
      return;
    }
    titleEl.textContent = title;
    artistEl.textContent = artist;
    artistEl.style.display = artist ? '' : 'none';
    albumEl.textContent = album;
    albumEl.style.display = album ? '' : 'none';
    if (!coverEl || !image) {
      currentCover = '';
      if (coverEl) coverEl.removeAttribute('src');
      setCoverVisible(false);
    } else if (image !== currentCover) {
      currentCover = image;
      setCoverVisible(false);
      coverEl.src = image;
    }
  }

  function showTrack() {
    renderScreen();
    var media = player.getMediaInformation();
    if (!track || !media) return;
    var data = new messages.MusicTrackMediaMetadata();
    data.title = text(track.title);
    data.artist = text(track.artist);
    data.albumName = text(track.album);
    var image = validImage(text(track.image));
    if (image) data.images = [new messages.Image(image)];
    media.metadata = data;
    player.setMediaInformation(media, true);
  }
  context.addCustomMessageListener(CHANNEL, function (event) {
    if (!event.data || event.data.type !== 'TRACK') return;
    track = event.data;
    showTrack();
  });

  // Al cargar el audio, la librería recalcula los botones: se vuelven a pedir.
  player.addEventListener(cast.framework.events.EventType.PLAYER_LOAD_COMPLETE, function () {
    player.setSupportedMediaCommands(supported, true);
    showTrack(); // por si la canción llegó antes de que terminara de cargar
  });

  var options = new cast.framework.CastReceiverOptions();
  options.statusText = 'SuenaCast';
  options.supportedCommands = supported;
  options.skipPlayersLoad = true; // el MP3 no necesita las librerías de video
  options.customNamespaces = {};
  options.customNamespaces[CHANNEL] = cast.framework.system.MessageType.JSON;
  context.start(options);
})();
