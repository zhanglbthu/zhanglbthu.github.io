// The first photo is ordinary HTML so it also works without JavaScript.
function setupPortraitGallery(gallery) {
  const link = gallery.querySelector(".portrait");
  const image = link.querySelector("img");
  const additional = gallery.querySelector("template").content.querySelectorAll("img");

  const photos = [image, ...additional].map(photo => ({
    src: photo.getAttribute("src"),
    alt: photo.alt
  }));
  const controls = gallery.querySelector(".portrait-controls");
  const audioButton = controls.querySelector("[data-audio]");
  const audio = gallery.querySelector("audio");
  const recordingError = gallery.querySelector(".recording-error");
  const status = controls.querySelector("[data-status]");
  let displayedIndex = 0;
  let requestedIndex = 0;
  let switching = false;

  async function showPhoto(step) {
    requestedIndex = (requestedIndex + step + photos.length) % photos.length;
    if (switching) return;
    switching = true;

    try {
      // Finish the current fade, then go straight to the latest requested photo.
      while (displayedIndex !== requestedIndex) {
        const target = requestedIndex;
        const photo = photos[target];
        const incoming = new Image();
        incoming.alt = photo.alt;
        incoming.src = photo.src;
        try {
          await incoming.decode();
        } catch {
          if (target !== requestedIndex) continue;
          requestedIndex = displayedIndex;
          status.textContent = "This photo could not be loaded. Please try again.";
          return;
        }
        if (target !== requestedIndex) continue;

        const outgoing = link.querySelector("img");
        outgoing.setAttribute("aria-hidden", "true");
        link.append(incoming);
        link.href = photo.src;
        status.textContent = `Photo ${target + 1} of ${photos.length}: ${photo.alt}`;
        await Promise.allSettled(incoming.getAnimations().map(fade => fade.finished));
        outgoing.remove();
        displayedIndex = target;
      }
    } finally {
      switching = false;
    }
  }

  const prev = controls.querySelector("[data-prev]");
  const next = controls.querySelector("[data-next]");
  prev.disabled = next.disabled = photos.length < 2;
  prev.addEventListener("click", () => showPhoto(-1));
  next.addEventListener("click", () => showPhoto(1));
  gallery.addEventListener("keydown", event => {
    if (photos.length > 1 && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
      event.preventDefault();
      showPhoto(event.key === "ArrowLeft" ? -1 : 1);
    }
  });

  function updateAudioButton() {
    const playing = !audio.paused && !audio.ended && !audio.error;
    const label = `${playing ? "Pause" : "Play"} Hua Hai (花海) — Libo Zhang on piano`;
    audioButton.setAttribute("aria-label", label);
    audioButton.title = label;
    audioButton.toggleAttribute("data-playing", playing);
  }

  audioButton.addEventListener("click", async () => {
    if (!audio.paused) {
      audio.pause();
      return;
    }
    recordingError.hidden = true;
    try {
      if (audio.error) audio.load();
      await audio.play();
    } catch (error) {
      if (error.name !== "AbortError") recordingError.hidden = false;
      updateAudioButton();
    }
  });
  for (const event of ["play", "pause", "ended"]) audio.addEventListener(event, updateAudioButton);
  audio.addEventListener("error", () => {
    recordingError.hidden = false;
    updateAudioButton();
  });
  controls.hidden = false;
}

setupPortraitGallery(document.querySelector(".portrait-gallery"));
