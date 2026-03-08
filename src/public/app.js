const gallery = document.getElementById("gallery");

let mediaSignature = "";
let displayedMedia = [];
let tileStates = [];
let layoutFrame = null;

function randomize(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[randomIndex]] = [copy[randomIndex], copy[index]];
  }
  return copy;
}

function signature(items) {
  return items
    .map((item) => `${item.name}:${item.modifiedAt}:${item.sizeBytes}`)
    .sort()
    .join("|");
}

function enforceMute(videoElement) {
  videoElement.muted = true;
  videoElement.defaultMuted = true;
  videoElement.volume = 0;
}

function preferredSpan(ratio, columnCount) {
  if (columnCount < 4) {
    return 1;
  }

  if (ratio >= 2.2 && columnCount >= 6) {
    return 3;
  }

  if (ratio >= 1.45) {
    return 2;
  }

  return 1;
}

function choosePlacement({ ratio, heights, columnCount, colWidth, gap }) {
  const prefSpan = Math.min(preferredSpan(ratio, columnCount), columnCount);
  const candidateSpans = Array.from(
    new Set([prefSpan, Math.max(1, prefSpan - 1), 1]),
  ).filter((span) => span <= columnCount);

  let best = null;

  for (const span of candidateSpans) {
    for (let start = 0; start <= columnCount - span; start += 1) {
      const y = Math.max(...heights.slice(start, start + span));
      const width = colWidth * span + gap * (span - 1);
      const minHeight = window.innerWidth <= 760 ? 140 : 190;
      const height = Math.max(minHeight, width / Math.max(ratio, 0.01));
      const penalty = Math.abs(span - prefSpan) * 90;
      const score = y + height + penalty;

      if (!best || score < best.score) {
        best = { start, span, y, width, height, score };
      }
    }
  }

  return best;
}

function scheduleLayout() {
  if (layoutFrame !== null) {
    return;
  }

  layoutFrame = window.requestAnimationFrame(() => {
    layoutFrame = null;
    applyMasonryLayout();
  });
}

function applyMasonryLayout() {
  if (!tileStates.length) {
    gallery.style.height = "0px";
    return;
  }

  const gap =
    Number.parseFloat(getComputedStyle(gallery).getPropertyValue("--grid-gap")) || 1;
  const containerWidth = gallery.clientWidth;
  if (!containerWidth) {
    return;
  }

  const minColumnWidth = window.innerWidth <= 760 ? 150 : 255;
  const columnCount = Math.max(
    2,
    Math.floor((containerWidth + gap) / (minColumnWidth + gap)),
  );
  const colWidth = (containerWidth - gap * (columnCount - 1)) / columnCount;
  const heights = Array.from({ length: columnCount }, () => 0);

  for (const state of tileStates) {
    const ratio = state.ratio || 1;
    const placement = choosePlacement({
      ratio,
      heights,
      columnCount,
      colWidth,
      gap,
    });

    state.element.style.left = `${placement.start * (colWidth + gap)}px`;
    state.element.style.top = `${placement.y}px`;
    state.element.style.width = `${placement.width}px`;
    state.element.style.height = `${placement.height}px`;

    const newHeight = placement.y + placement.height + gap;
    for (let index = placement.start; index < placement.start + placement.span; index += 1) {
      heights[index] = newHeight;
    }
  }

  gallery.style.height = `${Math.max(...heights) - gap}px`;
}

function buildTile(item, index) {
  const tile = document.createElement("article");
  tile.className = "tile";
  tile.style.animationDelay = `${Math.min(index, 30) * 10}ms`;

  const state = {
    element: tile,
    ratio: item.type === "video" ? 16 / 9 : 1,
  };

  if (item.type === "video") {
    const video = document.createElement("video");
    video.className = "tile-media";
    video.src = item.src;
    video.preload = "metadata";
    video.autoplay = true;
    video.loop = true;
    video.controls = false;
    video.playsInline = true;
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    enforceMute(video);

    video.addEventListener("volumechange", () => enforceMute(video));
    video.addEventListener("loadedmetadata", () => {
      if (video.videoWidth && video.videoHeight) {
        state.ratio = video.videoWidth / video.videoHeight;
        scheduleLayout();
      }
      video.play().catch(() => {});
    });

    tile.appendChild(video);
    return { tile, state };
  }

  const image = document.createElement("img");
  image.className = "tile-media";
  image.src = item.src;
  image.alt = "";
  image.loading = "lazy";
  image.addEventListener("load", () => {
    if (image.naturalWidth && image.naturalHeight) {
      state.ratio = image.naturalWidth / image.naturalHeight;
      scheduleLayout();
    }
  });
  tile.appendChild(image);
  return { tile, state };
}

function render(items) {
  gallery.replaceChildren();
  tileStates = [];
  const fragment = document.createDocumentFragment();

  items.forEach((item, index) => {
    const { tile, state } = buildTile(item, index);
    tileStates.push(state);
    fragment.appendChild(tile);
  });

  gallery.appendChild(fragment);
  scheduleLayout();
}

async function loadMedia({ initial = false } = {}) {
  try {
    const response = await fetch(`/media/manifest.json?ts=${Date.now()}`, {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`Manifest request failed (${response.status})`);
    }

    const payload = await response.json();
    const media = Array.isArray(payload.media) ? payload.media : [];
    const nextSignature = signature(media);

    if (initial || nextSignature !== mediaSignature) {
      mediaSignature = nextSignature;
      displayedMedia = randomize(media);
      render(displayedMedia);
    }
  } catch (error) {
    console.error(error);
  }
}

const resizeObserver = new ResizeObserver(() => {
  scheduleLayout();
});
resizeObserver.observe(gallery);
window.addEventListener("resize", scheduleLayout);

loadMedia({ initial: true });
setInterval(() => loadMedia(), 15000);
