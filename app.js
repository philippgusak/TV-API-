const API_BASE = "https://api.tvmaze.com";

const searchForm = document.querySelector("#search-form");
const showQuery = document.querySelector("#show-query");
const statusMessage = document.querySelector("#status");
const matchesSection = document.querySelector("#matches");
const matchesTitle = document.querySelector("#matches-title");
const showList = document.querySelector("#show-list");
const episodesSection = document.querySelector("#episodes");
const episodesTitle = document.querySelector("#episodes-title");
const episodeCount = document.querySelector("#episode-count");
const seasonList = document.querySelector("#season-list");
const backButton = document.querySelector("#back-to-results");

let activeRequest;

function setStatus(message, state = "") {
  statusMessage.dataset.state = state;
  statusMessage.textContent = message;
}

function beginRequest() {
  // Cancel older requests so a slow response cannot replace a newer result.
  activeRequest?.abort();
  activeRequest = new AbortController();
  return activeRequest.signal;
}

async function fetchFromTVmaze(path, signal) {
  // fetch sends a GET by default. Convert the JSON response into JavaScript data.
  const response = await fetch(`${API_BASE}${path}`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
  });

  // fetch only rejects automatically for network problems, so check HTTP errors too.
  if (!response.ok) {
    throw new Error(response.status === 429
      ? "TVmaze is receiving too many requests. Please wait a few seconds and try again."
      : "TVmaze could not complete the request. Please try again.");
  }

  return response.json();
}

function showRequestError(error) {
  let message = error.message;

  if (error.name === "TimeoutError") {
    message = "TVmaze took too long to respond. Please try again.";
  } else if (error instanceof TypeError || error instanceof SyntaxError) {
    message = "Could not get data from TVmaze. Check your connection and try again.";
  }

  setStatus(message, "error");
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  // Treat titles from the API as plain text so markup in a title stays harmless.
  if (text !== undefined) element.textContent = text;
  return element;
}

function renderMatches(shows) {
  showList.replaceChildren();

  for (const { show } of shows) {
    const item = document.createElement("li");
    const button = makeElement("button", "show-card");
    button.type = "button";

    // Keep a placeholder behind the poster if it is missing or fails to load.
    const poster = makeElement("span", "poster");
    poster.setAttribute("aria-hidden", "true");
    const posterUrl = show.image?.medium ?? show.image?.original;

    if (posterUrl) {
      const image = document.createElement("img");
      image.alt = "";
      image.loading = "lazy";
      image.addEventListener("error", () => image.remove(), { once: true });
      image.src = posterUrl;
      poster.append(image);
    }

    const showInfo = makeElement("span", "show-info");
    showInfo.append(
      makeElement("span", "show-title", show.name),
      makeElement("span", "show-year", show.premiered?.slice(0, 4) || "Year unknown"),
    );

    const arrow = makeElement("span", "card-arrow", "→");
    arrow.setAttribute("aria-hidden", "true");
    button.append(poster, showInfo, arrow);
    button.addEventListener("click", () => loadEpisodes(show, button));
    item.append(button);
    showList.append(item);
  }

  matchesSection.hidden = false;
  matchesTitle.focus();
}

function renderEpisodes(show, episodes, selectedButton) {
  // Group episodes by season. Sort numerically so Season 2 comes before Season 10.
  const seasons = new Map();

  for (const episode of episodes) {
    if (!seasons.has(episode.season)) seasons.set(episode.season, []);
    seasons.get(episode.season).push(episode);
  }

  seasonList.replaceChildren();
  const seasonNumbers = [...seasons.keys()].sort((first, second) => first - second);

  for (const season of seasonNumbers) {
    // Native details/summary provides keyboard-friendly expand and collapse controls.
    const group = makeElement("details", "season");
    group.open = season === seasonNumbers[0];
    const heading = makeElement("summary", "season-heading");
    const seasonEpisodes = seasons.get(season);
    heading.append(
      makeElement("span", "season-title", `Season ${season}`),
      makeElement("span", "season-count", formatCount(seasonEpisodes.length, "episode")),
    );

    const list = makeElement("ol", "episode-list");
    list.setAttribute("role", "list");
    seasonEpisodes.sort((first, second) => {
      const firstNumber = first.number ?? Number.MAX_SAFE_INTEGER;
      const secondNumber = second.number ?? Number.MAX_SAFE_INTEGER;
      return firstNumber - secondNumber;
    });

    for (const episode of seasonEpisodes) {
      const item = makeElement("li", "episode");
      const number = makeElement("span", "episode-number");

      if (episode.number == null) {
        number.append(makeElement("span", "sr-only", "Unnumbered episode"));
        const dash = makeElement("span", "", "—");
        dash.setAttribute("aria-hidden", "true");
        number.append(dash);
      } else {
        number.append(makeElement("span", "sr-only", "Episode "));
        number.append(String(episode.number).padStart(2, "0"));
      }

      item.append(number, makeElement("span", "episode-title", episode.name));
      list.append(item);
    }

    group.append(heading, list);
    seasonList.append(group);
  }

  episodesTitle.textContent = show.name;
  episodeCount.textContent = `${formatCount(seasons.size, "season")} · ${formatCount(episodes.length, "episode")}`;
  backButton.hidden = !selectedButton;
  backButton.onclick = () => {
    episodesSection.hidden = true;
    matchesSection.hidden = false;
    selectedButton?.focus();
  };
  episodesSection.hidden = false;
  episodesTitle.focus();
}

function formatCount(count, noun) {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

async function loadEpisodes(show, selectedButton) {
  const signal = beginRequest();
  matchesSection.hidden = true;
  episodesSection.hidden = true;
  setStatus(`Loading episodes for ${show.name}…`, "loading");

  try {
    // The search result supplies a unique show ID, which the episode endpoint needs.
    const episodes = await fetchFromTVmaze(`/shows/${show.id}/episodes`, signal);
    if (signal.aborted) return;

    if (episodes.length > 0) {
      setStatus("");
      renderEpisodes(show, episodes, selectedButton);
      return;
    }

    setStatus(`No episodes are available for ${show.name}.`, "notice");
  } catch (error) {
    if (signal.aborted) return;
    showRequestError(error);
  }

  // After an empty or failed episode request, let the user pick from the same results.
  if (selectedButton) {
    matchesSection.hidden = false;
    if (document.activeElement === document.body) selectedButton.focus();
  }
}

searchForm.addEventListener("submit", async (event) => {
  event.preventDefault(); // Keep the current page open while the API request runs.
  const query = showQuery.value.trim();

  if (!query) {
    setStatus("Enter a TV show title to search.", "error");
    showQuery.focus();
    return;
  }

  const signal = beginRequest();
  matchesSection.hidden = true;
  episodesSection.hidden = true;
  setStatus(`Searching for “${query}”…`, "loading");

  try {
    // Encode spaces and symbols so the entire show title is one query parameter.
    const shows = await fetchFromTVmaze(`/search/shows?q=${encodeURIComponent(query)}`, signal);
    if (signal.aborted) return;

    if (shows.length === 0) {
      setStatus(`No shows found for “${query}”. Try another title.`, "notice");
    } else if (shows.length === 1) {
      await loadEpisodes(shows[0].show);
    } else {
      setStatus("");
      renderMatches(shows);
    }
  } catch (error) {
    if (!signal.aborted) showRequestError(error);
  }
});

document.querySelector("#example-search").addEventListener("click", () => {
  showQuery.value = "The Big Bang Theory";
  searchForm.requestSubmit();
});
