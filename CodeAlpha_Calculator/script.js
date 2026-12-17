/* ---------------------------------------------------------
   CodeAlpha Scientific Calculator
   --------------------------------------------------------- */

const introScreen = document.querySelector("#introScreen");
const calculatorScreen = document.querySelector("#calculatorScreen");
const enterButton = document.querySelector("#enterButton");
const backButton = document.querySelector("#backButton");
const expressionDisplay = document.querySelector("#expression");
const resultDisplay = document.querySelector("#result");
const displayMessage = document.querySelector("#displayMessage");
const historyList = document.querySelector("#historyList");
const clearHistoryButton = document.querySelector("#clearHistory");
const angleToggle = document.querySelector("#angleToggle");
const modeLabel = document.querySelector("#modeLabel");
const calculatorKeys = [...document.querySelectorAll(".key")];

const HISTORY_KEY = "eas-codealpha-calculator-history";
const OPERATORS = ["+", "-", "−", "*", "/", "×", "÷", "^"];

let expression = "";
let lastAnswer = null;
let angleMode = "DEG";
let calculationHistory = loadHistory();

/* ------------------------- Screen controls ------------------------- */

function openCalculator() {
  introScreen.classList.add("fold-away");
  calculatorScreen.classList.add("visible");
}

function openIntro() {
  calculatorScreen.classList.remove("visible");
  introScreen.classList.remove("fold-away");
}

enterButton.addEventListener("click", openCalculator);
backButton.addEventListener("click", openIntro);

/* --------------------------- Display ------------------------------- */

function formatExpression(value) {
  return value
    .replace(/\*/g, " × ")
    .replace(/\//g, " ÷ ")
    .replace(/\+/g, " + ")
    .replace(/-/g, " − ")
    .replace(/\^/g, " ^ ")
    .replace(/\s+/g, " ")
    .trim();
}

function formatNumber(value) {
  if (!Number.isFinite(value)) {
    throw new Error("Math error");
  }

  const cleanValue = Object.is(value, -0) ? 0 : value;
  const roundedValue = Number.parseFloat(cleanValue.toPrecision(12));

  return roundedValue.toLocaleString("en-US", {
    maximumFractionDigits: 10
  });
}

function showError(message) {
  resultDisplay.textContent = message;
  resultDisplay.classList.add("has-error");
  resultDisplay.classList.remove("has-result");
}

function updateDisplay(message) {
  expressionDisplay.textContent = expression
    ? formatExpression(expression)
    : "Your expression will appear here";

  expressionDisplay.style.fontSize = expressionDisplay.textContent.length > 42
    ? "10px"
    : expressionDisplay.textContent.length > 25 ? "12px" : "14px";

  resultDisplay.classList.remove("has-error", "has-result");

  if (!expression) {
    resultDisplay.textContent = "0";
    displayMessage.textContent = message || "Enter an expression";
    clearActiveOperator();
    return;
  }

  const previewSource = getPreviewSource(expression);

  if (!previewSource) {
    resultDisplay.textContent = "—";
    displayMessage.textContent = message || "Continue entering your expression";
    return;
  }

  try {
    const preview = evaluate(closeOpenBrackets(previewSource));
    resultDisplay.textContent = formatNumber(preview);
    resultDisplay.classList.add("has-result");
    displayMessage.textContent = message || "Live preview · press = to save to history";
  } catch (error) {
    resultDisplay.textContent = "—";
    displayMessage.textContent = message || "Complete the expression to see a preview";
  }
}

// An unfinished operator should not hide the useful preview of the
// expression entered so far. The original expression stays untouched.
function getPreviewSource(value) {
  let source = value.trim();
  source = source.replace(/[+*/^×÷−-]+$/, "");
  source = source.replace(/\.$/, "");
  return source.trim();
}

function clearActiveOperator() {
  calculatorKeys.forEach((button) => {
    button.classList.remove("active-operator");
    button.setAttribute("aria-pressed", "false");
  });
}

function highlightOperator(value) {
  clearActiveOperator();

  const normalized = normalizeOperator(value);
  const activeButton = calculatorKeys.find((button) => {
    return button.classList.contains("operator") &&
      normalizeOperator(button.dataset.value) === normalized;
  });

  if (activeButton) {
    activeButton.classList.add("active-operator");
    activeButton.setAttribute("aria-pressed", "true");
  }
}

function normalizeOperator(value) {
  if (value === "×") return "*";
  if (value === "÷") return "/";
  if (value === "−") return "-";
  return value;
}

/* ------------------------- Input handling -------------------------- */

function addToExpression(value) {
  const isOperator = OPERATORS.includes(value);
  const isNumberOrConstant = /^[0-9.]$/.test(value) || value === "π" || value === "e";
  const isFunction = ["sin(", "cos(", "tan(", "sqrt(", "log(", "ln("].includes(value);

  if (lastAnswer !== null) {
    if (isNumberOrConstant || isFunction || value === "(") {
      expression = "";
    } else if (isOperator || value === "%" || value === "!") {
      expression = String(lastAnswer);
    }
    lastAnswer = null;
  }

  if (isOperator) {
    const lastCharacter = expression.slice(-1);

    // Replace the pending operator instead of creating invalid pairs
    // such as 4 + × 5. A minus after an opening bracket stays unary.
    if (OPERATORS.includes(lastCharacter)) {
      expression = expression.slice(0, -1) + normalizeOperator(value);
    } else if (expression && !/[.(]$/.test(expression)) {
      expression += normalizeOperator(value);
    } else if (value === "-" || value === "−") {
      expression += "-";
    }

    highlightOperator(value);
  } else {
    expression += value;
    if (!/[+\-*/^]$/.test(expression)) clearActiveOperator();
  }

  updateDisplay();
}

function clearCalculator() {
  expression = "";
  lastAnswer = null;
  clearActiveOperator();
  updateDisplay("Display cleared");
}

function removeLastCharacter() {
  if (lastAnswer !== null) {
    clearCalculator();
    return;
  }

  expression = expression.slice(0, -1);
  const lastCharacter = expression.slice(-1);
  if (OPERATORS.includes(lastCharacter)) highlightOperator(lastCharacter);
  else clearActiveOperator();
  updateDisplay();
}

function closeOpenBrackets(value) {
  const openCount = (value.match(/\(/g) || []).length;
  const closeCount = (value.match(/\)/g) || []).length;
  return value + ")".repeat(Math.max(0, openCount - closeCount));
}

function calculate() {
  if (!expression.trim()) {
    displayMessage.textContent = "Enter a calculation first";
    return;
  }

  try {
    const completedExpression = closeOpenBrackets(expression);
    const answer = evaluate(completedExpression);

    expression = completedExpression;
    lastAnswer = answer;
    expressionDisplay.textContent = `${formatExpression(completedExpression)} =`;
    resultDisplay.textContent = formatNumber(answer);
    resultDisplay.classList.add("has-result");
    resultDisplay.classList.remove("has-error");
    displayMessage.textContent = "Calculation complete · saved to history";

    clearActiveOperator();
    saveToHistory(completedExpression, answer);
  } catch (error) {
    showError(error.message === "Division by zero" ? "Cannot divide by zero" : "Invalid expression");
    displayMessage.textContent = "Please check your expression";
  }
}

/* ------------------------ Calculation history ---------------------- */

function loadHistory() {
  try {
    const savedHistory = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(savedHistory) ? savedHistory.slice(0, 30) : [];
  } catch (error) {
    return [];
  }
}

function saveHistory() {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(calculationHistory));
  } catch (error) {
    displayMessage.textContent = "History is available for this session";
  }
}

function saveToHistory(value, answer) {
  calculationHistory.unshift({
    expression: value,
    answer: formatNumber(answer)
  });

  calculationHistory = calculationHistory.slice(0, 30);
  saveHistory();
  renderHistory();
}

function renderHistory() {
  historyList.replaceChildren();

  if (calculationHistory.length === 0) {
    const emptyState = document.createElement("div");
    emptyState.className = "empty-history";
    emptyState.innerHTML = `
      <span>⌁</span>
      <strong>No calculations yet</strong>
      <small>Your completed calculations will appear here.</small>
    `;
    historyList.append(emptyState);
    return;
  }

  calculationHistory.forEach((item) => {
    const historyRow = document.createElement("div");
    historyRow.className = "history-item";

    const expressionButton = document.createElement("button");
    expressionButton.type = "button";
    expressionButton.textContent = formatExpression(item.expression);
    expressionButton.title = "Load this expression again";
    expressionButton.addEventListener("click", () => {
      expression = item.expression;
      lastAnswer = null;
      updateDisplay("Expression loaded from history");
    });

    const answerText = document.createElement("strong");
    answerText.textContent = item.answer;

    historyRow.append(expressionButton, answerText);
    historyList.append(historyRow);
  });
}

clearHistoryButton.addEventListener("click", () => {
  calculationHistory = [];
  saveHistory();
  renderHistory();
});

/* -------------------------- Angle mode ------------------------------ */

angleToggle.addEventListener("click", () => {
  angleMode = angleMode === "DEG" ? "RAD" : "DEG";
  angleToggle.textContent = angleMode;
  modeLabel.textContent = angleMode === "DEG" ? "DEGREES" : "RADIANS";
  updateDisplay("Angle mode changed · preview updated");
});

/* --------------------- Expression parser ----------------------------
   A small parser is used instead of eval(). It follows normal maths
   precedence and supports scientific functions and brackets.
   ------------------------------------------------------------------- */

function evaluate(source) {
  const tokens = tokenize(source);
  let position = 0;

  const peek = () => tokens[position];
  const take = () => tokens[position++];
  const expect = (expected) => {
    if (take() !== expected) throw new Error("Syntax error");
  };

  function parseExpression() {
    let value = parseTerm();

    while (peek() === "+" || peek() === "-") {
      const operator = take();
      const nextValue = parseTerm();
      value = operator === "+" ? value + nextValue : value - nextValue;
    }

    return value;
  }

  function parseTerm() {
    let value = parseUnary();

    while (peek() === "*" || peek() === "/" || startsPrimary(peek())) {
      if (peek() === "*") {
        take();
        value *= parseUnary();
      } else if (peek() === "/") {
        take();
        const divisor = parseUnary();
        if (divisor === 0) throw new Error("Division by zero");
        value /= divisor;
      } else {
        value *= parseUnary();
      }
    }

    return value;
  }

  function parseUnary() {
    if (peek() === "+") {
      take();
      return parseUnary();
    }

    if (peek() === "-") {
      take();
      return -parseUnary();
    }

    return parsePower();
  }

  function parsePower() {
    const base = parsePostfix();

    if (peek() === "^") {
      take();
      return Math.pow(base, parseUnary());
    }

    return base;
  }

  function parsePostfix() {
    let value = parsePrimary();

    while (peek() === "%" || peek() === "!") {
      const operator = take();
      value = operator === "%" ? value / 100 : factorial(value);
    }

    return value;
  }

  function parsePrimary() {
    const token = take();

    if (token === "(") {
      const value = parseExpression();
      expect(")");
      return value;
    }

    if (typeof token === "number") return token;
    if (token === "π") return Math.PI;
    if (token === "e") return Math.E;

    if (typeof token === "string" && ["sin", "cos", "tan", "sqrt", "log", "ln"].includes(token)) {
      expect("(");
      const input = parseExpression();
      expect(")");

      if (token === "sqrt" && input < 0) throw new Error("Math error");
      if (["log", "ln"].includes(token) && input <= 0) throw new Error("Math error");

      const angle = angleMode === "DEG" ? input * Math.PI / 180 : input;

      if (token === "sin") return Math.sin(angle);
      if (token === "cos") return Math.cos(angle);
      if (token === "tan") {
        if (Math.abs(Math.cos(angle)) < 1e-12) throw new Error("Math error");
        return Math.tan(angle);
      }
      if (token === "sqrt") return Math.sqrt(input);
      if (token === "log") return Math.log10(input);
      if (token === "ln") return Math.log(input);
    }

    throw new Error("Syntax error");
  }

  function startsPrimary(token) {
    return typeof token === "number" || token === "π" || token === "e" || token === "(" ||
      ["sin", "cos", "tan", "sqrt", "log", "ln"].includes(token);
  }

  const result = parseExpression();

  if (position !== tokens.length || !Number.isFinite(result)) {
    throw new Error("Math error");
  }

  return result;
}

function factorial(number) {
  if (!Number.isInteger(number) || number < 0 || number > 170) {
    throw new Error("Factorial needs an integer from 0 to 170");
  }

  let result = 1;
  for (let value = 2; value <= number; value += 1) result *= value;
  return result;
}

function tokenize(input) {
  const cleanedInput = input
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/\s/g, "");

  const tokens = [];
  let index = 0;

  while (index < cleanedInput.length) {
    const remaining = cleanedInput.slice(index);
    const numberMatch = remaining.match(/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/i);
    const wordMatch = remaining.match(/^[a-zA-Z]+/);

    if (numberMatch) {
      tokens.push(Number(numberMatch[0]));
      index += numberMatch[0].length;
      continue;
    }

    if (wordMatch) {
      const word = wordMatch[0].toLowerCase();
      if (["sin", "cos", "tan", "sqrt", "log", "ln", "e"].includes(word)) {
        tokens.push(word);
      } else {
        throw new Error("Unknown function");
      }
      index += wordMatch[0].length;
      continue;
    }

    const character = cleanedInput[index];
    if ("+-*/^()%!π".includes(character)) {
      tokens.push(character);
      index += 1;
      continue;
    }

    throw new Error("Invalid character");
  }

  return tokens;
}

/* ------------------------- Button events ---------------------------- */

calculatorKeys.forEach((button) => {
  button.addEventListener("click", () => {
    const action = button.dataset.action;
    const value = button.dataset.value;

    if (action === "clear") clearCalculator();
    else if (action === "backspace") removeLastCharacter();
    else if (action === "equals") calculate();
    else if (value) addToExpression(value);
  });
});

document.addEventListener("keydown", (event) => {
  if (!calculatorScreen.classList.contains("visible")) return;

  if (/^[0-9.]$/.test(event.key)) addToExpression(event.key);
  else if (["+", "-", "*", "/", "^", "(", ")", "%", "!"].includes(event.key)) {
    addToExpression(event.key);
  } else if (event.key === "x" || event.key === "X") addToExpression("×");
  else if (event.key === "Enter" || event.key === "=") {
    event.preventDefault();
    calculate();
  } else if (event.key === "Backspace") {
    removeLastCharacter();
  } else if (event.key === "Escape") {
    clearCalculator();
  }
});

updateDisplay();
renderHistory();
