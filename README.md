# Public Purse

**What the state bought today, rung through a supermarket till.**

Every contract a UK public body reveals it has signed appears on [Find a Tender](https://www.find-tender.service.gov.uk/), the official record of public procurement. This page turns that stream into a checkout:

- **The belt** shows the last four contracts revealed. It moves along each time a new one is published.
- **The basket** collects contracts worth £1m or more. **The jar** collects everything smaller.
- **The receipt** lists every contract with buyer, supplier and value. Tap a line for its full story, including how the supplier was chosen and a link to the official notice.
- **The league** ranks suppliers within each category for the financial year so far, so one huge defence or construction deal doesn't swamp everything.

## How to read it

- *Revealed, not bought, today.* Contracts are published a median of about 12 days after signing.
- *Values are what was agreed, excluding VAT,* not what has been paid.
- *Frameworks are left out.* These are umbrella agreements whose ceiling values may never be spent.
- *A "no contest" stamp is not an accusation.* It marks above-threshold contracts awarded without competition, which is legal with a published reason.

## How it works

- `build_data.py` reads the Find a Tender API (standard-library Python, no keys) and writes `data/today.json`, `data/yesterday.json` and `data/league.json`.
- A GitHub Action (`.github/workflows/refresh.yml`) stays running through the working day (`refresh.sh`), refreshing every 10 minutes and committing the result.
- Prices that contradict their own notice, or are £1bn or more, are set aside and left out of totals (`price_check` in `build_data.py`). Once someone has read a notice and the price is right, add its number to `PRICE_OK`.
- `index.html` is the page and `scene.js` draws the picture-book shop in code. There's no build step and there are no image files.
- The four people at the belt stand for the public bodies behind the last four contracts. Their outfit follows the type of body; their faces are invented.
- Fonts (Andika, Grandstander) are under the SIL Open Font License.

Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).
