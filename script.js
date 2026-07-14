(function runPrivateHoldemTable() {
  "use strict";

  const Engine = window.PokerEngine;
  const ACCESS = window.POKER_PRIVATE_ACCESS || { requireKey: false, key: "" };
  const ACCESS_STORAGE_KEY = "private-holdem-access";
  const LOSS_STORAGE_KEY = "private-holdem-loss-journal-v2";
  const BANKROLL_STORAGE_KEY = "private-holdem-bankroll-v1";
  const PLAYER_STATS_STORAGE_KEY = "private-holdem-player-stats-v1";
  const REPLAY_STORAGE_KEY = "private-holdem-replays-v1";
  const OPPONENT_STATS_STORAGE_KEY = "private-holdem-opponents-v1";
  const SERVER_SESSION_STORAGE_KEY = "private-holdem-server-session-v1";
  const SERVER_LEDGER_TOKEN_STORAGE_KEY = "private-holdem-server-ledger-token-v1";
  const SMALL_BLIND = 10;
  const BIG_BLIND = 20;
  const STARTING_STACK = 2000;
  const INITIAL_BANKROLL = 10000;
  const TABLE_BUY_IN = STARTING_STACK;
  const DAILY_GRANT_HOURS = [9, 21];
  const DAILY_GRANT_AMOUNT = TABLE_BUY_IN;
  const CHIP_STEP = 10;
  const TABLE_SIZE = 8;
  const MAX_REPORTS = 30;
  const MAX_REPLAYS = 12;
  const HERO_INDEX = 0;
  const AI_THINK_MIN_MS = 820;
  const AI_THINK_SPREAD_MS = 820;
  const STREET_NAMES = {
    preflop: "프리플랍",
    flop: "플랍",
    turn: "턴",
    river: "리버",
    showdown: "쇼다운"
  };
  const HAND_NAME_LABELS = {
    "High Card": "하이 카드",
    "One Pair": "원 페어",
    "Two Pair": "투 페어",
    "Three of a Kind": "트리플",
    Straight: "스트레이트",
    Flush: "플러시",
    "Full House": "풀 하우스",
    "Four of a Kind": "포카드",
    "Straight Flush": "스트레이트 플러시"
  };
  const SUIT_NAMES = {
    s: "스페이드",
    h: "하트",
    d: "다이아",
    c: "클럽"
  };
  const RANK_CODES = {
    14: "A",
    13: "K",
    12: "Q",
    11: "J",
    10: "T",
    9: "9",
    8: "8",
    7: "7",
    6: "6",
    5: "5",
    4: "4",
    3: "3",
    2: "2"
  };
  const PREFLOP_CHART = {
    premium: new Set(["AA", "KK", "QQ", "JJ", "AKs", "AKo"]),
    strong: new Set(["TT", "99", "AQs", "AQo", "AJs", "KQs"]),
    open: new Set(["88", "77", "ATs", "KJs", "QJs", "JTs", "T9s", "AJo", "KQo", "KTs", "QTs", "98s"]),
    speculative: new Set(["66", "55", "44", "33", "22", "A9s", "A8s", "A7s", "A6s", "A5s", "A4s", "A3s", "A2s", "K9s", "Q9s", "J9s", "T8s", "97s", "87s", "76s", "65s", "54s", "KJo", "QJo", "JTo"])
  };
  const AI_PROFILES = [
    { name: "진우", style: "balanced pro", aggression: 1.02, bluff: 0.055, trap: 0.1, talkTruth: 0.54, exploit: 1.0 },
    { name: "민재", style: "range reader", aggression: 0.96, bluff: 0.035, trap: 0.08, talkTruth: 0.64, exploit: 1.08 },
    { name: "서준", style: "solver pressure", aggression: 1.08, bluff: 0.045, trap: 0.12, talkTruth: 0.58, exploit: 1.12 },
    { name: "하린", style: "river trapper", aggression: 0.94, bluff: 0.05, trap: 0.2, talkTruth: 0.49, exploit: 0.96 },
    { name: "도윤", style: "preflop bully", aggression: 1.2, bluff: 0.075, trap: 0.07, talkTruth: 0.42, exploit: 1.04 },
    { name: "시현", style: "value hunter", aggression: 1.0, bluff: 0.025, trap: 0.1, talkTruth: 0.72, exploit: 1.1 },
    { name: "강준", style: "mixed strategy", aggression: 1.12, bluff: 0.09, trap: 0.16, talkTruth: 0.38, exploit: 1.18 }
  ];

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));
  const elements = {
    accessScreen: $("#access-screen"),
    app: $("#app"),
    accessKey: $("#access-key"),
    unlockButton: $("#unlock-button"),
    accessError: $("#access-error"),
    copyLink: $("#copy-link"),
    newMatch: $("#new-match"),
    tableWrap: $(".table-wrap"),
    seatLayer: $("#seat-layer"),
    dealerSeat: $("#dealer-seat"),
    communityCards: $("#community-cards"),
    pot: $("#pot"),
    statusLine: $("#status-line"),
    tableEvent: $("#table-event"),
    tableEventKicker: $("#table-event-kicker"),
    tableEventTitle: $("#table-event-title"),
    tableEventDetail: $("#table-event-detail"),
    eventPanel: $("#event-panel"),
    eventTitle: $("#event-title"),
    eventDetail: $("#event-detail"),
    street: $("#street"),
    activeCount: $("#active-count"),
    bankroll: $("#bankroll"),
    tableStack: $("#table-stack"),
    riskState: $("#risk-state"),
    ledgerState: $("#ledger-state"),
    bankrollNote: $("#bankroll-note"),
    foldButton: $("#fold-button"),
    callButton: $("#call-button"),
    raiseSlider: $("#raise-slider"),
    raiseOutput: $("#raise-output"),
    raiseButton: $("#raise-button"),
    nextHand: $("#next-hand"),
    handName: $("#hand-name"),
    decisionNote: $("#decision-note"),
    tableImage: $("#table-image"),
    statVpip: $("#stat-vpip"),
    statPfr: $("#stat-pfr"),
    statFold: $("#stat-fold"),
    gtoExploit: $("#gto-exploit"),
    solverNote: $("#solver-note"),
    tableTalk: $("#table-talk"),
    weaknessList: $("#weakness-list"),
    opponentReportList: $("#opponent-report-list"),
    lossJournal: $("#loss-journal"),
    replayView: $("#replay-view"),
    replayList: $("#replay-list"),
    clearHistory: $("#clear-history"),
    handLog: $("#hand-log"),
    sideTabs: $$("[data-side-tab]"),
    sidePanels: $$("[data-side-panel]")
  };

  const history = loadHistory();
  const bankroll = loadBankroll();
  const playerStats = loadPlayerStats();
  const replays = loadReplays();
  const opponentStats = loadOpponentStats();
  const serverLedger = {
    sessionId: storageGet(SERVER_SESSION_STORAGE_KEY) || "",
    token: storageGet(SERVER_LEDGER_TOKEN_STORAGE_KEY) || "",
    status: "브라우저",
    syncing: false,
    pending: false
  };
  const state = {
    handNumber: 0,
    dealerIndex: -1,
    smallBlindIndex: -1,
    bigBlindIndex: -1,
    deck: [],
    board: [],
    pot: 0,
    street: "preflop",
    currentBet: 0,
    minRaise: BIG_BLIND,
    actorIndex: null,
    thinking: false,
    handOver: false,
    matchActive: false,
    challengeMessage: "",
    tableEvent: null,
    log: [],
    handActions: [],
    tableTalk: [],
    heroDecisionTrail: [],
    heroHandStats: newHeroHandStats(),
    seats: createSeats(),
    actionToken: 0
  };

  let bound = false;
  let tableScrollCentered = false;
  let selectedReplayId = replays[0]?.id || "";

  function createSeats() {
    return Array.from({ length: TABLE_SIZE }, (_, index) => ({
      index,
      id: `seat-${index}`,
      profile: index === HERO_INDEX ? null : AI_PROFILES[index - 1],
      name: index === HERO_INDEX ? "나" : AI_PROFILES[index - 1].name,
      kind: index === HERO_INDEX ? "플레이어" : "AI",
      stack: STARTING_STACK,
      handStartStack: STARTING_STACK,
      cards: [],
      inHand: false,
      folded: false,
      allIn: false,
      dealer: false,
      role: "",
      bet: 0,
      committed: 0,
      acted: false,
      lastAction: "",
      lastTalk: ""
    }));
  }

  function newHeroHandStats() {
    return {
      sawFlop: false,
      vpip: false,
      pfr: false,
      preflopRaiseCount: 0,
      facedBet: 0,
      foldedFacingBet: 0,
      calledFacingBet: 0,
      raisedFacingBet: 0,
      aggressiveActions: 0,
      passiveActions: 0,
      biggestRisk: 0
    };
  }

  function keyFromLocation() {
    const query = new URLSearchParams(window.location.search);
    if (query.has("key")) return query.get("key");
    const hash = window.location.hash.replace(/^#/, "");
    const hashParams = new URLSearchParams(hash);
    if (hashParams.has("access")) return hashParams.get("access");
    if (hashParams.has("key")) return hashParams.get("key");
    return "";
  }

  function storageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }

  function hasAccess() {
    if (!ACCESS.requireKey) return true;
    if (window.location.protocol === "file:") return true;
    const incoming = keyFromLocation();
    if (incoming && incoming === ACCESS.key) {
      storageSet(ACCESS_STORAGE_KEY, incoming);
      return true;
    }
    return storageGet(ACCESS_STORAGE_KEY) === ACCESS.key;
  }

  function showAccessScreen() {
    elements.accessScreen.hidden = false;
    elements.app.hidden = true;
    elements.unlockButton.addEventListener("click", () => {
      const value = elements.accessKey.value.trim();
      if (value === ACCESS.key) {
        storageSet(ACCESS_STORAGE_KEY, value);
        unlock();
      } else {
        elements.accessError.textContent = "키가 맞지 않습니다.";
      }
    });
    elements.accessKey.addEventListener("keydown", (event) => {
      if (event.key === "Enter") elements.unlockButton.click();
    });
  }

  async function unlock() {
    elements.accessScreen.hidden = true;
    elements.app.hidden = false;
    bindEvents();
    await syncServerLedgerOnLoad();
    startMatch();
    window.requestAnimationFrame(() => centerTableViewport());
  }

  function bindEvents() {
    if (bound) return;
    bound = true;
    elements.foldButton.addEventListener("click", () => userAction("fold"));
    elements.callButton.addEventListener("click", () => userAction("call"));
    elements.raiseButton.addEventListener("click", () => userAction("raise"));
    elements.raiseSlider.addEventListener("input", updateRaiseOutput);
    elements.nextHand.addEventListener("click", startHand);
    elements.newMatch.addEventListener("click", startMatch);
    elements.copyLink.addEventListener("click", copyInviteLink);
    elements.clearHistory.addEventListener("click", clearLossHistory);
    elements.replayList.addEventListener("click", handleReplayClick);
    for (const tab of elements.sideTabs) {
      tab.addEventListener("click", () => setSidePanel(tab.dataset.sideTab));
      tab.addEventListener("keydown", handleSideTabKeydown);
    }
    setSidePanel("talk");
    window.addEventListener("resize", () => {
      tableScrollCentered = false;
      window.requestAnimationFrame(() => centerTableViewport());
    });
    window.setInterval(() => {
      if (!state.matchActive && bankroll.balance < TABLE_BUY_IN) render();
    }, 60000);
  }

  function setSidePanel(target) {
    for (const tab of elements.sideTabs) {
      const active = tab.dataset.sideTab === target;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
    }
    for (const panel of elements.sidePanels) {
      const active = panel.dataset.sidePanel === target;
      panel.classList.toggle("active", active);
      panel.hidden = !active;
    }
  }

  function handleSideTabKeydown(event) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const current = elements.sideTabs.indexOf(event.currentTarget);
    const last = elements.sideTabs.length - 1;
    let next = current;
    if (event.key === "ArrowLeft") next = current <= 0 ? last : current - 1;
    if (event.key === "ArrowRight") next = current >= last ? 0 : current + 1;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = last;
    const tab = elements.sideTabs[next];
    if (!tab) return;
    setSidePanel(tab.dataset.sideTab);
    tab.focus();
  }

  function centerTableViewport() {
    if (!elements.tableWrap || tableScrollCentered) return;
    const overflow = elements.tableWrap.scrollWidth - elements.tableWrap.clientWidth;
    if (overflow > 120) {
      elements.tableWrap.scrollLeft = Math.round(overflow / 2);
    } else {
      elements.tableWrap.scrollLeft = 0;
    }
    tableScrollCentered = true;
  }

  function serverLedgerSupported() {
    return window.location.protocol === "http:" || window.location.protocol === "https:";
  }

  async function syncServerLedgerOnLoad() {
    if (!serverLedgerSupported()) {
      serverLedger.status = "브라우저";
      return;
    }

    serverLedger.status = "서버 확인";
    renderLedgerStateOnly();
    try {
      const data = await serverLedgerRequest("/api/ledger/load", {
        sessionId: serverLedger.sessionId,
        token: serverLedger.token,
        localLedger: bankrollPayload()
      });
      applyServerLedgerEnvelope(data);
      if (data?.ledger) applyBankrollPayload(data.ledger);
      serverLedger.status = data?.protected ? "서버 보호" : "서버 세션";
    } catch {
      serverLedger.status = "브라우저";
    }
    renderLedgerStateOnly();
  }

  function queueServerLedgerSave() {
    if (!serverLedgerSupported() || !serverLedger.sessionId) return;
    if (serverLedger.syncing) {
      serverLedger.pending = true;
      return;
    }
    serverLedger.syncing = true;
    serverLedger.status = "동기화";
    renderLedgerStateOnly();
    window.setTimeout(() => {
      void saveServerLedger();
    }, 0);
  }

  async function saveServerLedger() {
    try {
      const data = await serverLedgerRequest("/api/ledger/save", {
        sessionId: serverLedger.sessionId,
        token: serverLedger.token,
        ledger: bankrollPayload()
      });
      applyServerLedgerEnvelope(data);
      if (data?.ledger) applyBankrollPayload(data.ledger);
      serverLedger.status = data?.protected ? "서버 보호" : "서버 세션";
    } catch (error) {
      if (error?.data?.ledger) {
        applyServerLedgerEnvelope(error.data);
        applyBankrollPayload(error.data.ledger);
        serverLedger.status = "서버 거절";
      } else {
        serverLedger.status = "브라우저";
      }
    } finally {
      serverLedger.syncing = false;
      if (serverLedger.pending) {
        serverLedger.pending = false;
        queueServerLedgerSave();
        return;
      }
      renderLedgerStateOnly();
    }
  }

  async function serverLedgerRequest(path, body) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 1400);
    try {
      const response = await fetch(path, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal
      });
      const data = await response.json();
      if (!response.ok) {
        const error = new Error(`ledger ${response.status}`);
        error.data = data;
        throw error;
      }
      return data;
    } finally {
      window.clearTimeout(timeout);
    }
  }

  function applyServerLedgerEnvelope(data) {
    if (data?.sessionId) {
      serverLedger.sessionId = data.sessionId;
      storageSet(SERVER_SESSION_STORAGE_KEY, serverLedger.sessionId);
    }
    if (data?.token) {
      serverLedger.token = data.token;
      storageSet(SERVER_LEDGER_TOKEN_STORAGE_KEY, serverLedger.token);
    }
  }

  function bankrollPayload() {
    return {
      balance: bankroll.balance,
      bestBankroll: bankroll.bestBankroll,
      tableProfit: bankroll.tableProfit,
      totalBuyIns: bankroll.totalBuyIns,
      bustouts: bankroll.bustouts,
      dailyGrants: bankroll.dailyGrants,
      claimedGrantKeys: bankroll.claimedGrantKeys
    };
  }

  function applyBankrollPayload(payload) {
    bankroll.balance = safeNonNegative(payload.balance, bankroll.balance);
    bankroll.bestBankroll = Math.max(bankroll.balance, safeNonNegative(payload.bestBankroll, bankroll.bestBankroll));
    bankroll.tableProfit = finiteNumber(payload.tableProfit, bankroll.tableProfit);
    bankroll.totalBuyIns = safeNonNegative(payload.totalBuyIns, bankroll.totalBuyIns);
    bankroll.bustouts = safeNonNegative(payload.bustouts, bankroll.bustouts);
    bankroll.dailyGrants = safeNonNegative(payload.dailyGrants, bankroll.dailyGrants);
    bankroll.claimedGrantKeys = Array.isArray(payload.claimedGrantKeys)
      ? recentGrantKeys(payload.claimedGrantKeys.filter((key) => typeof key === "string"))
      : bankroll.claimedGrantKeys;
    storageSet(BANKROLL_STORAGE_KEY, JSON.stringify(bankroll));
  }

  function renderLedgerStateOnly() {
    if (elements.ledgerState) elements.ledgerState.textContent = serverLedger.status;
  }

  function startMatch() {
    if (state.matchActive && !state.handOver) {
      state.challengeMessage = "현재 핸드를 끝낸 뒤 새 매치를 시작할 수 있습니다.";
      render();
      return;
    }

    settleOpenTable();
    const granted = processDailyGrant();

    if (bankroll.balance < TABLE_BUY_IN) {
      state.matchActive = false;
      state.handOver = true;
      state.actorIndex = null;
      state.challengeMessage = `뱅크롤이 바이인보다 낮습니다. 다음 지급은 ${formatGrantDateTime(nextGrantAt())}입니다.`;
      state.log = [state.challengeMessage];
      render();
      return;
    }

    bankroll.balance -= TABLE_BUY_IN;
    bankroll.totalBuyIns += 1;
    saveBankroll();

    state.actionToken += 1;
    state.handNumber = 0;
    state.dealerIndex = -1;
    state.matchActive = true;
    state.challengeMessage = `${granted ? `지급 ${formatChips(DAILY_GRANT_AMOUNT)} 수령. ` : ""}바이인 ${formatChips(TABLE_BUY_IN)} 차감. 이 스택은 현금화 전까지 테이블에 묶입니다.`;
    setTableEvent("info", "매치 시작", `바이인 ${formatChips(TABLE_BUY_IN)}으로 8인 테이블에 입장했습니다.`);
    state.tableTalk = [];
    for (const seat of state.seats) {
      seat.stack = STARTING_STACK;
      seat.handStartStack = STARTING_STACK;
    }
    startHand();
  }

  function startHand() {
    if (!state.matchActive) {
      startMatch();
      return;
    }

    const hero = state.seats[HERO_INDEX];
    if (hero.stack < BIG_BLIND) {
      closeTableIfHeroCannotContinue();
      render();
      return;
    }

    state.challengeMessage = "";
    state.actionToken += 1;
    state.deck = Engine.shuffle(Engine.makeDeck());
    state.board = [];
    state.pot = 0;
    state.street = "preflop";
    state.currentBet = BIG_BLIND;
    state.minRaise = BIG_BLIND;
    state.actorIndex = null;
    state.thinking = false;
    state.handOver = false;
    state.log = [];
    state.handActions = [];
    state.tableTalk = [];
    state.heroDecisionTrail = [];
    state.heroHandStats = newHeroHandStats();

    for (const seat of state.seats) {
      if (seat.stack < BIG_BLIND) seat.stack = STARTING_STACK;
      seat.handStartStack = seat.stack;
      seat.cards = [];
      seat.inHand = seat.stack > 0;
      seat.folded = false;
      seat.allIn = false;
      seat.dealer = false;
      seat.role = "";
      seat.bet = 0;
      seat.committed = 0;
      seat.acted = false;
      seat.lastAction = "";
      seat.lastTalk = "";
    }

    state.handNumber += 1;
    state.dealerIndex = state.dealerIndex < 0 ? HERO_INDEX : nextSeatIndexAfter(state.dealerIndex, canReceiveCards);
    const dealer = state.seats[state.dealerIndex];
    dealer.dealer = true;
    dealer.role = "D";

    state.smallBlindIndex = nextSeatIndexAfter(state.dealerIndex, canReceiveCards);
    state.bigBlindIndex = nextSeatIndexAfter(state.smallBlindIndex, canReceiveCards);
    state.seats[state.smallBlindIndex].role = "SB";
    state.seats[state.bigBlindIndex].role = "BB";

    dealHoleCards();
    postBlind(state.seats[state.smallBlindIndex], SMALL_BLIND);
    postBlind(state.seats[state.bigBlindIndex], BIG_BLIND);
    log(`핸드 ${state.handNumber}: ${dealer.name} 버튼.`);
    setTableEvent("info", `핸드 ${state.handNumber} 시작`, `${dealer.name} 버튼. 스몰 ${formatChips(SMALL_BLIND)}, 빅 ${formatChips(BIG_BLIND)}.`);

    state.actorIndex = nextActorAfter(state.bigBlindIndex);
    render();
    continueIfAiTurn();
  }

  function settleOpenTable() {
    if (!state.matchActive) return;
    const hero = state.seats[HERO_INDEX];
    const cashout = Math.max(0, hero.stack || 0);
    bankroll.balance += cashout;
    bankroll.bestBankroll = Math.max(bankroll.bestBankroll, bankroll.balance);
    bankroll.tableProfit += cashout - TABLE_BUY_IN;
    state.matchActive = false;
    saveBankroll();
  }

  function closeTableIfHeroCannotContinue() {
    if (!state.matchActive) return;
    const hero = state.seats[HERO_INDEX];
    const cashout = Math.max(0, hero.stack || 0);
    bankroll.balance += cashout;
    bankroll.tableProfit += cashout - TABLE_BUY_IN;
    bankroll.bestBankroll = Math.max(bankroll.bestBankroll, bankroll.balance);
    bankroll.bustouts += 1;
    hero.stack = 0;
    state.matchActive = false;

    if (bankroll.balance < TABLE_BUY_IN) {
      state.challengeMessage = `테이블에서 탈락했습니다. 다음 지급은 ${formatGrantDateTime(nextGrantAt())}입니다.`;
    } else {
      state.challengeMessage = `테이블에서 탈락했습니다. 새 매치는 바이인 ${formatChips(TABLE_BUY_IN)}을 다시 내야 합니다.`;
    }
    saveBankroll();
  }

  function processDailyGrant() {
    if (!dailyGrantAvailable()) return false;
    const slotKey = currentGrantSlotKey();
    bankroll.balance += DAILY_GRANT_AMOUNT;
    bankroll.claimedGrantKeys = recentGrantKeys([...bankroll.claimedGrantKeys, slotKey]);
    bankroll.dailyGrants += 1;
    bankroll.bestBankroll = Math.max(bankroll.bestBankroll, bankroll.balance);
    saveBankroll();
    return true;
  }

  function dailyGrantAvailable() {
    const slotKey = currentGrantSlotKey();
    return bankroll.balance < TABLE_BUY_IN && Boolean(slotKey) && !bankroll.claimedGrantKeys.includes(slotKey);
  }

  function currentGrantSlotKey(now = new Date()) {
    const slot = currentGrantSlot(now);
    return slot ? grantSlotKey(slot.date, slot.hour) : "";
  }

  function currentGrantSlot(now = new Date()) {
    const currentHour = now.getHours();
    for (let index = DAILY_GRANT_HOURS.length - 1; index >= 0; index -= 1) {
      const hour = DAILY_GRANT_HOURS[index];
      if (currentHour >= hour) {
        return { date: new Date(now), hour };
      }
    }
    const previous = new Date(now);
    previous.setDate(previous.getDate() - 1);
    return { date: previous, hour: DAILY_GRANT_HOURS[DAILY_GRANT_HOURS.length - 1] };
  }

  function nextGrantAt(now = new Date()) {
    for (const hour of DAILY_GRANT_HOURS) {
      const candidate = new Date(now);
      candidate.setHours(hour, 0, 0, 0);
      if (candidate > now) return candidate;
    }
    const next = new Date(now);
    next.setDate(next.getDate() + 1);
    next.setHours(DAILY_GRANT_HOURS[0], 0, 0, 0);
    return next;
  }

  function grantSlotKey(date, hour) {
    return `${dateKey(date)}-${String(hour).padStart(2, "0")}`;
  }

  function recentGrantKeys(keys) {
    return [...new Set(keys)].slice(-20);
  }

  function dateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function dealHoleCards() {
    for (let round = 0; round < 2; round += 1) {
      for (const seat of state.seats) {
        if (seat.inHand) seat.cards.push(draw());
      }
    }
  }

  function draw() {
    return state.deck.pop();
  }

  function postBlind(seat, amount) {
    commit(seat, amount);
    seat.lastAction = `${blindLabel(seat.role)} ${formatChips(amount)}`;
    log(`${seat.name} ${blindLabel(seat.role)} ${formatChips(amount)} 지불.`);
  }

  function canReceiveCards(seat) {
    return seat.stack > 0;
  }

  function canAct(seat) {
    return seat.inHand && !seat.folded && !seat.allIn && seat.stack > 0;
  }

  function activeSeats() {
    return state.seats.filter((seat) => seat.inHand && !seat.folded);
  }

  function actionableSeats() {
    return state.seats.filter(canAct);
  }

  function nextSeatIndexAfter(index, predicate) {
    for (let offset = 1; offset <= state.seats.length; offset += 1) {
      const candidateIndex = (index + offset + state.seats.length) % state.seats.length;
      const candidate = state.seats[candidateIndex];
      if (predicate(candidate)) return candidateIndex;
    }
    return index;
  }

  function nextActorAfter(index) {
    const actionable = actionableSeats();
    if (actionable.length === 0) return null;
    for (let offset = 1; offset <= state.seats.length; offset += 1) {
      const candidateIndex = (index + offset + state.seats.length) % state.seats.length;
      const candidate = state.seats[candidateIndex];
      if (canAct(candidate)) return candidateIndex;
    }
    return null;
  }

  function commit(seat, requested) {
    const amount = Math.max(0, Math.min(seat.stack, requested));
    seat.stack -= amount;
    seat.bet += amount;
    seat.committed += amount;
    state.pot += amount;
    if (seat.stack === 0 && seat.inHand) seat.allIn = true;
    return amount;
  }

  function userAction(action) {
    const hero = state.seats[HERO_INDEX];
    if (state.actorIndex !== HERO_INDEX || state.handOver || state.thinking || !canAct(hero)) return;

    const target = Number(elements.raiseSlider.value) || 0;
    const decision = snapshotHeroDecision(action, target);
    state.heroDecisionTrail.push(decision);
    updateHeroActionStats(action, decision);

    if (action === "fold") {
      fold(hero);
      return;
    }
    if (action === "call") {
      callOrCheck(hero);
      return;
    }
    if (action === "raise") {
      raiseTo(hero, target);
    }
  }

  function updateHeroActionStats(action, decision) {
    const hand = state.heroHandStats;
    const facingPressure = decision.toCall > 0;

    if (state.street === "preflop" && action !== "fold") {
      hand.vpip = true;
    }
    if (state.street === "preflop" && action === "raise") {
      hand.vpip = true;
      hand.pfr = true;
      hand.preflopRaiseCount += 1;
    }

    if (facingPressure) {
      hand.facedBet += 1;
      if (action === "fold") hand.foldedFacingBet += 1;
      if (action === "call") hand.calledFacingBet += 1;
      if (action === "raise") hand.raisedFacingBet += 1;
    }

    if (action === "raise") hand.aggressiveActions += 1;
    if (action === "call" || action === "check") hand.passiveActions += 1;
    hand.biggestRisk = Math.max(hand.biggestRisk, decision.riskAmount || 0);
  }

  function recordHeroHandStats(heroNet) {
    const hand = state.heroHandStats;
    playerStats.hands += 1;
    if (hand.vpip) playerStats.vpipHands += 1;
    if (hand.pfr) playerStats.pfrHands += 1;
    if (state.board.length >= 3) playerStats.flopsSeen += 1;
    playerStats.facedBets += hand.facedBet;
    playerStats.foldsFacingBet += hand.foldedFacingBet;
    playerStats.callsFacingBet += hand.calledFacingBet;
    playerStats.raisesFacingBet += hand.raisedFacingBet;
    playerStats.aggressiveActions += hand.aggressiveActions;
    playerStats.passiveActions += hand.passiveActions;
    playerStats.bigRiskHands += hand.biggestRisk >= STARTING_STACK * 0.18 ? 1 : 0;
    playerStats.net += heroNet;
    playerStats.lastUpdated = Date.now();
    savePlayerStats();
  }

  function callOrCheck(seat) {
    const toCall = amountToCall(seat);
    const paid = commit(seat, toCall);
    seat.acted = true;
    seat.lastAction = toCall > 0 ? `콜 ${formatChips(paid)}` : "체크";
    updateOpponentAction(seat, toCall > 0 ? "calls" : "checks", paid);
    log(toCall > 0 ? `${seat.name} 콜 ${formatChips(paid)}.` : `${seat.name} 체크.`);
    setTableEvent(
      "action",
      toCall > 0 ? `${seat.name} 콜` : `${seat.name} 체크`,
      toCall > 0 ? `${formatChips(paid)} 지불. 현재 팟 ${formatChips(state.pot)}.` : `칩 추가 없음. 현재 팟 ${formatChips(state.pot)}.`
    );
    afterAction(seat);
  }

  function raiseTo(seat, targetBet) {
    const maxBet = seat.bet + seat.stack;
    if (maxBet <= state.currentBet) {
      callOrCheck(seat);
      return;
    }

    const minTarget = minimumRaiseTarget(seat);
    const legalTarget = maxBet < minTarget
      ? maxBet
      : clamp(roundToStep(targetBet), minTarget, maxBet);
    const previousCurrentBet = state.currentBet;
    const paid = commit(seat, legalTarget - seat.bet);
    if (paid <= 0) return;

    const aggressive = seat.bet > previousCurrentBet;
    if (aggressive) {
      const raiseSize = seat.bet - previousCurrentBet;
      if (raiseSize >= state.minRaise) state.minRaise = raiseSize;
      state.currentBet = seat.bet;
      for (const other of activeSeats()) {
        if (other.index !== seat.index && !other.allIn) other.acted = false;
      }
    }

    seat.acted = true;
    const verb = previousCurrentBet === 0 ? "베팅" : "레이즈";
    seat.lastAction = `${verb} ${formatChips(seat.bet)}`;
    updateOpponentAction(seat, previousCurrentBet === 0 ? "bets" : "raises", paid);
    log(`${seat.name} ${verb} ${formatChips(seat.bet)}.`);
    setTableEvent("action", `${seat.name} ${verb}`, `총 베팅 ${formatChips(seat.bet)}. 현재 팟 ${formatChips(state.pot)}.`);
    afterAction(seat);
  }

  function fold(seat) {
    seat.folded = true;
    seat.acted = true;
    seat.lastAction = "폴드";
    updateOpponentAction(seat, "folds", 0);
    log(`${seat.name} 폴드.`);
    setTableEvent("fold", `${seat.name} 폴드`, `남은 플레이어 ${activeSeats().length}명. 현재 팟 ${formatChips(state.pot)}.`);
    afterAction(seat);
  }

  function afterAction(seat) {
    const contenders = activeSeats();
    if (contenders.length === 1) {
      awardFoldPot(contenders[0]);
      return;
    }

    if (actionableSeats().length === 0) {
      runOutAndShowdown();
      return;
    }

    if (bettingRoundComplete()) {
      advanceStreet();
      return;
    }

    state.actorIndex = nextActorAfter(seat.index);
    render();
    continueIfAiTurn();
  }

  function bettingRoundComplete() {
    const contenders = activeSeats();
    const playersWhoCanStillAct = contenders.filter((seat) => !seat.allIn);
    if (playersWhoCanStillAct.length === 0) return true;
    return playersWhoCanStillAct.every((seat) => seat.acted && seat.bet === state.currentBet);
  }

  function advanceStreet() {
    for (const seat of state.seats) {
      seat.bet = 0;
      seat.acted = false;
      if (seat.inHand && !seat.folded) seat.lastAction = "";
    }
    state.currentBet = 0;
    state.minRaise = BIG_BLIND;

    if (state.street === "preflop") {
      state.street = "flop";
      state.board.push(draw(), draw(), draw());
      log("플랍.");
    } else if (state.street === "flop") {
      state.street = "turn";
      state.board.push(draw());
      log("턴.");
    } else if (state.street === "turn") {
      state.street = "river";
      state.board.push(draw());
      log("리버.");
    } else {
      showdown();
      return;
    }

    if (actionableSeats().length === 0) {
      runOutAndShowdown();
      return;
    }

    state.actorIndex = nextActorAfter(state.dealerIndex);
    render();
    continueIfAiTurn();
  }

  function runOutAndShowdown() {
    while (state.board.length < 5) {
      state.board.push(draw());
    }
    state.street = "showdown";
    showdown();
  }

  function awardFoldPot(winner) {
    const amount = state.pot;
    winner.stack += state.pot;
    log(`${winner.name} ${formatChips(amount)} 획득.`);
    setTableEvent("win", `${winner.name} 승리`, `상대가 모두 폴드. 팟 ${formatChips(amount)} 획득.`);
    finishHand("fold", winner, []);
  }

  function showdown() {
    state.street = "showdown";
    const awards = awardShowdownPots();
    const summary = bestShowdownSeats();
    for (const award of awards) {
      const names = award.winners.map((seat) => seat.name).join(", ");
      log(`${names} ${formatChips(award.amount)} 획득.`);
    }
    setShowdownEvent(summary, awards);
    finishHand("showdown", summary[0] || null, awards);
  }

  function awardShowdownPots() {
    const committedSeats = state.seats.filter((seat) => seat.committed > 0);
    const levels = [...new Set(committedSeats.map((seat) => seat.committed))].sort((a, b) => a - b);
    const awards = [];
    let previous = 0;

    for (const level of levels) {
      const involved = committedSeats.filter((seat) => seat.committed >= level);
      const amount = (level - previous) * involved.length;
      previous = level;
      if (amount <= 0) continue;

      const eligible = involved.filter((seat) => seat.inHand && !seat.folded);
      const winners = bestSeatsFrom(eligible);
      if (winners.length === 0) continue;

      const share = Math.floor(amount / winners.length);
      let remainder = amount - share * winners.length;
      for (const winner of winners) {
        winner.stack += share + (remainder > 0 ? 1 : 0);
        remainder -= remainder > 0 ? 1 : 0;
      }
      awards.push({ amount, winners });
    }

    return awards;
  }

  function bestShowdownSeats() {
    return bestSeatsFrom(activeSeats());
  }

  function bestSeatsFrom(seats) {
    let best = null;
    let winners = [];
    for (const seat of seats) {
      const hand = Engine.evaluate(seat.cards.concat(state.board));
      if (!hand) continue;
      seat.showdownHand = hand;
      const compared = best ? Engine.compareScores(hand, best) : 1;
      if (compared > 0) {
        best = hand;
        winners = [seat];
      } else if (compared === 0) {
        winners.push(seat);
      }
    }
    return winners;
  }

  function finishHand(endType, winner, awards) {
    const hero = state.seats[HERO_INDEX];
    const heroNet = hero.stack - hero.handStartStack;
    state.pot = 0;
    state.handOver = true;
    state.thinking = false;
    state.actorIndex = null;
    recordHeroHandStats(heroNet);
    recordOpponentResults(endType, winner, awards);
    recordReplay(buildReplay(endType, winner, awards, heroNet));

    if (hero.inHand && heroNet < 0) {
      recordLoss(buildLossReport(endType, winner, awards, heroNet));
    }

    if (hero.stack < BIG_BLIND) {
      closeTableIfHeroCannotContinue();
    }

    render();
  }

  function continueIfAiTurn() {
    if (state.handOver || state.actorIndex === null) return;
    const actor = state.seats[state.actorIndex];
    if (!actor || actor.index === HERO_INDEX || actor.kind !== "AI" || !canAct(actor)) return;

    const token = state.actionToken;
    state.thinking = true;
    render();
    window.setTimeout(() => {
      if (token !== state.actionToken || state.handOver || state.actorIndex !== actor.index) return;
      state.thinking = false;
      aiAction(actor);
    }, aiThinkingDelay(actor));
  }

  function aiThinkingDelay(seat) {
    const profile = seat.profile || AI_PROFILES[0];
    const pressure = amountToCall(seat) > 0 ? 220 : 0;
    const profileTempo = profile.style.includes("solver") || profile.style.includes("mixed") ? 180 : 0;
    return Math.round(AI_THINK_MIN_MS + Math.random() * AI_THINK_SPREAD_MS + pressure + profileTempo);
  }

  function aiAction(seat) {
    const profile = seat.profile || AI_PROFILES[0];
    const exploit = exploitProfile(profile);
    const toCall = amountToCall(seat);
    const opponents = Math.max(1, activeSeats().length - 1);
    const equity = Engine.estimateEquityMulti(seat.cards, state.board, [], opponents, aiIterations());
    const handClass = preflopScore(seat.cards);
    const chart = preflopChart(seat.cards, seat);
    const decisionEquity = state.street === "preflop"
      ? equity * 0.32 + handClass * 0.24 + chart.score * 0.44
      : equity;
    const potOdds = toCall > 0 ? toCall / Math.max(state.pot + toCall, 1) : 0;
    const maxBet = seat.bet + seat.stack;
    const canRaise = maxBet > state.currentBet && maxBet >= minimumRaiseTarget(seat);
    const positionBonus = latePositionScore(seat.index) * 0.03;
    const multiwayCaution = Math.min(0.19, (opponents - 1) * 0.022);
    const pressureCost = toCall > 0 ? Math.min(0.18, toCall / Math.max(seat.stack + seat.bet, 1) * 0.45) : 0;
    const texture = boardTexture();
    const rangePressure = state.street === "preflop"
      ? exploit.isolateBoost
      : (texture.dry ? 0.045 : texture.wet && opponents >= 3 ? -0.035 : 0.012);
    const context = { equity, decisionEquity, handClass, chart, potOdds, toCall, opponents, texture };

    if (toCall > 0) {
      const weakPreflopFacingRaise = state.street === "preflop" &&
        chart.score < chart.callFloor + exploit.isolateTighten &&
        toCall > BIG_BLIND * 1.5;
      const raiseThreshold = Math.max(
        potOdds + 0.18,
        0.50 + pressureCost - multiwayCaution + positionBonus - exploit.valueBoost - rangePressure
      ) / profile.aggression;
      const callThreshold = Math.max(
        0.06,
        potOdds + pressureCost - 0.018 + multiwayCaution * 0.42 + exploit.callTighten + (state.street === "preflop" ? chart.callPenalty : 0)
      );
      const trapCall = decisionEquity > 0.68 &&
        toCall <= Math.max(BIG_BLIND * 4, state.pot * 0.22) &&
        Math.random() < profile.trap + exploit.trapBoost;
      const bluffRaise = state.street !== "preflop" &&
        decisionEquity > potOdds + 0.09 &&
        opponents <= 3 &&
        Math.random() < profile.bluff + positionBonus + exploit.bluffBoost;

      if (weakPreflopFacingRaise) {
        aiTableTalk(seat, "fold", context);
        fold(seat);
        return;
      }
      if (!trapCall && canRaise && (decisionEquity >= raiseThreshold || bluffRaise)) {
        aiTableTalk(seat, "raise", context);
        raiseTo(seat, aiRaiseTarget(seat, decisionEquity, toCall, profile, exploit, texture));
        return;
      }
      if (decisionEquity >= callThreshold || (state.street !== "preflop" && Math.random() < 0.012)) {
        aiTableTalk(seat, "call", context);
        callOrCheck(seat);
        return;
      }
      aiTableTalk(seat, "fold", context);
      fold(seat);
      return;
    }

    const betThreshold = state.street === "preflop"
      ? Math.max(chart.openFloor, 0.56 - multiwayCaution + positionBonus - exploit.isolateBoost) / profile.aggression
      : Math.max(0.3, 0.55 - multiwayCaution + positionBonus - exploit.valueBoost - rangePressure) / profile.aggression;
    const trapCheck = decisionEquity > 0.7 &&
      Math.random() < profile.trap + exploit.trapBoost &&
      opponents <= 4;
    const probe = state.street !== "preflop" &&
      decisionEquity > 0.34 &&
      latePositionScore(seat.index) > 0.5 &&
      opponents <= 4 &&
      Math.random() < 0.11;
    const bluff = state.street !== "preflop" &&
      decisionEquity > 0.27 &&
      opponents <= 3 &&
      Math.random() < profile.bluff + exploit.bluffBoost;
    if (!trapCheck && canRaise && (decisionEquity >= betThreshold || probe || bluff)) {
      aiTableTalk(seat, state.currentBet === 0 ? "bet" : "raise", context);
      raiseTo(seat, aiBetTarget(seat, decisionEquity, profile, exploit, texture));
      return;
    }
    aiTableTalk(seat, "check", context);
    callOrCheck(seat);
  }

  function exploitProfile(profile) {
    const leaks = history.leaks || {};
    const total = Math.max(1, leaks.totalLosses || 0);
    const rates = playerStatRates();
    const overfoldRate = (leaks.overfold || 0) / total;
    const looseCallRate = (leaks["loose-call"] || 0) / total;
    const thinRaiseRate = (leaks["thin-raise"] || 0) / total;
    const weakEntryRate = (leaks["weak-preflop-entry"] || 0) / total;
    const sampleWeight = Math.min(1, playerStats.hands / 20);
    const statOverfold = Math.max(0, rates.foldToBet - 0.5) * 1.8 * sampleWeight;
    const statLooseCall = Math.max(0, rates.callVsBet - 0.38) * 1.7 * sampleWeight;
    const statWidePassive = Math.max(0, rates.vpip - 0.34) * Math.max(0, 0.22 - rates.pfr) * 9 * sampleWeight;
    const statRaiseHappy = Math.max(0, rates.raiseVsBet - 0.18) * 1.6 * sampleWeight;

    return {
      bluffBoost: Math.min(0.11, (overfoldRate * 0.065 + statOverfold * 0.075) * profile.exploit),
      valueBoost: Math.min(0.1, (looseCallRate * 0.055 + statLooseCall * 0.07) * profile.exploit),
      trapBoost: Math.min(0.09, (thinRaiseRate * 0.05 + statRaiseHappy * 0.07) * profile.exploit),
      isolateBoost: Math.min(0.085, (weakEntryRate * 0.045 + statWidePassive * 0.055) * profile.exploit),
      isolateTighten: Math.min(0.07, (weakEntryRate * 0.04 + statWidePassive * 0.04) * profile.exploit),
      callTighten: Math.min(0.055, (thinRaiseRate * 0.025 + statRaiseHappy * 0.035) * profile.exploit)
    };
  }

  function aiTableTalk(seat, action, context) {
    if (Math.random() > talkFrequency(seat, action)) return;

    const profile = seat.profile || AI_PROFILES[0];
    const truthful = Math.random() < profile.talkTruth;
    const actualStrength = strengthBucket(context.decisionEquity);
    const shownStrength = truthful ? actualStrength : misleadingBucket(actualStrength);
    const text = talkLine(seat, action, shownStrength, truthful, context);
    if (!text) return;

    seat.lastTalk = text;
    state.tableTalk.unshift({
      speaker: seat.name,
      text,
      street: state.street,
      action,
      truthful
    });
    state.tableTalk = state.tableTalk.slice(0, 12);
  }

  function talkFrequency(seat, action) {
    const profile = seat.profile || AI_PROFILES[0];
    const base = action === "fold" ? 0.28 : action === "check" ? 0.34 : 0.74;
    return Math.min(0.88, base + profile.bluff * 1.2 + profile.trap * 0.45);
  }

  function strengthBucket(value) {
    if (value >= 0.66) return "strong";
    if (value >= 0.46) return "medium";
    if (value >= 0.31) return "draw";
    return "weak";
  }

  function misleadingBucket(actual) {
    const options = {
      strong: ["weak", "draw", "medium"],
      medium: ["strong", "weak"],
      draw: ["strong", "weak", "medium"],
      weak: ["strong", "medium", "draw"]
    };
    const pool = options[actual] || ["medium"];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function talkLine(seat, action, shownStrength, truthful, context) {
    const style = seat.profile?.style || "pro";
    const multiway = context.opponents >= 4;
    const pressure = context.toCall > 0 && context.potOdds > 0.28;
    const lines = {
      strong: {
        raise: ["이 가격이면 더 받아야지.", "여기서 싸게 보여줄 생각 없어.", "콜할 거면 제대로 따라와."],
        bet: ["체크로 넘기긴 너무 아깝네.", "이 보드는 내가 밀어도 돼.", "지금은 돈 받을 타이밍이야."],
        call: ["그 정도면 봐줄 만하지.", "아직 접을 핸드는 아니야.", "네 사이즈는 편해."],
        check: ["한 장 더 줘도 괜찮아.", "여기서는 서두를 필요 없지.", "네가 먼저 움직여 봐."],
        fold: ["이번엔 이상하게 냄새가 나네.", "좋은 자리였는데 접을게.", "다음 판에 다시 보자."]
      },
      medium: {
        raise: ["네가 약하면 여기서 힘들 거야.", "중간쯤이면 내가 먼저 압박하지.", "이 판은 포지션 싸움이야."],
        bet: ["확인받고 싶은 보드네.", "작게는 못 넘기겠어.", "이 정도 압박은 줘야지."],
        call: ["가격은 맞아 보여.", "완전 좋진 않은데 버리긴 싫네.", "한 번은 더 보자."],
        check: ["지금은 정보가 더 필요해.", "네 반응부터 볼게.", "여기서 크게 만들 필요는 없지."],
        fold: ["가격이 별로야.", "이 조합은 여기까지.", "멀티웨이는 욕심내면 안 되지."]
      },
      draw: {
        raise: ["네가 바로 접으면 편하긴 해.", "압박 주면 실수 나오더라.", "아직 끝난 핸드는 아니야."],
        bet: ["한 장만 더 보면 재밌겠는데.", "이런 보드는 먼저 치는 쪽이 편해.", "너도 완성은 아닐걸."],
        call: ["오즈는 얼추 맞아.", "한 장 더 볼 이유는 있어.", "접기엔 살아있는 카드가 있지."],
        check: ["공짜 카드면 고맙고.", "지금은 숨 좀 고르자.", "네가 크게 치면 생각해볼게."],
        fold: ["가격이 너무 비싸.", "드로우 따라가다 망하는 판이야.", "이번엔 포기."]
      },
      weak: {
        raise: ["이 보드에서 네가 버틸 수 있을까?", "강한 척도 가끔은 먹혀.", "너무 쉽게 팟 주진 않을게."],
        bet: ["네가 놓치면 내가 가져가지.", "작게 찔러보자.", "확신 없어도 압박은 압박이야."],
        call: ["싸니까 한 번만 봐.", "별로지만 가격은 싸네.", "네가 진짜 강한지는 모르겠어."],
        check: ["좋아, 무료로 보자.", "나도 확인할 게 있어.", "여긴 굳이 키울 필요 없지."],
        fold: ["아니, 이건 못 따라가.", "이 판은 네가 가져가.", "쓰레기 핸드는 버려야지."]
      }
    };

    const actionLines = lines[shownStrength]?.[action] || lines.medium.call;
    let line = actionLines[Math.floor(Math.random() * actionLines.length)];
    if (!truthful && Math.random() < 0.35) line = `${line} 믿을지는 네 선택이고.`;
    if (multiway && Math.random() < 0.24) line = `${line} 다인팟은 한 명쯤 실수하니까.`;
    if (pressure && Math.random() < 0.24) line = `${line} 네 콜 버튼이 무거워졌지?`;
    if (playerStats.hands >= 6 && Math.random() < 0.28) line = `${line} ${heroReadNeedle()}`;
    if (style.includes("solver") && Math.random() < 0.18) line = `${line} 숫자는 이미 말했어.`;
    return line;
  }

  function heroReadNeedle() {
    const rates = playerStatRates();
    if (rates.foldToBet > 0.58) return "너 압박 받으면 너무 많이 내려놔.";
    if (rates.callVsBet > 0.48) return "너 콜로 확인하려는 습관 있지.";
    if (rates.vpip > 0.4 && rates.pfr < 0.18) return "프리플랍에서 너무 많이 따라와.";
    if (rates.raiseVsBet > 0.22) return "네 레이즈 타이밍은 슬슬 보이네.";
    return "아직 네 패턴은 숨기고 있다고 생각해?";
  }

  function aiIterations() {
    const opponents = Math.max(1, activeSeats().length - 1);
    if (state.street === "river") return 1300;
    if (state.street === "turn") return 1000;
    if (state.street === "flop") return opponents > 4 ? 620 : 820;
    return opponents > 4 ? 520 : 720;
  }

  function boardTexture() {
    if (state.board.length < 3) {
      return { dry: false, wet: false, paired: false, monotone: false, highCard: 0, connectedness: 0 };
    }

    const ranks = state.board.map((card) => card.rank).sort((a, b) => b - a);
    const suits = state.board.reduce((counts, card) => {
      counts[card.suit] = (counts[card.suit] || 0) + 1;
      return counts;
    }, {});
    const rankCounts = ranks.reduce((counts, rank) => {
      counts[rank] = (counts[rank] || 0) + 1;
      return counts;
    }, {});
    const maxSuit = Math.max(...Object.values(suits));
    const paired = Object.values(rankCounts).some((count) => count >= 2);
    const monotone = maxSuit >= 3;
    const twoTone = maxSuit === 2;
    const connectedness = Math.max(0, 8 - (ranks[0] - ranks[ranks.length - 1])) / 8;
    const highCard = ranks[0];
    const broadwayHeavy = ranks.filter((rank) => rank >= 10).length >= 2;
    const wet = monotone || (twoTone && connectedness > 0.45) || connectedness > 0.62;
    const dry = !wet && (paired || highCard >= 13 || !broadwayHeavy) && connectedness < 0.5;

    return { dry, wet, paired, monotone, highCard, connectedness };
  }

  function preflopScore(cards) {
    if (cards.length < 2) return 0;
    const ranks = cards.map((card) => card.rank).sort((a, b) => b - a);
    const high = ranks[0];
    const low = ranks[1];
    const pair = high === low;
    const suited = cards[0].suit === cards[1].suit;
    const gap = Math.max(0, high - low - 1);
    const broadwayCount = ranks.filter((rank) => rank >= 10).length;

    if (pair) {
      return clamp(0.48 + ((high - 2) / 12) * 0.47, 0, 1);
    }

    let score = 0.14;
    score += ((high - 2) / 12) * 0.34;
    score += ((low - 2) / 12) * 0.22;
    if (suited) score += 0.08;
    if (gap === 0) score += 0.045;
    if (gap === 1) score += 0.025;
    if (gap >= 3) score -= Math.min(0.12, gap * 0.024);
    if (broadwayCount === 2) score += 0.08;
    if (high === 14 && low >= 10) score += 0.08;
    if (high === 14 && low < 8 && !suited) score -= 0.07;
    if (high < 10 && low < 8 && !suited) score -= 0.08;
    return clamp(score, 0.03, 0.92);
  }

  function preflopChart(cards, seat = null) {
    if (cards.length < 2) {
      return {
        code: "-",
        display: "-",
        tier: "unknown",
        label: "정보 부족",
        score: 0,
        openFloor: 0.56,
        callFloor: 0.45,
        callPenalty: 0.04
      };
    }

    const code = preflopCode(cards);
    const position = seat ? latePositionScore(seat.index) : 0.5;
    let tier = "trash";
    let base = 0.16;
    if (PREFLOP_CHART.premium.has(code)) {
      tier = "premium";
      base = 0.92;
    } else if (PREFLOP_CHART.strong.has(code)) {
      tier = "strong";
      base = 0.74;
    } else if (PREFLOP_CHART.open.has(code)) {
      tier = "open";
      base = 0.56;
    } else if (PREFLOP_CHART.speculative.has(code)) {
      tier = "speculative";
      base = 0.39;
    }

    const positionBoost = (position - 0.5) * 0.12;
    const tightness = tier === "premium"
      ? -0.16
      : tier === "strong"
        ? -0.08
        : tier === "open"
          ? 0
          : tier === "speculative"
            ? 0.08
            : 0.16;

    return {
      code,
      display: preflopDisplayCode(code),
      tier,
      label: preflopTierLabel(tier),
      score: clamp(base + positionBoost, 0.04, 0.96),
      openFloor: clamp(0.52 + tightness - positionBoost * 0.5, 0.28, 0.72),
      callFloor: clamp(0.42 + tightness - positionBoost * 0.35, 0.24, 0.64),
      callPenalty: tier === "trash" ? 0.09 : tier === "speculative" ? 0.04 : tier === "open" ? 0.01 : -0.025
    };
  }

  function preflopCode(cards) {
    const [high, low] = cards.slice().sort((left, right) => right.rank - left.rank);
    if (high.rank === low.rank) return `${RANK_CODES[high.rank]}${RANK_CODES[low.rank]}`;
    return `${RANK_CODES[high.rank]}${RANK_CODES[low.rank]}${high.suit === low.suit ? "s" : "o"}`;
  }

  function preflopDisplayCode(code) {
    const suited = code.endsWith("s") ? " 같은 무늬" : code.endsWith("o") ? " 다른 무늬" : "";
    const ranks = suited ? code.slice(0, -1) : code;
    const labels = ranks.split("").map(rankCodeLabel);
    return `${labels.join("-")}${suited}`;
  }

  function rankCodeLabel(code) {
    if (code === "T") return "10";
    return code;
  }

  function preflopTierLabel(tier) {
    if (tier === "premium") return "프리미엄";
    if (tier === "strong") return "강한 오픈";
    if (tier === "open") return "표준 오픈";
    if (tier === "speculative") return "포지션 의존";
    if (tier === "trash") return "버리는 패";
    return "정보 부족";
  }

  function latePositionScore(index) {
    if (state.actorIndex === null) return 0;
    const distanceFromDealer = (index - state.dealerIndex + TABLE_SIZE) % TABLE_SIZE;
    return distanceFromDealer <= 2 ? 0.1 : distanceFromDealer >= 6 ? 1 : 0.5;
  }

  function aiBetTarget(seat, equity, profile = AI_PROFILES[0], exploit = {}, texture = boardTexture()) {
    const potBasis = Math.max(state.pot, BIG_BLIND * 3);
    const valueSize = exploit.valueBoost ? exploit.valueBoost * 1.4 : 0;
    const bluffDiscount = exploit.bluffBoost && equity < 0.45 ? exploit.bluffBoost * 0.9 : 0;
    const textureSize = texture.wet ? 0.12 : texture.dry ? -0.08 : 0;
    const base = equity > 0.62 ? 0.82 : equity > 0.48 ? 0.58 : 0.36;
    const fraction = clamp((base + valueSize + textureSize - bluffDiscount) * profile.aggression, 0.28, 1.15);
    const target = seat.bet + Math.max(BIG_BLIND, roundToStep(potBasis * fraction));
    return Math.min(target, seat.bet + seat.stack);
  }

  function aiRaiseTarget(seat, equity, toCall, profile = AI_PROFILES[0], exploit = {}, texture = boardTexture()) {
    const potAfterCall = state.pot + toCall;
    const valueSize = exploit.valueBoost ? exploit.valueBoost * 1.35 : 0;
    const trapDiscount = exploit.trapBoost && equity > 0.68 ? -exploit.trapBoost * 0.5 : 0;
    const textureSize = texture.wet ? 0.1 : texture.dry ? -0.04 : 0;
    const base = equity > 0.64 ? 0.9 : equity > 0.48 ? 0.66 : 0.44;
    const fraction = clamp((base + valueSize + trapDiscount + textureSize) * profile.aggression, 0.38, 1.25);
    const raiseOverCall = Math.max(state.minRaise, roundToStep(potAfterCall * fraction));
    const target = state.currentBet + raiseOverCall;
    return Math.min(target, seat.bet + seat.stack);
  }

  function snapshotHeroDecision(action, targetBet) {
    const hero = state.seats[HERO_INDEX];
    const toCall = amountToCall(hero);
    const opponents = Math.max(1, activeSeats().length - 1);
    const equity = Engine.estimateEquityMulti(hero.cards, state.board, [], opponents, 520);
    const handClass = preflopScore(hero.cards);
    const potOdds = toCall > 0 ? toCall / Math.max(state.pot + toCall, 1) : 0;
    const riskAmount = action === "raise" ? Math.max(0, targetBet - hero.bet) : toCall;
    const flags = classifyHeroDecision(action, equity, potOdds, riskAmount, opponents, handClass);
    return {
      action,
      street: state.street,
      pot: state.pot,
      toCall,
      targetBet,
      equity,
      potOdds,
      riskAmount,
      opponents,
      handClass,
      handName: currentHeroHandName(),
      flags
    };
  }

  function classifyHeroDecision(action, equity, potOdds, riskAmount, opponents, handClass) {
    const flags = [];
    const multiwayPenalty = Math.min(0.1, (opponents - 1) * 0.014);
    if (state.street === "preflop" && action !== "fold" && handClass < 0.28 && riskAmount >= BIG_BLIND) {
      flags.push("weak-preflop-entry");
    }
    if (action === "fold" && potOdds > 0 && equity > potOdds + 0.12) {
      flags.push("overfold");
    }
    if (action === "call" && potOdds > 0 && equity + 0.025 < potOdds) {
      flags.push("loose-call");
    }
    if (action === "raise") {
      const raiseThreshold = state.currentBet > 0
        ? Math.max(potOdds + 0.14, 0.42 - multiwayPenalty)
        : Math.max(0.34, 0.50 - multiwayPenalty);
      if (equity < raiseThreshold) flags.push("thin-raise");
    }
    if (riskAmount >= STARTING_STACK * 0.18 && equity < 0.38) {
      flags.push("big-risk-low-equity");
    }
    return flags;
  }

  function buildLossReport(endType, winner, awards, heroNet) {
    const hero = state.seats[HERO_INDEX];
    const heroHand = Engine.evaluate(hero.cards.concat(state.board));
    const bestOpponent = bestOpponentSeat();
    const causes = [];
    const flagged = state.heroDecisionTrail.filter((decision) => decision.flags.length > 0);
    const lastDecision = state.heroDecisionTrail[state.heroDecisionTrail.length - 1];

    if (endType === "fold" && hero.folded && lastDecision) {
      if (lastDecision.flags.includes("overfold")) {
        causes.push(`폴드 시점 승률이 ${percent(lastDecision.equity)}로 팟오즈 ${percent(lastDecision.potOdds)}보다 높았습니다.`);
      } else {
        causes.push(`마지막 액션은 ${streetLabel(lastDecision.street)} 폴드였고, 추정 승률은 ${percent(lastDecision.equity)}였습니다.`);
      }
    }

    for (const decision of flagged.slice(-3)) {
      if (decision.flags.includes("loose-call")) {
        causes.push(`${streetLabel(decision.street)}에서 승률 ${percent(decision.equity)}가 팟오즈 ${percent(decision.potOdds)}보다 낮은 콜이 있었습니다.`);
      }
      if (decision.flags.includes("weak-preflop-entry")) {
        causes.push(`약한 프리플랍 핸드로 팟에 들어갔습니다. 8인 테이블에서는 시작 핸드 선택이 더 빡빡해야 합니다.`);
      }
      if (decision.flags.includes("thin-raise")) {
        causes.push(`${streetLabel(decision.street)} 레이즈가 다인팟 기준으로 얇았습니다. 당시 승률은 ${percent(decision.equity)}였습니다.`);
      }
      if (decision.flags.includes("big-risk-low-equity")) {
        causes.push(`${streetLabel(decision.street)}에서 낮은 승률로 큰 칩을 걸었습니다.`);
      }
      if (decision.flags.includes("overfold")) {
        causes.push(`${streetLabel(decision.street)}에서 수익성 있는 콜 후보를 접었습니다.`);
      }
    }

    if (endType === "showdown" && bestOpponent) {
      const opponentHand = bestOpponent.showdownHand || Engine.evaluate(bestOpponent.cards.concat(state.board));
      const heroName = heroHand ? handNameText(heroHand.name) : "메이드 없음";
      causes.push(`${bestOpponent.name}의 ${handNameText(opponentHand.name)}가 당신의 ${heroName}보다 강했습니다.`);
    }

    if (Math.abs(heroNet) >= STARTING_STACK * 0.16) {
      causes.push(`이 핸드 손실이 ${formatChips(Math.abs(heroNet))}으로 컸습니다. 큰 팟에서는 승률 우위가 더 필요합니다.`);
    }

    if (causes.length === 0) {
      causes.push("결정 자체가 크게 나쁘진 않았고, 다인팟 런아웃과 상대 핸드 분포가 불리했습니다.");
    }

    const title = `핸드 ${state.handNumber}: ${formatChips(heroNet)}칩`;
    return {
      title,
      handNumber: state.handNumber,
      endType,
      street: state.street,
      net: heroNet,
      winner: winner ? winner.name : "팟 나눔",
      heroHand: heroHand ? handNameText(heroHand.name) : currentHeroHandName(),
      causes: dedupe(causes).slice(0, 4),
      decisions: state.heroDecisionTrail,
      createdAt: new Date().toISOString()
    };
  }

  function bestOpponentSeat() {
    let best = null;
    for (const seat of activeSeats()) {
      if (seat.index === HERO_INDEX) continue;
      const hand = seat.showdownHand || Engine.evaluate(seat.cards.concat(state.board));
      if (!hand) continue;
      if (!best || Engine.compareScores(hand, best.hand) > 0) {
        best = { seat, hand };
      }
    }
    return best ? best.seat : null;
  }

  function recordLoss(report) {
    history.reports.unshift(report);
    history.reports = history.reports.slice(0, MAX_REPORTS);
    updateLeaks(report);
    saveHistory();
    setSidePanel("journal");
  }

  function updateLeaks(report) {
    const leaks = history.leaks;
    leaks.totalLosses = (leaks.totalLosses || 0) + 1;
    if (report.endType === "showdown") leaks.showdownLosses = (leaks.showdownLosses || 0) + 1;
    if (Math.abs(report.net) >= STARTING_STACK * 0.16) leaks.bigPotLosses = (leaks.bigPotLosses || 0) + 1;

    for (const decision of report.decisions) {
      for (const flag of decision.flags) {
        leaks[flag] = (leaks[flag] || 0) + 1;
      }
    }
  }

  function updateOpponentAction(seat, action, amount) {
    if (seat.index === HERO_INDEX || seat.kind !== "AI") return;
    const stats = opponentStats[seat.name] || newOpponentStats(seat.name, seat.profile?.style || "AI");
    stats[action] = (stats[action] || 0) + 1;
    stats.totalActions += 1;
    stats.chipsCommitted += amount || 0;
    opponentStats[seat.name] = stats;
    saveOpponentStats();
  }

  function recordOpponentResults(endType, winner, awards) {
    const winnerNames = new Set();
    if (winner) winnerNames.add(winner.name);
    for (const award of awards || []) {
      for (const winner of award.winners) winnerNames.add(winner.name);
    }

    for (const seat of state.seats) {
      if (seat.index === HERO_INDEX || seat.kind !== "AI" || !seat.inHand) continue;
      const stats = opponentStats[seat.name] || newOpponentStats(seat.name, seat.profile?.style || "AI");
      stats.hands += 1;
      stats.net += seat.stack - seat.handStartStack;
      if (endType === "showdown" && !seat.folded) stats.showdowns += 1;
      if (winnerNames.has(seat.name)) stats.wins += 1;
      stats.lastSeen = Date.now();
      opponentStats[seat.name] = stats;
    }
    saveOpponentStats();
  }

  function newOpponentStats(name, style) {
    return {
      name,
      style,
      hands: 0,
      wins: 0,
      showdowns: 0,
      folds: 0,
      calls: 0,
      checks: 0,
      bets: 0,
      raises: 0,
      totalActions: 0,
      chipsCommitted: 0,
      net: 0,
      lastSeen: 0
    };
  }

  function loadOpponentStats() {
    const defaults = Object.fromEntries(
      AI_PROFILES.map((profile) => [profile.name, newOpponentStats(profile.name, profile.style)])
    );
    try {
      const parsed = JSON.parse(storageGet(OPPONENT_STATS_STORAGE_KEY));
      if (parsed && typeof parsed === "object") {
        for (const [name, stats] of Object.entries(parsed)) {
          if (!stats || typeof stats !== "object") continue;
          defaults[name] = {
            ...newOpponentStats(name, stats.style || defaults[name]?.style || "AI"),
            ...Object.fromEntries(
              Object.entries(newOpponentStats(name, stats.style || "AI")).map(([key, fallback]) => [
                key,
                key === "name" || key === "style"
                  ? (typeof stats[key] === "string" ? stats[key] : fallback)
                  : key === "net"
                    ? finiteNumber(stats[key], fallback)
                    : safeNonNegative(stats[key], fallback)
              ])
            )
          };
        }
      }
    } catch {
      // Ignore broken opponent stats and start a new read.
    }
    return defaults;
  }

  function saveOpponentStats() {
    storageSet(OPPONENT_STATS_STORAGE_KEY, JSON.stringify(opponentStats));
  }

  function buildReplay(endType, winner, awards, heroNet) {
    const hero = state.seats[HERO_INDEX];
    const activeAtEnd = state.seats.filter((seat) => seat.inHand && !seat.folded);
    const winners = awards?.length
      ? [...new Set(awards.flatMap((award) => award.winners.map((seat) => seat.name)))]
      : winner ? [winner.name] : [];
    return {
      id: `${Date.now()}-${state.handNumber}`,
      handNumber: state.handNumber,
      createdAt: new Date().toISOString(),
      endType,
      street: state.street,
      heroNet,
      heroCards: hero.cards.map(cardText),
      board: state.board.map(cardText),
      winners,
      result: state.tableEvent?.title || (winner ? `${winner.name} 승리` : "핸드 종료"),
      detail: state.tableEvent?.detail || "",
      heroHand: currentHeroHandName(),
      coach: replayCoachText(endType, winner, awards, heroNet),
      shownHands: activeAtEnd.map((seat) => ({
        name: seat.name,
        cards: seat.cards.map(cardText),
        hand: seat.showdownHand ? handNameText(seat.showdownHand.name) : ""
      })),
      actions: state.handActions.slice(-24)
    };
  }

  function replayCoachText(endType, winner, awards, heroNet) {
    const hero = state.seats[HERO_INDEX];
    const flagged = state.heroDecisionTrail.filter((decision) => decision.flags.length > 0);
    const lastFlag = flagged[flagged.length - 1];
    if (heroNet < 0 && lastFlag) {
      return `핵심 복기: ${streetLabel(lastFlag.street)} ${decisionActionLabel(lastFlag.action)}에서 ${decisionFlagText(lastFlag.flags[0])}`;
    }
    if (heroNet < 0 && endType === "showdown") {
      const bestOpponent = bestOpponentSeat();
      const handText = bestOpponent?.showdownHand ? handNameText(bestOpponent.showdownHand.name) : "상대 강한 족보";
      return `쇼다운 패배: ${bestOpponent?.name || "상대"}의 ${handText}에 잡혔습니다. 큰 팟에서는 승률 우위가 더 필요합니다.`;
    }
    if (heroNet < 0 && hero.folded) {
      return "폴드 패배: 압박을 받는 지점에서 MDF와 팟오즈를 같이 확인하세요.";
    }
    if (heroNet > 0) {
      return "수익 핸드: 이긴 판도 사이징이 작았는지, 더 받을 수 있었는지 확인하세요.";
    }
    return winner ? `${winner.name}이 팟을 가져갔습니다. 액션 순서와 포지션을 다시 확인하세요.` : "액션 순서와 팟 크기 변화를 복기하세요.";
  }

  function decisionActionLabel(action) {
    if (action === "fold") return "폴드";
    if (action === "call") return "콜";
    if (action === "raise") return "레이즈";
    return action || "결정";
  }

  function decisionFlagText(flag) {
    if (flag === "weak-preflop-entry") return "프리플랍 진입 범위가 너무 넓었습니다.";
    if (flag === "loose-call") return "팟오즈 대비 콜이 느슨했습니다.";
    if (flag === "thin-raise") return "레이즈 근거가 얇았습니다.";
    if (flag === "overfold") return "방어해야 할 가격에서 너무 쉽게 접었습니다.";
    if (flag === "big-risk-low-equity") return "큰 팟에서 승률 우위가 부족했습니다.";
    return "결정 근거가 약했습니다.";
  }

  function recordReplay(replay) {
    if (!replay) return;
    replays.unshift(replay);
    replays.splice(MAX_REPLAYS);
    selectedReplayId = replay.id;
    saveReplays();
  }

  function loadReplays() {
    try {
      const parsed = JSON.parse(storageGet(REPLAY_STORAGE_KEY));
      if (Array.isArray(parsed)) return parsed.filter((replay) => replay && replay.id).slice(0, MAX_REPLAYS);
    } catch {
      // Ignore broken replay state and start fresh.
    }
    return [];
  }

  function saveReplays() {
    storageSet(REPLAY_STORAGE_KEY, JSON.stringify(replays.slice(0, MAX_REPLAYS)));
  }

  function loadHistory() {
    try {
      const parsed = JSON.parse(storageGet(LOSS_STORAGE_KEY));
      if (parsed && Array.isArray(parsed.reports) && parsed.leaks) return parsed;
    } catch {
      // Ignore broken local history and start a new journal.
    }
    return { reports: [], leaks: {} };
  }

  function loadBankroll() {
    try {
      const parsed = JSON.parse(storageGet(BANKROLL_STORAGE_KEY));
      if (parsed && Number.isFinite(parsed.balance)) {
        const balance = safeNonNegative(parsed.balance, INITIAL_BANKROLL);
        return {
          balance,
          bestBankroll: Math.max(balance, safeNonNegative(parsed.bestBankroll, balance)),
          tableProfit: finiteNumber(parsed.tableProfit, 0),
          totalBuyIns: safeNonNegative(parsed.totalBuyIns, 0),
          bustouts: safeNonNegative(parsed.bustouts, 0),
          dailyGrants: safeNonNegative(parsed.dailyGrants, 0),
          claimedGrantKeys: Array.isArray(parsed.claimedGrantKeys)
            ? recentGrantKeys(parsed.claimedGrantKeys.filter((key) => typeof key === "string"))
            : []
        };
      }
    } catch {
      // Ignore broken bankroll state and start a new challenge ledger.
    }
    return {
      balance: INITIAL_BANKROLL,
      bestBankroll: INITIAL_BANKROLL,
      tableProfit: 0,
      totalBuyIns: 0,
      bustouts: 0,
      dailyGrants: 0,
      claimedGrantKeys: []
    };
  }

  function loadPlayerStats() {
    const defaults = {
      hands: 0,
      vpipHands: 0,
      pfrHands: 0,
      flopsSeen: 0,
      facedBets: 0,
      foldsFacingBet: 0,
      callsFacingBet: 0,
      raisesFacingBet: 0,
      aggressiveActions: 0,
      passiveActions: 0,
      bigRiskHands: 0,
      net: 0,
      lastUpdated: 0
    };

    try {
      const parsed = JSON.parse(storageGet(PLAYER_STATS_STORAGE_KEY));
      if (parsed && typeof parsed === "object") {
        return Object.fromEntries(
          Object.entries(defaults).map(([key, value]) => [
            key,
            key === "net" ? finiteNumber(parsed[key], value) : safeNonNegative(parsed[key], value)
          ])
        );
      }
    } catch {
      // Ignore broken player stats and start a new read.
    }
    return defaults;
  }

  function saveHistory() {
    storageSet(LOSS_STORAGE_KEY, JSON.stringify(history));
  }

  function saveBankroll() {
    storageSet(BANKROLL_STORAGE_KEY, JSON.stringify(bankroll));
    queueServerLedgerSave();
  }

  function savePlayerStats() {
    storageSet(PLAYER_STATS_STORAGE_KEY, JSON.stringify(playerStats));
  }

  function clearLossHistory() {
    history.reports = [];
    history.leaks = {};
    saveHistory();
    renderAnalysis();
  }

  function amountToCall(seat) {
    return Math.max(0, state.currentBet - seat.bet);
  }

  function minimumRaiseTarget(seat) {
    if (state.currentBet === 0) return Math.min(seat.bet + seat.stack, BIG_BLIND);
    return Math.min(seat.bet + seat.stack, state.currentBet + state.minRaise);
  }

  function roundToStep(value) {
    return Math.round(Number(value) / CHIP_STEP) * CHIP_STEP;
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function finiteNumber(value, fallback) {
    return Number.isFinite(value) ? value : fallback;
  }

  function safeNonNegative(value, fallback) {
    return Number.isFinite(value) && value >= 0 ? value : fallback;
  }

  function render() {
    renderSeats();
    renderCards(elements.communityCards, state.board, true, 5);
    elements.dealerSeat.textContent = state.seats[state.dealerIndex]?.name || "-";
    elements.pot.textContent = formatChips(state.pot);
    elements.street.textContent = STREET_NAMES[state.street] || state.street;
    elements.activeCount.textContent = `${activeSeats().length} / ${TABLE_SIZE}`;
    elements.statusLine.textContent = statusText();
    renderTableEvent();
    elements.handName.textContent = currentHeroHandName();
    elements.decisionNote.textContent = decisionText();
    renderBankroll();
    renderGtoPanel();
    renderControls();
    renderTableTalk();
    renderAnalysis();
    renderReplayPanel();
    renderLog();
  }

  function renderTableEvent() {
    const event = state.tableEvent;
    if (!event) {
      elements.tableEvent.hidden = true;
      elements.eventPanel.className = "event-panel";
      elements.eventTitle.textContent = "새 핸드 준비";
      elements.eventDetail.textContent = "폴드, 승자, 획득 칩이 여기에 바로 표시됩니다.";
      return;
    }

    const kind = event.kind || "info";
    const showOnTable = kind === "win" || kind === "fold";
    elements.tableEvent.hidden = !showOnTable;
    elements.tableEvent.className = `table-event ${kind}`;
    elements.tableEventKicker.textContent = eventKicker(kind);
    elements.tableEventTitle.textContent = event.title;
    elements.tableEventDetail.textContent = event.detail || "";

    elements.eventPanel.className = `event-panel ${kind}`;
    elements.eventTitle.textContent = event.title;
    elements.eventDetail.textContent = event.detail || "";
  }

  function renderBankroll() {
    const hero = state.seats[HERO_INDEX];
    const tableStack = state.matchActive ? hero.stack : 0;
    const totalExposure = bankroll.balance + tableStack;
    const grantReady = dailyGrantAvailable();

    elements.bankroll.textContent = formatChips(bankroll.balance);
    elements.tableStack.textContent = formatChips(tableStack);
    elements.riskState.textContent = bankroll.balance < TABLE_BUY_IN
      ? (grantReady ? "지급 가능" : `다음 ${formatGrantClock(nextGrantAt())}`)
      : `총 ${formatChips(totalExposure)}`;
    renderLedgerStateOnly();

    if (bankroll.balance < TABLE_BUY_IN && grantReady) {
      elements.bankrollNote.textContent = `지급 ${formatChips(DAILY_GRANT_AMOUNT)} 가능. 새 바이인을 누르면 시작합니다.`;
    } else if (bankroll.balance < TABLE_BUY_IN) {
      elements.bankrollNote.textContent = `바이인 부족. 다음 지급은 ${formatGrantDateTime(nextGrantAt())}입니다.`;
    } else if (state.matchActive) {
      elements.bankrollNote.textContent = "테이블 스택은 핸드 종료 전까지 위험에 노출됩니다.";
    } else {
      elements.bankrollNote.textContent = `하루 지급 ${formatGrantSchedule()} 각 1회. 이기면 계속 플레이.`;
    }

    elements.newMatch.disabled = (state.matchActive && !state.handOver) ||
      (!state.matchActive && bankroll.balance < TABLE_BUY_IN && !grantReady);
    elements.newMatch.textContent = state.matchActive ? "정산 후 새 바이인" : "새 바이인";
  }

  function renderGtoPanel() {
    const rates = playerStatRates();
    elements.tableImage.textContent = tableImageText(rates);
    elements.statVpip.textContent = playerStats.hands ? percent(rates.vpip) : "-";
    elements.statPfr.textContent = playerStats.hands ? percent(rates.pfr) : "-";
    elements.statFold.textContent = playerStats.facedBets ? percent(rates.foldToBet) : "-";
    elements.gtoExploit.textContent = exploitReadText(rates);
    elements.solverNote.textContent = solverPressureNote(rates);
  }

  function playerStatRates() {
    return {
      vpip: playerStats.hands ? playerStats.vpipHands / playerStats.hands : 0,
      pfr: playerStats.hands ? playerStats.pfrHands / playerStats.hands : 0,
      foldToBet: playerStats.facedBets ? playerStats.foldsFacingBet / playerStats.facedBets : 0,
      callVsBet: playerStats.facedBets ? playerStats.callsFacingBet / playerStats.facedBets : 0,
      raiseVsBet: playerStats.facedBets ? playerStats.raisesFacingBet / playerStats.facedBets : 0,
      aggression: (playerStats.aggressiveActions + playerStats.passiveActions)
        ? playerStats.aggressiveActions / (playerStats.aggressiveActions + playerStats.passiveActions)
        : 0
    };
  }

  function tableImageText(rates) {
    if (playerStats.hands < 5) return `읽는 중 (${playerStats.hands}/5)`;
    if (rates.vpip > 0.42 && rates.pfr < 0.18) return "루즈 패시브";
    if (rates.vpip > 0.38 && rates.pfr >= 0.24) return "공격적 루즈";
    if (rates.vpip < 0.18 && rates.foldToBet > 0.55) return "압박에 약함";
    if (rates.vpip < 0.23 && rates.pfr >= 0.16) return "타이트 공격형";
    if (rates.callVsBet > 0.48) return "콜 과다";
    return "균형 테스트";
  }

  function exploitReadText(rates) {
    if (playerStats.hands < 5) return "표본 수집";
    if (rates.foldToBet > 0.58) return "블러프 압박";
    if (rates.callVsBet > 0.48) return "얇은 밸류";
    if (rates.vpip > 0.4 && rates.pfr < 0.18) return "넓은 고립";
    if (rates.raiseVsBet > 0.22) return "트랩 강화";
    return "혼합 GTO";
  }

  function solverPressureNote(rates) {
    const hero = state.seats[HERO_INDEX];
    if (!state.matchActive) {
      return "AI의 플레이 읽기는 계속 누적됩니다. 이기면 계속 도전할 수 있고, 파산하면 다음 지급 시간을 기다려야 합니다.";
    }
    if (state.actorIndex !== HERO_INDEX || state.handOver || !canAct(hero)) {
      return playerStats.hands < 5
        ? "AI가 아직 당신의 플레이 표본을 모으는 중입니다."
        : `AI는 현재 당신을 '${tableImageText(rates)}'로 보고 사이징과 빈도를 조정합니다.`;
    }

    const toCall = amountToCall(hero);
    const opponents = Math.max(1, activeSeats().length - 1);
    const equity = Engine.estimateEquityMulti(hero.cards, state.board, [], opponents, 300);
    if (toCall > 0) {
      const mdf = state.pot / Math.max(state.pot + toCall, 1);
      const potOdds = toCall / Math.max(state.pot + toCall, 1);
      return `압박 상황: MDF ${percent(mdf)}, 팟오즈 ${percent(potOdds)}, 내 추정 승률 ${percent(equity)}. AI는 '${exploitReadText(rates)}' 성향을 노릴 수 있습니다.`;
    }
    return `상대 베팅 없음. 내 추정 승률 ${percent(equity)}, 남은 상대 ${opponents}명. 자동 베팅보다 레인지 관리가 중요합니다.`;
  }

  function renderSeats() {
    elements.seatLayer.replaceChildren();
    for (const seat of state.seats) {
      const node = document.createElement("article");
      node.className = [
        "table-seat",
        `pos-${seat.index}`,
        seat.index === HERO_INDEX ? "hero" : "",
        state.actorIndex === seat.index ? "actor" : "",
        seat.folded ? "folded" : "",
        seat.allIn && !seat.folded ? "all-in" : ""
      ].filter(Boolean).join(" ");

      const visible = seat.index === HERO_INDEX || (state.handOver && seat.inHand && !seat.folded);
      const roleBadges = [
        seat.dealer ? `<span class="badge">${roleBadgeLabel("D")}</span>` : "",
        seat.role && seat.role !== "D" ? `<span class="badge role">${roleBadgeLabel(seat.role)}</span>` : "",
        seat.allIn && !seat.folded ? `<span class="badge role">올인</span>` : ""
      ].join("");

      const top = document.createElement("div");
      top.className = "seat-top";
      top.innerHTML = `
        <div>
          <div class="seat-name">${seat.name}</div>
          <div class="seat-kind">${seat.kind}</div>
        </div>
        <div class="seat-badges">${roleBadges}</div>
      `;

      const cards = document.createElement("div");
      cards.className = "cards";
      renderCards(cards, seat.cards, visible, 2);

      const stack = document.createElement("div");
      stack.className = "seat-stack";
      stack.textContent = formatChips(seat.stack);

      const action = document.createElement("div");
      action.className = "seat-action";
      action.textContent = seatActionText(seat);

      const talk = document.createElement("div");
      talk.className = "seat-talk";
      talk.textContent = seat.lastTalk;
      talk.hidden = !seat.lastTalk;

      node.append(top, cards, stack, action, talk);
      elements.seatLayer.appendChild(node);
    }
  }

  function seatActionText(seat) {
    if (!seat.inHand) return "대기";
    if (seat.folded) return "폴드";
    if (seat.bet > 0) return `${seat.lastAction || "베팅"} · ${formatChips(seat.bet)}`;
    if (seat.lastAction) return seat.lastAction;
    if (seat.allIn) return "올인";
    return "";
  }

  function renderCards(container, cards, visible, slots = cards.length) {
    container.replaceChildren();
    for (let i = 0; i < slots; i += 1) {
      const card = cards[i];
      const node = document.createElement("div");
      node.className = "card";
      if (!card) {
        node.classList.add("empty");
      } else if (!visible) {
        node.classList.add("back");
        node.innerHTML = `<span class="back-mark">♠</span>`;
      } else {
        const rank = displayRankLabel(card.rank);
        const suit = Engine.suitLabel(card.suit);
        node.setAttribute("aria-label", `${rank} ${SUIT_NAMES[card.suit] || ""}`.trim());
        node.classList.add(card.suit === "h" || card.suit === "d" ? "red" : "black");
        node.innerHTML = `
          <span class="corner top"><b>${rank}</b><i>${suit}</i></span>
          <strong class="pip">${suit}</strong>
          <span class="corner bottom"><b>${rank}</b><i>${suit}</i></span>
        `;
      }
      container.appendChild(node);
    }
  }

  function renderControls() {
    const hero = state.seats[HERO_INDEX];
    const userTurn = state.actorIndex === HERO_INDEX && !state.handOver && !state.thinking && canAct(hero);
    const toCall = amountToCall(hero);
    elements.foldButton.disabled = !userTurn || toCall === 0;
    elements.callButton.disabled = !userTurn;
    elements.callButton.textContent = toCall > 0 ? `콜 ${formatChips(toCall)}` : "체크";

    const maxBet = hero.bet + hero.stack;
    const minTarget = minimumRaiseTarget(hero);
    const canRaise = userTurn && hero.stack > 0 && maxBet >= minTarget && minTarget > hero.bet;
    elements.raiseSlider.disabled = !canRaise;
    elements.raiseButton.disabled = !canRaise;
    elements.raiseSlider.min = String(canRaise ? minTarget : 0);
    elements.raiseSlider.max = String(canRaise ? maxBet : 0);
    elements.raiseSlider.step = String(CHIP_STEP);
    if (canRaise) {
      const current = clamp(Number(elements.raiseSlider.value) || minTarget, minTarget, maxBet);
      elements.raiseSlider.value = String(roundToStep(current));
    } else {
      elements.raiseSlider.value = "0";
    }
    updateRaiseOutput();
    elements.nextHand.hidden = !state.handOver || !state.matchActive || hero.stack < BIG_BLIND;
  }

  function updateRaiseOutput() {
    const value = Number(elements.raiseSlider.value) || 0;
    elements.raiseOutput.textContent = value > 0 ? formatChips(value) : "-";
  }

  function renderAnalysis() {
    elements.lossJournal.replaceChildren();
    if (history.reports.length === 0) {
      const item = document.createElement("li");
      item.textContent = "아직 기록된 패배가 없습니다.";
      elements.lossJournal.appendChild(item);
    } else {
      for (const report of history.reports.slice(0, 8)) {
        const item = document.createElement("li");
        const title = localizeLegacyText(report.title || "핸드 기록");
        const causes = Array.isArray(report.causes) ? report.causes.map(localizeLegacyText).join(" ") : "";
        item.textContent = `${title}: ${causes}`.trim();
        elements.lossJournal.appendChild(item);
      }
    }

    elements.weaknessList.replaceChildren();
    for (const text of weaknessTexts()) {
      const item = document.createElement("li");
      item.textContent = text;
      elements.weaknessList.appendChild(item);
    }

    renderOpponentReports();
  }

  function renderOpponentReports() {
    elements.opponentReportList.replaceChildren();
    const heading = document.createElement("div");
    heading.className = "opponent-heading";
    heading.innerHTML = `<span class="muted">상대별 리포트</span><strong>AI 읽기</strong>`;
    elements.opponentReportList.appendChild(heading);

    for (const profile of AI_PROFILES) {
      const stats = opponentStats[profile.name] || newOpponentStats(profile.name, profile.style);
      const item = document.createElement("article");
      item.className = "opponent-report";
      const aggression = stats.totalActions ? (stats.bets + stats.raises) / stats.totalActions : 0;
      const foldRate = stats.totalActions ? stats.folds / stats.totalActions : 0;
      item.innerHTML = `
        <div>
          <strong>${profile.name}</strong>
          <span>${opponentStyleLabel(profile.style)}</span>
        </div>
        <p>${opponentReadText(stats, aggression, foldRate)}</p>
        <small>핸드 ${stats.hands} · 공격 ${percent(aggression)} · 폴드 ${percent(foldRate)} · 순칩 ${formatSignedChips(stats.net)}</small>
      `;
      elements.opponentReportList.appendChild(item);
    }
  }

  function renderReplayPanel() {
    elements.replayList.replaceChildren();
    const selected = replays.find((replay) => replay.id === selectedReplayId) || replays[0] || null;
    if (selected && selected.id !== selectedReplayId) selectedReplayId = selected.id;

    if (!selected) {
      elements.replayView.innerHTML = `<p>핸드가 끝나면 최근 ${MAX_REPLAYS}개 복기 기록이 여기에 쌓입니다.</p>`;
      const item = document.createElement("li");
      item.className = "quiet";
      item.textContent = "아직 저장된 리플레이가 없습니다.";
      elements.replayList.appendChild(item);
      return;
    }

    const replayActions = Array.isArray(selected.actions)
      ? selected.actions.map((action) => `
        <li>
          <span>${action.street ? streetLabel(action.street) : "-"} · 팟 ${formatChips(action.pot || 0)}</span>
          <strong>${localizeLegacyText(action.message)}</strong>
        </li>
      `).join("")
      : "";

    elements.replayView.innerHTML = `
      <div class="replay-title">
        <span class="muted">선택된 핸드</span>
        <strong>핸드 ${selected.handNumber}: ${formatSignedChips(selected.heroNet)}</strong>
      </div>
      <div class="replay-cards">
        <span>내 패 ${selected.heroCards.join(" ") || "-"}</span>
        <span>보드 ${selected.board.join(" ") || "프리플랍 종료"}</span>
      </div>
      <p>${localizeLegacyText(selected.result)} · ${localizeLegacyText(selected.detail || selected.heroHand || "")}</p>
      <p class="replay-coach">${localizeLegacyText(selected.coach || "액션 순서와 팟 크기 변화를 복기하세요.")}</p>
      <ol class="replay-actions">${replayActions || "<li><span>-</span><strong>저장된 액션이 없습니다.</strong></li>"}</ol>
    `;

    for (const replay of replays.slice(0, MAX_REPLAYS)) {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.replayId = replay.id;
      button.className = replay.id === selected.id ? "active" : "";
      button.innerHTML = `
        <strong>핸드 ${replay.handNumber} · ${formatSignedChips(replay.heroNet)}</strong>
        <span>${replay.heroCards.join(" ")} / ${replay.board.join(" ") || "보드 없음"}</span>
      `;
      item.appendChild(button);
      elements.replayList.appendChild(item);
    }
  }

  function handleReplayClick(event) {
    const button = event.target.closest("[data-replay-id]");
    if (!button) return;
    selectedReplayId = button.dataset.replayId;
    renderReplayPanel();
  }

  function renderTableTalk() {
    elements.tableTalk.replaceChildren();
    if (state.tableTalk.length === 0) {
      const item = document.createElement("li");
      item.className = "quiet";
      item.textContent = "AI가 액션할 때 말이 올라옵니다. 진실일 수도, 유도일 수도 있습니다.";
      elements.tableTalk.appendChild(item);
      return;
    }

    for (const entry of state.tableTalk.slice(0, 8)) {
      const item = document.createElement("li");
      const speaker = document.createElement("strong");
      const text = document.createElement("span");
      speaker.textContent = localizeLegacyText(entry.speaker);
      text.textContent = localizeLegacyText(entry.text);
      item.append(speaker, text);
      elements.tableTalk.appendChild(item);
    }
  }

  function weaknessTexts() {
    const leaks = history.leaks;
    if (!leaks.totalLosses) return ["패배 기록이 쌓이면 반복되는 문제를 여기서 요약합니다."];

    const texts = [`기록된 패배 ${leaks.totalLosses}회, 쇼다운 패배 ${leaks.showdownLosses || 0}회.`];
    if (leaks["weak-preflop-entry"]) texts.push(`약한 프리플랍 진입 ${leaks["weak-preflop-entry"]}회.`);
    if (leaks["loose-call"]) texts.push(`승률보다 팟오즈가 나쁜 콜 ${leaks["loose-call"]}회.`);
    if (leaks["thin-raise"]) texts.push(`다인팟에서 얇은 레이즈 ${leaks["thin-raise"]}회.`);
    if (leaks["overfold"]) texts.push(`수익성 있는 콜 후보를 접은 폴드 ${leaks["overfold"]}회.`);
    if (leaks["big-risk-low-equity"]) texts.push(`낮은 승률로 큰 칩을 건 상황 ${leaks["big-risk-low-equity"]}회.`);
    if (leaks.bigPotLosses) texts.push(`큰 팟 손실 ${leaks.bigPotLosses}회. 큰 팟에서는 더 강한 범위로 좁히는 편이 좋습니다.`);
    return texts.slice(0, 5);
  }

  function renderLog() {
    elements.handLog.replaceChildren();
    for (const entry of state.log.slice(-10).reverse()) {
      const item = document.createElement("li");
      item.textContent = localizeLegacyText(entry);
      elements.handLog.appendChild(item);
    }
  }

  function currentHeroHandName() {
    const hero = state.seats[HERO_INDEX];
    const hand = Engine.evaluate(hero.cards.concat(state.board));
    return hand ? handNameText(hand.name) : "프리플랍";
  }

  function decisionText() {
    const hero = state.seats[HERO_INDEX];
    if (state.challengeMessage) return state.challengeMessage;
    if (!state.matchActive && bankroll.balance < TABLE_BUY_IN && !dailyGrantAvailable()) {
      return `다음 지급은 ${formatGrantDateTime(nextGrantAt())}입니다.`;
    }
    if (!state.matchActive && dailyGrantAvailable()) {
      return `이번 지급 ${formatChips(DAILY_GRANT_AMOUNT)}을 받을 수 있습니다.`;
    }
    if (!state.matchActive) return `새 바이인은 ${formatChips(TABLE_BUY_IN)}입니다.`;
    if (state.handOver) return "핸드가 끝났습니다.";
    if (state.actorIndex !== HERO_INDEX || !canAct(hero)) return "차례를 기다리는 중입니다.";
    const toCall = amountToCall(hero);
    const opponents = Math.max(1, activeSeats().length - 1);
    const equity = Engine.estimateEquityMulti(hero.cards, state.board, [], opponents, 260);
    const potOdds = toCall > 0 ? toCall / Math.max(state.pot + toCall, 1) : 0;
    const chart = state.street === "preflop" ? preflopChart(hero.cards, hero) : null;
    if (chart) {
      const pressure = toCall > 0 ? `팟오즈 ${percent(potOdds)}, ` : "";
      return `차트 ${chart.display} · ${chart.label}. ${pressure}승률 ${percent(equity)}.`;
    }
    if (toCall > 0) {
      return `추정 승률 ${percent(equity)}, 팟오즈 ${percent(potOdds)}.`;
    }
    return `추정 승률 ${percent(equity)}. 체크 또는 밸류 베팅 판단 구간입니다.`;
  }

  function statusText() {
    if (state.challengeMessage) return state.challengeMessage;
    if (!state.matchActive && bankroll.balance < TABLE_BUY_IN && !dailyGrantAvailable()) return "다음 지급 시간을 기다리는 중입니다.";
    if (!state.matchActive) return "새 바이인을 누르면 챌린지를 시작합니다.";
    if (state.handOver) return "핸드가 끝났습니다.";
    if (state.thinking && state.actorIndex !== null) return `${state.seats[state.actorIndex].name} 생각 중...`;
    if (state.actorIndex === HERO_INDEX) return "당신 차례입니다.";
    if (state.actorIndex !== null) return `${state.seats[state.actorIndex].name} 차례입니다.`;
    return "";
  }

  function streetLabel(street) {
    return STREET_NAMES[street] || street;
  }

  function setTableEvent(kind, title, detail = "") {
    state.tableEvent = { kind, title, detail };
  }

  function setShowdownEvent(winners, awards) {
    if (!awards.length) {
      setTableEvent("win", "쇼다운 종료", "가져갈 팟이 없습니다.");
      return;
    }

    const winnerNames = winners.length
      ? winners.map((seat) => seat.name).join(", ")
      : awards.flatMap((award) => award.winners).map((seat) => seat.name).join(", ");
    const bestHand = winners[0]?.showdownHand ? ` 최고 족보 ${handNameText(winners[0].showdownHand.name)}.` : "";
    setTableEvent("win", `${winnerNames} 승리`, `${awardDistributionText(awards)}.${bestHand}`);
  }

  function awardDistributionText(awards) {
    const totals = new Map();
    for (const award of awards) {
      const share = Math.floor(award.amount / award.winners.length);
      let remainder = award.amount - share * award.winners.length;
      for (const winner of award.winners) {
        const payout = share + (remainder > 0 ? 1 : 0);
        remainder -= remainder > 0 ? 1 : 0;
        totals.set(winner, (totals.get(winner) || 0) + payout);
      }
    }
    return [...totals.entries()]
      .map(([seat, amount]) => `${seat.name} ${formatChips(amount)} 획득`)
      .join(" · ");
  }

  function eventKicker(kind) {
    if (kind === "win") return "핸드 결과";
    if (kind === "fold") return "폴드";
    if (kind === "action") return "액션";
    return "현재 상황";
  }

  function handNameText(name) {
    return HAND_NAME_LABELS[name] || name || "-";
  }

  function localizeLegacyText(value) {
    let text = String(value || "");
    const replacements = [
      [/Straight Flush/g, "스트레이트 플러시"],
      [/Four of a Kind/g, "포카드"],
      [/Full House/g, "풀 하우스"],
      [/Three of a Kind/g, "트리플"],
      [/Two Pair/g, "투 페어"],
      [/One Pair/g, "원 페어"],
      [/High Card/g, "하이 카드"],
      [/Straight/g, "스트레이트"],
      [/Flush/g, "플러시"],
      [/Final Boss/g, "강준"],
      [/Value Pro/g, "시현"],
      [/Cold 4Bet/g, "도윤"],
      [/River Ace/g, "하린"],
      [/Solver Max/g, "서준"],
      [/Range Bot/g, "민재"],
      [/AI Pro/g, "진우"],
      [/\bPreflop\b/g, "프리플랍"],
      [/\bFlop\b/g, "플랍"],
      [/\bTurn\b/g, "턴"],
      [/\bRiver\b/g, "리버"],
      [/\bShowdown\b/g, "쇼다운"],
      [/\bHand (\d+): ([+-]?[0-9,]+) chips\b/g, "핸드 $1: $2칩"],
      [/\bchips\b/g, "칩"],
      [/\bfolds\b/g, "폴드"],
      [/\bchecks\b/g, "체크"],
      [/\bcalls\b/g, "콜"],
      [/\bbets\b/g, "베팅"],
      [/\braises to\b/g, "레이즈"],
      [/\bwins\b/g, "획득"],
      [/\bwin\b/g, "획득"]
    ];
    for (const [pattern, replacement] of replacements) {
      text = text.replace(pattern, replacement);
    }
    return text;
  }

  function displayRankLabel(rank) {
    return rank === 10 ? "10" : Engine.rankLabel(rank);
  }

  function blindLabel(role) {
    if (role === "SB") return "스몰 블라인드";
    if (role === "BB") return "빅 블라인드";
    if (role === "D") return "버튼";
    return role || "";
  }

  function roleBadgeLabel(role) {
    if (role === "SB") return "스몰";
    if (role === "BB") return "빅";
    if (role === "D") return "버튼";
    return role || "";
  }

  function cardText(card) {
    return `${displayRankLabel(card.rank)}${Engine.suitLabel(card.suit)}`;
  }

  function formatSignedChips(value) {
    const amount = Number(value) || 0;
    if (amount > 0) return `+${formatChips(amount)}`;
    if (amount < 0) return `-${formatChips(Math.abs(amount))}`;
    return "0";
  }

  function opponentStyleLabel(style) {
    if (style.includes("solver")) return "솔버 압박형";
    if (style.includes("range")) return "레인지 리더";
    if (style.includes("trapper")) return "리버 트랩형";
    if (style.includes("bully")) return "프리플랍 압박형";
    if (style.includes("value")) return "밸류 중심";
    if (style.includes("mixed")) return "혼합 전략";
    return "균형형";
  }

  function opponentReadText(stats, aggression, foldRate) {
    if (stats.hands < 3) return "아직 표본이 적습니다. 쇼다운과 큰 팟을 더 봐야 합니다.";
    if (aggression > 0.42 && foldRate < 0.26) return "공격 빈도가 높고 쉽게 내려놓지 않습니다. 약한 드로우 콜은 조심해야 합니다.";
    if (aggression > 0.42) return "압박을 자주 씁니다. 좋은 핸드는 체크레이즈보다 직접 밸류를 받는 쪽이 낫습니다.";
    if (foldRate > 0.48) return "압박에 꽤 접습니다. 좋은 블러프 후보는 작게 자주 찔러볼 수 있습니다.";
    if (stats.calls > stats.raises + stats.bets) return "콜로 확인하는 빈도가 높습니다. 얇은 밸류를 조금 더 크게 받을 수 있습니다.";
    return "아직 균형적으로 보입니다. 포지션과 보드 텍스처를 먼저 보세요.";
  }

  function log(message) {
    state.log.push(message);
    if (Array.isArray(state.handActions)) {
      state.handActions.push({
        street: state.street,
        pot: state.pot,
        message,
        at: Date.now()
      });
    }
  }

  function formatChips(value) {
    return Number(value).toLocaleString("en-US");
  }

  function percent(value) {
    return `${Math.round(value * 100)}%`;
  }

  function formatGrantClock(date) {
    return date.toLocaleTimeString("ko-KR", {
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function formatGrantDateTime(date) {
    return date.toLocaleString("ko-KR", {
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function formatGrantSchedule() {
    return DAILY_GRANT_HOURS.map((hour) => {
      const date = new Date();
      date.setHours(hour, 0, 0, 0);
      return formatGrantClock(date);
    }).join(", ");
  }

  function dedupe(items) {
    return [...new Set(items)];
  }

  async function copyInviteLink() {
    const base = `${window.location.origin}${window.location.pathname}`;
    const link = window.location.protocol === "file:"
      ? `${window.location.href.split("#")[0]}#access=${ACCESS.key}`
      : `${base}#access=${ACCESS.key}`;
    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable.");
      await navigator.clipboard.writeText(link);
      elements.statusLine.textContent = "초대 링크를 복사했습니다.";
    } catch {
      window.prompt("초대 링크", link);
    }
  }

  if (hasAccess()) {
    unlock();
  } else {
    showAccessScreen();
    renderAnalysis();
  }
})();
