# Updating Spontaneous St.

Live site: https://lioravrahami.github.io/spontaneous-tlv/ (GitHub Pages, branch `main`, folder `/`). Push to `main` and it is live in a minute or two.

## What Lior is looking for

Small, social, spontaneous events in Gush Dan. A non-commercial feel matters more than the price. Friday and Saturday matter most. Early starts are better, late ones are welcome too.
Clubs, jams, board games, parties, markets, craft and weird things are all good. No conferences, nothing for networking or job seekers. Cosy beats big.

## Steps

1. **Gather** in his Chrome, signed in to Instagram, in the way `docs/scanning.md` describes. Prefer the organiser's own post or site over guides. Collect links too: tickets, WhatsApp groups and sites are usually behind "and 3 more" in the page's bio or in its Linktree.
2. **Write** each event as one short line in a text file outside the repo and turn it into JSON with `python3 tools/lines.py file.txt > new.jsonl`. The script explains the format and also adds new places. The JSON fields are below.
3. **Count the crowd** for each new page and post, code the photos, and add the results to the private scan folder (`docs/scanning.md`). Every ten pages, code 135 old photos again blind to see that your eye has not drifted. Then `python3 tools/photos.py PRIVATE_DIR` for smiles, outdoors and black and white, and `python3 tools/crowd.py PRIVATE_DIR`, then `python3 tools/model.py` (relearns the one estimate per event). A new page needs an entry in `data/pages.json`: `{"name":"Tarab","links":{"whatsapp":"…","website":"…"}}`. These links are added to all its events.
4. `python3 tools/merge.py new.jsonl` adds the events, stops on any mistake and rewrites the calendar feeds `events.ics` and `weekend.ics`. Run it after step 3, because calendar entries end with the crowd numbers.
5. Look at the site locally (`python3 -m http.server`), also at phone width, then commit and push.
6. Open the live site and check one of the new events.

Never commit photos, usernames, names or per-person rows. Only totals. Never guess religion, education, origin, politics or sexual orientation of people, not even as a total.
The error of the men and women share should be under 4 points for every page that lists enough people. With fewer than 156 recognisable people, read more photos: `IG.page({cap: 300})`.

## The review rule (Lior, 26 December 2026)

Before an event goes in, open every link you give it and ask: **is this enough for Lior to verify the time and the place?**
1. The page must show the day or date, the hour and the place, and it must be clear that this is about now: a date with a year, a ticket date, a dated post. "Every Saturday" on an undated page is not enough.
2. Compare it with your entry: how often (weekly or once a month?), the level, the hours, the address.
3. If it is not enough, find and link a page that is. **If there is none, do not add the event.** `status: check` is not a way around this.

`tools/merge.py` refuses a new event without `proof`: `{"url":"one of its links","when":"as the page says it","where":"as the page says it","seen":"2026-12-26"}`. Copy it from the page, never from memory or from a list. Look at repeating events again when `seen` is older than three months. Events without `proof` are from before this rule and still have to be reviewed.

## A round of gathering

There are no automatic rounds. Lior stopped them on 24 December 2026, because a turn that starts by itself cannot use his Chrome. **Do not schedule any.** A round happens when he asks for one in the side panel.

1. **Fit comes before number.** The first 123 events were half things you take part in. Whole concert programmes of venues brought that down to a quarter, and he noticed. Look for circles, jams, games, dancing, workshops, walks, volunteering and odd evenings first. From a concert venue take only what stands out.
2. **Pick sources** in `tools/sources.tsv`: those whose "read again" day has come, then one or two from "not read yet". Update their row afterwards.
3. **Read cheaply.** Print one sample before a whole page, take JSON-LD where there is one, filter by title before opening details, cut texts to about 200 characters. Work in one extra tab in his Chrome and close it at the end. Do not touch his own tab. Without Chrome only WebSearch and WebFetch work, unless he allowed the event sites under Settings > Capabilities; that finds about 30 events, mostly weak ones.
4. **Enter only events you read beyond the title**, on the organiser's page where possible. Say nothing that the source does not say. If a date, place or price is not sure, use `status: check` and a note. A weekly event needs a sign of life from the last six months (a dated post, a recent poster, a ticket date). Look at the poster picture too: Lior found one from 2022. No sign of life: leave it out.
5. **Check that the event is for him:** open to men, not for children, seniors, soldiers or newcomers only.
6. **Write** the finds in a text file outside the repo and run `python3 tools/lines.py file.txt > new.jsonl` (the format is explained in the script). New places need coordinates: OpenStreetMap's search page, one request a second. Tag honestly: `com: 1` and `cozy` lift an event in "For you".
7. `python3 tools/merge.py new.jsonl` skips twins. Then test, commit, push, and look at the live site.
8. **Report in two or three lines**: how many are new, the best few for him, what runs dry.
9. **Spare time**: count the crowd of pages without numbers (`docs/scanning.md`), clear up `status: check`, look at the answers to "Was it true?" (Google Form "Spontaneous St.: was it true?" in his account; rows that start with "test" or are empty are mine). More open work is listed in `/home/claude/gather/todo.md`, outside the repo; `/home/claude/gather` also holds the text files of earlier rounds.

## An event

```json
{"id":"shevet-singing","title":"Shevet singing circle","what":"One to three plain sentences: what happens there.",
 "start":"2026-12-27T20:30","end":"2026-12-27T23:00","endGuess":true,"doors":"20:00",
 "kind":"once | dropin | course","meetings":11,"schedule":"Every Sunday, no sign-up",
 "repeat":"weekly | biweekly | monthly","until":"2027-03-09","skip":["2027-01-03"],"dates":["2026-12-24T17:00","2026-12-25T09:00/2026-12-25T17:00"],
 "price":{"kind":"free | donation | paid","min":50,"max":100,"note":"Suggested, paid on the spot"},
 "com":1,"size":[25,60],"sizeWhy":"Living-room-sized space","place":"shevet",
 "tags":["singing","joinin","solo"],"lang":["he"],"account":"shevetribe","post":"DhAiQFMhlvT",
 "links":{"instagram":"…","tickets":"…","website":"…","source":"…"},"status":"check","notes":"…","faith":"Messianic"}
```

- Times are Israel local time. Use `repeat` for regular events or `dates` for a fixed list, not both. A date can carry its own end after a slash.
- `kind: course` means you commit to all the `meetings`, and the app says so in a blue box. `dropin` means you can come once.
- `com` is how commercial it is. **1 community**: volunteers, a community, a church, a nonprofit or the city; free, by donation or at cost. **2 indie**: a small independent place or organiser whose ticket covers the evening. **3 commercial**: a business selling tickets, courses or drinks.
- `size` is a guess at how many people come, with the reason in `sizeWhy`.
- `status: check` paints the curb red and white. Use it when a date, place or price is not confirmed, and say why in `notes`.
- `links`: every useful address, once. Known keys: `tickets`, `form`, `whatsapp`, `telegram`, `instagram`, `website`, `facebook`, `playlist`, `music`, `source`. Any other key is shown as its own name, like `"Guided tours"`. Copy WhatsApp codes exactly and check them against the page.
- `faith` describes the event itself in the organisers' own words. Never guess it about people.
- Tags live in `assets/js/tags.js`. Weekday, start time, price, commercial level, commitment, size, crowd, area and language are worked out by the app, so don't add them by hand.
- Every page and place is a filter too: `?tags=@amama_jazzroom` or `?tags=at:tami`. `not-` and `and-` before a tag mean "must not have" and "must have", as in `?tags=not-watch,solo`. Useful for a link to exactly what he asks for.
- Titles are at most 70 characters and texts at most 330. Write plainly and say what happens, not how great it is. Lior finds long texts in the app itself tiring: explanations belong in About.
