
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

  function calcularRSI(values, period = 14) {
    let gains = 0;
    let losses = 0;

    for (let i = values.length - period; i < values.length; i++) {
      const change = values[i] - values[i - 1];

      if (change > 0) gains += change;
      else losses -= change;
    }

    if (losses === 0 && gains === 0) return 50;
    if (losses === 0) return 100;

    return 100 - 100 / (1 + gains / losses);
  }

  function analisar(velas) {
    if (!Array.isArray(velas) || velas.length < 60) {
      return {
        sinal: "AGUARDAR",
        pontuacao: 0,
        confianca: 0,
        rsi: null,
        motivo: "São necessárias 60 velas."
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
      !Number.isFinite(v.close) ||
      v.high < v.low ||
      v.high < Math.max(v.open, v.close) ||
      v.low > Math.min(v.open, v.close)
    )) {
      return {
        sinal: "AGUARDAR",
        pontuacao: 0,
        confianca: 0,
        rsi: null,
        motivo: "Velas inválidas."
      };
    }

    const closes = candles.map(v => v.close);
    const last = candles[candles.length - 1];
    const previous = candles[candles.length - 2];

    const ema9 = ema(closes.slice(-40), 9);
    const ema21 = ema(closes.slice(-60), 21);
    const rsi = calcularRSI(closes);

    let score = 0;
    const reasons = [];

    if (ema9 > ema21) {
      score += 2;
      reasons.push("Tendência de alta");
    } else if (ema9 < ema21) {
      score -= 2;
      reasons.push("Tendência de baixa");
    }

    if (last.close > last.open) {
      score++;
      reasons.push("Vela positiva");
    } else if (last.close < last.open) {
      score--;
      reasons.push("Vela negativa");
    }

    if (last.close > previous.close) score++;
    else if (last.close < previous.close) score--;

    if (rsi >= 52 && rsi <= 68) {
      score += 2;
      reasons.push("RSI confirma alta");
    } else if (rsi >= 32 && rsi <= 48) {
      score -= 2;
      reasons.push("RSI confirma baixa");
    } else {
      reasons.push("RSI sem confirmação");
    }

    let sinal = "AGUARDAR";

    if (score >= 4) sinal = "CALL";
    if (score <= -4) sinal = "PUT";

    const confianca = Math.min(
      95,
      Math.round(Math.abs(score) / 6 * 100)
    );

    return {
      sinal,
      pontuacao: score,
      confianca: sinal === "AGUARDAR" ? 0 : confianca,
      rsi: Number(rsi.toFixed(1)),
      motivo: reasons.join(" · "),
      periodo: "M1",
      expiracao: "1 minuto"
    };
  }

  window.GPT6SignalEngine = { analisar };
})();
