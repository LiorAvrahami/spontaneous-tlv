# Scanning Instagram

How events and crowd numbers get from Instagram into this app. What the numbers mean and how accurate they are is in [reading-a-crowd.md](reading-a-crowd.md).

## Rules

- Work in Lior's own signed-in Chrome, with Instagram in English. Read only what is on the screen. Never call Instagram's private API: it was refused as unauthorised.
- Never open a personal profile. Stay on the page that posts the event, its posts and the lists that open over them.
- People stay in the browser tab. Usernames, names and photos are never printed, saved or committed. Only totals go into this repo.
- Clean up at the end (last section).

## The helper

Paste [`tools/instagram/ig.js`](../tools/instagram/ig.js) into the console of an instagram.com tab. It keeps a copy of itself, so after every page load `(0,eval)(localStorage.__ig)` is enough. Jobs over 30 seconds run in the background: `IG.start('page', {...})`, then `await IG.poll()` until it stops saying `running`.

| Call | What it does |
|---|---|
| `IG.bio()` | The text at the top of a page |
| `IG.caps(12)` | Captions, dates and co-authors of the 12 latest posts |
| `IG.page({ev: ['CODE']})` | The page's crowd, then everyone listed on the posts you name |
| `IG.post()` | The crowd of one post, on its own page `/p/CODE/` |
| `IG.followers(120)` | The newest followers |
| `IG.preload()`, `IG.sheet(0)` | Numbered photo sheets of 135 people, to read from a screenshot |
| `IG.overlap()` | How many people two scanned pages share |
| `IG.cleanup()` | Forgets the people of this scan. With `true` it also forgets the scrambled likers of all pages |

## Finding events

1. Open the page and run `IG.caps()`. Look for a date that has not passed, a place and a price.
2. If the text is an image, open the post and read the picture.
3. Follow it to the organiser's own post, site or ticket page. A guide or a repost is only a lead.
4. Write the event as described in [CLAUDE.md](../CLAUDE.md). If a date, place or price is not confirmed, set `status: check` and say why.
5. New pages come from co-authors and tagged places in good posts. That finds small organisers that search doesn't.

## Counting a crowd through likes

This is the method the app uses.

1. On the page, run `IG.page({ev: [codes of its events]})`. It takes 2 to 4 minutes and:
   - reads the like counts of the last 30 posts, leaving out pinned ones;
   - opens the likes list of the 10 most-liked;
   - pools everyone listed, keeps each person once and draws 240 at random;
   - adds everyone listed on the event's own post.
2. Show the photos with `IG.sheet(0)`, `IG.sheet(135)` and so on, and take a screenshot of each.
3. Write one code per photo, in order (next section).
4. The result line has `listed`, `unique` and `regulars`: the share of people who liked at least two of the ten posts.

For a single post, open `/p/CODE/` and run `IG.post()`.

## Counting a crowd through followers

`IG.followers(120)` opens the followers list and reads it from the top.

Likes and followers answer different questions:

| | Likes | Followers |
|---|---|---|
| Who | People who reacted to these posts lately | People who followed most recently, active or not |
| Order | Mixed, but the first 20 are not typical, so collect everyone and draw at random | Newest first, and there is no way to reach the older ones |
| How many | About 100 per post, up to 200 | 50 to a few hundred, then the list stops |
| One event | Yes | No |
| Time | 2 to 4 minutes a page | 20 seconds |

Use likes. Use followers only as a quick look, or for a page that hides its likes.

## Photo codes

One code per photo.

| Code | Photo |
|---|---|
| `D` | Default avatar |
| `L` | Logo, text, business |
| `I` | Drawing, artwork, film still |
| `N` | Place, object, nature |
| `Z` | An animal alone |
| `M`, `F`, `U` | A person: man, woman, or can't tell (also a mixed couple or group) |

After `M`, `F` or `U` comes the age group: `0` child, `1` teens, `2` 20s, `3` 30s, `4` 40s, `5` 50s, `6` over 60, `x` can't tell. Then any of these: `s` smiling, `c` with a partner, `g` with friends, `k` with a child, `a` with an animal, `p` playing or performing, `o` outdoors. So `F3so` is a smiling woman in her 30s, outdoors.

If you can't tell, write `U`. A forced guess pulls every result toward the middle.

## The private folder

Kept outside the repo:

- `scans.jsonl`: one line per page. `sections` says which photos belong to the page and which to a post, as `name:first:count`.

  ```json
  {"set":"swingitisrael","sections":"page:0:240|DhABC:240:85","page":{"listed":812,"unique":591,"regulars":28.9},"likes":{"DhABC":97},"date":"2026-12-24"}
  ```
- `codes2/swingitisrael.txt`: the codes, separated by spaces.
- `overlap.json`: `{"pages":[["swingitisrael",591],…],"pairs":[[0,4,3],…]}` from `IG.overlap()`.
- `uniform.json`: smiles, outdoor photos and black-and-white photos measured by [`tools/photos.py`](../tools/photos.py).

`python3 tools/crowd.py PRIVATE_DIR` turns it into `data/crowd.json`. Pages that are not in the folder keep their numbers, so a new session only needs the new scans. A new page also needs a name in `data/pages.json`.

## Cleaning up

Run `IG.cleanup()`, leave the tab on an ordinary page, and delete the screenshots of the photo sheets. The scrambled lists of likers stay in Lior's browser, so that the next scan can be compared with the old pages.
