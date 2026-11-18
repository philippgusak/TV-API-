# TV-API-

Episode Index is a small web app for finding TV shows and browsing their episodes by season.

## Run locally

Open `index.html` in your browser. Enter a show title such as `The Big Bang Theory` and press Enter or click **Search**. You need an internet connection to retrieve TV data.

## Explore a show

Open an episode to see its air date, runtime, and summary when available. Use **Find an episode** to search by title or by a code like `S03E07`. Open **Cast** and choose an actor to explore their other shows.

Use **Save to watchlist** to keep a show handy. Mark episodes as **Watched** and use **Next unwatched** to jump to the first episode you haven't marked. The watchlist and progress are saved in the current browser.

## How it works

The app searches TVmaze with `GET /search/shows?q=…`, then uses the selected show's ID to load its episodes with `GET /shows/{id}/episodes`. The cast and actor credits load on demand from `GET /shows/{id}/cast` and `GET /people/{id}/castcredits?embed=show`. The app uses HTML, CSS, and JavaScript and requires no API key.

TV data and posters come from [TVmaze](https://www.tvmaze.com/api).
