const buttonMinus = document.getElementById("btn-minus");
const buttonPlus = document.getElementById("btn-plus");
const buttonCopy = document.getElementById("btn-copy");
const buttonClear = document.getElementById("btn-clear");
const STORAGE_KEY = "wordle";
const MAX_ROWS = 30;

const messageIncomplete = document.getElementById("msg-incomplete");
const messageUnavailable = document.getElementById("msg-unavailable");
const messageSuccess = document.getElementById("msg-success");

const buttonRetype = document.getElementById("btn-retype");
const left = document.getElementById("left");
const TOP_WORDS = 12;
let showAll = false;

/** The guesses for the solver: [word, colors] for each. */
function getHistory() {
  return readRows().map(({ letters, colors }) => [
    letters.join("").toLowerCase(),
    colors.map((color) => color || "gray"),
  ]);
}

/** How many words are left, and the best of them to pick from. */
function showWordsLeft(found) {
  left.hidden = !found || !found.words.length;
  if (left.hidden) return;
  const n = found.words.length, rare = found.fits - n;
  const what = found.known ? "likely answer" : rare ? "common word" : "word", rarer = rare === 1 ? "1 rarer word fits" : `${rare} rarer words fit`;
  document.getElementById("left-count").textContent = n === 1 ? `Only one ${what} fits` : `${n} ${what}s fit`;
  document.getElementById("left-hint").textContent = [
    n > 1 ? "Best guesses first. Tap one to add it to your guesses." : "",
    !found.known ? `${rare ? `${rarer} too. ` : ""}None are in the original game's answers, so check the colors.` : rare ? `${rarer} too, but Wordle isn't likely to pick ${rare === 1 ? "it" : "them"}.` : "",
  ].filter(Boolean).join(" ");
  const list = showAll ? found.words : found.words.slice(0, TOP_WORDS);
  document.getElementById("left-words").innerHTML = n === 1 ? "" : list.map((word) => `<button type="button" class="ps-chip">${word.toUpperCase()}</button>`).join("");
  const more = document.getElementById("left-more");
  more.hidden = n <= TOP_WORDS;
  more.textContent = showAll ? "Show fewer" : `Show all ${n}`;
}

function switchToMessage(whichOne) {
  messageIncomplete.classList.add("hidden");
  messageUnavailable.classList.add("hidden");
  messageSuccess.classList.add("hidden");
  if (whichOne) {
    switch (whichOne) {
      case "incomplete":
        messageIncomplete.classList.remove("hidden");
        break;
      case "unavailable":
        messageUnavailable.classList.remove("hidden");
        break;
      case "success":
        messageSuccess.classList.remove("hidden");
        break;
    }
  }
}

function resetAISuggestion() {
  document.querySelectorAll(".row.ai > .word > input").forEach((input) => {
    input.value = "";
  });
  buttonCopy.classList.add("disabled");
  buttonCopy.setAttribute("aria-disabled", "true");
  switchToMessage("incomplete");
  showWordsLeft(null);
}

function showAISuggestion(suggestion) {
  document.querySelectorAll(".row.ai input").forEach((input, index) => {
    input.value = suggestion[index];
  });
  buttonCopy.classList.remove("disabled");
  buttonCopy.removeAttribute("aria-disabled");
  switchToMessage(false);
}

function checkBoard() {
  save();
  nameColors();
  const board = Array.from(document.querySelectorAll(".row:not(.ai) input"))
    .map((input) => input.value || "?")
    .join("");
  if (board.includes("?")) {
    if (board === "?????") {
      showAISuggestion("crate");
      showWordsLeft(null);
    } else {
      resetAISuggestion();
    }
    return;
  }
  if (
    Array.from(getLastRow().querySelectorAll("input")).every(
      (input) => input.className === "green"
    )
  ) {
    resetAISuggestion();
    switchToMessage("success");
    return;
  }
  const found = wordsLeft(getHistory());
  if (found.words.length) {
    showAISuggestion(found.words[0]);
    showWordsLeft(found);
  } else {
    resetAISuggestion();
    switchToMessage("unavailable");
  }
}

const NEXT_COLOR = { "": "yellow", yellow: "green", green: "" };

/** Tap a letter for its next color: gray, yellow, green and around again. */
function nextColor(input) {
  input.className = NEXT_COLOR[input.className] ?? "";
  showAll = false;
  checkBoard();
}

/** Say each letter's color to screen readers too. */
function nameColors() {
  document.querySelectorAll(".row:not(.ai)").forEach((row, r) => {
    row.querySelectorAll("input").forEach((input, i) => {
      input.setAttribute("aria-label", `Guess ${r + 1}, letter ${i + 1}${input.value ? `, ${input.className || "gray"}` : ""}`);
    });
  });
}

// A tap on a letter changes its color and leaves the focus alone, so a phone's keyboard
// doesn't pop up. A tap on an empty box goes there to type.
function handlePointer(event) {
  if (event.target.value) event.preventDefault();
}

function handleClickLetter(event) {
  if (event.target.value) nextColor(event.target);
}

function getNumRows() {
  return document.querySelectorAll(".row:not(.ai)").length;
}

function getLastRow() {
  const rows = document.querySelectorAll(".row:not(.ai)");
  return rows[rows.length - 1];
}

// Phone keyboards often send no usable key on keydown; the letter arrives as
// input instead. Keep one capital letter, and move on as typing does.
function handleInput(event) {
  const input = event.target;
  input.value = input.value.replace(/[^a-z]/gi, "").slice(-1).toUpperCase();
  const inputs = Array.from(input.closest(".row").querySelectorAll(".word input"));
  const i = inputs.indexOf(input);
  if (input.value && i < inputs.length - 1) inputs[i + 1].focus();
  checkBoard();
}

function addRowListeners() {
  getLastRow().querySelectorAll("input").forEach((input) => {
    input.addEventListener("keydown", handleKeydown);
    input.addEventListener("input", handleInput);
    input.addEventListener("mousedown", handlePointer);
    input.addEventListener("click", handleClickLetter);
  });
}

function handleClickMinus() {
  if (getNumRows() === 1) {
    return;
  }
  getLastRow().remove();
  if (getNumRows() === 1) {
    buttonMinus.classList.remove("minus");
    buttonMinus.classList.add("disabled");
    buttonMinus.setAttribute("aria-disabled", "true");
  }
  checkBoard();
  getLastRow().querySelector("input:last-child").focus();
}

function handleClickPlus() {
  const original = getLastRow();
  const clone = original.cloneNode(true);
  original.parentNode.insertBefore(clone, original.nextSibling);
  clone.querySelectorAll("input").forEach((input) => {
    input.classList.remove("yellow");
    if (input.className !== "green") {
      input.value = "";
    }
  });
  addRowListeners();
  resetAISuggestion();
  save();
  if (getNumRows() > 1) {
    buttonMinus.classList.remove("disabled");
    buttonMinus.removeAttribute("aria-disabled");
    buttonMinus.classList.add("minus");
  }
  getLastRow().querySelector("input").focus();
}

function handleClickCopy() {
  const aiSuggestion = Array.from(
    document.querySelectorAll(".row.ai > .word > input")
  )
    .map((input) => input.value)
    .join("");
  if (aiSuggestion.length === 5) addGuess(aiSuggestion);
}

/** Put a word in as the next guess. The keyboard stays away: its colors come next. */
function addGuess(word) {
  showAll = false;
  const lastRowWord = Array.from(getLastRow().querySelectorAll("input"))
    .map((input) => input.value)
    .join("");
  if (lastRowWord.length) {
    handleClickPlus();
  } else {
    resetAISuggestion();
  }
  getLastRow()
    .querySelectorAll("input")
    .forEach((input, index) => {
      input.value = word[index];
    });
  document.activeElement.blur();
  checkBoard();
}

/** Empty the last guess to type it again. */
function handleClickRetype() {
  getLastRow().querySelectorAll("input").forEach((input) => {
    input.value = "";
    input.className = "";
  });
  checkBoard();
  getLastRow().querySelector("input").focus();
}

/* ---------- saving: the guesses and their colors ---------- */

/** The guesses as they stand: each row's five letters ("" for a blank) and colors ("green", "yellow" or "" for gray). */
function readRows() {
  return Array.from(document.querySelectorAll(".row:not(.ai)")).map((row) => {
    const inputs = Array.from(row.querySelectorAll(".word input"));
    return {
      letters: inputs.map((input) => input.value.toUpperCase()),
      colors: inputs.map((input) => (input.className === "green" || input.className === "yellow" ? input.className : "")),
    };
  });
}

function save() {
  Playset.store.write(STORAGE_KEY, { rows: readRows() }); // private mode: carry on
}

/** A save made safe: at least one row, each of five letters or blanks and five colors. */
function normalize(saved) {
  const rows = saved && typeof saved === "object" && Array.isArray(saved.rows) ? saved.rows.slice(0, MAX_ROWS) : [];
  const clean = rows.map((row) => {
    const r = row && typeof row === "object" ? row : {};
    const letters = Array.isArray(r.letters) ? r.letters : [];
    const colors = Array.isArray(r.colors) ? r.colors : [];
    return {
      letters: Array.from({ length: 5 }, (_, i) => (typeof letters[i] === "string" && /^[a-z]$/i.test(letters[i]) ? letters[i].toUpperCase() : "")),
      colors: Array.from({ length: 5 }, (_, i) => (colors[i] === "green" || colors[i] === "yellow" ? colors[i] : "")),
    };
  });
  return clean.length ? clean : [{ letters: ["", "", "", "", ""], colors: ["", "", "", "", ""] }];
}

/** Put the rows on the board, replacing what's there. */
function showRows(rows) {
  while (getNumRows() > 1) handleClickMinus();
  rows.forEach((row, r) => {
    if (r) handleClickPlus();
    getLastRow().querySelectorAll(".word input").forEach((input, i) => {
      input.value = row.letters[i];
      input.className = row.colors[i];
    });
  });
  checkBoard();
}

/** Clear: one empty row, nothing saved but that. */
function handleClickClear() {
  showRows(normalize(null));
  getLastRow().querySelector("input").focus();
}

buttonMinus.addEventListener("click", handleClickMinus);
buttonPlus.addEventListener("click", handleClickPlus);
buttonCopy.addEventListener("click", handleClickCopy);
buttonClear.addEventListener("click", handleClickClear);
buttonRetype.addEventListener("click", handleClickRetype);
document.getElementById("left-words").addEventListener("click", (event) => {
  const word = event.target.closest("button");
  if (word) addGuess(word.textContent);
});
document.getElementById("left-more").addEventListener("click", () => {
  showAll = !showAll;
  checkBoard();
});

addRowListeners();
showRows(normalize(Playset.store.read(STORAGE_KEY))); // a broken save starts fresh
getLastRow().querySelector("input").focus();
