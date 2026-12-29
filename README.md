# 🦁 SwipeWise

<img src="frontend/src/low-library.webp" width="175" align="right" alt="A lion eating lunch on the Low Library steps">

How often can I eat at Ferris and still have swipes left during finals?

I built SwipeWise to help Columbia and Barnard students plan their meals for the week or semester. Pick a plan and enter your current balance to see how many swipes you can use per day.

**[Try SwipeWise](https://swipewise-cu.netlify.app/)** · [Where to pay](LOCATIONS.md) · [Plan data and sources](SOURCES.md)

## Try it

Choose **Upperclassman → Plan A · Term** for an example with 235 swipes. Open the tracker and try changing the weekend slider from one meal a day to two. Watch how the forecast changes. If the semester hasn't started yet, choose **Try a demo** to log a practice meal.

**Where to pay** lets you search 50 places and services by name or payment method. The guide covers meal swipes, Dining Dollars, Flex and Barnard points. Check with the cashier for entries marked with a question mark.

The app covers 17 plans for 2026–27. It's an independent student project. You enter meals yourself, and they stay in your browser. SwipeWise has no access to your student account.

## How the forecast works

If you have 12 swipes and six dining days left, your budget is two per day. What if you sometimes go three times and sometimes skip a day?

SwipeWise simulates the remaining days 2,000 times. You set separate weekday and weekend averages. Each day has four independent chances to use a swipe, each with probability equal to that day's average divided by four. The app counts how often you would need more swipes than you have, up to the next weekly reset or the end of the semester.

The estimate depends on your inputs. It doesn't learn from past purchases. The four chances are a modeling assumption. The chart stops at zero, and using your last swipe exactly counts as having enough.

## Code

- [React and TypeScript](frontend/src) handle the tracker, payment filters and Recharts graph.
- The [live site](https://swipewise-cu.netlify.app/) runs the [simulation](frontend/src/model.ts) in the browser. It works without a separate server.
- The [Python version](backend) uses FastAPI, NumPy and SQLite. It offers `GET /api/plans` and `POST /api/forecast`. Both versions share the [plan data](data/plans.json) and model assumptions. Their random number generators differ, so results can vary slightly.

## Run locally

Use Node.js 24 and Python 3.12. From the repository root on macOS or Linux, run

```sh
bash start.sh
```

This builds the frontend on first use, sets up a Python virtual environment and starts the API. Open [SwipeWise](http://127.0.0.1:8000) or the [API docs](http://127.0.0.1:8000/docs). Press Control+C to stop.

For frontend edits, keep the API running and run `cd frontend && npm run dev` in a second terminal. To update the compiled version and generate the standalone page and Netlify ZIP, run these commands from the repository root.

```sh
npm --prefix frontend run build
python3 standalone.py
```

## Tests

After running the setup above, run

```sh
.venv/bin/python -m pip install -r requirements-dev.txt
.venv/bin/python -m unittest discover -s tests
node --test frontend/test.mjs
```

For the optional browser tests, generate the standalone files first. These checks use an isolated database and cover the API app, offline page and Netlify bundle.

```sh
.venv/bin/python -m pip install playwright
.venv/bin/python -m playwright install chromium
.venv/bin/python tests/browser.py
```
