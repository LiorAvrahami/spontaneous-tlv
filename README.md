# Spontaneous St.

A web app that lists small live events in Tel Aviv, Ramat Gan, Givatayim and the rest of Gush Dan: jams, singing circles, markets, odd films, dances, courses.
Every event has a link to where it was found, a price, an estimated group size, tags, and a count of who likes it on Instagram.

**Open it: https://lioravrahami.github.io/spontaneous-tlv/**

## Using the app

- **Filters**: days of the week, start time, price, kind of event, vibe, crowd, area. Choices in one group mean "either", different groups mean "and": *Tue* + *Thu* + *Free* + *Dance* shows free dance events on Tuesdays or Thursdays. Right-click a filter, or hold it on a phone, to use it as **or**, **and** (must have) or **not** (must not have). In the address: `?tags=music,and-solo,not-watch`.
- **Pages**: open an event to bookmark the Instagram page behind it, or to hide everything from it. An event without a page goes by its place. Bookmarked pages become filters of their own; hidden pages disappear everywhere and can be brought back at the bottom of the list. All of this stays in your browser.
- **The curb** next to each event is painted by price: bare concrete is free, blue and white is paid, a little blue is "you choose", red and white means check before you go.
- **Add to calendar** opens Google Calendar with everything filled in, or downloads a file with a reminder two hours before. The entry holds every link (tickets, WhatsApp group, site) and ends with the crowd numbers. For a course it can add all the meetings.
- **Tonight** lists what you can still reach from where you are: minutes on foot and by bike, when to leave, and pairs of events that fit in one evening. Your location stays on your device.
- **The bar with ♂ and ♀** is the likely share of men and women, worked out from the people who liked the event's post and its page together. The line on it is one standard error. Open an event to see both counts.
- **For you** is one of the ways to sort. It counts which tags turn up among the events and pages you save and hide, on your own device.
- **Was it true?** After an event you saved, the app asks what you saw. Answers go without a name to a private form.
- **Who comes** puts every page on a map by any two numbers you choose: women, age, smiling, performing, regulars and more. *Shared people* draws which pages the same people like. A bigger dot is a page with more events. The filters work here too: they change the size of the dots, and a page without a fitting event disappears. Press a dot to meet one crowd and see what is coming up there.
- **Back** returns to the previous view inside the app, at the same spot, and closes popups.
- **About** holds the calendars to subscribe to and explains the colours and the numbers. The bookmark saves an event in this browser only.
- A phone starts with short cards; tap one to open it. The address bar always holds your filters, so a filtered list can be shared.

## How it is kept up to date

Lior asks Claude to gather events, Claude reads Instagram and the organisers' own sites in Lior's browser, then edits the files below and pushes. There is no server and no automatic scraping.

| File | What it holds |
| --- | --- |
| `data/events.json` | One event per line |
| `data/places.json` | Venues and their coordinates |
| `data/crowd.json` | Totals from profile photos, per page and per post. No people, only counts |
| `data/pages.json` | The name of each Instagram page, and links that belong to all its events (WhatsApp group, site) |
| `tools/merge.py` | Adds new events, skips what is already there and checks every field |
| `tools/lines.py` | Turns short lines into events and new places |
| `tools/sources.tsv` | Where events come from, how to read each source and when to read it again |
| `events.ics`, `weekend.ics` | The same events as calendars to subscribe to, written by `tools/feed.mjs` |
| `tools/crowd.py` | Turns photo codes into `data/crowd.json` |
| `tools/model.py` | Learns how far an event's crowd lies from its page's crowd, for the one estimate per event |
| `tools/photos.py` | Reads smiles, outdoor photos and black-and-white photos the same way on every page |
| `tools/instagram/ig.js` | The read-only helper used in the browser |
| `docs/scanning.md` | How Instagram is scanned, through likes and through followers |
| `docs/reading-a-crowd.md` | The best way found for each crowd number, and how accurate it is |
| `docs/insights.md` | Everything learned about these crowds, about Instagram and about reading photos |
| `tools/app_icon.py` | Draws the app icons in the style of the street sign |
| `CLAUDE.md` | Step-by-step instructions for the next update |

Run it on your computer with `python3 -m http.server` in this folder. There is no build step.

## Credits

Icons: [Lucide](https://lucide.dev) (ISC). Fonts: Karantina, Assistant and Barlow Condensed (SIL Open Font License). Map: [Leaflet](https://leafletjs.com) (BSD) with OpenStreetMap tiles.
