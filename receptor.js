// Reproductor de SuenaCast para parlantes Google Cast.
// El audio llega directo desde el PC por la red local. Los botones del teléfono no actúan sobre el
// parlante: se avisa a SuenaCast en el PC, que pulsa la tecla multimedia correspondiente.
(function () {
  'use strict';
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

  // Canción que informa SuenaCast. Se cambian solo los datos que muestra el teléfono: el audio sigue
  // igual. La carátula es una dirección del PC en la red local; por esta página no pasa.
  var track = null;
  function text(value) { return typeof value === 'string' ? value : ''; }
  function showTrack() {
    var media = player.getMediaInformation();
    if (!track || !media) return;
    var data = new messages.MusicTrackMediaMetadata();
    data.title = text(track.title);
    data.artist = text(track.artist);
    data.albumName = text(track.album);
    if (/^http:\/\//.test(text(track.image))) data.images = [new messages.Image(track.image)];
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
