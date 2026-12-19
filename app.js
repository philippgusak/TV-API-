const API_BASE = "https://api.tvmaze.com";
const STORAGE_KEY = "episode-index-library";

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
const overviewPoster = document.querySelector("#overview-poster");
const showMeta = document.querySelector("#show-meta");
const showSummary = document.querySelector("#show-summary");
const saveShowButton = document.querySelector("#save-show");
const episodeSearch = document.querySelector("#episode-search");
const episodeQuery = document.querySelector("#episode-query");
const episodeSearchStatus = document.querySelector("#episode-search-status");
const episodesStatus = document.querySelector("#episodes-status");
const nextUnwatchedButton = document.querySelector("#next-unwatched");
const watchlistSection = document.querySelector("#watchlist");
const watchlistCount = document.querySelector("#watchlist-count");
const watchlistShows = document.querySelector("#watchlist-shows");
const emptyWatchlist = document.querySelector("#empty-watchlist");
const castPanel = document.querySelector("#cast-panel");
const castStatus = document.querySelector("#cast-status");
const castList = document.querySelector("#cast-list");
const retryCastButton = document.querySelector("#retry-cast");
const actorDialog = document.querySelector("#actor-dialog");
const actorStatus = document.querySelector("#actor-status");
const actorShows = document.querySelector("#actor-shows");

let activeRequest;
let pendingSearch;
let actorRequest;
let currentShow;
const library = readLibrary();
const airDateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

function setStatus(message, state = "", target = statusMessage) {
  target.dataset.state = state;
  target.textContent = message;
}

function showSection(section) {
  for (const panel of [matchesSection, episodesSection, watchlistSection]) {
    panel.hidden = panel !== section;
  }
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

  // All four endpoints used here return lists. An empty list is a valid result.
  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error("TVmaze returned an unexpected response. Please try again.");
  }
  return data;
}

function showRequestError(error, target = statusMessage) {
  let message = error.message;

  if (error.name === "TimeoutError") {
    message = "TVmaze took too long to respond. Please try again.";
  } else if (error instanceof SyntaxError) {
    message = "Could not read the data from TVmaze. Check your connection and try again.";
  } else if (error instanceof TypeError) {
    message = "Could not get data from TVmaze. Check your connection and try again.";
  }

  setStatus(message, "error", target);
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  // Treat titles from the API as plain text so markup in a title stays harmless.
  if (text !== undefined) element.textContent = text;
  return element;
}

function makeImage(image, className = "") {
  const url = image?.medium ?? image?.original;
  if (!url) return null;

  const element = makeElement("img", className);
  element.alt = "";
  element.loading = "lazy";
  element.addEventListener("error", () => element.remove(), { once: true });
  element.src = url;
  return element;
}

function makePoster(image, className = "poster") {
  const poster = makeElement("span", className);
  poster.setAttribute("aria-hidden", "true");
  const posterImage = makeImage(image);
  if (posterImage) poster.append(posterImage);
  return poster;
}

function makeShowCard(show, onSelect, subtitle) {
  const item = document.createElement("li");
  const button = makeElement("button", "show-card");
  button.type = "button";

  const showInfo = makeElement("span", "show-info");
  showInfo.append(
    makeElement("span", "show-title", show.name),
    makeElement("span", "show-year", subtitle ?? show.premiered?.slice(0, 4) ?? "Year unknown"),
  );

  const arrow = makeElement("span", "card-arrow", "→");
  arrow.setAttribute("aria-hidden", "true");
  button.append(makePoster(show.image), showInfo, arrow);
  button.addEventListener("click", () => onSelect(button));
  item.append(button);
  return item;
}

function renderMatches(shows) {
  showList.replaceChildren();

  for (const { show } of shows) {
    const item = makeShowCard(show, (button) => loadShow(show, () => {
      beginRequest();
      setStatus("");
      showSection(matchesSection);
      button.focus();
    }));
    showList.append(item);
  }

  showSection(matchesSection);
  matchesTitle.focus();
}

function renderEpisodes(view, episodes) {
  // Group episodes by season. Sort numerically so Season 2 comes before Season 10.
  const seasons = new Map();

  for (const episode of episodes) {
    episode.name = episode.name?.trim() || "Untitled episode";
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
    seasonEpisodes.sort((first, second) =>
      (first.number ?? Number.MAX_SAFE_INTEGER) - (second.number ?? Number.MAX_SAFE_INTEGER),
    );

    const rows = [];
    for (const episode of seasonEpisodes) {
      const row = makeEpisodeRow(view, episode);
      rows.push(row);
      list.append(row.item);
    }

    view.groups.push({ group, rows, count: heading.lastElementChild });
    group.append(heading, list);
    seasonList.append(group);
  }

  view.rows = view.groups.flatMap(({ rows }) => rows);
  updateProgress(view);
}

function makeEpisodeRow(view, episode) {
  const item = makeElement("li", "episode");
  const details = makeElement("details", "episode-details");
  const summary = makeElement("summary", "episode-heading");
  const number = makeElement("span", "episode-number",
    episode.number == null ? "—" : String(episode.number).padStart(2, "0"),
  );
  number.prepend(makeElement("span", "sr-only", episode.number == null ? "Unnumbered episode " : "Episode "));
  summary.append(number, makeElement("span", "episode-title", episode.name));
  details.append(summary);

  // Build the details on first open so long series don't load hundreds of images.
  details.addEventListener("toggle", () => {
    if (details.open && details.children.length === 1) details.append(makeEpisodeDetails(episode));
  });

  const watchedLabel = makeElement("label", "watched-control");
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = view.watched.has(episode.id);
  checkbox.setAttribute("aria-label", "Watched: " + episode.name);
  checkbox.addEventListener("change", () => {
    if (checkbox.checked) view.watched.add(episode.id);
    else view.watched.delete(episode.id);
    library.watched[view.show.id] = [...view.watched];
    updateProgress(view);
    saveLibrary();
  });
  watchedLabel.append(checkbox, "Watched");

  item.append(details, watchedLabel);
  return { episode, item, details, summary };
}

function makeEpisodeDetails(episode) {
  const content = makeElement("div", "episode-content");
  const text = makeElement("div", "");
  const date = episode.airdate && new Date(episode.airdate);
  const airDate = date && Number.isFinite(date.getTime()) ? airDateFormat.format(date) : "";
  const facts = [airDate, episode.runtime && episode.runtime + " min"].filter(Boolean);
  if (facts.length) text.append(makeElement("p", "meta", facts.join(" · ")));

  const description = plainSummary(episode.summary);
  if (description) text.append(makeElement("p", "synopsis", description));
  const image = makeImage(episode.image, "episode-image");
  if (image) content.append(image);
  if (text.children.length) content.append(text);
  if (!content.children.length) content.append(makeElement("p", "meta", "Episode details are unavailable."));

  return content;
}

function plainSummary(html) {
  if (!html) return "";
  // A template lets us read TVmaze's HTML as text before displaying it.
  const template = document.createElement("template");
  template.innerHTML = html.replace(/<\/(?:p|div|li)>|<br\s*\/?>/gi, " ");
  return template.content.textContent.replace(/\s+/g, " ").trim();
}

function filterEpisodes(view) {
  const query = episodeQuery.value.trim().toLowerCase();
  const code = query.match(/^s(\d+)\s*e(\d+)$/);
  let matches = 0;

  for (const season of view.groups) {
    // Remember expanded seasons so clearing the filter restores the previous view.
    if (!view.filtering) season.wasOpen = season.group.open;
    let visible = 0;
    for (const { episode, item } of season.rows) {
      const match = code
        ? episode.season === Number(code[1]) && episode.number === Number(code[2])
        : episode.name.toLowerCase().includes(query);
      item.hidden = !match;
      if (match) visible += 1;
    }
    season.group.hidden = visible === 0;
    season.group.open = query ? visible > 0 : season.wasOpen;
    season.count.textContent = formatCount(visible, "episode");
    matches += visible;
  }

  view.filtering = Boolean(query);
  episodeSearchStatus.textContent = !query ? "" : matches
    ? formatCount(matches, "matching episode")
    : "No episodes match your search.";
}

function formatCount(count, noun) {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

function updateProgress(view) {
  const watched = view.rows.filter(({ episode }) => view.watched.has(episode.id)).length;
  // Only update the count after a successful fetch. Keep historical IDs for later.
  if (view.loaded && view.watched.size) library.counts[view.show.id] = watched;
  if (!view.watched.size) delete library.counts[view.show.id];
  const episodeTotal = view.rows.length;
  const counts = [formatCount(view.groups.length, "season"), formatCount(episodeTotal, "episode")];
  if (watched > 0) counts.push(watched + " watched");
  episodeCount.textContent = episodeTotal ? counts.join(" · ") : "";
  nextUnwatchedButton.hidden = watched === 0 || watched === episodeTotal;
}

function renderOverview(view) {
  const { show } = view;
  overviewPoster.replaceChildren(makePoster(show.image, "poster overview-poster"));
  episodesTitle.textContent = show.name;
  const years = [show.premiered?.slice(0, 4), show.ended?.slice(0, 4)].filter(Boolean);
  const rating = show.rating?.average;
  showMeta.textContent = [
    [...new Set(years)].join("–"),
    show.status,
    show.genres?.join(", "),
    rating == null ? "" : rating + "/10",
  ].filter(Boolean).join(" · ");
  showSummary.textContent = plainSummary(show.summary);
  updateWatchlistButton();
}

async function loadShow(show, goBack, backLabel = "Back to results") {
  const signal = beginRequest();
  const view = {
    show, signal, goBack, backLabel, groups: [], rows: [],
    watched: new Set(library.watched[show.id] ?? []),
  };
  currentShow = view;

  renderOverview(view);
  backButton.hidden = !goBack;
  backButton.textContent = "← " + backLabel;
  backButton.onclick = goBack ?? null;
  castPanel.open = false;
  castList.replaceChildren();
  retryCastButton.hidden = true;
  setStatus("", "", castStatus);
  episodeSearch.hidden = true;
  episodeQuery.value = "";
  episodeSearchStatus.textContent = "";
  seasonList.replaceChildren();
  updateProgress(view);
  setStatus("");
  setStatus("Loading episodes…", "loading", episodesStatus);
  showSection(episodesSection);
  episodesTitle.focus();

  try {
    // The search result supplies a unique show ID, which the episode endpoint needs.
    const episodes = await fetchFromTVmaze("/shows/" + show.id + "/episodes", signal);
    if (signal.aborted) return;

    const previousCount = library.counts[show.id];
    view.loaded = true;
    if (episodes.length > 0) {
      renderEpisodes(view, episodes);
      episodeSearch.hidden = false;
      setStatus("", "", episodesStatus);
    } else {
      updateProgress(view);
      setStatus("No episodes are available for " + show.name + ".", "notice", episodesStatus);
    }
    if (previousCount !== library.counts[show.id]) saveLibrary();
  } catch (error) {
    if (!signal.aborted) showRequestError(error, episodesStatus);
  }
}

async function loadCast(view) {
  if (!view || view.signal.aborted || view.castState) return;
  view.castState = "loading";
  retryCastButton.hidden = true;
  setStatus("Loading cast…", "loading", castStatus);

  try {
    const cast = await fetchFromTVmaze("/shows/" + view.show.id + "/cast", view.signal);
    if (view.signal.aborted) return;

    for (const { person, character } of cast) {
      const item = document.createElement("li");
      const button = makeElement("button", "show-card cast-card");
      button.type = "button";
      const info = makeElement("span", "show-info");
      info.append(
        makeElement("span", "show-title", person.name),
        makeElement("span", "show-year", character.name),
      );
      button.append(makePoster(person.image), info);
      button.addEventListener("click", () => openActor(person, view));
      item.append(button);
      castList.append(item);
    }

    view.castState = "loaded";
    setStatus(cast.length ? "" : "No cast information is available.", "notice", castStatus);
  } catch (error) {
    if (view.signal.aborted) return;
    view.castState = "";
    retryCastButton.hidden = false;
    showRequestError(error, castStatus);
  }
}

async function openActor(person, view) {
  actorRequest?.abort();
  actorRequest = new AbortController();
  const signal = AbortSignal.any([view.signal, actorRequest.signal]);
  document.querySelector("#actor-title").textContent = person.name;
  actorShows.replaceChildren();
  setStatus("Loading other shows…", "loading", actorStatus);
  if (!actorDialog.open) actorDialog.showModal();

  try {
    const credits = await fetchFromTVmaze("/people/" + person.id + "/castcredits?embed=show", signal);
    if (signal.aborted) return;

    // Multiple roles in one show can appear as separate credits. Display the show once.
    const otherShows = new Map();
    for (const credit of credits) {
      const show = credit._embedded?.show;
      if (show && show.id !== view.show.id) otherShows.set(show.id, show);
    }

    for (const show of otherShows.values()) {
      actorShows.append(makeShowCard(show, () => {
        actorDialog.close();
        loadShow(show, () => loadShow(view.show, view.goBack, view.backLabel), "Back to previous show");
      }));
    }

    setStatus(otherShows.size ? "" : "TVmaze lists no other shows for this actor.", "notice", actorStatus);
  } catch (error) {
    if (!signal.aborted) showRequestError(error, actorStatus);
  }
}

function readLibrary() {
  // Some browsers block storage for local files or private sessions.
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    // Validate individual entries so a damaged record doesn't hide the other shows.
    const shows = Array.isArray(saved?.shows) ? saved.shows.filter(show =>
      Number.isSafeInteger(show?.id) && typeof show.name === "string" &&
      [show.premiered, show.ended, show.summary].every(value => value == null || typeof value === "string") &&
      (show.genres == null || Array.isArray(show.genres))
    ) : [];
    const watched = {};
    for (const [showId, ids] of Object.entries(saved?.watched ?? {})) {
      if (/^\d+$/.test(showId) && Array.isArray(ids)) {
        watched[showId] = [...new Set(ids.filter(Number.isSafeInteger))];
      }
    }
    const counts = {};
    for (const id of Object.keys(watched)) {
      const count = saved.counts?.[id];
      if (Number.isInteger(count) && count >= 0 && count <= watched[id].length) counts[id] = count;
    }
    return { shows, watched, counts };
  } catch {
    // The app can still keep progress in memory for this session.
  }
  return { shows: [], watched: {}, counts: {} };
}

function saveLibrary() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(library));
  } catch {
    setStatus("Your browser could only save this change for the current session.", "notice");
  }
}

function updateWatchlistButton() {
  const saved = library.shows.some((show) => show.id === currentShow?.show.id);
  saveShowButton.textContent = saved ? "Remove from watchlist" : "Save to watchlist";
  watchlistCount.textContent = library.shows.length;
  watchlistCount.hidden = library.shows.length === 0;
}

function openWatchlist() {
  beginRequest();
  setStatus("");
  watchlistShows.replaceChildren();
  emptyWatchlist.hidden = library.shows.length > 0;

  for (const show of library.shows) {
    const watched = library.counts[show.id] ?? library.watched[show.id]?.length ?? 0;
    const subtitle = watched ? formatCount(watched, "episode") + " watched" : undefined;
    watchlistShows.append(makeShowCard(show, () => loadShow(show, openWatchlist, "Back to watchlist"), subtitle));
  }

  showSection(watchlistSection);
  document.querySelector("#watchlist-title").focus();
}

searchForm.addEventListener("submit", async (event) => {
  event.preventDefault(); // Keep the current page open while the API request runs.
  const query = showQuery.value.trim();

  if (!query) {
    // Clear only an unfinished title search. The current show's cast may still be loading.
    if (pendingSearch === activeRequest) pendingSearch?.abort();
    setStatus("Enter a TV show title to search.", "error");
    showQuery.focus();
    return;
  }

  const signal = beginRequest();
  pendingSearch = activeRequest;
  showSection(null);
  setStatus(`Searching for “${query}”…`, "loading");

  try {
    // Encode spaces and symbols so the entire show title is one query parameter.
    const shows = await fetchFromTVmaze(`/search/shows?q=${encodeURIComponent(query)}`, signal);
    if (signal.aborted) return;

    if (shows.length === 0) {
      setStatus(`No shows found for “${query}”. Try another title.`, "notice");
    } else if (shows.length === 1) {
      await loadShow(shows[0].show);
    } else {
      setStatus("");
      renderMatches(shows);
    }
  } catch (error) {
    if (!signal.aborted) showRequestError(error);
  } finally {
    if (pendingSearch?.signal === signal) pendingSearch = undefined;
  }
});

document.querySelector("#example-search").addEventListener("click", () => {
  showQuery.value = "The Big Bang Theory";
  searchForm.requestSubmit();
});

episodeQuery.addEventListener("input", () => filterEpisodes(currentShow));

nextUnwatchedButton.addEventListener("click", () => {
  const next = currentShow.rows.find(({ episode }) => !currentShow.watched.has(episode.id));
  if (!next) return;

  episodeQuery.value = "";
  filterEpisodes(currentShow);
  next.item.closest(".season").open = true;
  next.details.open = true;
  next.summary.focus();
});

castPanel.addEventListener("toggle", () => {
  if (castPanel.open) loadCast(currentShow);
});

retryCastButton.addEventListener("click", () => {
  castPanel.querySelector("summary").focus();
  loadCast(currentShow);
});

actorDialog.addEventListener("close", () => {
  if (!actorDialog.open) actorRequest?.abort();
});

document.querySelector("#open-watchlist").addEventListener("click", openWatchlist);

saveShowButton.addEventListener("click", () => {
  const show = currentShow.show;
  const saved = library.shows.findIndex((entry) => entry.id === show.id);

  if (saved === -1) library.shows.push(show);
  else library.shows.splice(saved, 1);

  saveLibrary();
  updateWatchlistButton();
});

updateWatchlistButton();
