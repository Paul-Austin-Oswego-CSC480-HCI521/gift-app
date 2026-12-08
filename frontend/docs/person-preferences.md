# Preference cards

How the "Preferences" cards get filled, on the person profile (`gift-people-profile`) and on My Wish
List (`gift-preferences-header`). Both format values with `src/components/shared/preference-display.js`.

## Where the data comes from

My Wish List reads your own record from `GET /user/{userId}/preferences` (404 means none saved yet).

`GET /user/{userId}/person/{personId}` returns the person with a `preferences` object. The backend
(`PersonResource.getPerson`) looks for an account with the person's email and copies that account's
first preferences record. `preferences` is empty if the person has no email, no account matches, or
the account has no preferences.

| Card | Fields shown |
|---|---|
| Favorite Colors | `favoriteColor` |
| Sizes | `shirtSize`, `pantSize`, `shoeSize`, `jacketSize`, `dressSize`, `ringSize`, each labeled; empty ones are skipped |
| Interests | `interests` |
| Dislikes | `dislikes` |

A card with nothing to show says "Not provided".

The component also accepts a few alternative field names (such as `colors` or `hobbies`), either on
the person, in `preferences`, or as a person attribute.

## Color swatches

`favoriteColor` is free text. The component turns it into swatches like this:

1. Split the text on commas, semicolons or `|`, and trim each part.
2. Draw a circle if the part is a name in `COLOR_NAMES` or a hex code (`#abc` or `#aabbcc`).
   Matching ignores capitalization.
3. Show the text of every part, with or without a circle.

Supported names: red, orange, yellow, green, blue, purple, pink, black, white, gray, grey, brown,
teal, navy, gold, silver, beige, maroon.

| Entered | Result |
|---|---|
| `Blue, Green` | Two circles, each with its name |
| `#1e88e5` | One circle, labeled with the code |
| `Lavender` | Text only: the name is not listed |
| `Navy Blue` | Text only: the whole part must match |
| `blue and green` | Text only: "and" does not separate colors |

To support another color, add its name and hex value to `COLOR_NAMES`, and update the list above.

Each circle has `role="img"` and an `aria-label` with the entered text. The visible text means color
is never the only way the information is conveyed.
