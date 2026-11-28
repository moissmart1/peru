# Peru edition, phase 1: report

Brief: `triplit/docs/superpowers/plans/2026-11-27-peru-app-phase-1.md`.
A one-time copy of the Chicago app (`~/Projects/chi` at version 8, 2d68304), made its own trip. The look is unchanged (Chicago's guest check): phase 2 restyles it once Mo picks a Peru look. Nothing here touches `mat`, `chi`, a remote, clasp or Google.

## What changed, per item

### Isolation (ca6687e)
- `STORAGE_PREFIX = "peru."`, worker prefix `peru-` (`peru-shell-<hash>`, `peru-fonts`, the purge deletes only `peru-shell-*`), message `peru-new-version`; the ticket pictures' IndexedDB is `peru-tickets` (it was already built from the prefix).
- Manifest `id "./?app=peru"`, name `PERU Peru 2027`, short name `PERU`; page, Home Screen and offline-page titles `PERU`; `APP_NAME = "PERU"`; `API_URL = ""`, `APP_VERSION = "1"`. The existing "This app isn’t connected yet." gate covers the empty backend.
- `tests/isolation.test.js` also fails on `chi.` keys, `chi-shell`, `chi-fonts`, `chi-new-version`, `github.io/chi` (and still on `mat.`, `mat-shell`, `mat-fonts`, `mat-new-version`, `github.io/mat`). Forget-this-phone tests now hold Chicago keys, caches, databases and a Chicago worker beside the Japan ones and check all are left alone.
- `tests/e2e/run.cjs` reuses a server only when its title is `PERU`; failure shots go to `mat-shots/peru/`.
- Release scripts: `SITE` `https://moissmart1.github.io/peru/`, private dir `~/.config/peru` (`PERU_PRIVATE_DIR`), keys `PERU_KEY`, `PERU_CHECK_KEY`, `PERU_OWNER_KEY`, gate dir `peru-gate`, every message (nothing points at chi's or mat's folders).
- Every word that said Wendy’s says PERU (first-open text, bulk add, stub, Report a problem, the crest's `WENDY’S`, the planner Change Log's "PERU app"); "for the Chicago trip" says "for the Peru trip".
- `backend/CheckKey.js` carried the Chicago app's release check-key hash (so this backend would have taken Chicago's check key): emptied (7786d24), pinned by a test, and README set-up step 3 says how the owner makes this trip's own.
- MY CALL: the mail desk is told `app: "peru"` (`backend/Setup.js` `LINK_APP_`), so a mailed link is never checked against Chicago's backend. The desk must learn this app before `mailLinks` can work (see open questions).

### 1. Trip constants (5b104be)
- `js/trip.js` and the top of `backend/Pure.js`: `America/Lima`, fixed −5 h, `Lima time`, first day 2027-04-08, last 2027-04-18; `backend/appsscript.json` timeZone `America/Lima`; `js/board.js` uses `TRIP_TZ` (the two `|| "America/Chicago"` fallbacks are gone). `tests/trip.test.js` keeps the phone and backend agreeing and checks every hour from Apr 8 00:00 to Apr 19 03:00 Lima has offset −5 h.
- MY CALL: the currency constants moved in item 2's commit, not this one, so each commit's unit tests pass (the seed reads the constants).
- MY CALL: the test fixtures moved in this commit, not in item 4's: with the dates still in December, Toronto and Lima share UTC−5 and every "phone in Toronto" test would have been meaningless. A script did the mechanical part: every date up to Jan 1 2027 +103 days (Sat Dec 26 → Thu Apr 8, Mon Dec 28 → Sat Apr 10), later dates +107 (a date after the Chicago trip stays after the Peru one), every instant keeps its trip-clock reading (−06:00 → −05:00, UTC instants an hour earlier), English dates and weekdays recomputed. Then by hand: whole-trip arrays and trip objects grow to eleven days, "Day N of 7" → "of 11", the last day is Apr 18 wherever a test meant the last day, the Toronto/Vancouver instants use April's offsets (−04:00, −07:00). Generic home-calendar tests (the Before list's due lines, `tests/before-we-go.test.js`, `tests/todos.test.cjs`) keep their dates.
- Fix found on the way: a `Book by` date with no year took the trip's year, so in an April trip's planner "Dec 5" would read as Dec 2027 (after the trip). `bookByDay(v, year, latest)` now reads it in the year before when the trip's year would put it after the trip's last day (`backend/Pure.js`, `backend/Actions.js` `tripLast_`), with a test.
- Known and left for later (not built): Day 1, Apr 8, is spent in Toronto (UTC−4); its times read on Lima's clock (an hour behind Toronto).

### 2. Currency: soles (2fe3de2)
- `TRIP_CURRENCY = "PEN"`, `TRIP_SIGN = "S/"` and a new `TRIP_GAP = "\u00A0"`: every trip amount prints `S/ 45.00` with a no-break space (`tripMoney`, History's `money_`, the register's display, the uneven panel's `S/ 0.00`, receipt, line sheet, slip). Register key `$ → S/` / `S/ → $`.
- Rate (`backend/Rate.js`): `rates.PEN` from the same site, accepted only 1.5 < x < 4.0, stand-in 2.6, four decimals; failure text names the soles rate; the note reads `Soles are being converted at a stand-in rate of 2.6.`
- `validateExpense` takes PEN or CAD ("Use soles or Canadian dollars."; USD is refused); connector enum `[PEN, CAD]`.
- Planner currency: PEN for `PEN`, `S/`, `S/.`, `SOL`, `SOLES` (any case, spaces and dots ignored); amounts typed with `S/` or `S/.` are read; CAD as before; anything else is not guessed. Checked and pinned: a USD line (a flight) comes in by its `amount_cad`, its note naming the charge as typed (`412.8 USD`), and with no `amount_cad` it is "no usable amount", exactly the path Chicago used for a currency it did not know.
- Rate above 1: the money maths (`cadCents`, `tripCents`, shares, the register's "≈" both ways, the uneven panel, "about S/ …" totals, `MAX_UNITS`) never assumed a rate below 1; only the bounds, stand-in and wording did. Fixtures now run at 2.6, so every conversion is exercised the other way round.
- MY CALL: fixture trip lines keep their figures and become soles at 2.6 (so their Canadian values fall to about 0.28 of what they were). Tests that pinned dollar figures derived from them were recomputed (e.g. Shibuya dinner's share $18.11, the seed debt $192.36); the money maths unit tests use amounts that come out even at 2.6.

### 3. Two people (93e5a2e)
- Seed People Mo (MO) and Alecco (AL); every fixture's Izzah is Alecco; the issue mark is MA. Wording follows from the names ("For Alecco.", "Yours or Alecco’s"). THREE (with Sam) stays.
- `tests/scan-words.test.js`: its "short common word" example is now Lima (Alecco has six letters, so the scan would check it; trip first names never reach the private list).

### 4. The trip's own seed (f2f8f52)
- `setupSeedRows`: Trip `Peru 2027`, Apr 8 to Apr 18, CAD/PEN, America/Lima; People Mo, Alecco; eleven Days rows, city `Peru`, empty titles.
- Fixture names that spelt the Chicago date (`NOON28`, `D28`) are `NOON10`, `D10`: today in the tests is Sat Apr 10, 13:20 Lima, Day 3 of 11. Seed name and city pinned as Peru's; the geocoding tests ask with the seed's city.

### 5. Distances (84abae5)
- `js/geo.js`: `WALK_FACTOR = 1.3` (one constant), `walkMetres`, `walkMinutes` (70 m a minute, at least 1), `compass` on the straight line's parts, `distanceParts` / `distanceText` (`450 m` under 1 km, to the 10; `1.2 km`; whole km past 10 km), taken from the Japan app's metric `distanceText`. Gone: `gridMetres`, `gridParts`, `blocksOf`, `gridSpot`, `GRID_ORIGIN`, `BLOCK_M`, `MILE_M`, `milesText`.
- `js/plan.js` `fromHere` answers `{ m, here, far, num, unit, dir, text, min, dist }` on foot; `LEAVE_M = 1500` (leave-by from here up to 1.5 km on foot); `NEAR_M` 3000 and `STAY_FAR_M` 50000 unchanged in metres, now on foot.
- The sign (`js/views/sign.js`) keeps its structure and classes: `<b>450</b>M<i>S</i>` / `<b>1.2</b>KM<i>S</i>` where it had blocks; `HERE` under 100 m on foot where it said THIS BLOCK; past 3 km on foot only the letter (as past sixteen blocks).
- The stop sheet's grid spot is gone (its sign says ON THE MAP when on the map); the stay card's "along the grid" wording and the board's redraw key follow.
- MY CALLs: `PLACE_M` (the stamp pressed in the place) is 1,600 m straight line (was a mile, 1,609 m); `HERE_M = 100` and `SIGN_FAR_M = 3000` are new constants for the two sign cases; the geocoder asks in region `pe` (was `us`), `LOCATE_REGION_` and `geocode_`'s default.
- The e2e location fixtures kept their made-up coordinates (near Chicago's numbers; only the metres between places matter); the unit tests' made-up spot is in Lima.

### 6. Chicago drawings and words (e50700d)
- The placemat (`js/views/stampbook.js`) is a plain frame titled `Souvenir of Peru` with the people and dates under it: no lake, river, street grid or their names. The spots still place themselves: the Chicago neighbourhood table (`js/stampbook.js` `PLACES`) is empty, so each day takes the next free spot.
- MY CALL: the New Year's Eve fireworks burst (stamp face, ghost, "Fireworks" in the legend, the rule's sentence and its CSS) is removed: no Peru day is special. Tests now pin that no day (Apr 18 or a Dec 31) is drawn differently.
- "Chicago time" words, comments that said Chicago for the trip, stale comments that said the Chicago look was still to come. The newsletter is named nowhere ("The Windy Forecast" never appears); `mailLinks` and the desk code stay, `DESK_URL` is a Script Property. `PHOTO-CREDITS.md` was already only its table. Chicago's `PHASE-1-REPORT.md` and `PHASE-2-REPORT.md` removed.

### e2e fixes after the move (ab0fd6b)
- The e2e `text()` helper turns every white space (the no-break space too) into a plain space, so e2e expectations read `S/ 0`; one test checks `tripMoney` itself keeps the no-break space. Weekdays fixed where a date ran into the next word (`TUE DEC 29Architecture`), eleven-day counts, Alecco's seal letter `A`, dollar figures at 2.6.

### Found while checking (7786d24 and the e2e commits ab0fd6b, 1fd90b1, d93a815, 7eb51eb, 72a67be)
- `backend/CheckKey.js` emptied (above). The fixture move had also shifted dates of past events in test comments and names (security 2026-11-18, the planner scope approved 2026-11-20, reviews): put back.
- e2e: the `text()` helper turns a no-break space into a plain space, so expectations read through it say `S/ 45.00`; those that read raw text (History sentences, a row's amount, the register's display, a placeholder, a Log summary, a planner note) say `S/\u00A045.00`.

### 7. README (a3f0001)
Rewritten from Chicago's with the same sections; owner steps marked **owner**; the planner described as `Peru_Organized_Trip_Planner` by name only; no ids, addresses or links of a live app. LICENSE unchanged.

### Finish
- `npm run stamp` (current); `npm test`: 1137 tests, 1137 pass, 0 fail (1137 at the start too: the grid, block and mile tests left, new metric, soles, Book-by and check-key tests came).
- e2e while building, single files and groups at `MAT_PORT=4191` (logs in the session scratchpad): every failure was fixed and its files re-run; no test failed and then passed on a retry in any run.
- The FULL run, once (`MAT_PORT=4191 node tests/e2e/run.cjs`, at d93a815): **655 passed, 8 failed**. All 8 were in `stamp.e2e.cjs`, the one file my subset runs had missed: its three-person debts were still Chicago's dollar figures ($224.72, $1,124.29 …). Fixed (7eb51eb, 72a67be: at 2.6 the debts are Sam → Mo $311.32 and Alecco → Mo $62.23; the part-payment case pays $40, less than the debt). Then `stamp.e2e` alone: 19 passed, 0 failed (the first single re-run had 2 left, fixed, and the second was clean). No second full suite was run, at the coordinator's request (the shared runner): so the 663 cases are 655 passed in the full run plus the 8 that pass alone.
- Screenshots at 393x852 in `/private/tmp/claude-501/mat-shots/peru/` (over a made-up Lima/Cusco week, not committed): `1-who-are-you`, `2-days-sat-apr-10` (Day 3 of 11, the board, Lima), `3-stop-distance-sign` (`1.0 KM S`, "1.0 km · 15 min walk", leave by 14:15), `4-money-one-debt` ("Alecco owes you $192.36", S/ figures, Peru 2027 Apr 8 to 18), `5-ring-up-soles` (`S/ 45.50`, ÷2 ≈ $17.50, key `S/ → $`), `6-uneven-panel` (`S/ 0.00` placeholders, "S/ 45.50 left to assign"), `7-you`, `8-stamp-book` (Souvenir of Peru, a plain frame, eleven days and the book's own stamp), `9-desktop-1440x900`. Looked at each: nothing broken by this phase. Seen and left for phase 2: on the plain frame a bottom-row spot's label is cut by the border (item 23 below).

## Tests changed in meaning or deleted

Deleted (nothing left to test):
- `tests/geo.test.js`: "gridSpot: the city's own grid", "blocksOf: eight blocks to a mile", "milesText" (the functions are gone). Replaced by "distanceText: metres under 1 km …" and "walkMetres is the straight line times 1.3 …"; "walkMinutes" now on foot.

Changed in meaning (each now pins the Peru fact):
- `tests/trip.test.js`: the trip is Peru, Apr 8 to 18, Lima, PEN/`S/`/no-break space; the offset check runs Apr 8 to Apr 19 03:00; the last day's stamp window replaces the New Year's Eve one; `tripMismatch` refuses USD.
- `tests/backend-env.test.cjs`: rate `rates.PEN`, bounds 1.5–4.0, stand-in 2.6; a feed with USD only gives the stand-in.
- `tests/backend-pure.test.cjs`: validateExpense PEN/CAD (USD refused); planner soles signs and codes; a new test for a USD planner line; the 1899 time cell in Lima's mean time (−5:08:36); stamp windows at −5 h; the seed.
- `tests/money.test.js`: amounts chosen to come out even at 2.6 (a sol worth less than a dollar).
- `tests/plan.test.js`, `tests/board.test.js`, `tests/sign.test.js`, e2e `leaveby`, `nearest`, `staydist`, `board`, `mapedit`, `stampplace`: on foot, metres/km, HERE, 1.5 km leave-by, 1.6 km stamp, no grid spot.
- `tests/stampbook.test.js`: the placemat has no place of its own (each day a free spot, a Chicago name too); no fireworks; the "phone in another zone" check uses a Tokyo phone (Toronto and Lima share UTC−5 in January, the test's dates).
- `tests/todos.test.cjs`: new test for a yearless Book by date in an April trip; the Chicago planner layout tests kept, labelled as the layout the Peru planner is said to share.
- e2e `stampbook`, `look`: Souvenir of Peru, no map, no fireworks; `days`, `today`, `zones`, `demo`, `desktop`, `stay`, `stopedit`, `tix-*`: eleven days, Apr dates and weekdays; `you`, `line`: dollar figures at 2.6; `tickets`: the Chicago app's `chi-tickets` is left alone too.

## Left for phase 2 (still says or assumes Chicago)

The look is phase 2's by design; listed so nothing is missed. 24 items.

Look (Chicago's guest check, kept on purpose)
1. `index.html:26`, `css/base.css:15-17`: Libre Franklin, VT323, Zilla Slab; `css/base.css:2` "a diner guest check on a buff pad on a linen counter" and the whole palette; `manifest.webmanifest:8-9` the cream `#E9E1CE`; `sw.js` offline page colours.
2. `icons/icon-*.png`, `scripts/make-icons.cjs:1-4`: the guest check with the PAID print on the mint counter.
3. `js/stamp.js:2,99-117`: the SERVED print and the PAID time-clock print (the gate stamp prints `PERU`).
4. `js/views/ticket.js:249`, `js/views/money.js:167`: "Thank you, call again"; `js/plan.js:326-328` "Guest receipt · 4/10"; `js/views/money.js:131-145,275` and `js/views/tickettab.js:73` "Guest Check" and the spindle.
5. `js/views/sign.js:2` and `css/where.css:2-11`: the small green street sign ("blade"), now carrying metres; `js/views/stopsheet.js:56,173` "NO CORNER YET" (a street-corner word) beside "ON THE MAP".
6. `js/views/stampbook.js:2-8,77-97` and `css/stampbook.css:2-12`: the placemat is a plain frame with no map; `js/stampbook.js:58-70` `PLACES` is empty and the free spots (`FREE`) were chosen around the Chicago drawing; the crest and stamp faces use the guest check's slab and Franklin (`js/stampbook.js:41-42`).
7. `js/views/days.js:177-183,547-555`: the Placemat pill (the keepsake's name is Chicago's).
8. `js/views/register.js:28`: quick chips (Museum etc.) are neutral but were picked for Chicago.

Words and behaviour
9. Day 1 (Apr 8) is spent in Toronto (UTC−4) but reads on Lima's clock (`js/trip.js:12`, `backend/Pure.js:8`): an hour behind on that day.
10. `backend/Pure.js:732`: the seed's day city is the country, `Peru`. Geocoding a day "Peru" lands at the country's middle, and `backend/Actions.js:951` `LOCATE_NEAR_M_` (30 km) then refuses every stop as "far from the day" until the Days rows get real cities (Lima, Cusco …), which the planner is meant to bring.
11. `backend/Setup.js:265`: `LINK_APP_ = "peru"`: the mail desk (the newsletter script) does not know this app yet.
12. `js/todos.js:15` `HOME_TZ = "America/Toronto"` (home calendar for the Before list: still right).
13. `tests/todos.test.cjs:1994-2066`, `tests/backend-env.test.cjs:161`, `tests/e2e/planner.e2e.cjs:11`: the Book Now / Change Log / Payments layout tests are the Chicago planner's; the Peru planner is said to have the same tabs, not checked column by column.
14. `js/views/first.js:24`, `js/views/money.js:26-27`, `backend/Actions.js:36`: "Ask Mo" / "Tell Mo" (fine if Mo runs this trip).
15. `backend/Pure.js:35-37` and the Sheet: columns `line_jp`, `from_jp`, `to_jp`, `sign_jp`, `name_jp`, `address_jp`, `name_ja`, `motif` (schema kept); `backend/Actions.js:935` notes address_jp holds the street address.
16. Comments with Chicago-era example dates: `js/format.js:53`, `js/todos.js:55`, `js/views/you.js:173`, `js/views/days.js:532`, `js/views/tickettab.js:70`, `js/stampbook.js:128`.

Test data (not trip facts)
17. `tests/fixtures/plan.json`, `tests/fixtures/seed.json`: Tokyo and Niseko days, Japanese lines and stations, Shibuya etc. (14 lines), now on Apr dates in soles between Mo and Alecco.
18. `tests/e2e/tix-fixture.cjs:33-37` and the tix tests: Chicago-flavoured made-up stops (Blackhawks v. Blues, United Center, Maggie Daley Park, Green Line from Clark/Lake).
19. `tests/e2e/where-fixture.cjs:15`, `tests/e2e/geostub.cjs:15`, `tests/e2e/security.e2e.cjs:182-208`, `tests/e2e/mapedit.e2e.cjs:21-22`, `tests/e2e/stampplace.e2e.cjs:117`, `tests/e2e/asking.e2e.cjs:302`: made-up coordinates near Chicago (only distances matter).
20. `tests/backend-where.test.cjs`: geocoder answers keep Chicago-area numbers and names (Navy Pier, Union Station, Evanston) as made-up data; the day city is Peru.
21. `tests/e2e/look.e2e.cjs:1-5`, `tests/e2e/days.e2e.cjs`, `tests/e2e/today.e2e.cjs` and others check the guest check's look (boxes, stubs, SERVED): they change with the phase-2 look.
22. The Japanese-string inputs kept from Chicago's phase 1 (IME tests, `name_ja` values).
23. `js/stampbook.js` `FREE`: with no map, the spots float in the empty frame, and a spot on the bottom row (e.g. the 4th day, [96, 400]) has its label cut by the frame's border (seen in the stamp-book screenshot; the same spot was used over Chicago's map).
24. `js/views/ticket.js:127`: "Opens Maps from where your phone is, by train and bus." (transit mode; Lima's buses and taxis may want other words).

## MY CALLs and things I was unsure of

- Commit order: the brief puts the currency constants in item 1 and the fixture move in item 4; I moved the currency constants with item 2 and the fixture dates with item 1 (reasons above), so each commit's unit tests pass. E2e was run on subsets as I went, not green per commit; the final tree is the one measured.
- The trailer is `Co-Authored-By: Claude Opus 5.5`, as the brief asks.
- Fixture soles: the same figures as the US dollars they were, at 2.6 (not converted to keep their Canadian values). The brief's example "about S/ 7,410.00" does not appear: the seed's total is S/ 2,850.00, about $1,096.15.
- `PLACE_M` 1,600 m, `HERE_M` 100 m, `SIGN_FAR_M` 3 km: my choices; the brief named only the 1.3 factor, the units, 70 m/min and 1.5 km.
- The fireworks burst removed rather than left dormant.
- The new year rule for yearless Book by dates (item 1) is outside the brief's letter but would otherwise misread every December deadline in an April trip's planner.
- Region `pe` for the geocoder (it was `us`, Chicago's).
- The repository's history is Chicago's: its earlier commits hold Chicago's live `API_URL` (deployment id) in `js/config.js`. Chicago's repository is public too, so nothing new is exposed, but a push of this history to `github.com/moissmart1/peru` would carry it. A fresh-history repository would avoid that.
- Not checked: that the Peru planner's columns match the Chicago planner's (I did not open it).
