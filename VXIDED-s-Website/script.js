const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#site-navigation");

document.querySelectorAll(".presave-banner").forEach((banner) => {
  const track = banner.querySelector(".presave-banner-track");

  if (!(banner instanceof HTMLAnchorElement) || !(track instanceof HTMLElement)) {
    return;
  }

  const groups = Array.from(track.querySelectorAll(".presave-banner-group"));
  const firstGroup = groups[0];
  const sourceCopy = firstGroup && firstGroup.querySelector(".presave-banner-copy");

  if (groups.length < 2 || !(sourceCopy instanceof HTMLElement)) {
    return;
  }

  const fillBanner = () => {
    const sampleCopy = groups[0].querySelector(".presave-banner-copy");
    const copyWidth = sampleCopy instanceof HTMLElement
      ? sampleCopy.getBoundingClientRect().width
      : 0;
    const bannerWidth = banner.clientWidth;

    if (copyWidth === 0 || bannerWidth === 0) {
      return;
    }

    const copyCount = Math.max(1, Math.ceil(bannerWidth / copyWidth));

    groups.forEach((group) => {
      group.replaceChildren(...Array.from({ length: copyCount }, () => sourceCopy.cloneNode(true)));
    });

    const groupWidth = groups[0].getBoundingClientRect().width;
    track.style.setProperty("--presave-duration", `${Math.max(20, groupWidth / 30)}s`);
  };

  fillBanner();
  window.addEventListener("resize", fillBanner);
});

if (menuToggle && navigation) {
  const setNavigationOpen = (isOpen) => {
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
    navigation.classList.toggle("is-open", isOpen);
    document.body.classList.toggle("navigation-open", isOpen);
  };

  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    setNavigationOpen(!isOpen);
  });

  navigation.addEventListener("click", (event) => {
    if (event.target instanceof HTMLAnchorElement) {
      setNavigationOpen(false);
    }
  });

  document.addEventListener("click", (event) => {
    if (
      menuToggle.getAttribute("aria-expanded") === "true" &&
      event.target instanceof Node &&
      !navigation.contains(event.target) &&
      !menuToggle.contains(event.target)
    ) {
      setNavigationOpen(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
      setNavigationOpen(false);
      menuToggle.focus();
    }
  });
}

const themeToggle = document.querySelector(".theme-toggle");

if (themeToggle) {
  const isDark = localStorage.getItem("vxided-theme") === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  themeToggle.checked = isDark;

  themeToggle.addEventListener("change", () => {
    const theme = themeToggle.checked ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("vxided-theme", theme);
  });
}

const studioCarousel = document.querySelector("[data-studio-carousel]");

if (studioCarousel) {
  const track = studioCarousel.querySelector("[data-carousel-track]");
  const previousButton = studioCarousel.querySelector("[data-carousel-prev]");
  const nextButton = studioCarousel.querySelector("[data-carousel-next]");

  if (track && previousButton && nextButton) {
    const updateCarouselButtons = () => {
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      previousButton.disabled = track.scrollLeft <= 4;
      nextButton.disabled = track.scrollLeft >= maxScroll - 4;
    };

    const scrollByCard = (direction) => {
      const firstCard = track.querySelector(".studio-note");

      if (!firstCard) {
        return;
      }

      const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
      const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth";

      track.scrollBy({
        left: direction * (firstCard.getBoundingClientRect().width + gap),
        behavior,
      });
    };

    previousButton.addEventListener("click", () => scrollByCard(-1));
    nextButton.addEventListener("click", () => scrollByCard(1));
    track.addEventListener("scroll", updateCarouselButtons, { passive: true });
    window.addEventListener("resize", updateCarouselButtons);
    updateCarouselButtons();
  }
}

const latestDropSection = document.querySelector("[data-latest-drop]");

if (latestDropSection) {
  const mainCard = latestDropSection.querySelector('[data-drop-card="main"]');
  const featureCard = latestDropSection.querySelector('[data-drop-card="feature"]');
  const platformDialog = latestDropSection.querySelector("[data-platform-dialog]");
  const spotifyLink = platformDialog && platformDialog.querySelector("[data-spotify-link]");
  const appleLink = platformDialog && platformDialog.querySelector("[data-apple-link]");
  const featureItems = latestDropSection.querySelector("[data-feature-items]");

  const safePlatformUrl = (url, expectedHost) => {
    if (typeof url !== "string") {
      return null;
    }

    try {
      const parsedUrl = new URL(url);
      return parsedUrl.protocol === "https:" && parsedUrl.hostname === expectedHost
        ? parsedUrl.href
        : null;
    } catch {
      return null;
    }
  };

  const setPlatformLink = (link, url, expectedHost) => {
    link.hidden = true;
    link.removeAttribute("href");
    const safeUrl = safePlatformUrl(url, expectedHost);

    if (!safeUrl) {
      return false;
    }

    link.href = safeUrl;
    link.hidden = false;
    return true;
  };

  const renderDrop = (card, release, statusMessage) => {
    const title = card.querySelector("[data-drop-title]");
    const artwork = card.querySelector("[data-drop-artwork]");
    const date = card.querySelector("[data-drop-date]");
    const status = card.querySelector("[data-drop-status]");
    const listenButton = card.querySelector("[data-open-platforms]");

    if (!title || !artwork || !date || !status || !listenButton) {
      return;
    }

    if (!release || typeof release.title !== "string" || !release.title) {
      title.textContent =
        card.dataset.dropCard === "feature"
          ? "No featured tracks found"
          : "Latest release unavailable";
      status.textContent = statusMessage;
      listenButton.disabled = true;
      card.removeAttribute("aria-busy");
      return;
    }

    title.textContent = release.title;
    if (typeof release.artworkUrl === "string" && release.artworkUrl.startsWith("https://")) {
      artwork.src = release.artworkUrl;
      artwork.alt = `Cover art for ${release.title}`;
    }

    if (typeof release.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(release.date)) {
      const releaseDate = new Date(`${release.date}T12:00:00Z`);

      if (!Number.isNaN(releaseDate.valueOf())) {
        date.dateTime = release.date;
        date.textContent = new Intl.DateTimeFormat(undefined, {
          dateStyle: "medium",
          timeZone: "UTC",
        }).format(releaseDate);
        date.hidden = false;
      }
    }

    const urls = release.urls || {};
    const spotifyUrl = safePlatformUrl(urls.spotify, "open.spotify.com");
    const appleMusicUrl = safePlatformUrl(urls.appleMusic, "music.apple.com");
    listenButton.dataset.spotifyUrl = spotifyUrl || "";
    listenButton.dataset.appleMusicUrl = appleMusicUrl || "";
    const hasSpotify = Boolean(spotifyUrl);
    const hasAppleMusic = Boolean(appleMusicUrl);
    listenButton.disabled = !hasSpotify && !hasAppleMusic;
    status.textContent = statusMessage;
    card.removeAttribute("aria-busy");
  };

  const showError = (message) => {
    [mainCard, featureCard].filter(Boolean).forEach((card) => {
      renderDrop(card, null, message);
    });

    if (featureItems) {
      featureItems.replaceChildren(document.createElement("li"));
      featureItems.firstElementChild.textContent = message;
    }

    latestDropSection.removeAttribute("aria-busy");
  };

  const renderFeatures = (features, emptyMessage) => {
    if (!featureItems) {
      return;
    }

    const validFeatures = Array.isArray(features)
      ? features.filter((feature) => feature && typeof feature.title === "string")
      : [];
    featureItems.replaceChildren();

    if (validFeatures.length === 0) {
      const item = document.createElement("li");
      item.textContent = emptyMessage;
      featureItems.append(item);
      return;
    }

    validFeatures.forEach((feature) => {
      const item = document.createElement("li");
      const dateText =
        typeof feature.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(feature.date)
          ? ` — ${new Intl.DateTimeFormat(undefined, {
              dateStyle: "medium",
              timeZone: "UTC",
            }).format(new Date(`${feature.date}T12:00:00Z`))}`
          : "";
      const url = feature.urls && feature.urls.spotify;
      const link = document.createElement("a");

      if (setPlatformLink(link, url, "open.spotify.com")) {
        link.textContent = `${feature.title}${dateText}`;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        item.append(link);
      } else {
        item.textContent = `${feature.title}${dateText}`;
      }

      featureItems.append(item);
    });
  };

  const loadLatestDrop = async () => {
    let response;

    try {
      response = await fetch("/api/latest-drop", {
        headers: { Accept: "application/json" },
      });
    } catch (error) {
      console.error("Latest release request failed.", error);
      showError("We couldn't check for the latest releases. Please try again later.");
      return;
    }

    let result;

    try {
      result = await response.json();
    } catch (error) {
      console.error("Latest release service returned invalid JSON.", error);
      showError("The latest release service returned an unexpected response.");
      return;
    }

    if (!response.ok) {
      console.error("Latest release lookup failed.", result);
      showError(
        result && typeof result.error === "string"
          ? result.error
          : "We couldn't check for the latest releases. Please try again later."
      );
      return;
    }

    const warnings = Array.isArray(result.warnings)
      ? result.warnings.filter((warning) => typeof warning === "string")
      : [];
    const featureWarnings = Array.isArray(result.featureWarnings)
      ? result.featureWarnings.filter((warning) => typeof warning === "string")
      : [];
    const mainRelease = result.release;
    const features = Array.isArray(result.features) ? result.features : [];
    const mainUrls = mainRelease && mainRelease.urls ? mainRelease.urls : {};
    const mainHasBothPlatforms =
      typeof mainUrls.spotify === "string" && typeof mainUrls.appleMusic === "string";

    renderDrop(
      mainCard,
      mainRelease,
      warnings.length
        ? warnings.join(" ")
        : mainHasBothPlatforms
          ? "Choose Spotify or Apple Music to listen."
          : "This release isn't listed on both services yet."
    );
    renderDrop(
      featureCard,
      features[0],
      featureWarnings.length
        ? featureWarnings.join(" ")
        : features.length
          ? "Your most recent featured track. Open Recent features to browse more."
          : "No recent featured tracks were found in Spotify's catalog."
    );
    renderFeatures(
      features,
      featureWarnings.length
        ? featureWarnings.join(" ")
        : "No recent featured tracks were found."
    );
    latestDropSection.removeAttribute("aria-busy");
  };

  if (mainCard && featureCard && platformDialog && spotifyLink && appleLink) {
    [mainCard, featureCard].forEach((card) => {
      const listenButton = card.querySelector("[data-open-platforms]");

      if (listenButton) {
        listenButton.addEventListener("click", () => {
          setPlatformLink(spotifyLink, listenButton.dataset.spotifyUrl, "open.spotify.com");
          setPlatformLink(appleLink, listenButton.dataset.appleMusicUrl, "music.apple.com");

          if (typeof platformDialog.showModal === "function") {
            platformDialog.showModal();
          } else {
            card.querySelector("[data-drop-status]").textContent =
              "Your browser doesn't support the streaming platform chooser.";
          }
        });
      }
    });

    [spotifyLink, appleLink].forEach((link) => {
      link.addEventListener("click", () => platformDialog.close());
    });

    platformDialog.addEventListener("click", (event) => {
      if (event.target === platformDialog) {
        platformDialog.close();
      }
    });

    loadLatestDrop();
  }
}

const musicSubmissionForm = document.querySelector("#music-submission-form");
const songLinkInput = document.querySelector("#song-link");
const stageNameInput = document.querySelector("#stage-name");
const submissionReasonInput = document.querySelector("#submission-reason");
const submitSongButton =
  musicSubmissionForm && musicSubmissionForm.querySelector('button[type="submit"]');
const submissionStatus = document.querySelector("#submission-status");

if (
  musicSubmissionForm &&
  songLinkInput &&
  stageNameInput &&
  submissionReasonInput &&
  submitSongButton &&
  submissionStatus
) {
  const validateSongLink = () => {
    const value = songLinkInput.value.trim();

    if (!value) {
      songLinkInput.setCustomValidity("");
      return;
    }

    let url;

    try {
      url = new URL(value);
    } catch {
      songLinkInput.setCustomValidity("Enter a valid Spotify or SoundCloud song link.");
      return;
    }

    const hostname = url.hostname.toLowerCase();
    const isAllowedHost =
      hostname === "open.spotify.com" ||
      hostname === "spotify.link" ||
      hostname === "soundcloud.com" ||
      hostname.endsWith(".soundcloud.com");
    const isSongLink = url.protocol === "https:" && isAllowedHost && url.pathname.length > 1;

    songLinkInput.setCustomValidity(
      isSongLink ? "" : "Use an HTTPS song link from Spotify or SoundCloud."
    );
  };

  songLinkInput.addEventListener("input", validateSongLink);
  musicSubmissionForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    validateSongLink();

    if (!musicSubmissionForm.reportValidity()) {
      return;
    }

    submitSongButton.disabled = true;
    submissionStatus.textContent = "Sending your submission…";

    try {
      const response = await fetch("/api/music-submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stageName: stageNameInput.value.trim(),
          songLink: songLinkInput.value.trim(),
          reason: submissionReasonInput.value.trim(),
        }),
      });
      const responseText = await response.text();
      let result;

      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error("The submission service returned an unexpected response. Please try again later.");
      }

      if (!response.ok) {
        throw new Error(
          typeof result.error === "string" ? result.error : "We couldn't send your submission."
        );
      }

      musicSubmissionForm.reset();
      songLinkInput.setCustomValidity("");
      submissionStatus.textContent = "Thanks! Your submission was sent successfully.";
    } catch (error) {
      console.error("Music submission failed.", error);
      submissionStatus.textContent =
        error instanceof Error ? error.message : "We couldn't send your submission. Please try again.";
    } finally {
      submitSongButton.disabled = false;
    }
  });
}

document.querySelectorAll("[data-current-year]").forEach((year) => {
  year.textContent = String(new Date().getFullYear());
});
