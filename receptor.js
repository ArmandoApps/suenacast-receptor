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
  var nowPlayingEl = document.getElementById('now-playing');
  var titleEl = document.getElementById('track-title');
  var artistEl = document.getElementById('track-artist');
  var albumEl = document.getElementById('track-album');
  var coverWrap = document.getElementById('cover-wrap');
  var coverEl = document.getElementById('cover');
  var bgCover = document.getElementById('bg-cover');
  var liveText = document.getElementById('live-text');
  var weatherEl = document.getElementById('weather');
  var weatherIcon = document.getElementById('weather-icon');
  var weatherTemp = document.getElementById('weather-temp');
  var weatherCity = document.getElementById('weather-city');

  var track = null;
  var lastWeather = null;
  var display = { showClock: true, showSource: true, clockOnly: false, nightDim: false, tempUnit: 'C' };
  var currentCover = '';
  var currentTrackKey = '';
  var fadeTimer = null;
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

  function renderWeather(data) {
    lastWeather = data || null;
    if (!weatherEl || !weatherTemp || !weatherIcon || !weatherCity) return;
    if (!data || typeof data.temp !== 'number' || !isFinite(data.temp)) {
      weatherEl.classList.remove('visible');
      return;
    }
    var temp = display.tempUnit === 'F' ? data.temp * 9 / 5 + 32 : data.temp;
    weatherIcon.textContent = text(data.icon);
    weatherTemp.textContent = Math.round(temp) + '°' + (display.tempUnit === 'F' ? 'F' : '');
    var city = text(data.city);
    weatherCity.textContent = city;
    weatherCity.style.display = city ? '' : 'none';
    weatherEl.classList.add('visible');
  }

  function applyDisplay(data) {
    if (!data) return;
    if (typeof data.showClock === 'boolean') display.showClock = data.showClock;
    if (typeof data.showSource === 'boolean') display.showSource = data.showSource;
    if (typeof data.clockOnly === 'boolean') display.clockOnly = data.clockOnly;
    if (typeof data.nightDim === 'boolean') display.nightDim = data.nightDim;
    if (data.tempUnit === 'F' || data.tempUnit === 'C') display.tempUnit = data.tempUnit;
    document.body.classList.toggle('hide-clock', !display.showClock);
    document.body.classList.toggle('clock-only', display.clockOnly);
    document.body.classList.toggle('night-dim', display.nightDim);
    renderWeather(lastWeather);
    renderScreen();
  }

  function applyTrackContent(title, artist, album, image) {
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

  // Canción que informa SuenaCast. Se cambian los datos en el teléfono y también en la pantalla de la TV:
  // el audio sigue igual. La carátula es una dirección del PC en la red local; por esta página no pasa.
  function renderScreen() {
    if (!titleEl || !artistEl || !albumEl) return;
    var title = track ? text(track.title) : '';
    var artist = track ? text(track.artist) : '';
    var album = track ? text(track.album) : '';
    var image = track ? validImage(text(track.image)) : '';
    var source = track ? text(track.source) : '';
    var playing = !track || track.playing !== false;
    document.body.classList.toggle('paused', !playing);
    if (liveText) {
      var parts = ['SuenaCast'];
      if (source && display.showSource) parts.push(source);
      parts.push(playing ? 'En vivo' : 'Pausado');
      liveText.textContent = parts.join(' · ');
    }
    // Cuando ningún programa informa una canción, SuenaCast manda «Audio de <PC>» con artista «SuenaCast».
    var isRealTrack = title && !(artist === 'SuenaCast' && !album && !image);
    document.body.classList.toggle('has-track', !!isRealTrack);
    if (!isRealTrack) {
      currentTrackKey = '';
      currentCover = '';
      if (coverEl) coverEl.removeAttribute('src');
      setCoverVisible(false);
      return;
    }
    var nextKey = title + '\n' + artist + '\n' + album;
    var changedSong = currentTrackKey !== '' && currentTrackKey !== nextKey;
    currentTrackKey = nextKey;
    clearTimeout(fadeTimer);
    if (changedSong && nowPlayingEl) {
      nowPlayingEl.classList.add('changing');
      fadeTimer = setTimeout(function () {
        applyTrackContent(title, artist, album, image);
        nowPlayingEl.classList.remove('changing');
      }, 240);
    } else {
      applyTrackContent(title, artist, album, image);
      if (nowPlayingEl) nowPlayingEl.classList.remove('changing');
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
    if (!event.data) return;
    if (event.data.type === 'TRACK') {
      track = event.data;
      showTrack();
    } else if (event.data.type === 'WEATHER') {
      renderWeather(event.data);
    } else if (event.data.type === 'DISPLAY') {
      applyDisplay(event.data);
    }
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
