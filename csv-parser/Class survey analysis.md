# Class Survey Analysis

## Executive summary

This survey describes **103 respondents** across Sections 7, 8, and 9.

The clearest story is a class that is already highly engaged with AI-assisted coding but has a wide range of practical skill and study-time conditions:

- **AI adoption is nearly universal:** 80 respondents said “Yes” and 21 said “Sometimes,” for **98% positive or occasional use**.
- **Core technical confidence is moderate, not advanced:** median Python and Git familiarity is **3/5**. Python confidence and Git familiarity move together moderately (`r = 0.328`).
- **The class is split roughly evenly on drinks**, while **biryani is the dominant food preference** (58/100 answered).
- **RCB dominates IPL preference:** 69 of 94 valid answers.
- **Spotify is the main music platform:** 75 respondents selected it, compared with 30 for YouTube Music.
- **Night sleep and screen use appear linked in this sample**, but positive outliers make the relationship difficult to trust.

## Audience and response profile

| Section | Respondents | Share |
|---|---:|---:|
| 9 | 39 | 37.9% |
| 8 | 35 | 34.0% |
| 7 | 29 | 28.2% |

The sections are well balanced, so Section 7/8/9 comparisons are meaningful without one section overwhelming the sample.

## The strongest patterns

### 1. AI use is much more common than AI abstention

| Response | Count | Share |
|---|---:|---:|
| Yes | 80 | 77.7% |
| Sometimes | 21 | 20.4% |
| No | 2 | 1.9% |

**Interpretation:** the class is an unusually strong target for an AI-assisted development workshop. A useful next step is to distinguish productive AI use from copying AI output, prompt quality, debugging, and verification habits. Only 2 students report not using AI tools.

### 2. Skills are average, and Python/Git experience develops together

| Measure | Mean | Median | Ratings >= 3 |
|---|---:|---:|---:|
| Python comfort | 3.06/5 | 3/5 | 78/103 (75.7%) |
| Git familiarity | 3.08/5 | 3/5 | 79/103 (76.7%) |

The correlation between Python comfort and Git familiarity is **r = 0.328** across all 103 respondents. This is a moderate positive relationship: students who rate themselves stronger in Python also tend to rate themselves stronger in Git, but the relationship is not perfect.

**Practical implication:** the workshop can avoid a fully beginner-only or fully advanced pace. A two-track model—core Git/Python practice plus extension challenges—would match the spread better than a single level.

### 3. Biryani wins, but drink preferences are nearly tied

- Biryani: 58/100 valid answers
- Dosa: 37/100
- Pizza: 5/100
- Coffee: 35
- Neither: 35
- Chai: 33

Biryani is selected by 58% of students who answered, creating a clear majority. Coffee and neither are tied as the most popular drink choices.

### 4. C-family languages dominate, with Python a close second family

Using exact text answers:

| Language answer | Count |
|---|---:|
| C | 35 |
| C++ | 34 |
| Python | 15 |
| Java | 11 |
| Rust | 1 |
| JavaScript | 1 |
| “May be c” | 1 |
| Blank | 4 |

**Interpretation:** C/C++ are the institutional baseline, not merely individual favorites. Python has a substantial secondary presence, so examples should emphasize language-independent coding and Git concepts rather than assuming Python is the only language.

## Numeric patterns

| Measure | Valid responses | Mean | Median | Typical range |
|---|---:|---:|---:|---|
| Sleep last night | 102 | 7.22 hours | 7 hours | 3-9 hours |
| Daily screen time | 99 | 7.48 hours | 6 hours | 3-10 hours |
| College commute | 90 | 38.88 minutes | 15 minutes | 1-60 minutes |
| Music listening | 67 numeric answers | 5,548 minutes | 120 minutes | 60-600 minutes |

The medians provide a better “typical student” view than the means because several extreme values are present.

### Sleep and screen time

The observed sleep/screen correlation is **r = 0.375**, surprisingly positive. However, this relationship is strongly affected by values reported as 24 hours and other unusually high entries. It should not be interpreted as proof that more screen time causes more sleep.

Possible explanations include:

- Students entering 24 for both fields may be recording unvalidated estimates.
- Sleep and screen-time questions overlap with different definitions of a day.
- The sample may contain deliberate seeded trap values.

**Recommended cleaning step:** exclude values above 12 hours for sleep and screen time in the first presentation, and show the raw outliers separately.

### Commute time is highly uneven

Median commute is **15 minutes**, but the mean is **38.88 minutes**. The distribution is pulled upward by commutes of 100+ minutes, including one 830-minute entry.

The 830-minute commute is likely not a realistic daily commute and should be treated as a trap or unit error rather than an ordinary data point. In contrast, 45-60 minute commutes are credible even if not typical.

### Music listening needs the most caution

The optional listening field has the weakest data quality:

- 34 blank responses
- Several non-numeric entries
- Extreme valid values near 40,000 minutes
- Likely confusion between minutes and “recent listening history”

The median **120 minutes** is far more credible than the **5,548-minute mean** for describing the typical respondent. This column is useful for a data-cleaning exercise, but not for reliable performance claims.

## Section comparisons

| Measure | Section 7 | Section 8 | Section 9 |
|---|---:|---:|---:|
| Sleep mean | 6.36 hours | 6.49 hours | 8.55 hours |
| Sleep median | 7 hours | 7 hours | 7 hours |
| Screen mean | 7.36 hours | 6.28 hours | 8.56 hours |
| Screen median | 5 hours | 6 hours | 8 hours |
| Commute median | 15 minutes | 15 minutes | 10 minutes |

The mean and median tell a different story:

- Sections 7 and 8 have a similar **median sleep** of 7 hours.
- Section 9’s screen-time median is 8 hours, compared with 5-6 hours in Sections 7 and 8.
- Section 9’s sleep mean is inflated by a 24-hour response and several high estimates.
- After filtering obvious commute outliers above 300 minutes, Section 8 has the lowest average commute (23.65 minutes) and Sections 7 and 9 are closer.

**Do not conclude that Section 9 students actually sleep longer or have worse screen habits.** The medians for sleep and the presence of extreme values make the section means unreliable.

## Cultural and free-text signals

- **Movies:** “Scene” appears 11 times, followed by “Dhurandhar” and “Doomsday” with 5 each.
- **IPL:** RCB is heavily dominant with 69 of 94 answers.
- **Singers:** Arijit Singh leads with 22 exact-text entries; Shreya Ghoshal is second with 5.
- **Music:** Spotify is the strongest platform, followed by YouTube Music.

These answers contain spelling, capitalization, and title variants. Cleaning free text by trimming whitespace and merging obvious aliases would make the categories more useful.

## Data-quality limits

The dataset is a strong teaching dataset because it contains useful patterns plus realistic problems:

1. **Impossible values:** sleep and screen time include 24-hour entries; one commute is 830 minutes.
2. **Missing values:** movie (16 blanks), music listening (34 blanks), and commute (13 blanks) have meaningful missingness.
3. **Free-text inconsistency:** languages, movies, and singers include casing variants and typos.
4. **Uncontrolled units:** the optional music field mixes numbers, blanks, text, and likely hours/minute conversions.
5. **Small text categories:** multiple entertainment answers have only one response, so they should not be compared as stable trends.

## Recommended analysis plan

For a defensible second report:

1. Trim whitespace and normalize case for categorical and text fields.
2. Merge only obvious language aliases, for example `May be c` to `C`.
3. Define validation rules: sleep 0-12 hours and screen time 0-16 or 24 hours, with 24-hour responses shown as possible traps.
4. Cap commute at 300 minutes or review entries above 300.
5. Parse only plain numeric music values and convert explicit hour values to minutes.
6. Use median and IQR for skewed numeric fields; use mean only with a clearly stated cleaning rule.
7. Keep raw values and cleaned values in separate columns so data quality decisions remain visible.

## Bottom line

Among these 103 respondents, coding-related engagement is clear: **98% reported using AI tools for coding either “Yes” or “Sometimes,”** while C and C++ were the most frequently named languages. Self-rated Python comfort and Git familiarity were both centered at **3/5**, suggesting a useful opportunity for hands-on practice rather than proving students lack those skills. Outside the technical questions, RCB led IPL preferences, biryani was the most popular food choice, and Spotify was the most selected music platform. Respondents reported a median of **7 hours of sleep** and **6 hours of daily screen time**; the higher averages are influenced by unusual values, so they should be treated cautiously. Overall, the results offer a helpful snapshot of this group’s skills and preferences, while the self-reported, single-survey data does not establish broader student trends or explain why respondents answered as they did.
