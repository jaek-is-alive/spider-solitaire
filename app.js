const STORAGE_KEYS = {
  settings: "spider.settings.v1",
  game: "spider.game.v1",
  stats: "spider.stats.v1"
};

const APP_VERSION = "2026-03-27-mobile-refresh-1";

const SUITS = {
  spades: { symbol: "♠", color: "black", label: "Spades" },
  hearts: { symbol: "♥", color: "red", label: "Hearts" },
  clubs: { symbol: "♣", color: "black", label: "Clubs" },
  diamonds: { symbol: "♦", color: "red", label: "Diamonds" }
};

const DIFFICULTY_META = {
  "1": "1 Suit",
  "2": "2 Suit",
  "4": "4 Suit"
};

const TABLE_THEMES = [
  { value: "emerald", label: "Emerald Felt" },
  { value: "oxblood", label: "Oxblood Table" },
  { value: "midnight", label: "Midnight Blue" },
  { value: "sand", label: "Sandstone" }
];

const CARD_BACKS = [
  { value: "peacock", label: "Peacock" },
  { value: "ruby", label: "Ruby" },
  { value: "ink", label: "Ink" },
  { value: "pine", label: "Pine" }
];

const DEFAULT_SETTINGS = {
  difficulty: "2",
  tapToMove: true,
  autoSelectSingleTarget: true,
  confirmDeal: false,
  confirmNewGame: true,
  relaxedDeal: false,
  autoComplete: true,
  showMoveGuides: true,
  highlightOrderedRuns: true,
  sound: false,
  haptics: false,
  leftHanded: false,
  compactMode: false,
  highContrastCards: false,
  reduceMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  keepAwake: false,
  tableTheme: "emerald",
  cardBack: "peacock",
  installTipDismissed: false
};

const DEFAULT_STATS = {
  gamesStarted: 0,
  gamesWon: 0,
  streak: 0,
  bestStreak: 0,
  winsByDifficulty: { "1": 0, "2": 0, "4": 0 },
  startsByDifficulty: { "1": 0, "2": 0, "4": 0 },
  bestTimeByDifficulty: { "1": null, "2": null, "4": null },
  totalWonMoves: 0,
  totalWonMillis: 0,
  lastFinishedAt: null
};

const SETTINGS_GROUPS = [
  {
    title: "Play Flow",
    description: "Control how fast and guided the game feels.",
    items: [
      {
        key: "difficulty",
        type: "select",
        label: "Default new game",
        help: "Pick the difficulty the New button should start with.",
        options: [
          { value: "1", label: "1 Suit" },
          { value: "2", label: "2 Suit" },
          { value: "4", label: "4 Suit" }
        ]
      },
      {
        key: "tapToMove",
        type: "toggle",
        label: "Tap to move",
        help: "Tap cards and destination columns instead of dragging every time."
      },
      {
        key: "autoSelectSingleTarget",
        type: "toggle",
        label: "Auto-play obvious taps",
        help: "If a tapped run only has one legal destination, move it immediately."
      },
      {
        key: "confirmDeal",
        type: "toggle",
        label: "Confirm every deal",
        help: "Ask before dealing a new stock row."
      },
      {
        key: "confirmNewGame",
        type: "toggle",
        label: "Confirm restarts",
        help: "Warn before replacing an unfinished game."
      },
      {
        key: "relaxedDeal",
        type: "toggle",
        label: "Allow dealing into empty columns",
        help: "Turns off the standard Spider restriction."
      },
      {
        key: "autoComplete",
        type: "toggle",
        label: "Auto-finish open games",
        help: "When every card is exposed, finish safe same-suit moves for you."
      }
    ]
  },
  {
    title: "Clarity",
    description: "Tune how much guidance and visual emphasis you want.",
    items: [
      {
        key: "showMoveGuides",
        type: "toggle",
        label: "Show destination guides",
        help: "Highlight legal targets when a run is selected or dragged."
      },
      {
        key: "highlightOrderedRuns",
        type: "toggle",
        label: "Highlight same-suit runs",
        help: "Add a warm edge to natural sequences that are ready to build."
      },
      {
        key: "compactMode",
        type: "toggle",
        label: "Compact spacing",
        help: "Fits more vertical cards on smaller screens."
      },
      {
        key: "highContrastCards",
        type: "toggle",
        label: "Higher contrast cards",
        help: "Makes face-up cards flatter and more readable."
      },
      {
        key: "leftHanded",
        type: "toggle",
        label: "Left-handed dock",
        help: "Reverses the bottom action bar."
      },
      {
        key: "reduceMotion",
        type: "toggle",
        label: "Reduce motion",
        help: "Disables lift and toast animations."
      }
    ]
  },
  {
    title: "Atmosphere",
    description: "Adjust the presentation for home-screen play.",
    items: [
      {
        key: "tableTheme",
        type: "select",
        label: "Table theme",
        help: "Choose the felt and accent palette.",
        options: TABLE_THEMES
      },
      {
        key: "cardBack",
        type: "select",
        label: "Card back",
        help: "Choose the stock and face-down card style.",
        options: CARD_BACKS
      },
      {
        key: "sound",
        type: "toggle",
        label: "Sound feedback",
        help: "Adds subtle deal and move tones."
      },
      {
        key: "haptics",
        type: "toggle",
        label: "Haptic feedback",
        help: "Uses device vibration when supported."
      },
      {
        key: "keepAwake",
        type: "toggle",
        label: "Keep screen awake",
        help: "Requests a wake lock during play when supported."
      }
    ]
  }
];

const refs = {};

const state = {
  settings: loadStored(STORAGE_KEYS.settings, DEFAULT_SETTINGS),
  stats: loadStored(STORAGE_KEYS.stats, DEFAULT_STATS),
  game: null,
  history: [],
  future: [],
  ui: {
    activeTab: "game",
    selectedMove: null,
    hintMove: null,
    moveMap: new Map(),
    naturalMap: new Map(),
    pointer: null,
    drag: null,
    suppressClickUntil: 0,
    manualMessage: null
  },
  audioContext: null,
  wakeLock: null,
  timerId: null
};

init();

function init() {
  cacheRefs();
  bindEvents();
  normalizeState();
  applySettingsToDocument();

  const restoredGame = normalizeLoadedGame(loadStored(STORAGE_KEYS.game, null));
  if (restoredGame) {
    state.game = restoredGame;
  } else {
    startNewGame(state.settings.difficulty, { skipConfirm: true, recordStart: true });
  }

  renderAll();
  startTimer();
  registerServiceWorker();
  maybeUpdateWakeLock();
}

function cacheRefs() {
  refs.menuButton = document.getElementById("menuButton");
  refs.quickNewButton = document.getElementById("quickNewButton");
  refs.hudGrid = document.getElementById("hudGrid");
  refs.installBanner = document.getElementById("installBanner");
  refs.installBannerText = document.getElementById("installBannerText");
  refs.dismissInstallBanner = document.getElementById("dismissInstallBanner");
  refs.messageBar = document.getElementById("messageBar");
  refs.stockArea = document.getElementById("stockArea");
  refs.foundationArea = document.getElementById("foundationArea");
  refs.tableau = document.getElementById("tableau");
  refs.actionDock = document.getElementById("actionDock");
  refs.sheetBackdrop = document.getElementById("sheetBackdrop");
  refs.closeSheetButton = document.getElementById("closeSheetButton");
  refs.sheetTabs = document.getElementById("sheetTabs");
  refs.gamePanel = document.getElementById("gamePanel");
  refs.settingsPanel = document.getElementById("settingsPanel");
  refs.statsPanel = document.getElementById("statsPanel");
  refs.helpPanel = document.getElementById("helpPanel");
  refs.toastContainer = document.getElementById("toastContainer");
  refs.dragLayer = document.getElementById("dragLayer");
}

function bindEvents() {
  refs.menuButton.addEventListener("click", openSheet);
  refs.closeSheetButton.addEventListener("click", closeSheet);
  refs.quickNewButton.addEventListener("click", () =>
    startNewGame(state.settings.difficulty, { recordStart: true })
  );
  refs.dismissInstallBanner.addEventListener("click", dismissInstallBanner);

  refs.sheetBackdrop.addEventListener("click", (event) => {
    if (event.target === refs.sheetBackdrop) {
      closeSheet();
    }
  });

  refs.sheetTabs.addEventListener("click", (event) => {
    const button = event.target.closest("[data-tab]");
    if (!button) {
      return;
    }

    state.ui.activeTab = button.dataset.tab;
    renderSheetTabs();
    renderPanels();
  });

  refs.actionDock.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) {
      return;
    }

    const { action } = button.dataset;
    if (action === "undo") {
      undo();
    } else if (action === "redo") {
      redo();
    } else if (action === "hint") {
      showHint();
    } else if (action === "deal") {
      dealFromStock();
    } else if (action === "autoFinish") {
      attemptAutoFinish(true);
    }
  });

  refs.stockArea.addEventListener("click", (event) => {
    const pile = event.target.closest("[data-stock-action='deal']");
    if (pile) {
      dealFromStock();
    }
  });

  refs.tableau.addEventListener("pointerdown", onTableauPointerDown);
  refs.tableau.addEventListener("click", onTableauClick);

  document.addEventListener("keydown", onKeyDown);
  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("beforeunload", persistGame);

  refs.gamePanel.addEventListener("click", onGamePanelClick);
  refs.settingsPanel.addEventListener("change", onSettingsChange);
  refs.statsPanel.addEventListener("click", onStatsPanelClick);
}

function normalizeState() {
  state.settings = { ...DEFAULT_SETTINGS, ...state.settings };
  state.stats = {
    ...DEFAULT_STATS,
    ...state.stats,
    winsByDifficulty: {
      ...DEFAULT_STATS.winsByDifficulty,
      ...(state.stats.winsByDifficulty || {})
    },
    startsByDifficulty: {
      ...DEFAULT_STATS.startsByDifficulty,
      ...(state.stats.startsByDifficulty || {})
    },
    bestTimeByDifficulty: {
      ...DEFAULT_STATS.bestTimeByDifficulty,
      ...(state.stats.bestTimeByDifficulty || {})
    }
  };
}

function startNewGame(difficulty, options = {}) {
  const nextDifficulty = String(difficulty);
  if (!options.skipConfirm && state.game && !state.game.finishedAt && state.settings.confirmNewGame) {
    const confirmed = window.confirm(
      "Start a new game and replace the current one? Your current board will be lost."
    );
    if (!confirmed) {
      return;
    }
  }

  if (!options.skipAbandon && state.game && !state.game.finishedAt) {
    state.stats.streak = 0;
    persistStats();
  }

  state.game = createGame(nextDifficulty);
  state.history = [];
  state.future = [];
  clearInteractionState();

  if (options.recordStart !== false) {
    state.stats.gamesStarted += 1;
    state.stats.startsByDifficulty[nextDifficulty] += 1;
    persistStats();
  }

  persistGame();
  renderAll();
  feedback("deal");
  flashMessage(`${DIFFICULTY_META[nextDifficulty]} game ready. Build down and clear same-suit runs.`);
}

function createGame(difficulty) {
  const deck = buildDeck(difficulty);
  shuffle(deck);

  const columns = Array.from({ length: 10 }, () => []);
  for (let columnIndex = 0; columnIndex < 10; columnIndex += 1) {
    const cardsToDeal = columnIndex < 4 ? 6 : 5;
    for (let cardIndex = 0; cardIndex < cardsToDeal; cardIndex += 1) {
      const card = deck.pop();
      card.faceUp = cardIndex === cardsToDeal - 1;
      columns[columnIndex].push(card);
    }
  }

  const stock = [];
  while (deck.length) {
    const pile = [];
    for (let i = 0; i < 10; i += 1) {
      const card = deck.pop();
      card.faceUp = true;
      pile.push(card);
    }
    stock.push(pile);
  }

  return {
    id: makeId(),
    difficulty: String(difficulty),
    columns,
    stock,
    completedPiles: [],
    completedCount: 0,
    score: 500,
    moves: 0,
    startedAt: Date.now(),
    finishedAt: null,
    hintsUsed: 0,
    dealCount: 0
  };
}

function buildDeck(difficulty) {
  const suitDistribution = [];
  if (String(difficulty) === "1") {
    for (let i = 0; i < 8; i += 1) {
      suitDistribution.push("spades");
    }
  } else if (String(difficulty) === "2") {
    for (let i = 0; i < 4; i += 1) {
      suitDistribution.push("spades", "hearts");
    }
  } else {
    for (let i = 0; i < 2; i += 1) {
      suitDistribution.push("spades", "hearts", "clubs", "diamonds");
    }
  }

  const deck = [];
  let idCounter = 1;
  suitDistribution.forEach((suit) => {
    for (let rank = 1; rank <= 13; rank += 1) {
      deck.push({
        id: `${suit}-${rank}-${idCounter}`,
        rank,
        suit,
        faceUp: false
      });
      idCounter += 1;
    }
  });

  return deck;
}

function shuffle(deck) {
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [deck[index], deck[swapIndex]] = [deck[swapIndex], deck[index]];
  }
}

function onTableauPointerDown(event) {
  const card = event.target.closest(".card.face-up");
  if (!card) {
    return;
  }

  const srcCol = Number(card.dataset.col);
  const startIndex = Number(card.dataset.index);
  const move = getMoveDescriptor(srcCol, startIndex);
  if (!move || !move.validTargets.length) {
    return;
  }

  state.ui.pointer = {
    id: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    originalTarget: card,
    move,
    dragStarted: false
  };

  document.addEventListener("pointermove", onPointerMove);
  document.addEventListener("pointerup", onPointerUp);
  document.addEventListener("pointercancel", onPointerUp);
}

function onPointerMove(event) {
  const pointer = state.ui.pointer;
  if (!pointer || pointer.id !== event.pointerId) {
    return;
  }

  const moved = Math.hypot(event.clientX - pointer.startX, event.clientY - pointer.startY);
  if (!pointer.dragStarted && moved < 8) {
    return;
  }

  if (!pointer.dragStarted) {
    pointer.dragStarted = true;
    startDrag(pointer.move, event, pointer.originalTarget);
  }

  updateDrag(event);
}

function onPointerUp(event) {
  const pointer = state.ui.pointer;
  if (!pointer || pointer.id !== event.pointerId) {
    return;
  }

  if (pointer.dragStarted) {
    finishDrag();
    state.ui.suppressClickUntil = Date.now() + 240;
  }

  state.ui.pointer = null;
  document.removeEventListener("pointermove", onPointerMove);
  document.removeEventListener("pointerup", onPointerUp);
  document.removeEventListener("pointercancel", onPointerUp);
}

function onTableauClick(event) {
  if (Date.now() < state.ui.suppressClickUntil) {
    return;
  }

  const card = event.target.closest(".card");
  const column = event.target.closest(".tableau-column");
  if (!column) {
    return;
  }

  const columnIndex = Number(column.dataset.col);
  if (card && card.classList.contains("face-up")) {
    handleCardTap(columnIndex, Number(card.dataset.index));
  } else {
    handleColumnTap(columnIndex);
  }
}

function handleCardTap(columnIndex, cardIndex) {
  const selected = state.ui.selectedMove;
  if (selected && selected.srcCol !== columnIndex && selected.validTargets.includes(columnIndex)) {
    performMove(selected.srcCol, selected.startIndex, columnIndex);
    return;
  }

  const move = getMoveDescriptor(columnIndex, cardIndex);
  if (!move) {
    if (selected) {
      handleColumnTap(columnIndex);
    }
    return;
  }

  if (!move.validTargets.length) {
    flashMessage("That run has nowhere legal to go right now.", "warn");
    return;
  }

  const isSameSelection =
    selected &&
    selected.srcCol === move.srcCol &&
    selected.startIndex === move.startIndex;

  if (isSameSelection) {
    clearInteractionState();
    renderMessage();
    renderTableau();
    return;
  }

  if (state.settings.tapToMove && state.settings.autoSelectSingleTarget && move.validTargets.length === 1) {
    performMove(move.srcCol, move.startIndex, move.validTargets[0]);
    return;
  }

  state.ui.selectedMove = move;
  state.ui.hintMove = null;
  renderMessage();
  renderTableau();
}

function handleColumnTap(columnIndex) {
  const selected = state.ui.selectedMove;
  if (!selected) {
    return;
  }

  if (selected.validTargets.includes(columnIndex)) {
    performMove(selected.srcCol, selected.startIndex, columnIndex);
    return;
  }

  flashMessage("Move onto a card one rank higher, or into an empty column.", "warn");
}

function startDrag(move, event, sourceCard) {
  clearInteractionState({ keepSelection: false, keepMessage: true });

  const rect = sourceCard.getBoundingClientRect();
  const cards = state.game.columns[move.srcCol].slice(move.startIndex);
  const stack = document.createElement("div");
  stack.className = "drag-stack";
  stack.dataset.srcCol = String(move.srcCol);
  stack.dataset.startIndex = String(move.startIndex);

  let offset = 0;
  cards.forEach((card, index) => {
    const cardNode = createCardElement(card, move.srcCol, move.startIndex + index, {
      moveMap: state.ui.moveMap,
      naturalMap: state.ui.naturalMap,
      dragSource: false,
      offset
    });
    stack.append(cardNode);
    offset += card.faceUp ? getVisibleStep() : getHiddenStep();
  });

  stack.style.left = `${rect.left}px`;
  stack.style.top = `${rect.top}px`;
  stack.style.height = `${offset + getCardMetrics().height}px`;
  refs.dragLayer.replaceChildren(stack);

  state.ui.drag = {
    move,
    stack,
    offsetX: event.clientX - rect.left,
    offsetY: event.clientY - rect.top,
    hoveredCol: null
  };

  renderTableau();
}

function updateDrag(event) {
  if (!state.ui.drag) {
    return;
  }

  const { stack, offsetX, offsetY, move } = state.ui.drag;
  stack.style.left = `${event.clientX - offsetX}px`;
  stack.style.top = `${event.clientY - offsetY}px`;

  let hoveredCol = null;
  const columns = refs.tableau.querySelectorAll(".tableau-column");
  columns.forEach((column) => {
    const rect = column.getBoundingClientRect();
    const inside =
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom;

    if (inside) {
      hoveredCol = Number(column.dataset.col);
    }
  });

  if (!move.validTargets.includes(hoveredCol)) {
    hoveredCol = null;
  }

  if (hoveredCol !== state.ui.drag.hoveredCol) {
    state.ui.drag.hoveredCol = hoveredCol;
    renderTableau();
  }
}

function finishDrag() {
  const drag = state.ui.drag;
  if (!drag) {
    return;
  }

  const destination = drag.hoveredCol;
  refs.dragLayer.replaceChildren();
  state.ui.drag = null;

  if (typeof destination === "number") {
    performMove(drag.move.srcCol, drag.move.startIndex, destination);
  } else {
    renderTableau();
  }
}

function performMove(srcCol, startIndex, destCol, options = {}) {
  const move = getMoveDescriptor(srcCol, startIndex);
  if (!move || !move.validTargets.includes(destCol)) {
    flashMessage("That move is not legal.", "danger");
    return false;
  }

  pushHistory();
  clearInteractionState();

  const source = state.game.columns[srcCol];
  const destination = state.game.columns[destCol];
  const movedCards = source.splice(startIndex);
  destination.push(...movedCards);

  revealTopCard(srcCol);
  state.game.moves += 1;
  state.game.score = Math.max(0, state.game.score - 1);

  completeRunsOnColumn(destCol);
  checkWin();

  persistGame();
  renderAll();
  feedback("move");

  if (!options.silentMessage) {
    flashMessage(`Moved ${describeRun(movedCards)} to column ${destCol + 1}.`);
  }

  maybeTriggerAutoFinish();
  return true;
}

function dealFromStock() {
  if (!state.game.stock.length) {
    flashMessage("The stock is empty.", "warn");
    return;
  }

  if (!state.settings.relaxedDeal && state.game.columns.some((column) => column.length === 0)) {
    flashMessage("Standard Spider only deals when every column is filled.", "warn");
    return;
  }

  if (state.settings.confirmDeal) {
    const confirmed = window.confirm("Deal a new row from the stock?");
    if (!confirmed) {
      return;
    }
  }

  pushHistory();
  clearInteractionState();

  const pile = state.game.stock.shift();
  pile.forEach((card, index) => {
    card.faceUp = true;
    state.game.columns[index].push(card);
  });

  state.game.moves += 1;
  state.game.dealCount += 1;
  state.game.score = Math.max(0, state.game.score - 1);

  for (let columnIndex = 0; columnIndex < 10; columnIndex += 1) {
    completeRunsOnColumn(columnIndex);
  }

  persistGame();
  renderAll();
  feedback("deal");
  flashMessage(`Dealt a new row. ${state.game.stock.length} stock ${state.game.stock.length === 1 ? "pile" : "piles"} left.`);
  maybeTriggerAutoFinish();
}

function completeRunsOnColumn(columnIndex) {
  const column = state.game.columns[columnIndex];
  while (column.length >= 13 && endsWithCompleteRun(column)) {
    const run = column.splice(column.length - 13, 13);
    state.game.completedPiles.push({ suit: run[0].suit, capturedAt: Date.now() });
    state.game.completedCount += 1;
    state.game.score += 100;
    revealTopCard(columnIndex);
    feedback("complete");
    flashMessage(`${SUITS[run[0].suit].label} run cleared. ${state.game.completedCount} of 8 complete.`, "info", 2800);
  }
}

function endsWithCompleteRun(column) {
  if (column.length < 13) {
    return false;
  }

  const slice = column.slice(-13);
  if (!slice.every((card) => card.faceUp)) {
    return false;
  }

  if (slice[0].rank !== 13 || slice[12].rank !== 1) {
    return false;
  }

  const suit = slice[0].suit;
  for (let i = 0; i < slice.length - 1; i += 1) {
    if (slice[i].suit !== suit || slice[i + 1].suit !== suit) {
      return false;
    }
    if (slice[i].rank !== slice[i + 1].rank + 1) {
      return false;
    }
  }

  return true;
}

function revealTopCard(columnIndex) {
  const column = state.game.columns[columnIndex];
  const topCard = column[column.length - 1];
  if (topCard && !topCard.faceUp) {
    topCard.faceUp = true;
  }
}

function checkWin() {
  if (state.game.completedCount !== 8 || state.game.finishedAt) {
    return;
  }

  state.game.finishedAt = Date.now();
  state.stats.gamesWon += 1;
  state.stats.streak += 1;
  state.stats.bestStreak = Math.max(state.stats.bestStreak, state.stats.streak);
  state.stats.winsByDifficulty[state.game.difficulty] += 1;
  state.stats.totalWonMoves += state.game.moves;
  state.stats.totalWonMillis += getElapsedTime();
  state.stats.lastFinishedAt = Date.now();

  const currentBest = state.stats.bestTimeByDifficulty[state.game.difficulty];
  const elapsed = getElapsedTime();
  if (!currentBest || elapsed < currentBest) {
    state.stats.bestTimeByDifficulty[state.game.difficulty] = elapsed;
  }

  persistStats();
  persistGame();
  renderAll();
  feedback("win");
  flashMessage(`You won in ${formatElapsed(elapsed)}. Start another game whenever you're ready.`, "info", 5200);
  openSheet("stats");
}

function undo() {
  if (!state.history.length) {
    flashMessage("Nothing to undo yet.", "warn");
    return;
  }

  state.future.push(clone(state.game));
  state.game = state.history.pop();
  clearInteractionState();
  persistGame();
  renderAll();
  flashMessage("Undid the last move.");
}

function redo() {
  if (!state.future.length) {
    flashMessage("Nothing to redo.", "warn");
    return;
  }

  state.history.push(clone(state.game));
  state.game = state.future.pop();
  clearInteractionState();
  persistGame();
  renderAll();
  flashMessage("Redid the move.");
}

function showHint() {
  const moves = generateMoves();
  if (!moves.length) {
    if (state.game.stock.length && canDealStock()) {
      flashMessage("No useful tableau move found. A deal from stock may help.", "warn");
    } else {
      flashMessage("No legal move is available. Undo or start a new game.", "danger");
    }
    return;
  }

  const bestMove = moves.sort((left, right) => right.score - left.score)[0];
  state.ui.selectedMove = bestMove;
  state.ui.hintMove = bestMove;
  state.game.hintsUsed += 1;
  persistGame();
  renderMessage();
  renderTableau();
  flashMessage(bestMove.hintText);
}

function generateMoves() {
  const moves = [];
  for (let srcCol = 0; srcCol < state.game.columns.length; srcCol += 1) {
    const column = state.game.columns[srcCol];
    for (let startIndex = 0; startIndex < column.length; startIndex += 1) {
      if (!isMovableRun(column, startIndex)) {
        continue;
      }
      const validTargets = getValidTargetsForRun(srcCol, startIndex);
      if (!validTargets.length) {
        continue;
      }

      validTargets.forEach((destCol) => {
        const movedCards = column.slice(startIndex);
        const score = scoreMove(srcCol, startIndex, destCol, movedCards);
        moves.push({
          srcCol,
          startIndex,
          validTargets,
          destCol,
          score,
          hintText: buildHintText(srcCol, startIndex, destCol, movedCards)
        });
      });
    }
  }

  return moves;
}

function buildHintText(srcCol, startIndex, destCol, movedCards) {
  const firstCard = movedCards[0];
  const destinationTop = getColumnTop(destCol);
  if (!destinationTop) {
    return `Hint: move ${cardLabel(firstCard)} to the empty column ${destCol + 1}.`;
  }
  return `Hint: move ${cardLabel(firstCard)} onto ${cardLabel(destinationTop)} in column ${destCol + 1}.`;
}

function scoreMove(srcCol, startIndex, destCol, movedCards) {
  const source = state.game.columns[srcCol];
  const destination = state.game.columns[destCol];
  const head = movedCards[0];
  const destinationTop = destination[destination.length - 1];
  let score = movedCards.length * 3;

  if (wouldRevealHiddenCard(source, startIndex)) {
    score += 330;
  }

  if (destinationTop && destinationTop.suit === head.suit && destinationTop.rank === head.rank + 1) {
    score += 220;
  }

  if (destination.length === 0) {
    score -= 35;
  }

  if (isNaturalRun(source, startIndex)) {
    score += 90;
  }

  if (wouldCompleteAfterMove(srcCol, startIndex, destCol)) {
    score += 1200;
  }

  return score;
}

function wouldRevealHiddenCard(column, startIndex) {
  return startIndex > 0 && !column[startIndex - 1].faceUp;
}

function wouldCompleteAfterMove(srcCol, startIndex, destCol) {
  const source = state.game.columns[srcCol];
  const destination = state.game.columns[destCol];
  const combined = destination.concat(source.slice(startIndex));
  return endsWithCompleteRun(combined);
}

function attemptAutoFinish(manual) {
  if (!isAutoFinishAvailable()) {
    if (manual) {
      flashMessage("Auto-finish opens after the stock is empty and every tableau card is exposed.", "warn");
    }
    return false;
  }

  let movesMade = 0;
  let guard = 0;

  while (!state.game.finishedAt && guard < 400) {
    guard += 1;
    const candidate = findBestAutoFinishMove();
    if (!candidate) {
      break;
    }
    performMove(candidate.srcCol, candidate.startIndex, candidate.destCol, {
      silentMessage: true
    });
    movesMade += 1;
  }

  if (manual) {
    if (movesMade) {
      flashMessage(`Auto-finish made ${movesMade} ${movesMade === 1 ? "move" : "moves"}.`);
    } else {
      flashMessage("No safe auto-finish move is available right now.", "warn");
    }
  }

  return movesMade > 0;
}

function findBestAutoFinishMove() {
  let best = null;

  for (let srcCol = 0; srcCol < state.game.columns.length; srcCol += 1) {
    const column = state.game.columns[srcCol];
    for (let startIndex = 0; startIndex < column.length; startIndex += 1) {
      if (!isNaturalRun(column, startIndex)) {
        continue;
      }

      const validTargets = getValidTargetsForRun(srcCol, startIndex);
      validTargets.forEach((destCol) => {
        const destinationTop = getColumnTop(destCol);
        const head = column[startIndex];
        let score = 0;
        if (destinationTop && destinationTop.suit === head.suit && destinationTop.rank === head.rank + 1) {
          score += 600;
        }
        if (!destinationTop) {
          score += 120;
        }
        if (wouldCompleteAfterMove(srcCol, startIndex, destCol)) {
          score += 1200;
        }
        score += column.length - startIndex;

        if (!best || score > best.score) {
          best = { srcCol, startIndex, destCol, score };
        }
      });
    }
  }

  return best;
}

function maybeTriggerAutoFinish() {
  if (!state.settings.autoComplete || state.game.finishedAt) {
    return;
  }

  if (isAutoFinishAvailable()) {
    window.clearTimeout(state.ui.autoFinishTimer);
    state.ui.autoFinishTimer = window.setTimeout(() => {
      attemptAutoFinish(false);
    }, 220);
  }
}

function allCardsFaceUp() {
  return state.game.columns.every((column) => column.every((card) => card.faceUp));
}

function isAutoFinishAvailable() {
  return state.game.stock.length === 0 && allCardsFaceUp();
}

function canDealStock() {
  return state.settings.relaxedDeal || state.game.columns.every((column) => column.length > 0);
}

function pushHistory() {
  state.history.push(clone(state.game));
  if (state.history.length > 250) {
    state.history.shift();
  }
  state.future = [];
}

function getMoveDescriptor(srcCol, startIndex) {
  const key = `${srcCol}:${startIndex}`;
  const validTargets = state.ui.moveMap.get(key) || getValidTargetsForRun(srcCol, startIndex);
  if (!validTargets.length) {
    return null;
  }
  return {
    srcCol,
    startIndex,
    validTargets
  };
}

function getValidTargetsForRun(srcCol, startIndex) {
  const sourceColumn = state.game.columns[srcCol];
  if (!isMovableRun(sourceColumn, startIndex)) {
    return [];
  }

  const movingCard = sourceColumn[startIndex];
  const validTargets = [];
  for (let destCol = 0; destCol < state.game.columns.length; destCol += 1) {
    if (destCol === srcCol) {
      continue;
    }

    const destination = state.game.columns[destCol];
    const top = destination[destination.length - 1];
    if (!top || top.rank === movingCard.rank + 1) {
      validTargets.push(destCol);
    }
  }

  return validTargets;
}

function isMovableRun(column, startIndex) {
  if (!column[startIndex] || !column[startIndex].faceUp) {
    return false;
  }

  for (let index = startIndex; index < column.length - 1; index += 1) {
    const current = column[index];
    const next = column[index + 1];
    if (!current.faceUp || !next.faceUp || current.rank !== next.rank + 1) {
      return false;
    }
  }

  return true;
}

function isNaturalRun(column, startIndex) {
  if (!column[startIndex] || !column[startIndex].faceUp) {
    return false;
  }

  for (let index = startIndex; index < column.length - 1; index += 1) {
    const current = column[index];
    const next = column[index + 1];
    if (
      !current.faceUp ||
      !next.faceUp ||
      current.rank !== next.rank + 1 ||
      current.suit !== next.suit
    ) {
      return false;
    }
  }

  return true;
}

function collectMoveMap() {
  const moveMap = new Map();
  for (let srcCol = 0; srcCol < state.game.columns.length; srcCol += 1) {
    const column = state.game.columns[srcCol];
    for (let startIndex = 0; startIndex < column.length; startIndex += 1) {
      if (!isMovableRun(column, startIndex)) {
        continue;
      }
      moveMap.set(`${srcCol}:${startIndex}`, getValidTargetsForRun(srcCol, startIndex));
    }
  }
  return moveMap;
}

function collectNaturalMap() {
  const naturalMap = new Map();
  if (!state.settings.highlightOrderedRuns) {
    return naturalMap;
  }

  state.game.columns.forEach((column, columnIndex) => {
    const cardIndexes = new Set();
    for (let index = 0; index < column.length - 1; index += 1) {
      const current = column[index];
      const next = column[index + 1];
      if (
        current.faceUp &&
        next.faceUp &&
        current.rank === next.rank + 1 &&
        current.suit === next.suit
      ) {
        cardIndexes.add(index);
        cardIndexes.add(index + 1);
      }
    }
    naturalMap.set(columnIndex, cardIndexes);
  });

  return naturalMap;
}

function renderAll() {
  state.ui.moveMap = collectMoveMap();
  state.ui.naturalMap = collectNaturalMap();
  renderHud();
  renderInstallBanner();
  renderMessage();
  renderStock();
  renderFoundations();
  renderTableau();
  renderDock();
  renderSheetTabs();
  renderPanels();
}

function renderHud() {
  const elapsed = getElapsedTime();
  const items = [
    ["Score", state.game.score],
    ["Moves", state.game.moves],
    ["Time", formatElapsed(elapsed)],
    ["Runs", `${state.game.completedCount}/8`],
    ["Mode", DIFFICULTY_META[state.game.difficulty]]
  ];

  refs.hudGrid.innerHTML = items
    .map(
      ([label, value]) => `
        <article class="hud-card">
          <span class="label">${label}</span>
          <span class="value">${value}</span>
        </article>
      `
    )
    .join("");
}

function renderInstallBanner() {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;
  const isIOS = /iPhone|iPad|iPod/i.test(window.navigator.userAgent);
  const shouldShow = !standalone && !state.settings.installTipDismissed && isIOS;

  refs.installBanner.classList.toggle("hidden", !shouldShow);
  if (!shouldShow) {
    return;
  }

  refs.installBannerText.textContent =
    "In Safari, tap Share, then Add to Home Screen for full-screen play and offline access.";
}

function renderMessage() {
  const manual = state.ui.manualMessage;
  const expired = manual && manual.expiresAt < Date.now();
  if (expired) {
    state.ui.manualMessage = null;
  }

  let message = "";
  let tone = "info";

  if (state.ui.manualMessage) {
    message = state.ui.manualMessage.text;
    tone = state.ui.manualMessage.tone || "info";
  } else if (state.game.finishedAt) {
    message = `Every run is cleared. This board is solved in ${formatElapsed(getElapsedTime())}.`;
  } else if (state.ui.selectedMove) {
    const move = state.ui.selectedMove;
    message = `${describeRun(state.game.columns[move.srcCol].slice(move.startIndex))} selected. Tap a highlighted column or drag to move it.`;
  } else if (!generateMoves().length && state.game.stock.length && canDealStock()) {
    message = "No useful tableau move stands out. Dealing a new row is available.";
    tone = "warn";
  } else if (!canDealStock() && state.game.stock.length) {
    message = "Empty columns must be filled before dealing a new row in standard Spider.";
    tone = "warn";
  } else {
    message =
      "Tap or drag face-up cards. Build downward by rank, and only same-suit King-to-Ace runs clear.";
  }

  refs.messageBar.textContent = message;
  refs.messageBar.dataset.tone = tone;
}

function renderStock() {
  const remaining = state.game.stock.length;
  const fragment = document.createDocumentFragment();
  for (let slot = 0; slot < 5; slot += 1) {
    if (slot < remaining) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `stock-pile ${slot === 0 ? "" : "inactive"}`.trim();
      button.dataset.stockAction = slot === 0 ? "deal" : "inactive";
      button.disabled = slot !== 0 || state.game.finishedAt;
      button.setAttribute("aria-label", slot === 0 ? "Deal next stock pile" : "Later stock pile");
      const count = document.createElement("span");
      count.className = "pile-count";
      count.textContent = "10";
      button.append(count);
      fragment.append(button);
    } else {
      const slotEl = document.createElement("div");
      slotEl.className = "stock-pile inactive stock-empty";
      slotEl.textContent = "Used";
      fragment.append(slotEl);
    }
  }
  refs.stockArea.replaceChildren(fragment);
}

function renderFoundations() {
  const fragment = document.createDocumentFragment();
  for (let index = 0; index < 8; index += 1) {
    const slot = document.createElement("div");
    const complete = index < state.game.completedPiles.length;
    slot.className = `foundation-slot ${complete ? "complete" : ""}`.trim();

    if (complete) {
      const pile = state.game.completedPiles[index];
      slot.innerHTML = `<span class="run-badge">${SUITS[pile.suit].symbol}</span>`;
      slot.setAttribute("aria-label", `${SUITS[pile.suit].label} run cleared`);
    } else {
      slot.setAttribute("aria-label", "Empty completed run slot");
    }

    fragment.append(slot);
  }
  refs.foundationArea.replaceChildren(fragment);
}

function renderTableau() {
  const fragment = document.createDocumentFragment();
  const metrics = getCardMetrics();

  state.game.columns.forEach((column, columnIndex) => {
    const columnEl = document.createElement("div");
    columnEl.className = "tableau-column";
    columnEl.dataset.col = String(columnIndex);

    const isDragTarget =
      state.settings.showMoveGuides &&
      ((state.ui.drag && state.ui.drag.hoveredCol === columnIndex) ||
        (state.ui.selectedMove &&
          state.ui.selectedMove.validTargets.includes(columnIndex) &&
          !state.ui.drag));

    if (isDragTarget) {
      columnEl.classList.add("drop-target");
    }

    if (!column.length) {
      const empty = document.createElement("div");
      empty.className = "empty-column";
      empty.textContent = "Empty";
      columnEl.append(empty);
      columnEl.style.height = `${metrics.height + 12}px`;
      fragment.append(columnEl);
      return;
    }

    let topOffset = 0;
    column.forEach((card, cardIndex) => {
      const cardNode = createCardElement(card, columnIndex, cardIndex, {
        moveMap: state.ui.moveMap,
        naturalMap: state.ui.naturalMap,
        dragSource:
          state.ui.drag &&
          state.ui.drag.move.srcCol === columnIndex &&
          cardIndex >= state.ui.drag.move.startIndex,
        offset: topOffset
      });
      columnEl.append(cardNode);
      topOffset += card.faceUp ? getVisibleStep() : getHiddenStep();
    });

    columnEl.style.height = `${topOffset + metrics.height + 12}px`;
    fragment.append(columnEl);
  });

  refs.tableau.replaceChildren(fragment);
}

function createCardElement(card, columnIndex, cardIndex, options) {
  const cardEl = document.createElement("div");
  const key = `${columnIndex}:${cardIndex}`;
  const isMovable = (options.moveMap.get(key) || []).length > 0;
  const naturalSet = options.naturalMap.get(columnIndex) || new Set();
  const isSelected =
    state.ui.selectedMove &&
    state.ui.selectedMove.srcCol === columnIndex &&
    cardIndex >= state.ui.selectedMove.startIndex;
  const isHinted =
    state.ui.hintMove &&
    state.ui.hintMove.srcCol === columnIndex &&
    cardIndex >= state.ui.hintMove.startIndex;

  cardEl.className = [
    "card",
    card.faceUp ? "face-up" : "face-down",
    card.faceUp ? SUITS[card.suit].color : "",
    card.rank % 2 === 0 ? "even" : "",
    isMovable && card.faceUp ? "movable" : "",
    isSelected ? "is-selected" : "",
    isHinted ? "is-hinted" : "",
    naturalSet.has(cardIndex) ? "is-natural" : "",
    options.dragSource ? "drag-source-hidden" : ""
  ]
    .filter(Boolean)
    .join(" ");

  cardEl.dataset.col = String(columnIndex);
  cardEl.dataset.index = String(cardIndex);
  cardEl.style.top = `${options.offset}px`;

  const inner = document.createElement("div");
  inner.className = "card-inner";

  if (card.faceUp) {
    const cornerTop = document.createElement("div");
    cornerTop.className = "card-corner";
    cornerTop.innerHTML = `<span class="card-rank">${rankLabel(card.rank)}</span><span class="card-suit">${SUITS[card.suit].symbol}</span>`;

    const center = document.createElement("div");
    center.className = "card-center";
    center.textContent = SUITS[card.suit].symbol;

    const cornerBottom = document.createElement("div");
    cornerBottom.className = "card-corner bottom";
    cornerBottom.innerHTML = `<span class="card-rank">${rankLabel(card.rank)}</span><span class="card-suit">${SUITS[card.suit].symbol}</span>`;

    inner.append(cornerTop, center, cornerBottom);
  }

  cardEl.append(inner);
  return cardEl;
}

function renderDock() {
  const buttons = refs.actionDock.querySelectorAll("[data-action]");
  buttons.forEach((button) => {
    const { action } = button.dataset;
    if (action === "undo") {
      button.disabled = !state.history.length || !!state.game.finishedAt;
    } else if (action === "redo") {
      button.disabled = !state.future.length || !!state.game.finishedAt;
    } else if (action === "hint") {
      button.disabled = !!state.game.finishedAt;
    } else if (action === "deal") {
      button.disabled = !state.game.stock.length || !!state.game.finishedAt;
    } else if (action === "autoFinish") {
      button.disabled = !!state.game.finishedAt || !isAutoFinishAvailable();
    }
  });
}

function renderSheetTabs() {
  refs.sheetTabs.querySelectorAll("[data-tab]").forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === state.ui.activeTab);
  });
  refs.sheetBackdrop
    .querySelectorAll("[data-panel]")
    .forEach((panel) => panel.classList.toggle("active", panel.dataset.panel === state.ui.activeTab));
}

function renderPanels() {
  renderGamePanel();
  renderSettingsPanel();
  renderStatsPanel();
  renderHelpPanel();
}

function renderGamePanel() {
  const availableMoves = generateMoves().length;
  const stockEnabled = canDealStock() && state.game.stock.length > 0;
  refs.gamePanel.innerHTML = `
    <div class="panel-grid">
      <article class="panel-card">
        <h3>Current Table</h3>
        <p>${DIFFICULTY_META[state.game.difficulty]} game, ${state.game.moves} moves, ${state.game.completedCount}/8 runs cleared, ${availableMoves} available move${availableMoves === 1 ? "" : "s"}.</p>
        <div class="button-grid">
          <button class="pill-button" data-panel-action="restart">Restart Same Mode</button>
          <button class="pill-button" data-panel-action="deal" ${stockEnabled ? "" : "disabled"}>Deal From Stock</button>
          <button class="pill-button" data-panel-action="hint">Show Hint</button>
          <button class="pill-button" data-panel-action="autoFinish" ${isAutoFinishAvailable() ? "" : "disabled"}>Auto-Finish</button>
        </div>
      </article>

      <article class="panel-card">
        <h3>New Game</h3>
        <p>Start fresh in the mode you want without hunting through menus.</p>
        <div class="button-grid">
          <button class="pill-button ${state.game.difficulty === "1" ? "current" : ""}" data-panel-action="newGame" data-difficulty="1">1 Suit</button>
          <button class="pill-button ${state.game.difficulty === "2" ? "current" : ""}" data-panel-action="newGame" data-difficulty="2">2 Suit</button>
          <button class="pill-button ${state.game.difficulty === "4" ? "current" : ""}" data-panel-action="newGame" data-difficulty="4">4 Suit</button>
        </div>
      </article>

      <article class="panel-card">
        <h3>Persistence</h3>
        <p>Your board, settings, and stats are stored locally on this device.</p>
        <div class="button-grid">
          <button class="pill-button" data-panel-action="clearSave">Clear Saved Board</button>
          <button class="pill-button" data-panel-action="closeSheet">Back To Game</button>
        </div>
      </article>
    </div>
  `;
}

function renderSettingsPanel() {
  refs.settingsPanel.innerHTML = SETTINGS_GROUPS.map(
    (group) => `
      <section class="setting-card">
        <h3>${group.title}</h3>
        <p>${group.description}</p>
        <div class="settings-group">
          ${group.items.map(renderSettingRow).join("")}
        </div>
      </section>
    `
  ).join("");
}

function renderSettingRow(item) {
  if (item.type === "toggle") {
    return `
      <label class="setting-row">
        <span class="setting-copy">
          <strong>${item.label}</strong>
          <span>${item.help}</span>
        </span>
        <span class="toggle">
          <input type="checkbox" data-setting="${item.key}" ${state.settings[item.key] ? "checked" : ""} />
          <span class="toggle-track"></span>
        </span>
      </label>
    `;
  }

  return `
    <label class="setting-row">
      <span class="setting-copy">
        <strong>${item.label}</strong>
        <span>${item.help}</span>
      </span>
      <select class="settings-select" data-setting="${item.key}">
        ${item.options
          .map(
            (option) =>
              `<option value="${option.value}" ${String(state.settings[item.key]) === String(option.value) ? "selected" : ""}>${option.label}</option>`
          )
          .join("")}
      </select>
    </label>
  `;
}

function renderStatsPanel() {
  const wins = state.stats.gamesWon;
  const averageMoves = wins ? Math.round(state.stats.totalWonMoves / wins) : "—";
  const averageTime = wins ? formatElapsed(Math.round(state.stats.totalWonMillis / wins)) : "—";

  refs.statsPanel.innerHTML = `
    <div class="stats-grid">
      <article class="stats-card">
        <strong>${state.stats.gamesStarted}</strong>
        <p>Games started</p>
      </article>
      <article class="stats-card">
        <strong>${state.stats.gamesWon}</strong>
        <p>Games won</p>
      </article>
      <article class="stats-card">
        <strong>${state.stats.streak}</strong>
        <p>Current streak</p>
      </article>
      <article class="stats-card">
        <strong>${state.stats.bestStreak}</strong>
        <p>Best streak</p>
      </article>
      <article class="stats-card">
        <strong>${averageMoves}</strong>
        <p>Average moves in wins</p>
      </article>
      <article class="stats-card">
        <strong>${averageTime}</strong>
        <p>Average win time</p>
      </article>
    </div>

    <div class="panel-grid" style="margin-top: 12px;">
      <article class="panel-card">
        <h3>By Difficulty</h3>
        <p>Wins and best times per mode.</p>
        <div class="stats-grid" style="margin-top: 12px;">
          ${["1", "2", "4"]
            .map(
              (difficulty) => `
                <article class="stats-card">
                  <strong>${DIFFICULTY_META[difficulty]}</strong>
                  <p>${state.stats.winsByDifficulty[difficulty]} wins</p>
                  <p>Best: ${state.stats.bestTimeByDifficulty[difficulty] ? formatElapsed(state.stats.bestTimeByDifficulty[difficulty]) : "—"}</p>
                </article>
              `
            )
            .join("")}
        </div>
      </article>

      <article class="panel-card">
        <h3>Reset Statistics</h3>
        <p>Use this if you want a clean slate on this device.</p>
        <div class="button-grid">
          <button class="pill-button" data-stats-action="resetStats">Reset Stats</button>
        </div>
      </article>
    </div>
  `;
}

function renderHelpPanel() {
  refs.helpPanel.innerHTML = `
    <div class="help-grid">
      <article class="help-card">
        <h3>How Spider Works Here</h3>
        <p>Build tableau columns downward by rank. Mixed suits can move as long as the whole face-up run descends correctly. Only same-suit King-to-Ace runs clear.</p>
        <ul>
          <li>Tap a run to select it, then tap a highlighted destination column.</li>
          <li>Drag a face-up descending run if you prefer classic card movement.</li>
          <li>Deal from stock only when every column is filled, unless you enable relaxed dealing.</li>
          <li>Undo, redo, hints, and saved progress are always available from the dock or menu.</li>
        </ul>
      </article>

      <article class="help-card">
        <h3>Home Screen Install</h3>
        <p>This app is formatted for iPhone Safari standalone mode.</p>
        <ul>
          <li>Open the hosted page in Safari on the iPhone.</li>
          <li>Tap Share.</li>
          <li>Choose Add to Home Screen.</li>
          <li>Launch it from the home screen for app-style full-screen play.</li>
        </ul>
      </article>

      <article class="help-card">
        <h3>Normal Quality-of-Life Controls</h3>
        <p>Common Spider actions are intentionally obvious.</p>
        <ul>
          <li>The bottom dock keeps Undo, Redo, Hint, Deal, and Finish always visible.</li>
          <li>The Menu gives fast restarts, difficulty switching, and all settings in one place.</li>
          <li>The message bar tells you what the current selection can do and why a deal might be blocked.</li>
        </ul>
      </article>
    </div>
  `;
}

function onGamePanelClick(event) {
  const button = event.target.closest("[data-panel-action]");
  if (!button) {
    return;
  }

  const { panelAction, difficulty } = button.dataset;
  if (panelAction === "restart") {
    startNewGame(state.game.difficulty, { recordStart: true });
  } else if (panelAction === "newGame") {
    startNewGame(difficulty, { recordStart: true });
  } else if (panelAction === "deal") {
    dealFromStock();
  } else if (panelAction === "hint") {
    showHint();
  } else if (panelAction === "autoFinish") {
    attemptAutoFinish(true);
  } else if (panelAction === "clearSave") {
    clearSavedBoard();
  } else if (panelAction === "closeSheet") {
    closeSheet();
  }
}

function onSettingsChange(event) {
  const input = event.target.closest("[data-setting]");
  if (!input) {
    return;
  }

  const setting = input.dataset.setting;
  const nextValue = input.type === "checkbox" ? input.checked : input.value;
  state.settings[setting] = nextValue;
  persistSettings();
  applySettingsToDocument();
  renderAll();
  maybeUpdateWakeLock();

  if (setting === "difficulty") {
    flashMessage(`New games will now default to ${DIFFICULTY_META[nextValue]}.`);
  }
}

function onStatsPanelClick(event) {
  const button = event.target.closest("[data-stats-action]");
  if (!button) {
    return;
  }

  if (button.dataset.statsAction === "resetStats") {
    const confirmed = window.confirm("Reset all stored statistics on this device?");
    if (!confirmed) {
      return;
    }
    state.stats = clone(DEFAULT_STATS);
    persistStats();
    renderPanels();
    flashMessage("Statistics reset.");
  }
}

function clearSavedBoard() {
  const confirmed = window.confirm("Clear the saved board and start fresh?");
  if (!confirmed) {
    return;
  }

  localStorage.removeItem(STORAGE_KEYS.game);
  startNewGame(state.settings.difficulty, { skipConfirm: true, skipAbandon: true, recordStart: true });
}

function applySettingsToDocument() {
  document.body.dataset.tableTheme = state.settings.tableTheme;
  document.body.dataset.cardBack = state.settings.cardBack;
  document.body.classList.toggle("left-handed", !!state.settings.leftHanded);
  document.body.classList.toggle("compact-mode", !!state.settings.compactMode);
  document.body.classList.toggle("high-contrast", !!state.settings.highContrastCards);
  document.body.classList.toggle("reduce-motion", !!state.settings.reduceMotion);
}

function openSheet(tab = state.ui.activeTab) {
  state.ui.activeTab = tab;
  refs.sheetBackdrop.classList.remove("hidden");
  refs.sheetBackdrop.setAttribute("aria-hidden", "false");
  renderSheetTabs();
  renderPanels();
}

function closeSheet() {
  refs.sheetBackdrop.classList.add("hidden");
  refs.sheetBackdrop.setAttribute("aria-hidden", "true");
}

function dismissInstallBanner() {
  state.settings.installTipDismissed = true;
  persistSettings();
  renderInstallBanner();
}

function onKeyDown(event) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z" && !event.shiftKey) {
    event.preventDefault();
    undo();
    return;
  }

  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z" && event.shiftKey) {
    event.preventDefault();
    redo();
    return;
  }

  if (event.key.toLowerCase() === "h") {
    showHint();
  }

  if (event.key === "Escape") {
    closeSheet();
    clearInteractionState();
    renderTableau();
    renderMessage();
  }
}

function onVisibilityChange() {
  persistGame();
  if (document.visibilityState === "visible") {
    maybeUpdateWakeLock();
    renderHud();
    renderMessage();
  } else if (state.wakeLock) {
    state.wakeLock.release().catch(() => {});
    state.wakeLock = null;
  }
}

function startTimer() {
  window.clearInterval(state.timerId);
  state.timerId = window.setInterval(() => {
    renderHud();
    renderMessage();
  }, 1000);
}

function getElapsedTime() {
  if (!state.game) {
    return 0;
  }
  const end = state.game.finishedAt || Date.now();
  return Math.max(0, end - state.game.startedAt);
}

function formatElapsed(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function rankLabel(rank) {
  if (rank === 1) {
    return "A";
  }
  if (rank === 11) {
    return "J";
  }
  if (rank === 12) {
    return "Q";
  }
  if (rank === 13) {
    return "K";
  }
  return String(rank);
}

function cardLabel(card) {
  return `${rankLabel(card.rank)}${SUITS[card.suit].symbol}`;
}

function describeRun(cards) {
  if (!cards.length) {
    return "No cards";
  }
  const head = cardLabel(cards[0]);
  if (cards.length === 1) {
    return head;
  }
  return `${head} with ${cards.length - 1} more`;
}

function getColumnTop(columnIndex) {
  const column = state.game.columns[columnIndex];
  return column[column.length - 1] || null;
}

function getCardMetrics() {
  const width = Math.min(88, Math.max(34, window.innerWidth * 0.088));
  return {
    width,
    height: width * 1.42
  };
}

function getHiddenStep() {
  return state.settings.compactMode ? 7 : 10;
}

function getVisibleStep() {
  return state.settings.compactMode ? 18 : 23;
}

function clearInteractionState(options = {}) {
  state.ui.selectedMove = options.keepSelection ? state.ui.selectedMove : null;
  state.ui.hintMove = null;

  if (!options.keepMessage) {
    state.ui.manualMessage = null;
  }

  if (state.ui.drag) {
    refs.dragLayer.replaceChildren();
    state.ui.drag = null;
  }
}

function flashMessage(text, tone = "info", duration = 2600) {
  state.ui.manualMessage = {
    text,
    tone,
    expiresAt: Date.now() + duration
  };
  renderMessage();
  showToast(text, tone);
}

function showToast(text, tone = "info") {
  const toast = document.createElement("div");
  toast.className = `toast ${tone === "info" ? "" : tone}`.trim();
  toast.textContent = text;
  refs.toastContainer.append(toast);

  const lifetime = state.settings.reduceMotion ? 2200 : 2800;
  window.setTimeout(() => {
    toast.remove();
  }, lifetime);
}

function feedback(type) {
  if (state.settings.haptics && "vibrate" in navigator) {
    if (type === "win") {
      navigator.vibrate([18, 40, 28]);
    } else {
      navigator.vibrate(12);
    }
  }

  if (!state.settings.sound) {
    return;
  }

  if (!state.audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      return;
    }
    state.audioContext = new AudioContextClass();
  }

  const audioContext = state.audioContext;
  if (audioContext.state === "suspended") {
    audioContext.resume().catch(() => {});
  }

  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);

  const frequency =
    type === "deal" ? 210 : type === "complete" ? 480 : type === "win" ? 620 : 330;
  oscillator.frequency.setValueAtTime(frequency, now);
  oscillator.type = "triangle";
  gainNode.gain.setValueAtTime(0.0001, now);
  gainNode.gain.exponentialRampToValueAtTime(0.05, now + 0.02);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, now + (type === "win" ? 0.36 : 0.18));

  oscillator.start(now);
  oscillator.stop(now + (type === "win" ? 0.38 : 0.2));
}

async function maybeUpdateWakeLock() {
  if (!state.settings.keepAwake || !("wakeLock" in navigator) || document.visibilityState !== "visible") {
    if (state.wakeLock) {
      try {
        await state.wakeLock.release();
      } catch (error) {
        // Ignore release failures when the lock has already gone away.
      }
      state.wakeLock = null;
    }
    return;
  }

  try {
    state.wakeLock = await navigator.wakeLock.request("screen");
    state.wakeLock.addEventListener("release", () => {
      state.wakeLock = null;
    });
  } catch (error) {
    flashMessage("Screen wake lock is not available here.", "warn");
    state.settings.keepAwake = false;
    persistSettings();
    applySettingsToDocument();
    renderPanels();
  }
}

function persistSettings() {
  localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(state.settings));
}

function persistStats() {
  localStorage.setItem(STORAGE_KEYS.stats, JSON.stringify(state.stats));
}

function persistGame() {
  if (!state.game) {
    return;
  }
  localStorage.setItem(STORAGE_KEYS.game, JSON.stringify(state.game));
}

function loadStored(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      return fallback;
    }
    return JSON.parse(raw);
  } catch (error) {
    return fallback;
  }
}

function normalizeLoadedGame(raw) {
  if (!raw || !Array.isArray(raw.columns) || raw.columns.length !== 10) {
    return null;
  }

  try {
    const columns = raw.columns.map((column) =>
      column.map((card) => ({
        id: card.id,
        rank: Number(card.rank),
        suit: card.suit,
        faceUp: !!card.faceUp
      }))
    );

    const stock = Array.isArray(raw.stock)
      ? raw.stock.map((pile) =>
          pile.map((card) => ({
            id: card.id,
            rank: Number(card.rank),
            suit: card.suit,
            faceUp: true
          }))
        )
      : [];

    return {
      id: raw.id || makeId(),
      difficulty: String(raw.difficulty || "2"),
      columns,
      stock,
      completedPiles: Array.isArray(raw.completedPiles) ? raw.completedPiles : [],
      completedCount: Number(raw.completedCount || (raw.completedPiles || []).length || 0),
      score: Number.isFinite(raw.score) ? raw.score : 500,
      moves: Number(raw.moves || 0),
      startedAt: Number(raw.startedAt || Date.now()),
      finishedAt: raw.finishedAt ? Number(raw.finishedAt) : null,
      hintsUsed: Number(raw.hintsUsed || 0),
      dealCount: Number(raw.dealCount || 0)
    };
  } catch (error) {
    return null;
  }
}

function clone(value) {
  if (typeof structuredClone === "function") {
    return structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value));
}

function makeId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  return `game-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
}

function registerServiceWorker() {
  const secureEnough = window.location.protocol === "https:" || window.location.hostname === "localhost";
  if (!("serviceWorker" in navigator) || !secureEnough) {
    return;
  }

  navigator.serviceWorker
    .register(`./sw.js?app=${encodeURIComponent(APP_VERSION)}`)
    .then(() => navigator.serviceWorker.ready)
    .then((registration) => {
      registration.update().catch(() => {});
    })
    .catch(() => {});
}
