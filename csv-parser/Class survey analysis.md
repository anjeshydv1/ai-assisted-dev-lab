# Class Survey Analysis

## Dataset overview

- Responses: 103
- Columns: 16
- Each row represents one survey response.
- Multiple-select music platform answers were split on semicolons when counted.
- Text answers were counted as entered; spelling and capitalization variants were not merged.

## Main findings

| Topic | Results |
|---|---|
| Section | Section 9: 39 (37.9%); Section 8: 35 (34.0%); Section 7: 29 (28.2%) |
| Drink preference | Neither: 35; coffee: 35; chai: 33 |
| Food preference | Biryani: 58 of 100 answered; dosa: 37; pizza: 5 |
| Programming language | C: 35; C++: 34; Python: 15; Java: 11; four other distinct answers |
| Python comfort (1-5) | Mean: 3.06; median: 3. Ratings of 3 or higher: 78/103 (75.7%) |
| AI coding tools | Yes: 80 (77.7%); sometimes: 21 (20.4%); no: 2 (1.9%) |
| Git familiarity (1-5) | Mean: 3.08; median: 3. Ratings of 3 or higher: 79/103 (76.7%) |
| IPL team | RCB: 69 of 94 answered; CSK: 18; Mumbai Indians: 4; three other teams: 1 each |
| Music platforms | Spotify: 75 selections; YouTube Music: 30; Other: 10; Apple Music: 6; Amazon Music: 2 |

## Numeric response summaries

| Measure | Valid numeric responses | Mean | Median | Range |
|---|---:|---:|---:|---:|
| Sleep last night (hours) | 102 | 7.22 | 7 | 0-24 |
| Daily screen time (hours) | 99 | 7.48 | 6 | 1-24 |
| College commute (minutes) | 90 | 38.88 | 15 | 1-830 |
| Music listening minutes | 67 | 5,548.04 | 120 | 0-40,000 |

The commute and music averages are much higher than their medians. A commute of 830 minutes and music listening of 40,000 minutes are influential high values; check these entries before using averages for comparisons. Sleep and screen-time values of 24 hours may also merit validation.

## Most common free-text answers

- Movie: "Scene" (11), "Dhurandhar" (5), "Doomsday" (5), "Avengers: Doomsday" (4), "Dhurandhar 2" (4).
- Singer: "Arijit Singh" (22), "Shreya Ghoshal" (5), "Lana Del Rey" (4), "ding ding" (3), "Karan Aujla" (2).

These are exact-text counts. Similar titles or names may appear under different spellings or capitalization.

## Missing and non-numeric answers

| Column | Blank responses |
|---|---:|
| Hours of sleep last night | 1 |
| Food preference | 3 |
| Favourite programming language | 4 |
| Daily screen time in hours | 4 |
| Commute to college in minutes | 13 |
| Favorite movie watched in 2026 | 16 |
| Favourite IPL team | 9 |
| Favourite singer | 12 |
| Music listening minutes | 34 |

The other seven columns have no blank responses. Music listening minutes also has two non-empty answers that are not plain numbers, so 67 of 103 entries could be parsed numerically.

## Data quality notes

- Numeric fields contain unusual values, including 24 hours of sleep, 24 hours of daily screen time, and an 830-minute commute.
- Free-text responses have inconsistent spelling, capitalization, and naming, so exact counts may split equivalent answers.
- Music-platform counts are multi-select counts and can exceed the number of respondents.
- The optional music listening question has substantial missingness and non-numeric entries; interpret its statistics cautiously.

## Analysis method

Python was requested, but no Python interpreter is installed in this environment. The CSV was parsed and summarized with PowerShell's CSV parser instead. Numeric summaries use values that parse as numbers; blank and non-numeric entries are excluded.
