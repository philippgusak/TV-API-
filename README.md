# Episode Index

I started with a simple question for my Applied AI project. If I type “Big Bang Theory” and press Enter, how does the app know which episodes to show me?

Episode Index lets you find a TV series, browse its episodes by season, explore the cast and keep track of what you’ve watched. It uses the public [TVmaze API](https://www.tvmaze.com/api).

## Run it locally

1. Download and extract the [repository ZIP](https://github.com/philippgusak/TV-API-/archive/refs/heads/main.zip) or run `git clone https://github.com/philippgusak/TV-API-.git`.
2. Open the extracted folder or the cloned `TV-API-` folder. Keep the files together and open `index.html` in a current browser with JavaScript enabled.
3. Connect to the internet for live data and posters. Search for **The Big Bang Theory** and select the 2007 series.

**Installation and configuration — Not applicable.** The browser runs HTML, CSS and plain JavaScript directly. The fonts are bundled. There is no package installation, build, account, API key or environment file to set up.

If your browser restricts local files or storage, you can serve the folder locally. With Python 3 installed, run `python -m http.server 8000 --bind 127.0.0.1` in the project folder and open [localhost](http://127.0.0.1:8000/). Use the same address each time to keep your progress together.

## Try it in a minute

- Search by title using **Enter** or **Search**. One match opens directly. For several matches, use the title, year and poster to pick the right show.
- Type `S03E07` in **Find an episode**. Open **The Guitarist Amplification** to see its date, runtime and summary. Clear the filter to browse all seasons again.
- Expand **Cast**, select Jim Parsons and open *Young Sheldon*. Use the back button in the app to return.
- Select **Save to watchlist**, mark *Pilot* as **Watched** and use **Next unwatched**. Reload, open **Watchlist** and check that your progress is there.

![Episode Index showing The Big Bang Theory, with season 3 episode 7 open](docs/episode-index.jpg)

## How I get the data

The browser sends HTTPS GET requests to `https://api.tvmaze.com`. Each response is a JSON list. These are the requests for the example above.

| Request | What the app uses |
| --- | --- |
| [Search by title](https://api.tvmaze.com/search/shows?q=The%20Big%20Bang%20Theory) | Each result contains a show object with its ID, year, description and poster. |
| [GET /shows/66/episodes](https://api.tvmaze.com/shows/66/episodes) | Season and episode numbers, names, dates, images, runtimes and summaries. |
| [GET /shows/66/cast](https://api.tvmaze.com/shows/66/cast) | Actors and their characters, loaded when you open Cast. |
| [GET /people/8680/castcredits?embed=show](https://api.tvmaze.com/people/8680/castcredits?embed=show) | Jim Parsons’s other shows. The app removes duplicates and the current show. |

The search path is `/search/shows?q=…`. JavaScript encodes the title, checks the HTTP response and parses the JSON. It groups episodes by season and sorts both numbers numerically. Searching within a show filters the list already in memory.

## What gets saved and why

I wanted to be able to close the page and come back to the same show. The browser stores saved show details, watched episode IDs grouped by show ID, and the last refreshed watched counts in `localStorage` under `episode-index-library`. Reopening a show fetches its episodes again. Removing a show from the watchlist keeps its watched history so you can add it back later.

## What I learned

At first I thought of the search as one step. I give the app a name and it gives me the episodes. When I asked how the endpoints work, the example that made it click was the difference between the series and the official podcast. Both came up for the same search. Picking the 2007 series gives me ID 66, and that is what goes into the next request. I can use the same ID for the cast. To find Jim Parsons’s other shows, I have to switch to his person ID, 8680.

I also asked whether I could add streaming platforms. I decided to leave that out because I wanted to keep this project to one free API without a key. Knowing the original broadcaster doesn’t tell me where I can stream the show in my country today.

One thing I underestimated was the difference between having a working app on my laptop and someone else being able to run it. The audit showed that the GitHub copy still had the purple design and required a login. That’s why I asked for a fresh clone, a screenshot of the actual version and a second check before making it public.

The test I found most useful was the one where the episode request succeeded but returned the wrong kind of data. The app said there were no episodes. I now understand why checking the HTTP status alone isn’t enough. An empty list is a valid answer. An unexpected object needs an error message. The [audit record](AUDIT.md) shows the original findings and the follow-up checks.

## Limitations

- TVmaze coverage varies. Dates, summaries, images or future episode titles can be missing. The standard episode list excludes specials.
- Live searches require a connection. If TVmaze limits requests, wait a few seconds and try again.
- Progress is local to the browser and site address. It does not sync across devices. Clearing site data removes it. With storage blocked, changes last only for the session. Saved show details can become outdated.

## Assistance and sources

I set the initial requirements, chose TVmaze, asked for explanations of the endpoints, decided which ideas to pursue and requested the redesign and audit. I used OpenAI ChatGPT and Codex extensively. They generated and revised the HTML, CSS and JavaScript, helped with Git and GitHub, ran the tests, investigated failures and drafted the README, reflection and audit record from our conversation. The automated test tools were used separately from the app.

TV data and images come from [TVmaze](https://www.tvmaze.com/) under its [API terms](https://www.tvmaze.com/api#licensing). The bundled [Geist](fonts/OFL-Geist.txt) and [Instrument Serif](fonts/OFL-Instrument-Serif.txt) fonts include their SIL Open Font Licenses.
