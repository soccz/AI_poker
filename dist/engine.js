(function attachPokerEngine(root) {
  "use strict";

  const SUITS = ["s", "h", "d", "c"];
  const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
  const RANK_LABELS = {
    2: "2",
    3: "3",
    4: "4",
    5: "5",
    6: "6",
    7: "7",
    8: "8",
    9: "9",
    10: "10",
    11: "J",
    12: "Q",
    13: "K",
    14: "A"
  };
  const SUIT_LABELS = {
    s: "♠",
    h: "♥",
    d: "♦",
    c: "♣"
  };
  const HAND_NAMES = [
    "High Card",
    "One Pair",
    "Two Pair",
    "Three of a Kind",
    "Straight",
    "Flush",
    "Full House",
    "Four of a Kind",
    "Straight Flush"
  ];

  function makeDeck() {
    const deck = [];
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        deck.push({ rank, suit, id: `${RANK_LABELS[rank]}${suit}` });
      }
    }
    return deck;
  }

  function shuffle(cards, random = Math.random) {
    const copy = cards.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function rankLabel(rank) {
    return RANK_LABELS[rank];
  }

  function suitLabel(suit) {
    return SUIT_LABELS[suit];
  }

  function cardLabel(card) {
    return `${rankLabel(card.rank)}${suitLabel(card.suit)}`;
  }

  function compareScores(left, right) {
    const a = Array.isArray(left) ? left : left.score;
    const b = Array.isArray(right) ? right : right.score;
    const length = Math.max(a.length, b.length);
    for (let i = 0; i < length; i += 1) {
      const diff = (a[i] || 0) - (b[i] || 0);
      if (diff !== 0) return diff;
    }
    return 0;
  }

  function straightHigh(ranks) {
    const unique = [...new Set(ranks)].sort((a, b) => b - a);
    if (unique.includes(14)) unique.push(1);
    for (let i = 0; i <= unique.length - 5; i += 1) {
      const window = unique.slice(i, i + 5);
      if (window[0] - window[4] === 4 && new Set(window).size === 5) {
        return window[0];
      }
    }
    return null;
  }

  function groupRanks(ranks) {
    const counts = new Map();
    for (const rank of ranks) counts.set(rank, (counts.get(rank) || 0) + 1);
    return [...counts.entries()]
      .map(([rank, count]) => ({ rank, count }))
      .sort((a, b) => b.count - a.count || b.rank - a.rank);
  }

  function evaluateFive(cards) {
    if (cards.length !== 5) {
      throw new Error("evaluateFive expects exactly five cards.");
    }

    const ranks = cards.map((card) => card.rank).sort((a, b) => b - a);
    const flush = cards.every((card) => card.suit === cards[0].suit);
    const straight = straightHigh(ranks);
    const groups = groupRanks(ranks);

    let score;
    if (flush && straight) {
      score = [8, straight];
    } else if (groups[0].count === 4) {
      const kicker = groups.find((group) => group.count === 1).rank;
      score = [7, groups[0].rank, kicker];
    } else if (groups[0].count === 3 && groups[1].count === 2) {
      score = [6, groups[0].rank, groups[1].rank];
    } else if (flush) {
      score = [5, ...ranks];
    } else if (straight) {
      score = [4, straight];
    } else if (groups[0].count === 3) {
      const kickers = groups.filter((group) => group.count === 1).map((group) => group.rank);
      score = [3, groups[0].rank, ...kickers];
    } else if (groups[0].count === 2 && groups[1].count === 2) {
      const pairs = groups.filter((group) => group.count === 2).map((group) => group.rank);
      const kicker = groups.find((group) => group.count === 1).rank;
      score = [2, ...pairs, kicker];
    } else if (groups[0].count === 2) {
      const kickers = groups.filter((group) => group.count === 1).map((group) => group.rank);
      score = [1, groups[0].rank, ...kickers];
    } else {
      score = [0, ...ranks];
    }

    return {
      score,
      name: HAND_NAMES[score[0]],
      cards: cards.slice().sort((a, b) => b.rank - a.rank)
    };
  }

  function evaluate(cards) {
    if (cards.length < 5) {
      return null;
    }

    let best = null;
    for (let a = 0; a < cards.length - 4; a += 1) {
      for (let b = a + 1; b < cards.length - 3; b += 1) {
        for (let c = b + 1; c < cards.length - 2; c += 1) {
          for (let d = c + 1; d < cards.length - 1; d += 1) {
            for (let e = d + 1; e < cards.length; e += 1) {
              const candidate = evaluateFive([cards[a], cards[b], cards[c], cards[d], cards[e]]);
              if (!best || compareScores(candidate, best) > 0) best = candidate;
            }
          }
        }
      }
    }
    return best;
  }

  function removeKnown(deck, knownCards) {
    const knownIds = new Set(knownCards.filter(Boolean).map((card) => card.id));
    return deck.filter((card) => !knownIds.has(card.id));
  }

  function sampleCards(cards, count, random = Math.random) {
    const pool = cards.slice();
    const sample = [];
    for (let i = 0; i < count; i += 1) {
      const index = Math.floor(random() * pool.length);
      sample.push(pool[index]);
      pool[index] = pool[pool.length - 1];
      pool.pop();
    }
    return sample;
  }

  function estimateEquity(heroCards, boardCards, deadCards = [], iterations = 600, random = Math.random) {
    const boardNeeded = 5 - boardCards.length;
    const deck = removeKnown(makeDeck(), [...heroCards, ...boardCards, ...deadCards]);
    let wins = 0;
    let ties = 0;

    for (let i = 0; i < iterations; i += 1) {
      const draw = sampleCards(deck, 2 + boardNeeded, random);
      const villainCards = draw.slice(0, 2);
      const runout = draw.slice(2);
      const fullBoard = boardCards.concat(runout);
      const hero = evaluate(heroCards.concat(fullBoard));
      const villain = evaluate(villainCards.concat(fullBoard));
      const result = compareScores(hero, villain);
      if (result > 0) wins += 1;
      if (result === 0) ties += 1;
    }

    return (wins + ties * 0.5) / iterations;
  }

  function estimateEquityMulti(heroCards, boardCards, deadCards = [], opponentCount = 1, iterations = 600, random = Math.random) {
    const opponents = Math.max(1, opponentCount);
    const boardNeeded = 5 - boardCards.length;
    const deck = removeKnown(makeDeck(), [...heroCards, ...boardCards, ...deadCards]);
    let wins = 0;
    let ties = 0;

    for (let i = 0; i < iterations; i += 1) {
      const draw = sampleCards(deck, opponents * 2 + boardNeeded, random);
      const opponentHands = [];
      for (let seat = 0; seat < opponents; seat += 1) {
        opponentHands.push(draw.slice(seat * 2, seat * 2 + 2));
      }

      const runout = draw.slice(opponents * 2);
      const fullBoard = boardCards.concat(runout);
      const hero = evaluate(heroCards.concat(fullBoard));
      let bestOpponent = null;
      let tiedOpponents = 0;

      for (const opponentCards of opponentHands) {
        const opponent = evaluate(opponentCards.concat(fullBoard));
        const comparedToBest = bestOpponent ? compareScores(opponent, bestOpponent) : 1;
        if (comparedToBest > 0) {
          bestOpponent = opponent;
          tiedOpponents = 1;
        } else if (comparedToBest === 0) {
          tiedOpponents += 1;
        }
      }

      const result = compareScores(hero, bestOpponent);
      if (result > 0) wins += 1;
      if (result === 0) ties += 1 / (tiedOpponents + 1);
    }

    return (wins + ties) / iterations;
  }

  const engine = {
    SUITS,
    RANKS,
    HAND_NAMES,
    makeDeck,
    shuffle,
    rankLabel,
    suitLabel,
    cardLabel,
    compareScores,
    evaluateFive,
    evaluate,
    estimateEquity,
    estimateEquityMulti
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = engine;
  } else {
    root.PokerEngine = engine;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
