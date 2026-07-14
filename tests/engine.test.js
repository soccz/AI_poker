const assert = require("node:assert/strict");
const Engine = require("../engine.js");

function card(id) {
  const rankPart = id.slice(0, -1);
  const suit = id.slice(-1);
  const ranks = { J: 11, Q: 12, K: 13, A: 14 };
  const rank = ranks[rankPart] || Number(rankPart);
  return { rank, suit, id };
}

function hand(ids) {
  return Engine.evaluate(ids.map(card));
}

assert.equal(hand(["As", "Ks", "Qs", "Js", "10s", "2c", "3d"]).name, "Straight Flush");
assert.equal(hand(["As", "Ah", "Ad", "Ac", "7s", "2c", "3d"]).name, "Four of a Kind");
assert.equal(hand(["As", "Ah", "Ad", "7c", "7s", "2c", "3d"]).name, "Full House");
assert.equal(hand(["As", "2s", "3s", "4s", "8s", "Kc", "Qd"]).name, "Flush");
assert.equal(hand(["As", "2h", "3d", "4c", "5s", "Kc", "Qd"]).name, "Straight");

const fullHouse = hand(["As", "Ah", "Ad", "7c", "7s", "2c", "3d"]);
const flush = hand(["As", "2s", "3s", "4s", "8s", "Kc", "Qd"]);
assert.ok(Engine.compareScores(fullHouse, flush) > 0);

const aces = Engine.estimateEquity([card("As"), card("Ah")], [], [], 250, seededRandom(7));
const sevenTwo = Engine.estimateEquity([card("7c"), card("2d")], [], [], 250, seededRandom(7));
assert.ok(aces > 0.75, `AA equity was ${aces}`);
assert.ok(sevenTwo < 0.45, `72o equity was ${sevenTwo}`);
assert.ok(aces > sevenTwo);

const multiAces = Engine.estimateEquityMulti([card("As"), card("Ah")], [], [], 7, 250, seededRandom(11));
const multiSevenTwo = Engine.estimateEquityMulti([card("7c"), card("2d")], [], [], 7, 250, seededRandom(11));
assert.ok(multiAces > 0.2, `AA multiway equity was ${multiAces}`);
assert.ok(multiSevenTwo < 0.2, `72o multiway equity was ${multiSevenTwo}`);
assert.ok(multiAces > multiSevenTwo);

console.log("engine tests passed");

function seededRandom(seed) {
  let value = seed;
  return function next() {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}
