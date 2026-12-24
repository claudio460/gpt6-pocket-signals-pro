
(function () {
  "use strict";

  function ema(values, period) {
    const k = 2 / (period + 1);
    let result = values[0];

    for (let i = 1; i < values.length; i++) {
      result = values[i] * k + result * (1 - k);
    }
    return result;
  }

  function rsi(values, period = 14) {
    let gains = 0;
    let losses = 0;

    for (let i = values.length - period; i < values.length; i++) {
      const change = values[i] - values[i - 1];
      if (change > 0) gains += change;
      else losses -= change;
    }

    if (losses === 0) return 100;
    return 100 - 100 / (1 + gains / losses);
  }

  function analisar(velas) {
    if (!Array.isArray(velas) || velas.length < 60) {
      return {
        sinal: "AGUARDAR",
        pontuacao: 0,
        rsi: null,
        motivo: "São necessárias pelo menos 60 velas."
      };
    }

    const candles = velas.map(v => ({
      open: Number(v.open),
      high: Number(v.high),
      low: Number(v.low),
      close: Number(v.close)
    }));

    if (candles.some(v =>
      !Number.isFinite(v.open) ||
      !Number.isFinite(v.high) ||
      !Number.isFinite(v.low) ||
      !Number.isFinite(v.close)
    )) {
      return {
        sinal: "AGUARDAR",
        pontuacao: 0,
        rsi: null,
        motivo: "Dados inválidos."
      };
    }

    const closes = candles.map(v => v.close);
    const last = candles[candles.length - 1];
    const previous = candles[candles.length - 2];

    const ema9 = ema(closes.slice(-40), 9);
    const ema21 = ema(closes.slice(-60), 21);
    const rsiValue = rsi(closes);

    let score = 0;
    const reasons = [];

    if (ema9 > ema21) {
      score++;
      reasons.push("Tendência de alta");
    } else if (ema9 < ema21) {
      score--;
      reasons.push("Tendência de baixa");
    }

    if (last.close > last.open) {
      score++;
      reasons.push("Última vela positiva");
    } else if (last.close < last.open) {
      score--;
      reasons.push("Última vela negativa");
    }

    if (last.close > previous.close) score++;
    else if (last.close < previous.close) score--;

    if (rsiValue >= 52 && rsiValue <= 68) {
      score++;
      reasons.push("RSI favorável à alta");
    } else if (rsiValue <= 48 && rsiValue >= 32) {
      score--;
      reasons.push("RSI favorável à baixa");
    } else {
      reasons.push("RSI sem confirmação");
    }

    let sinal = "AGUARDAR";

    if (score >= 3) sinal = "CALL";
    if (score <= -3) sinal = "PUT";

    return {
      sinal,
      pontuacao: score,
      rsi: Number(rsiValue.toFixed(1)),
      motivo: reasons.join(" · ")
    };
  }

  window.GPT6SignalEngine = { analisar };
})();
