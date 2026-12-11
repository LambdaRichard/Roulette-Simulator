# Roulette Simulator

An American roulette game and Monte Carlo simulator with a Python **Flask** REST API backend and a **JavaScript / HTML / CSS** frontend, with balance charts drawn in **Chart.js**.

<!-- Add a screenshot of the game here, e.g.: ![Roulette screenshot](screenshot.png) -->

## Features

- Straight-up (0, 00, 1–36), red/black, and odd/even bets with correct payouts (35:1 and 1:1)
- Animated wheel laid out in true American pocket order that lands on the result chosen by the server
- Monte Carlo simulation of up to 10,000 spins starting from $1000, stopping early if the bankroll runs out
- Line chart of the simulated bankroll over time
- Input validation on the server for bet type, bet amount, and spin count

## How to Run

**Requirements:** Python 3.10+ and a modern browser (Chrome or Edge).

1. Install the dependencies:
   ```
   pip install -r requirements.txt
   ```
2. Start the backend server from the project folder:
   ```
   python backend/app.py
   ```
   The API runs at `http://127.0.0.1:5000`.
3. Open `frontend/index.html` in your browser.
4. Pick a bet on the table, enter an amount, and click **Spin**, or click **Run Simulation** to simulate many spins at once.

## Project Structure

```
backend/
  app.py        Flask routes: /spin, /simulate, /reset
  roulette.py   Wheel, spin, and payout logic
frontend/
  index.html    Betting table, wheel, and chart layout
  app.js        API calls, wheel animation, and chart updates
  style.css     Table, wheel, and animation styles
```

## API

| Endpoint    | Method | Body                                                         | Description                          |
|-------------|--------|--------------------------------------------------------------|--------------------------------------|
| `/spin`     | POST   | `{"betType": "red", "amount": 10}`                           | Spin once and update the balance     |
| `/simulate` | POST   | `{"betType": "straight", "number": "17", "amount": 10, "spins": 1000}` | Simulate many spins from $1000 |
| `/reset`    | POST   |                                                              | Reset the balance to $1000           |

`betType` is one of `straight`, `red`, `black`, `odd`, `even`. `number` is only needed for `straight` bets.
