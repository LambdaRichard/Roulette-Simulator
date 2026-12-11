const API_URL = "http://127.0.0.1:5000";
const SPIN_DURATION_MS = 4000;

let selectedBetType = null;
let selectedNumber = null;
let isSpinning = false;

// Pockets in the order they appear on an American roulette wheel
const wheelNumbers = [
  "0", "28", "9", "26", "30", "11", "7", "20", "32", "17",
  "5", "22", "34", "15", "3", "24", "36", "13", "1", "00",
  "27", "10", "25", "29", "12", "8", "19", "31", "18", "6",
  "21", "33", "16", "4", "23", "35", "14", "2"
];

let wheelRotation = 0;
let ballRotation = 0;

function showMessage(text) {
  document.getElementById("message").textContent = text;
}

function selectBet(type, number = null, button = null) {
  selectedBetType = type;
  selectedNumber = number;

  const label = number !== null ? type + " " + number : type;
  document.getElementById("selectedBet").textContent = label;

  document.querySelectorAll(".roulette-table button.selected").forEach(function (b) {
    b.classList.remove("selected");
  });
  if (button) {
    button.classList.add("selected");
  }
}

function buildPayload() {
  const payload = {
    betType: selectedBetType,
    amount: document.getElementById("amount").value
  };

  if (selectedBetType === "straight") {
    payload.number = selectedNumber;
  }

  return payload;
}

async function postJson(path, payload) {
  let response;
  try {
    response = await fetch(API_URL + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  } catch (err) {
    throw new Error("Can't reach the server. Start it with: python backend/app.py");
  }

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Something went wrong.");
  }
  return data;
}

function drawWheelNumbers() {
  const container = document.getElementById("wheelNumbers");
  const radius = 132;
  const pocketSize = 360 / wheelNumbers.length;

  container.innerHTML = "";

  wheelNumbers.forEach(function (number, index) {
    const angle = index * pocketSize + pocketSize / 2;
    const numberElement = document.createElement("div");

    numberElement.className = "wheel-number";
    numberElement.textContent = number;

    numberElement.style.transform =
      "rotate(" + angle + "deg) translateY(-" + radius + "px) rotate(" + -angle + "deg)";

    container.appendChild(numberElement);
  });
}
drawWheelNumbers();

const balanceChart = new Chart(document.getElementById("balanceChart"), {
  type: "line",
  data: {
    labels: [0],
    datasets: [
      {
        label: "Simulated Balance",
        data: [1000],
        borderColor: "#ffd166",
        backgroundColor: "rgba(255, 209, 102, 0.2)",
        pointRadius: 0,
        tension: 0.25
      }
    ]
  },
  options: {
    responsive: true,
    animation: false,
    scales: {
      x: { title: { display: true, text: "Spin" } },
      y: { beginAtZero: false, title: { display: true, text: "Balance ($)" } }
    }
  }
});

function rotateWheelTo(result) {
  const pocketSize = 360 / wheelNumbers.length;
  const resultIndex = wheelNumbers.indexOf(result);
  const resultAngle = resultIndex * pocketSize + pocketSize / 2;

  // Spin at least 5 full turns from where the wheel is now, then stop with the result under the pointer
  const current = ((wheelRotation % 360) + 360) % 360;
  const target = ((-resultAngle % 360) + 360) % 360;
  const extra = (target - current + 360) % 360;
  wheelRotation += 360 * 5 + extra;

  document.getElementById("wheel").style.transform = "rotate(" + wheelRotation + "deg)";

  ballRotation -= 360 * 7;
  document.getElementById("ball").style.transform = "rotate(" + ballRotation + "deg)";
}

async function spin() {
  if (isSpinning) {
    return;
  }

  if (!selectedBetType) {
    showMessage("Choose a bet from the table first.");
    return;
  }

  isSpinning = true;
  document.getElementById("spinButton").disabled = true;

  let data;
  try {
    data = await postJson("/spin", buildPayload());
  } catch (err) {
    showMessage(err.message);
    isSpinning = false;
    document.getElementById("spinButton").disabled = false;
    return;
  }

  document.getElementById("result").textContent = "";
  showMessage("Spinning...");

  rotateWheelTo(String(data.result));

  setTimeout(function () {
    document.getElementById("balance").textContent = data.balance;
    document.getElementById("result").textContent = "Result: " + data.result;

    if (data.profit > 0) {
      showMessage("You won $" + data.profit);
    } else {
      showMessage("You lost $" + Math.abs(data.profit));
    }

    isSpinning = false;
    document.getElementById("spinButton").disabled = false;
  }, SPIN_DURATION_MS);
}

async function resetBalance() {
  try {
    const data = await postJson("/reset", {});
    document.getElementById("balance").textContent = data.balance;
    showMessage("Balance reset to $" + data.balance);
  } catch (err) {
    showMessage(err.message);
  }
}

async function runSimulation() {
  if (!selectedBetType) {
    showMessage("Choose a bet from the table first.");
    return;
  }

  const payload = buildPayload();
  payload.spins = document.getElementById("simulationSpins").value;

  let data;
  try {
    data = await postJson("/simulate", payload);
  } catch (err) {
    showMessage(err.message);
    return;
  }

  showMessage("");
  document.getElementById("simulationStats").textContent =
    "Spins: " + data.spins +
    " | Wins: " + data.wins +
    " | Losses: " + data.losses +
    " | Final Balance: $" + data.finalBalance +
    (data.ranOutOfMoney ? " (ran out of money)" : "");

  balanceChart.data.labels = data.history.map(function (_, index) {
    return index;
  });
  balanceChart.data.datasets[0].data = data.history;
  balanceChart.update();
}
