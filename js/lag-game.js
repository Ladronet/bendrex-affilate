/* ============================================================
   BENDREX — Reazione al lag (easter egg della home)
   Caricato solo dopo cinque click o tap ravvicinati sul claim.
   Nessuna dipendenza esterna, nessun dato salvato.
   ============================================================ */
(function () {
  "use strict";

  if (window.BendrexLagGame) return;

  var ATTEMPTS = 5;
  var MAX_VALID_MS = 2000;
  var MIN_VALID = 3;
  var WAIT_MIN = 1000;
  var WAIT_MAX = 4000;
  var NEXT_DELAY = 1000;
  var EARLY_DELAY = 1100;
  var CSS_HREF = "css/lag-game.css";

  var overlay = null;
  var dialog = null;
  var pad = null;
  var stage = null;
  var progress = null;
  var status = null;
  var times = null;
  var result = null;
  var score = null;
  var verdict = null;
  var retry = null;
  var replayButton = null;
  var share = null;
  var copyButton = null;
  var copyStatus = null;
  var lastTrigger = null;
  var timers = [];
  var state = null;
  var cssState = "idle";
  var cssCallbacks = [];

  function now() {
    if (window.performance && typeof window.performance.now === "function") {
      return window.performance.now();
    }
    return Date.now();
  }

  function later(fn, ms) {
    var id = window.setTimeout(fn, ms);
    timers.push(id);
    return id;
  }

  function clearTimers() {
    for (var i = 0; i < timers.length; i += 1) {
      window.clearTimeout(timers[i]);
    }
    timers = [];
  }

  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (typeof text === "string") node.textContent = text;
    return node;
  }

  function loadCss(done) {
    if (cssState === "ready") {
      done();
      return;
    }
    if (cssState === "loading") {
      cssCallbacks.push(done);
      return;
    }

    cssState = "loading";
    cssCallbacks.push(done);

    var link = document.querySelector("link[data-lag-game-css]");
    if (!link) {
      link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = CSS_HREF;
      link.setAttribute("data-lag-game-css", "");
      document.head.appendChild(link);
    }

    var settled = false;
    var settle = function () {
      if (settled) return;
      settled = true;
      cssState = "ready";
      link.removeEventListener("load", settle);
      link.removeEventListener("error", settle);
      var callbacks = cssCallbacks.slice();
      cssCallbacks = [];
      for (var i = 0; i < callbacks.length; i += 1) {
        callbacks[i]();
      }
    };

    if (link.sheet) {
      settle();
      return;
    }
    link.addEventListener("load", settle);
    link.addEventListener("error", settle);
    window.setTimeout(settle, 1500);
  }

  function build() {
    overlay = make("div", "lag-overlay");
    overlay.id = "lag-overlay";
    overlay.hidden = true;

    dialog = make("div", "lag-dialog");
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-labelledby", "lag-title");
    dialog.setAttribute("aria-describedby", "lag-intro lag-help");
    dialog.tabIndex = -1;

    var head = make("div", "lag-head");
    var headings = make("div");
    headings.appendChild(make("p", "lag-kicker", "Minigioco · Bendrex"));
    var title = make("h2", "lag-title", "Reazione al lag");
    title.id = "lag-title";
    headings.appendChild(title);
    head.appendChild(headings);

    var closeTop = make("button", "lag-close", "×");
    closeTop.type = "button";
    closeTop.setAttribute("aria-label", "Chiudi il minigioco");
    closeTop.setAttribute("data-lag-close", "");
    head.appendChild(closeTop);

    var intro = make("p", "lag-intro", "Il lag sta arrivando... clicca appena lo vedi!");
    intro.id = "lag-intro";

    progress = make("p", "lag-progress", "Tentativo 1 di 5");
    progress.id = "lag-progress";

    stage = make("div", "lag-stage");
    pad = make("button", "lag-pad", "Inizia");
    pad.type = "button";
    pad.id = "lag-pad";
    pad.setAttribute("aria-label", "Inizia il minigioco");
    stage.appendChild(pad);

    status = make("p", "lag-status");
    status.id = "lag-status";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.setAttribute("aria-atomic", "true");

    times = make("ol", "lag-times");
    times.id = "lag-times";
    times.setAttribute("aria-label", "Tempi dei tentativi");

    result = make("div", "lag-result");
    result.id = "lag-result";
    result.hidden = true;
    result.tabIndex = -1;

    score = make("p", "lag-score");
    score.id = "lag-score";
    verdict = make("p", "lag-verdict");
    verdict.id = "lag-verdict";
    retry = make("p", "lag-verdict");
    retry.id = "lag-retry";
    retry.hidden = true;
    share = make("p", "lag-share");
    share.id = "lag-share";
    var where = make("p", "lag-where", "Il gioco sta in home: cinque click o tap sul titolo.");

    var actions = make("div", "lag-actions");
    copyButton = make("button", "lag-btn lag-btn-primary", "Copia per Instagram");
    copyButton.type = "button";
    copyButton.setAttribute("data-lag-copy", "");
    replayButton = make("button", "lag-btn", "Rigioca");
    replayButton.type = "button";
    replayButton.setAttribute("data-lag-replay", "");
    var closeBottom = make("button", "lag-btn", "Chiudi");
    closeBottom.type = "button";
    closeBottom.setAttribute("data-lag-close", "");
    actions.appendChild(copyButton);
    actions.appendChild(replayButton);
    actions.appendChild(closeBottom);

    copyStatus = make("p", "lag-copy-status");
    copyStatus.id = "lag-copy-status";
    copyStatus.setAttribute("role", "status");
    copyStatus.setAttribute("aria-live", "polite");
    copyStatus.setAttribute("aria-atomic", "true");

    result.appendChild(score);
    result.appendChild(verdict);
    result.appendChild(retry);
    result.appendChild(share);
    result.appendChild(where);
    result.appendChild(actions);
    result.appendChild(copyStatus);

    var help = make("p", "lag-help", "Nessun dato viene salvato: il gioco vive solo in questa pagina. I tentativi oltre 2000 ms non vengono contati.");
    help.id = "lag-help";

    dialog.appendChild(head);
    dialog.appendChild(intro);
    dialog.appendChild(progress);
    dialog.appendChild(stage);
    dialog.appendChild(status);
    dialog.appendChild(times);
    dialog.appendChild(result);
    dialog.appendChild(help);
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);

    bind();
  }

  function bind() {
    pad.addEventListener("click", onPad);

    var closers = overlay.querySelectorAll("[data-lag-close]");
    for (var i = 0; i < closers.length; i += 1) {
      closers[i].addEventListener("click", close);
    }

    copyButton.addEventListener("click", copyShare);
    overlay.querySelector("[data-lag-replay]").addEventListener("click", replay);
    document.addEventListener("keydown", onDocKey);
  }

  function focusables() {
    var nodes = dialog.querySelectorAll(
      "button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])"
    );
    return Array.prototype.filter.call(nodes, function (node) {
      return node.offsetParent !== null && node.getClientRects().length > 0;
    });
  }

  function onDocKey(event) {
    if (!overlay || overlay.hidden) return;

    if (event.key === "Escape" || event.key === "Esc") {
      event.preventDefault();
      close();
      return;
    }

    if (event.key !== "Tab") return;

    var items = focusables();
    if (!items.length) {
      event.preventDefault();
      pad.focus();
      return;
    }

    var first = items[0];
    var last = items[items.length - 1];
    var active = document.activeElement;

    if (event.shiftKey) {
      if (active === first || !dialog.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last || !dialog.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  }

  function resetGame() {
    clearTimers();
    state = {
      phase: "idle",
      attempt: 1,
      times: [],
      signalAt: 0,
      average: 0
    };
    pad.textContent = "Preparati…";
    pad.className = "lag-pad";
    pad.setAttribute("aria-label", "Preparati: il lag sta per arrivare");
    progress.textContent = "Tentativo 1 di 5";
    status.textContent = "";
    times.textContent = "";
    result.hidden = true;
    result.tabIndex = -1;
    stage.hidden = false;
    score.hidden = false;
    verdict.hidden = false;
    retry.hidden = true;
    share.hidden = false;
    copyButton.hidden = false;
    copyButton.disabled = false;
    replayButton.textContent = "Rigioca";
    score.textContent = "";
    verdict.textContent = "";
    retry.textContent = "";
    share.textContent = "";
    copyStatus.textContent = "";
  }

  function startWait() {
    if (!state || state.phase === "result") return;
    clearTimers();
    state.phase = "waiting";
    pad.textContent = "Attendi…";
    pad.className = "lag-pad is-waiting";
    pad.setAttribute("aria-label", "Attendi il segnale LAG, non cliccare ancora");
    progress.textContent = "Tentativo " + state.attempt + " di 5";
    status.textContent = "Il lag sta arrivando...";
    var delay = WAIT_MIN + Math.round(Math.random() * (WAIT_MAX - WAIT_MIN));
    state.waitTimer = later(showSignal, delay);
  }

  function showSignal() {
    if (!state || state.phase !== "waiting" || overlay.hidden) return;
    state.phase = "signal";
    state.signalAt = now();
    pad.textContent = "LAG";
    pad.className = "lag-pad is-signal";
    pad.setAttribute("aria-label", "LAG: clicca ora");
    status.textContent = "LAG! Clicca ora.";
    state.signalTimer = later(function () {
      if (state && state.phase === "signal") missedSignal();
    }, MAX_VALID_MS);
    if (document.activeElement !== pad) {
      try {
        pad.focus({ preventScroll: true });
      } catch (error) {
        pad.focus();
      }
    }
  }

  function onPad() {
    if (!state || !overlay || overlay.hidden) return;
    if (state.phase === "idle") {
      startWait();
    } else if (state.phase === "waiting") {
      tooEarly();
    } else if (state.phase === "signal") {
      recordTime();
    }
  }

  function tooEarly() {
    clearTimers();
    state.phase = "early";
    pad.textContent = "Troppo presto";
    pad.className = "lag-pad is-early";
    pad.setAttribute("aria-label", "Troppo presto. Il tentativo riparte.");
    status.textContent = "Troppo presto — il lag non era ancora arrivato. Riprovo lo stesso tentativo.";
    later(function () {
      if (state && state.phase === "early") startWait();
    }, EARLY_DELAY);
  }

  function recordTime() {
    var ms = Math.max(1, Math.round(now() - state.signalAt));
    if (state.signalTimer) {
      window.clearTimeout(state.signalTimer);
      state.signalTimer = 0;
    }
    if (ms > MAX_VALID_MS) {
      missedSignal();
      return;
    }
    state.times.push(ms);
    state.phase = "next";
    pad.textContent = ms + " ms";
    pad.className = "lag-pad is-time";
    pad.setAttribute("aria-label", ms + " millisecondi");
    times.appendChild(make("li", "", state.times.length + ". " + ms + " ms"));

    if (state.times.length >= ATTEMPTS) {
      progress.textContent = "5 tentativi completati";
      status.textContent = "Ultimo tempo: " + ms + " ms. Calcolo il risultato.";
      later(showResult, NEXT_DELAY);
      return;
    }

    state.attempt = state.times.length + 1;
    progress.textContent = "Tentativo " + state.attempt + " di 5";
    status.textContent = ms + " ms. Tentativo " + state.times.length + " di 5 completato.";
    later(function () {
      if (state && state.phase === "next") startWait();
    }, NEXT_DELAY);
  }

  function missedSignal() {
    if (!state || state.phase !== "signal") return;
    if (state.signalTimer) {
      window.clearTimeout(state.signalTimer);
      state.signalTimer = 0;
    }
    state.phase = "missed";
    state.times.push(null);
    pad.textContent = "Tempo scaduto";
    pad.className = "lag-pad is-early";
    pad.setAttribute("aria-label", "Tempo scaduto. Tentativo non contato.");
    times.appendChild(make("li", "is-invalid", state.times.length + ". non contato"));

    if (state.times.length >= ATTEMPTS) {
      progress.textContent = "5 tentativi completati";
      status.textContent = "Tentativo non contato: oltre 2000 ms. Calcolo il risultato.";
      later(showResult, NEXT_DELAY);
      return;
    }

    state.attempt = state.times.length + 1;
    progress.textContent = "Tentativo " + state.attempt + " di 5";
    status.textContent = "Tempo scaduto: tentativo non contato. Passo al prossimo.";
    later(function () {
      if (state && state.phase === "missed") startWait();
    }, NEXT_DELAY);
  }

  function showResult() {
    if (!state || (state.phase !== "next" && state.phase !== "missed")) return;
    var valid = [];
    for (var i = 0; i < state.times.length; i += 1) {
      if (typeof state.times[i] === "number") valid.push(state.times[i]);
    }

    if (valid.length < MIN_VALID) {
      state.phase = "retry";
      score.hidden = true;
      score.textContent = "";
      verdict.hidden = true;
      verdict.textContent = "";
      share.hidden = true;
      share.textContent = "";
      copyButton.hidden = true;
      copyButton.disabled = true;
      retry.hidden = false;
      retry.textContent = "Hai completato " + valid.length + " tentativi validi su 5. Ripeti la prova per ottenere un punteggio.";
      replayButton.textContent = "Riprova";
      result.hidden = false;
      stage.hidden = true;
      progress.textContent = "Meno di 3 tentativi validi";
      status.textContent = "Meno di 3 tentativi validi su 5. Ripeti la prova per ottenere un punteggio.";
      result.focus();
      return;
    }

    var total = 0;
    for (var j = 0; j < valid.length; j += 1) {
      total += valid[j];
    }
    var average = Math.round(total / valid.length);
    state.average = average;
    state.phase = "result";

    var message;
    if (average < 180) {
      message = "Sei un pro: il tuo ping è migliore della media!";
    } else if (average <= 300) {
      message = "Buona reattività, ma puoi limare ancora qualche ms.";
    } else {
      message = "Forse è il momento di cambiare monitor... o di fare una pausa.";
    }

    score.hidden = false;
    verdict.hidden = false;
    retry.hidden = true;
    share.hidden = false;
    copyButton.hidden = false;
    copyButton.disabled = false;
    replayButton.textContent = "Rigioca";
    score.textContent = "Media su " + valid.length + " tentativi validi: " + average + " ms";
    verdict.textContent = message;
    share.textContent = "Ho fatto " + average + " ms a «Reazione al lag» su bendrex.it";
    copyStatus.textContent = "";
    result.hidden = false;
    stage.hidden = true;
    progress.textContent = "5 tentativi completati";
    status.textContent = "Risultato: " + average + " ms di media su " + valid.length + " tentativi validi. " + message;
    result.focus();
  }

  function replay() {
    resetGame();
    startWait();
    pad.focus();
  }

  function close() {
    clearTimers();
    if (overlay) overlay.hidden = true;
    document.body.classList.remove("lag-open");
    if (state) state.phase = "closed";
    var trigger = lastTrigger || document.getElementById("lag-trigger");
    if (trigger && document.documentElement.contains(trigger)) {
      try {
        trigger.focus({ preventScroll: true });
      } catch (error) {
        trigger.focus();
      }
    }
  }

  function fallbackCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.setAttribute("aria-hidden", "true");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.left = "-1000px";
    document.body.appendChild(area);

    var copied = false;
    try {
      area.select();
      copied = document.execCommand("copy");
    } catch (error) {
      copied = false;
    }
    document.body.removeChild(area);

    if (!copied && share) {
      var range = document.createRange();
      range.selectNodeContents(share);
      var selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    }
    return copied;
  }

  function copyShare() {
    var text = share ? share.textContent : "";
    if (!text) return;

    var settle = function (copied) {
      if (copied) {
        copyStatus.textContent = "Testo copiato. Incollalo nella tua storia Instagram.";
        copyButton.focus();
      } else {
        copyStatus.textContent = "Copia automatica non disponibile: il testo è selezionato, copialo a mano.";
      }
    };

    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        navigator.clipboard.writeText(text).then(function () {
          settle(true);
        }, function () {
          settle(fallbackCopy(text));
        });
      } catch (error) {
        settle(fallbackCopy(text));
      }
      return;
    }
    settle(fallbackCopy(text));
  }

  function open(trigger) {
    if (trigger) lastTrigger = trigger;
    if (overlay && !overlay.hidden) return;

    loadCss(function () {
      if (!overlay) build();
      if (!overlay || !overlay.hidden) return;
      resetGame();
      overlay.hidden = false;
      document.body.classList.add("lag-open");
      startWait();
      pad.focus();
      var live = document.getElementById("lag-live");
      if (live) live.textContent = "";
    });
  }

  window.BendrexLagGame = { open: open };
})();
