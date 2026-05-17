const MemoryGame = (root) => {
  const grid = root.querySelector(".game__grid");
  const movesDisplay = root.querySelector(".moves");
  const matchesDisplay = root.querySelector(".matches");
  const resetBtn = root.querySelector(".game__reset");

  const icons = ["😀", "😎", "👻", "🔥", "🎯", "🚀", "🌈", "🍕", "💥", "🧩"];

  let state;
  let cardEls = [];

  const cardIndexMap = new Map();
  const flippingCards = new Set();

  const shuffle = (arr) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;

      [arr[i], arr[j]] = [arr[j], arr[i]];
    }

    return arr;
  };

  const el = (tag, className, props = {}) =>
    Object.assign(document.createElement(tag), {
      className,
      ...props,
    });

  const createState = () => {
    const values = shuffle([...icons, ...icons]);

    return {
      cards: values.map((value) => ({
        value,
        state: "hidden",
      })),

      flipped: [],
      moves: 0,
      matches: 0,
      locked: false,
      totalPairs: icons.length,
    };
  };

  const setPairState = ([a, b], newState) => {
    state.cards[a].state = newState;
    state.cards[b].state = newState;
  };

  const flipCard = (id) => {
    state.cards[id].state = "open";
    state.flipped.push(id);
  };

  const endTurn = () => {
    state.flipped.length = 0;
    state.moves++;
    state.locked = false;
  };

  const isMatch = ([a, b]) => state.cards[a].value === state.cards[b].value;

  const isGameWon = () => state.matches === state.totalPairs;

  const render = () => {
    cardEls.forEach((el, i) => {
      const card = state.cards[i];

      el.dataset.state = card.state;
      el.ariaPressed = card.state !== "hidden";
    });

    movesDisplay.textContent = state.moves;
    matchesDisplay.textContent = `${state.matches} / ${state.totalPairs}`;
  };

  const animate = (ids, cls) =>
    Promise.all(
      ids.map((id) => {
        const el = cardEls[id];

        return new Promise((resolve) => {
          el.addEventListener(
            "animationend",
            () => {
              el.classList.remove(cls);
              resolve();
            },
            { once: true },
          );

          requestAnimationFrame(() => {
            el.classList.add(cls);
          });
        });
      }),
    );

  const resolveTurn = async () => {
    state.locked = true;

    const pair = state.flipped;
    if (isMatch(pair)) {
      setPairState(pair, "matched");

      state.matches++;
      render();

      if (isGameWon()) {
        await animate(
          state.cards.map((_, i) => i),
          "win",
        );

        endTurn();
        render();
        return;
      }

      await animate(pair, "match");

      endTurn();
      render();
      return;
    }

    await animate(pair, "mismatch");
    setPairState(pair, "hidden");
    endTurn();
    render();
  };

  const onClick = (e) => {
    const el = e.target.closest(".game__card");

    if (!el || state.locked) {
      return;
    }

    const id = cardIndexMap.get(el);
    const card = state.cards[id];

    if (card.state !== "hidden") {
      return;
    }

    flipCard(id);
    flippingCards.add(id);
    render();
  };

  const onTransitionEnd = ({ propertyName, target }) => {
    const isCardFlip =
      propertyName === "transform" && target.classList.contains("game__card");

    const removed =
      isCardFlip && flippingCards.delete(cardIndexMap.get(target));

    removed &&
      !flippingCards.size &&
      state.flipped.length === 2 &&
      resolveTurn();
  };

  const createBoard = () => {
    const frag = document.createDocumentFragment();

    cardEls.length = 0;
    cardIndexMap.clear();

    state.cards.forEach((card, i) => {
      const front = el("span", "game__face face--front");
      const back = el("span", "game__face face--back", {
        textContent: card.value,
      });

      const cardBtn = el("button", "game__card");
      cardBtn.dataset.state = "hidden";
      cardBtn.append(front, back);

      const li = el("li", "game__tile");
      li.append(cardBtn);

      cardIndexMap.set(cardBtn, i);
      cardEls.push(cardBtn);

      frag.append(li);
    });

    grid.replaceChildren(frag);
  };

  const start = () => {
    state = createState();
    flippingCards.clear();
    createBoard();
    render();
  };

  grid.addEventListener("click", onClick);
  grid.addEventListener("transitionend", onTransitionEnd);
  resetBtn.addEventListener("click", start);

  start();
};
MemoryGame(document.querySelector(".memory-game"));
