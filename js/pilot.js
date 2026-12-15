(() => {
  const stories = document.querySelectorAll('#stories video');
  for (const story of stories) {
    story.addEventListener('play', () => {
      for (const other of stories) {
        if (other !== story && !other.paused) other.pause();
      }
    });
  }
})();
