# Wordle Helper

Suggests the best next guess in Wordle from the guesses you've made and the colors the game gave them.

1. Go here: https://bracketdash.github.io/wordle/
2. Type your first guess into the five boxes. Each letter moves you on to the next box.
3. Tap each letter until it matches the color the game gave it: gray, then yellow, then green. On a keyboard, press the space bar.
4. **Best next guess** shows the word to try next. **Add to guesses** puts it in a new row, ready for its colors. Under it is how many likely answers still fit, with the best ones to pick from instead.
5. **+** adds a row for another guess (keeping the green letters in place), and **−** removes the last one. **Retype** empties the last one to type it again. **Clear** starts a new puzzle.

Before any guess it suggests CRATE. If no word fits the colors, it says so: a color or letter above is probably off, or it's a rude word, which it won't suggest. The guesses and their colors are saved in your browser.

The keyboard moves around the guesses as you'd expect: the arrow keys and Tab move between letters and rows, Enter or → at the end of the last row starts a new one, Backspace and Delete clear letters, and Backspace on an empty last row removes it. Shift+Tab on the very first letter leaves the guesses.

## Words

Guesses come from the `wordle` list (`wordle.js`): every five-letter word Wordle accepts. Suggestions come from the `answers` list (`answers.js`): Wordle's own 2,309 answers (the original game's list, less the six the New York Times took out).

## How it works

The helper keeps every word that would have got exactly the colors you entered for each guess, worked out the way the game does it (greens first, then each other letter turns yellow only while the answer still has a copy of it left, so repeated letters come out right). From the words left, it looks at Wordle's own answers, each as likely as the next, and suggests the one whose letters, and letters in their places, are shared by the most of them: its colors then tell the most about the rest. Since late 2022 the Times has picked some answers by hand from outside that list, so once no answer fits, it falls back to the 10,000 most used words (from AnnaGram's `common` list of the most used words), counting a more common word as a likelier answer, and then to any word. Played from CRATE on a spread of Wordle's answers, it averages 3.6 guesses (ranked by common words, as it used to be, it averaged 4.0).

## Built with

[Playset](https://bracketdash.github.io/playset/) draws the page: its stylesheet, the help window and the light / dark / system switch. Its utils plugin saves the guesses and works out the colors a guess gets, and [AnnaGram](https://bracketdash.github.io/anna-gram/), a word library that plugs into Playset, reads the word lists and brings the `common` list of the most used words. All of it loads from jsDelivr, so the folder is just the page, `app.js` (the page's code), `navigation.js` (the keyboard), `solver.js` (the suggestions), `wordle.js` and `answers.js` (the two word lists, packed by AnnaGram) and `styles.css`. Open `index.html` straight from disk, or see it live.

Tests: `npm install`, then `npm test`. `tests/solver.test.js` checks the colors (repeated letters included), the word filter, solving sample answers, that suggestions are Wordle's answers, finding words from outside that list, and how many guesses it takes on 58 of Wordle's answers. `tests/page.test.js` checks that `index.html` asks for the newest copy of each file. Run `npm run stamp` after changing one, so nobody's browser mixes the new page with an old file it had saved.
