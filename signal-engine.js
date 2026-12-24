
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

  function aguardar(motivo, rsi = null, score = 0) {
    return {
      sinal: "AGUARDAR",
      pontuacao: score,
      confianca: 0,
      rsi: rsi === null ? null : Number(rsi.toFixed(1)),
      motivo: motivo,
      periodo: "M1",
      expiracao: "1 minuto"
    };
  }

  function analisar(velas) {
    if (!Array.isArray(velas) || velas.length < 60) {
      return aguardar("São necessárias pelo menos 60 velas.");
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
      return aguardar("Foram encontradas velas inválidas.");
    }

    const closes = candles.map(v => v.close);
    const last = candles[candles.length - 1];
    const previous = candles[candles.length - 2];

    const ema9 = ema(closes.slice(-40), 9);
    const ema21 = ema(closes.slice(-60), 21);
    const rsi = calcularRSI(closes);

    const recent = candles.slice(-11, -1);

    const averageRange = recent.reduce(
      (sum, candle) => sum + (candle.high - candle.low),
      0
    ) / recent.length;

    const candleRange = last.high - last.low;
    const candleBody = Math.abs(last.close - last.open);

    // Filtro de movimento ajustado: anteriormente era 25%.
    const minimumBody = averageRange * 0.15;
    const minimumTrend = averageRange * 0.08;

    const trendUp = ema9 > ema21;
    const trendDown = ema9 < ema21;

    const bullishCandle = last.close > last.open;
    const bearishCandle = last.close < last.open;

    const priceUp = last.close > previous.close;
    const priceDown = last.close < previous.close;

    const strongMovement =
      candleRange > 0 &&
      candleBody >= minimumBody;

    const strongTrend =
      Math.abs(ema9 - ema21) >= minimumTrend;

    const reasons = [];

    if (trendUp) reasons.push("Tendência de alta");
    else if (trendDown) reasons.push("Tendência de baixa");
    else reasons.push("Tendência indefinida");

    if (bullishCandle) reasons.push("Vela positiva");
    else if (bearishCandle) reasons.push("Vela negativa");
    else reasons.push("Vela sem direção");

    if (strongMovement) reasons.push("Movimento suficiente");
    else reasons.push("Movimento fraco");

    if (strongTrend) reasons.push("Tendência com força");
    else reasons.push("Tendência sem força suficiente");

    let sinal = "AGUARDAR";
    let score = 0;
    let confianca = 0;

    const callConfirmed =
      trendUp &&
      strongTrend &&
      bullishCandle &&
      priceUp &&
      strongMovement &&
      rsi >= 54 &&
      rsi <= 66;

    const putConfirmed =
      trendDown &&
      strongTrend &&
      bearishCandle &&
      priceDown &&
      strongMovement &&
      rsi >= 34 &&
      rsi <= 46;

    if (callConfirmed) {
      sinal = "CALL";
      score = 6;
      confianca = 85;
      reasons.push("RSI confirma alta");
      reasons.push("Todos os filtros alinhados");
    } else if (putConfirmed) {
      sinal = "PUT";
      score = -6;
      confianca = 85;
      reasons.push("RSI confirma baixa");
      reasons.push("Todos os filtros alinhados");
    } else {
      reasons.push("Filtros não alinhados");
    }

    return {
      sinal,
      pontuacao: score,
      confianca,
      rsi: Number(rsi.toFixed(1)),
      motivo: reasons.join(" · "),
      periodo: "M1",
      expiracao: "1 minuto"
    };
  }

  window.GPT6SignalEngine = { analisar };
})();
