# What we learned

Everything the crowd research turned up on 24 December 2026, useful in practice or not. It rests on 9,509 profile photos from 39 Tel Aviv pages and 50 single posts, plus 910 followers and 270 people of known sex and age. The method is in [reading-a-crowd.md](reading-a-crowd.md).

## About the crowds

- **Women are the majority almost everywhere.** 63% overall. On 32 of 39 pages there are more women than men, and no page clearly has more men. The extremes are Opshop's second-hand fair (90% women) and AMAMA Jazz Room (56% men).
- **An event is not its page.** Its own post has about 4 points more women than the page. Beyond that, half of the events lie within 5 points of their page and two out of three within 9, but some are very different. Yuka Monsters as a page is 51% women, its makers' fair 90% and its comics talk 71%; the Martef is 56%, its Rihanna record club 75%. In the other direction, Matmon is 68% women, but only 4 of the 20 people we could tell on its punk night's post. For age the page is enough: events differ from it by less than a year. (50 posts, 24 December)
- **The women look younger than the men.** 37% of women look under 30, against 12% of men. A second reader also finds women younger, but by 1.4 years instead of 3.6.
- **Women smile more in their photos** (32% against 23%), and so do people over 30 (33% against 22%). So pages with an older crowd smile more (r = 0.54 ± 0.11 over 39 pages).
- **People who play or perform in their photo are mostly men.** 7% of men and 1% of women. They rarely look under 30 (8% against 29%) and rarely smile (14% against 28%).
- **Some pages have regulars, others have passers-by.** At Outside Mondays, Swing It, Rising Muse, Hillsong and Mike's Place, more than one in four people liked at least two of the ten posts. At Erev Devek, Beit HaMecholot, the Martef and HaMeretz 2 it is about one in thirty or fewer. Pages with more regulars also smile more (r = 0.36 ± 0.14).
- **The scenes are small worlds.** The same people like several pages (the *Shared people* drawing in the app shows it).
  - The culture houses of South Tel Aviv share one crowd: Radical, the Martef, Jaffa Cinema, Matmon, Tarab, Felicja, Culture of Solidarity and HaMeretz 2 are all tied to each other.
  - The free dancers around Shevet, Freedom Dance and Ecstatic Dance TLV are a world of their own. Cuties Choir connects them to the culture houses.
  - A small going-out circle sits around Pop Tuno, INSOMNIA, Outside Mondays and Rising Muse.
- **Hillsong is an island.** It shares at most two people with any other page.
- **Two overlaps have a simple reason.** Radical and the Martef share 223 people because the Martef is Radical's basement. Cuties Choir and Erev Devek share 103 because they posted together.
- **Some things are the same in every crowd.** Of 100 photos, about 2 show friends and 1 or 2 an animal, wherever you look. The differences between pages in these are noise.
- **Pages of ideas, film and art draw people who hide their face.** 7 to 9% use a drawing instead of a photo there, against 3 to 4% elsewhere.

## About Instagram

- A likes list stops at about 100 people, sometimes 200, however many likes the post has. That caps the accuracy for one post.
- The first 20 people on a likes list are not a fair sample. For Outside Mondays they gave 77% women, a random draw from the whole lists gave 63%.
- The like count can include people who are never listed. One post showed 48 likes and 7 names.
- A followers list starts with the newest followers. Swing It has 5,973 and shows 50.
- New followers are not the people who like. On eight of nine pages, 3 to 16% of the newest followers were among the likers.
- Followers and likers have nearly the same share of men here: likers 3.3 ± 2.2 points less. In an earlier count of clubs, likers had 6 points more men. The gap depends on the scene, so don't convert one into the other.
- New followers look 2 years younger than likers (± 0.5).
- Many business accounts among the likers hint at traded likes. Pop Tuno has 21%, the usual page 5%. It has 140 followers, but 459 different people liked its top posts.

## About reading photos

- Face programs take women for men. On people of known sex, InsightFace did so for 21% of women, DeepFace for 36% and face-api.js for 35%. Claude's eye did so for 7%, mostly tiny figures, helmets and photos with someone else in front.
- Some programs barely see small faces: face-api.js alone found a face in a third of the Instagram photos where InsightFace found one in nearly all.
- People without a clear photo are a little more often men: 45% by first name, against 41% of those with one. Leaving them out adds about 1 point to the share of women.
- **The eye drifts, and you don't notice.** In the second half of the night, smiles fell from 27% to 16% and outdoor photos from 36% to 27%. A blind second look at 270 old photos showed it was the eye, not the pages. Sex, age, photo type and performing did not drift.
- A program taught by the steady hours beat the tired eye. On the later pages it agreed with a fresh look better than the first codes did (kappa 0.77 against 0.58 for outdoor photos).
- Instagram photos make people look younger than press photos do. All three age readers give the Instagram crowd ages that, on Wikimedia photos, belong to people in their early 20s. That is why the ages here are good for comparing pages, and not exact.

## What didn't work

- Measuring how loyal a crowd is by comparing every pair of posts. One viral post spoils it. The share of regulars is simpler and holds up.
- Reading smiles from a general picture model. It needs a model made for faces.
- Education and religion. No photo shows them, and guessing would say more about the guesser.

## Open questions

- Does the crowd that likes a post look like the crowd that comes? Counting men and women at three events would tell.
- How much older are people than their profile photos?
- Do the shares hold from month to month? Scanning the same pages again in March 2027 would show it.
