# Spontaneous St.

A web app that lists small live events in Tel Aviv, Ramat Gan, Givatayim and the rest of Gush Dan: jams, singing circles, markets, odd films, dances, courses.
Every event has a link to where it was found, a price, an estimated group size, tags, and a count of who likes it on Instagram.

**Open it: https://lioravrahami.github.io/spontaneous-tlv/**

## Using the app

- **Tags** filter the list. Tags in one group mean "either", tags in different groups mean "and": *Free* + *Dance* + *Weekend* shows free dance events on Friday or Saturday.
- **The curb** next to each event is painted by price: bare concrete is free, blue and white is paid, a little blue is "you choose", red and white means check before you go.
- **Add to calendar** opens Google Calendar with everything filled in, or downloads a file with a reminder two hours before. For a course it can add all the meetings.
- **The bar with ♂ and ♀** is the share of men and women among people who liked the post and the page. The line on it is one standard error, so it is long when only a few people liked the post.
- **Who comes** puts every page on a map by any two numbers you choose: women, age, smiling, performing, regulars and more. *Shared people* draws which pages the same people like. Press a dot to meet one crowd: 100 of them drawn as icons, their ages, how they differ from the other pages, what goes together inside the crowd, and which other pages the same people like.
- **Surprise me** picks one of the listed events. The bookmark saves an event in this browser only.
- **Subscribe** at the bottom of the page puts all events, or only Fridays and Saturdays, in Google Calendar and keeps them up to date.
- The address bar always holds your filters, so a filtered list can be shared or bookmarked.

## How it is kept up to date

Lior asks Claude to gather events, Claude reads Instagram and the organisers' own sites in Lior's browser, then edits the files below and pushes. There is no server and no automatic scraping.

| File | What it holds |
| --- | --- |
| `data/events.json` | One event per line |
| `data/places.json` | Venues and their coordinates |
| `data/crowd.json` | Totals from profile photos, per page and per post. No people, only counts |
| `data/pages.json` | The name shown for each Instagram page |
| `tools/merge.py` | Adds new events and checks every field |
| `events.ics`, `weekend.ics` | The same events as calendars to subscribe to, written by `tools/feed.mjs` |
| `tools/crowd.py` | Turns photo codes into `data/crowd.json` |
| `tools/photos.py` | Reads smiles, outdoor photos and black-and-white photos the same way on every page |
| `tools/instagram/ig.js` | The read-only helper used in the browser |
| `docs/scanning.md` | How Instagram is scanned, through likes and through followers |
| `docs/reading-a-crowd.md` | The best way found for each crowd number, and how accurate it is |
| `docs/insights.md` | Everything learned about these crowds, about Instagram and about reading photos |
| `CLAUDE.md` | Step-by-step instructions for the next update |

Run it on your computer with `python3 -m http.server` in this folder. There is no build step.

## Credits

Icons: [Lucide](https://lucide.dev) (ISC). Fonts: Karantina, Assistant and Barlow Condensed (SIL Open Font License). Map: [Leaflet](https://leafletjs.com) (BSD) with OpenStreetMap tiles.
