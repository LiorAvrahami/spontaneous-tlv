# Reading a crowd from Instagram

The best way we found to describe the people who like a page, one number at a time, with the accuracy we measured on 24 December 2026. How to run the scan is in [scanning.md](scanning.md). What we learned along the way is in [insights.md](insights.md).

## The recipe

1. Use likes, not followers. Pool everyone listed on the 10 most-liked of a page's last 30 posts, then draw 240 at random.
2. Look at the photos only, never at names or profiles, on sheets of 135 small pictures. Write one code for each.
3. Let a program read what a tired eye reads unevenly: smiles, outdoor photos, black and white.
4. Correct the ages with the table of known mistakes.
5. Give every number its error, and compare pages only by numbers that really differ between pages.
6. Count the event's own post too. Its crowd is often not the page's crowd.

## How many photos

About 73% of the photos show one clear man or woman. For the share of women:

| Error | Photos to read |
|---|---|
| ±5 points | 130 |
| ±4 points | 200 |
| ±3 points | 360 |
| ±2 points | 800 |

We read 240 to 310 per page, which gives ±3 to ±4. Two pages were scanned twice with new random draws, and every number came back within its error: women 46 then 49% at Pop Tuno, 49 then 51% at Yuka Monsters. Three pages stay above ±4 because they list fewer than 160 people in all, and everyone was counted: Shevet, Freedom Dance and Mike's Place.

A single post lists 100 to 200 people at most, so its error is usually ±4 to ±6 when it has many likes, about ±12 with 17 likes and ±28 with 3. That holds also when everyone who liked was counted: they are a draw from all the people the event could interest, not the whole crowd.

## One estimate per event

A post and its page answer different questions. The page has many photos but describes all its events together. The post is about this event, but often has only a few likes. The app joins them into one number, the *likely crowd*, and shows the two counts behind it when you open the event.

How it works, in words: before looking at the post, expect the page's crowd. Then let the post pull the estimate, more strongly the more likes it has. How far events usually lie from their page was learned from the 50 posts whose page was counted too:

- An event's own post has about 4 points more women than its page.
- Beyond that, half of the events lie within 5 points of their page and two out of three within 9, but a few are very different. So the spread is a Student t with 3 degrees of freedom, not a bell curve; a bell curve fits the same posts worse.

To test it we hid most of the people who liked a post, predicted them, and compared. No page helped to predict its own events.

| People seen on the post | Page alone is off by | Post alone | Both together | Error the app states |
|---|---|---|---|---|
| 0 | 10.8 | | **9.9** | 10.0 |
| 3 | 10.8 | 18.3 | **9.4** | 9.3 |
| 8 | 10.8 | 13.9 | **8.8** | 8.3 |
| 17 | 10.6 | 9.5 | **6.7** | 7.1 |
| 40 | 12.0 | 7.0 | **5.9** | 5.4 |

Numbers are points of the share of women. The truth was inside the stated error in 66 to 75% of the cases and inside twice that in 94 to 97%, as it should be.

Age needs no such step: an event's crowd is within a year of its page's crowd, so the page's age is used.

One gap stays open: the estimate describes who *likes* an event. Whether the same people *come* is what the question "Was it true?" in the app collects.

`tools/model.py` learns the five numbers and stores them as `model` in `data/crowd.json`; `estimate()` in `assets/js/crowd.js` applies them.

## Each number

"Error" is one standard error for one page with 240 photos. "Differs between pages" is how much of the spread between pages is real and not noise.

| Number | How it is read | Error | How accurate it is | Differs between pages |
|---|---|---|---|---|
| Men and women | By eye | ±3.7 | 96% right on 270 people whose sex is known. Agrees with the first name in 95% of 2,909 Instagram accounts. The share can be off by up to 2 points | 88% |
| Average age | By eye in groups of ten years, then corrected | ±0.6 years | Typical miss for one person: 6 years. All pages together can be off by up to 5 years. The order of pages agrees with a second reader (r = 0.78) | 94% |
| Smiling | Program | ±4 | Share per page agrees with the steady eye (r = 0.91). For a single photo it is only fair (kappa 0.47) | 65% |
| Outdoors | Program | ±4 | 88% the same as the steady eye, per page r = 0.90 | 74% |
| Playing or performing | By eye | ±1.4 | Same answer on a second look: kappa 0.80 | 91% |
| With a partner, friends or a child | By eye | ±1.6 | Kappa 0.85 for couples, 0.66 for groups | 59% |
| Drawing, logo | By eye | ±1.4 | 96% the same type on a second look (kappa 0.86) | 87% |
| Animal, place, no photo | By eye | ±1 | As above | 0 to 40%, so don't compare pages by these |
| Black and white | Average colour saturation of the photo below 10 of 255 | ±1.6 | Measured, not judged | 31% |
| Regulars | Share of listed people who liked at least two of the ten posts, counted inside the browser | ±1.6 | Exact for the people listed. Lists are cut at about 100, so the true share is higher | 96% |
| Shared people | Overlap of two pages' lists, counted inside the browser with scrambled names | | Too low in absolute terms, so give it as "times more than two random pages" | |

Kappa is agreement beyond luck: 0 is guessing, 1 is perfect.

## Correcting ages

People in their 20s often look like they are in their 30s on an 83-pixel photo: more than half of those in their 20s were read as 30s. [`tools/age_test.json`](../tools/age_test.json) holds these mistakes as a table, measured on people of known age. `tools/crowd.py` finds the true ages that would best produce the ages that were read, leaning lightly on the average of all pages so that small pages don't jump around.

It is the age in the photo. People keep flattering and old photos, so the crowd in the room is probably a few years older.

## Programs or the eye

All of them got the same photos.

| Reader | Sex right (known people) | Women taken for men | Agrees with the first name on Instagram | Typical age miss |
|---|---|---|---|---|
| Claude, looking at the sheet | 96% | 7% | 95% | 6.4 years |
| InsightFace | 87% | 21% | 80% | 10.4 years |
| DeepFace | 82% | 36% | | 7.4 years |
| face-api.js | 81% | 35% | 71% | 10.3 years |

The programs take many women for men, so a crowd that is 62% women comes out as 51% with InsightFace. Don't use them for men and women. They are useful for smiles and scenery, after a small correction learned from a steady eye.

First names alone are no replacement: only 31% of accounts show one that tells.

## What we don't measure

- **Religion.** A photo shows clothes, not belief, so any number would be a guess about people. The app says what kind of event it is, in the organisers' own words.
- **Education.** Nothing in a profile photo shows it, and we don't open profiles.
- **Origin, politics, sexual orientation.** Same reasons.

## Staying accurate

- Every ten pages, code 135 old photos again without looking at the first answers. If a share moved by more than 5 points, the eye has drifted: code again, or teach a program from the steady part.
- Test every new reader on people of known sex and age first. Wikimedia Commons has them: photos with a date, of people with a birth year in Wikidata.
- Write "can't tell" when you can't.
