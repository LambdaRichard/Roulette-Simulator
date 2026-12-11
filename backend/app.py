# backend/app.py
from flask import Flask, request, jsonify
from flask_cors import CORS
from roulette import spin_wheel, resolve_bet, BET_TYPES, WHEEL

app = Flask(__name__)

# Allow the frontend (opened from a local file) to call this API during development
CORS(app)

STARTING_BALANCE = 1000
MAX_SIMULATION_SPINS = 10000

balance = STARTING_BALANCE


def parse_bet(data):
    """Validate the bet in a request. Returns (bet_type, amount, number, error)."""
    bet_type = data.get("betType")
    number = data.get("number")

    if bet_type not in BET_TYPES:
        return None, None, None, "Choose a bet from the table first."

    try:
        amount = int(data.get("amount"))
    except (TypeError, ValueError):
        return None, None, None, "Enter a whole-dollar bet amount."

    if amount <= 0:
        return None, None, None, "Bet amount must be at least $1."

    if bet_type == "straight":
        number = str(number)
        if number not in WHEEL:
            return None, None, None, "Pick a number on the table for a straight-up bet."

    return bet_type, amount, number, None


@app.route("/spin", methods=["POST"])
def spin():
    global balance

    data = request.get_json(silent=True) or {}
    bet_type, amount, number, error = parse_bet(data)

    if error:
        return jsonify({"error": error}), 400

    if amount > balance:
        return jsonify({"error": "You cannot bet more than your balance."}), 400

    result = spin_wheel()
    profit = resolve_bet(bet_type, amount, result, number)
    balance += profit

    return jsonify({
        "result": result,
        "profit": profit,
        "balance": balance
    })


@app.route("/reset", methods=["POST"])
def reset():
    global balance
    balance = STARTING_BALANCE
    return jsonify({"balance": balance})


@app.route("/simulate", methods=["POST"])
def simulate():
    data = request.get_json(silent=True) or {}
    bet_type, amount, number, error = parse_bet(data)

    if error:
        return jsonify({"error": error}), 400

    try:
        spins = int(data.get("spins"))
    except (TypeError, ValueError):
        return jsonify({"error": "Enter a number of spins."}), 400

    if spins < 1 or spins > MAX_SIMULATION_SPINS:
        return jsonify({"error": f"Spins must be between 1 and {MAX_SIMULATION_SPINS:,}."}), 400

    simulation_balance = STARTING_BALANCE
    history = [simulation_balance]
    wins = 0
    losses = 0

    spins_played = 0
    for _ in range(spins):
        if simulation_balance < amount:
            break  # out of money: can't cover the next bet

        result = spin_wheel()
        profit = resolve_bet(bet_type, amount, result, number)

        simulation_balance += profit
        history.append(simulation_balance)

        spins_played += 1
        if profit > 0:
            wins += 1
        else:
            losses += 1

    return jsonify({
        "finalBalance": simulation_balance,
        "history": history,
        "wins": wins,
        "losses": losses,
        "spins": spins_played,
        "ranOutOfMoney": spins_played < spins
    })


if __name__ == "__main__":
    app.run(port=5000, debug=True)
