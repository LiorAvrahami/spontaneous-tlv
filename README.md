# Spontaneous St.

A web app that lists small live events in Tel Aviv, Ramat Gan, Givatayim and the rest of Gush Dan: jams, singing circles, markets, odd films, dances, courses.
Every event has a link to where it was found, a price, an estimated group size, tags, and a count of who likes it on Instagram.

**Open it: https://lioravrahami.github.io/spontaneous-tlv/**

## Using the app

- **Tags** filter the list. Tags in one group mean "either", tags in different groups mean "and": *Free* + *Dance* + *Weekend* shows free dance events on Friday or Saturday.
- **The curb** next to each event is painted by price: bare concrete is free, blue and white is paid, a little blue is "you choose", red and white means check before you go.
- **Add to calendar** opens Google Calendar with everything filled in, or downloads a file with a reminder two hours before. For a course it can add all the meetings.
- **The bar with ♂ and ♀** is the share of men and women among people who liked the post and the page. The small line on it is one standard error.
- **Surprise me** picks one of the listed events. The bookmark saves an event in this browser only.
- The address bar always holds your filters, so a filtered list can be shared or bookmarked.

## How it is kept up to date

Lior asks Claude to gather events, Claude reads Instagram and the organisers' own sites in Lior's browser, then edits the files below and pushes. There is no server and no automatic scraping.

| File | What it holds |
| --- | --- |
| `data/events.json` | One event per line |
| `data/places.json` | Venues and their coordinates |
| `data/crowd.json` | Totals from profile photos, per page and per post. No people, only counts |
| `tools/merge.py` | Adds new events and checks every field |
| `tools/crowd.py` | Turns photo codes into `data/crowd.json` |
| `tools/instagram/ig.js` | The read-only helper used in the browser |
| `docs/scanning.md` | How Instagram is scanned and how the crowd numbers are made |
| `CLAUDE.md` | Step-by-step instructions for the next update |

Run it on your computer with `python3 -m http.server` in this folder. There is no build step.

## Credits

Icons: [Lucide](https://lucide.dev) (ISC). Fonts: Karantina, Assistant and Barlow Condensed (SIL Open Font License). Map: [Leaflet](https://leafletjs.com) (BSD), OpenStreetMap and CARTO.
