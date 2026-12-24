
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

  function aguardar(motivo, rsi = null) {
    return {
      sinal: "AGUARDAR",
      pontuacao: 0,
      confianca: 0,
      rsi: rsi === null ? null : Number(rsi.toFixed(1)),
      motivo,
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

    const rsiCall = rsi >= 54 && rsi <= 66;
    const rsiPut = rsi >= 34 && rsi <= 46;

    const reasons = [];

    // Diagnóstico da tendência
    if (trendUp) {
      reasons.push("Tendência de alta: SIM");
    } else {
      reasons.push("Tendência de alta: NÃO");
    }

    if (trendDown) {
      reasons.push("Tendência de baixa: SIM");
    } else {
      reasons.push("Tendência de baixa: NÃO");
    }

    // Diagnóstico da vela
    reasons.push(
      "Vela positiva: " + (bullishCandle ? "SIM" : "NÃO")
    );

    reasons.push(
      "Vela negativa: " + (bearishCandle ? "SIM" : "NÃO")
    );

    // Diagnóstico do movimento
    reasons.push(
      "Movimento suficiente: " + (strongMovement ? "SIM" : "NÃO")
    );

    reasons.push(
      "Tendência com força: " + (strongTrend ? "SIM" : "NÃO")
    );

    // Diagnóstico do preço
    reasons.push(
      "Preço acima da vela anterior: " + (priceUp ? "SIM" : "NÃO")
    );

    reasons.push(
      "Preço abaixo da vela anterior: " + (priceDown ? "SIM" : "NÃO")
    );

    // Diagnóstico do RSI
    reasons.push(
      "RSI CALL confirmado (54-66): " + (rsiCall ? "SIM" : "NÃO")
    );

    reasons.push(
      "RSI PUT confirmado (34-46): " + (rsiPut ? "SIM" : "NÃO")
    );

    // Confirmação completa de CALL
    const callConfirmed =
      trendUp &&
      strongTrend &&
      bullishCandle &&
      priceUp &&
      strongMovement &&
      rsiCall;

    // Confirmação completa de PUT
    const putConfirmed =
      trendDown &&
      strongTrend &&
      bearishCandle &&
      priceDown &&
      strongMovement &&
      rsiPut;

    let sinal = "AGUARDAR";
    let score = 0;
    let confianca = 0;

    if (callConfirmed) {
      sinal = "CALL";
      score = 6;
      confianca = 85;
      reasons.push("TODOS OS FILTROS CALL ALINHADOS");
    } else if (putConfirmed) {
      sinal = "PUT";
      score = -6;
      confianca = 85;
      reasons.push("TODOS OS FILTROS PUT ALINHADOS");
    } else {
      reasons.push("AGUARDAR: falta pelo menos uma confirmação");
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
