# Football league season stats

Result and goal averages for football leagues, one row per league and season. One CSV file: `data/football_league_season_stats.csv`.

## Columns

| Column | Meaning |
|---|---|
| league, country | competition and where it is played |
| season | `2023/24` for seasons spanning two years, `2025` for calendar-year seasons |
| matches | matches counted |
| home_win_pct, draw_pct, away_win_pct | share of matches by result, % |
| avg_goals | goals per match, both teams |
| over_2_5_pct | share of matches with 3 or more goals, % |
| btts_pct | share of matches where both teams scored, % |
| home_goals_avg, away_goals_avg | goals per match by the home and the away side |

## Method

The source is [openfootball/football.json](https://github.com/openfootball/football.json) (public domain). All columns are calculated from full-time scores. A season is included only if every listed match has a score, there are at least 50 matches, and the total equals a whole number of full home-and-away round-robins for the clubs in it. Aggregation by [scorewave.live](https://scorewave.live/en).

## Rebuild

    git clone --depth 1 https://github.com/openfootball/football.json
    node build.mjs football.json

No dependencies. The script also prints the seasons it skipped.

## Known limits

- Many seasons are missing on purpose: unfinished or cut short, split formats, play-offs in the same file, or gaps in the source.
- Coverage differs a lot from league to league.
- The scores are as good as the source files. They are not checked against official tables.

## Licence

CC0 1.0
