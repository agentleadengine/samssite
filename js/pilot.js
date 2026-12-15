(() => {
  const audio = document.querySelector('.player audio');
  const controls = document.querySelector('.playback');
  const play = controls.querySelector('button');
  const seek = controls.querySelector('input');
  const time = controls.querySelector('.time');
  const error = document.querySelector('.player .error');
  const media = document.querySelectorAll('audio,video');

  // Never play a client video over the introduction or another story.
  for (const item of media) {
    item.addEventListener('play', () => {
      for (const other of media) if (item !== other && !other.paused) other.pause();
    });
  }

  if (!audio.canPlayType('audio/mpeg') || !window.CSS ||
      !(CSS.supports('mask-image', 'url(a)') || CSS.supports('-webkit-mask-image', 'url(a)'))) return;

  const sync = () => {
    const duration = Number.isFinite(audio.duration) ? audio.duration : Number(seek.max);
    if (!duration) return;
    const position = audio.ended ? 0 : audio.currentTime;
    seek.max = duration;
    seek.value = position;
    seek.setAttribute('aria-valuetext', Math.round(position) + ' of ' + Math.round(duration) + ' seconds');
    seek.parentElement.style.setProperty('--progress', (100 * position / duration) + '%');
    const seconds = Math.round(duration - position);
    time.textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
    play.classList.toggle('playing', !audio.paused);
    play.setAttribute('aria-label', (audio.paused ? 'Play' : 'Pause') + ' my introduction');
  };
  const fallback = () => {
    controls.hidden = true;
    audio.hidden = false;
    error.textContent = 'If the audio is unavailable, you can read the transcript below.';
  };
  for (const event of ['play', 'pause', 'timeupdate', 'loadedmetadata', 'ended']) {
    audio.addEventListener(event, sync);
  }
  audio.addEventListener('error', fallback);
  play.addEventListener('click', async () => {
    if (!audio.paused) return audio.pause();
    try { await audio.play(); }
    catch (e) { if (e.name !== 'AbortError') fallback(); }
  });
  seek.addEventListener('input', () => {
    const position = Number(seek.value);
    audio.currentTime = position;
    if (audio.readyState === 0 && audio.networkState === audio.NETWORK_IDLE) audio.preload = 'metadata';
    sync();
  });
  if (audio.error) return fallback();
  audio.hidden = true;
  controls.hidden = false;
  sync();
})();
