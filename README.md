# TV-API-

Episode Index is a small web app for finding TV shows and browsing their episodes by season.

## Run locally

Open `index.html` in your browser. Enter a show title such as `The Big Bang Theory` and press Enter or click **Search**. You need an internet connection to retrieve TV data.

## How it works

The app searches TVmaze with `GET /search/shows?q=…`, then uses the selected show's ID to load its episodes with `GET /shows/{id}/episodes`. It uses HTML, CSS, and JavaScript and requires no API key.

TV data and posters come from [TVmaze](https://www.tvmaze.com/api).
