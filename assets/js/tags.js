// The tag vocabulary. Tags of one group are "either/or" and different groups are combined with "and", unless you choose otherwise for a tag (HOW).
export const GROUPS = [
  { id: 'wd', name: 'Day of the week', tags: [
    ['sun', 'Sundays', 'calendar-days'], ['mon', 'Mondays', 'calendar-days'], ['tue', 'Tuesdays', 'calendar-days'], ['wed', 'Wednesdays', 'calendar-days'], ['thu', 'Thursdays', 'calendar-days'], ['fri', 'Fridays', 'calendar-days'], ['sat', 'Saturdays', 'calendar-days']] },
  { id: 'when', name: 'Starts', tags: [
    ['daytime', 'Before 17:00', 'sun'], ['early', '17:00 to 20:00', 'sunrise'], ['evening', '20:00 to 22:00', 'moon'], ['late', 'After 22:00', 'moon-star']] },
  { id: 'do', name: 'What it is', tags: [
    ['music', 'Music', 'music'], ['singing', 'Singing', 'mic-vocal'], ['jazz', 'Jazz', 'guitar'], ['drums', 'Drums', 'drum'], ['dance', 'Dance', 'footprints'], ['party', 'Party', 'party-popper'],
    ['games', 'Games', 'dices'], ['social', 'Meet people', 'heart-handshake'], ['film', 'Film', 'clapperboard'], ['comedy', 'Comedy', 'laugh'], ['stage', 'Performance', 'drama'], ['talk', 'Talk', 'presentation'], ['science', 'Science', 'microscope'],
    ['reading', 'Books and writing', 'book-open-text'], ['craft', 'Arts and crafts', 'scissors'], ['art', 'Art', 'palette'], ['photo', 'Photography', 'camera'], ['tech', 'Tech and making', 'code'], ['language', 'Languages', 'languages'],
    ['sport', 'Sports', 'dumbbell'], ['nature', 'Outdoors', 'trees'], ['wellness', 'Body and mind', 'flower-2'], ['worship', 'Church and worship', 'church'], ['food', 'Food', 'utensils'], ['drinks', 'Wine and beer', 'wine'], ['market', 'Market', 'shopping-basket'], ['volunteer', 'Volunteering', 'hand']] },
  { id: 'vibe', name: 'Vibe', tags: [
    ['joinin', 'You take part', 'person-standing'], ['watch', 'You watch', 'eye'], ['solo', 'Easy to come alone', 'user-round'], ['weird', 'Weird', 'ghost'], ['cozy', 'Cozy', 'sofa'], ['phonefree', 'Phones away', 'phone-off'], ['openmic', 'Open stage', 'mic-vocal'], ['queer', 'Queer', 'rainbow'], ['christmas', 'Christmas and New Year', 'tree-pine']] },
  { id: 'price', name: 'Price', tags: [
    ['free', 'Free', 'gift'], ['donation', 'Pay what you like', 'hand-heart'], ['paid', 'Paid', 'banknote']] },
  { id: 'com', name: 'How commercial (ממוסחר)', tags: [
    ['community', 'Community', 'sprout', 'Run by volunteers, a community, a church or the city'],
    ['indie', 'Indie', 'store', 'A small independent place or organiser; your ticket covers the evening'],
    ['commercial', 'Commercial', 'building-2', 'A business selling tickets, courses or drinks']] },
  { id: 'commit', name: 'Commitment', tags: [
    ['once', 'One time', 'calendar-1'], ['dropin', 'Drop in any time', 'repeat'], ['course', 'Course', 'calendar-range']] },
  { id: 'size', name: 'Group size', tags: [
    ['small', 'Up to 25', 'user-round'], ['medium', '25 to 80', 'users'], ['big', 'Over 80', 'users-round']] },
  { id: 'crowd', name: 'Crowd', tags: [
    ['morewomen', 'More women', 'venus'], ['balanced', 'Balanced', 'venus-and-mars'], ['moremen', 'More men', 'mars'], ['younger', 'Younger', 'cake'], ['older', 'Older', 'cake'], ['regulars', 'Many regulars', 'house'], ['smiley', 'Lots of smiling', 'smile']] },
  { id: 'area', name: 'Where', tags: [
    ['center', 'Tel Aviv centre', 'map-pin'], ['south', 'Tel Aviv south', 'map-pin'], ['north', 'Tel Aviv north', 'map-pin'], ['jaffa', 'Jaffa', 'map-pin'], ['givatayim', 'Givatayim', 'map-pin'], ['ramatgan', 'Ramat Gan', 'map-pin'], ['gushdan', 'Rest of Gush Dan', 'map-pin']] },
  { id: 'lang', name: 'Language', tags: [['english', 'Works in English', 'globe']] },
];
/** Whatever belongs to a page or a place, added while the app runs: every page is a tag too (app.js). */
export const PAGE_GROUP = { id: 'page', name: 'Your pages', tags: [['mypages', 'All bookmarked', 'bookmark']] };
/** The three ways to use a tag: [id, the word on it, in full, how it is written in the address]. */
export const HOW = [['any', 'or', 'One of these', ''], ['all', 'and', 'Must have', 'and-'], ['not', 'not', 'Must not have', 'not-']];
/** The tag of each weekday, Sunday first. */
export const WEEKDAYS = GROUPS[0].tags.map(t => t[0]);
export const TAG = {};
for (const g of [...GROUPS, PAGE_GROUP]) for (const [id, name, icon, note] of g.tags) TAG[id] = { id, name, icon, note, group: g.id };
