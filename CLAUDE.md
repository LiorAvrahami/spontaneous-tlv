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

## The loop

Lior asked on 24 December 2026 for a round of gathering every 30 minutes, with 500 new events as the goal of each round, until he says stop. A round starts with a scheduled message in the chat.

1. **If he wrote "stop"** or anything like it, do nothing and do not schedule another round.
2. **Schedule the next round first** (`send_later`, 30 minutes, the same text), so that a round that breaks does not end the loop.
   **What a round can use.** A round that starts by itself cannot use his Chrome: the side panel's tools work only in a turn that he started with a message from the panel. Then try the shell first (`curl https://www.ogo.co.il/robots.txt`): it reaches the event sites if he allowed them under Settings > Capabilities. If not, use WebSearch limited to one site and WebFetch on the pages it returns. Venue pages such as `www.ogo.co.il/en/organizer/bar-giora` list 20 to 30 events in one call. Stop after about 25 web calls: such a round finds about 30 events, not 500. Do offline work from the open list instead. When he writes from the panel, do a big round with Chrome.
3. **Pick sources** in `tools/sources.tsv`: those whose "read again" day has come, then one or two from "not read yet". Update their row afterwards.
4. **Read cheaply.** Print one sample before a whole page, take JSON-LD where there is one, filter by title before opening details, cut texts to about 200 characters. Work in one extra tab in his Chrome and close it at the end. Do not touch his own tab.
5. **Write** the finds in a text file outside the repo and run `python3 tools/lines.py file.txt > new.jsonl` (the format is explained in the script). New places need coordinates: OpenStreetMap's search page, one request a second.
6. **Check** that the event is for him: open to men, not for children, seniors, soldiers or newcomers only. Say nothing that the source does not say. If a date, place or price is not sure, use `status: check` and a note.
7. `python3 tools/merge.py new.jsonl` skips twins. Then test, commit, push, and look at the live site.
8. **Report in two or three lines**: how many are new, the best few for him, which sources run dry. Numbers go down after the first rounds; never fill up with weak or invented events. When a round finds fewer than about 20, tell him that a daily round would be enough.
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
- Titles are at most 70 characters and texts at most 330. Write plainly and say what happens, not how great it is. Lior finds long texts in the app itself tiring: explanations belong in About.
