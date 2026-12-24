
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

  function analisar(velas, hora) {
    const esperar = {
      sinal: "AGUARDAR",
      pontuacao: 0,
      rsi: null
    };

    if (!Array.isArray(velas) || velas.length < 60) {
      return esperar;
    }

    const b = velas.slice(-60).map(v => ({
      open: Number(v.open),
      close: Number(v.close)
    }));

    if (b.some(v =>
      !Number.isFinite(v.open) ||
      !Number.isFinite(v.close)
    )) {
      return esperar;
    }

    const c = b.map(v => v.close);

    let s = ema(c.slice(-9), 9) > ema(c.slice(-21), 21) ? 2 : -2;

    const z = b[b.length - 1];

    s += Math.sign(z.close - z.open);
    s += Math.sign(c[59] - c[58]);

    let ganhos = 0;
    let perdas = 0;

    for (let i = 46; i < 60; i++) {
      const d = c[i] - c[i - 1];

      if (d > 0) ganhos += d;
      else perdas -= d;
    }

    const rsi = perdas === 0 && ganhos === 0
      ? 50
      : perdas === 0
        ? 100
        : 100 - 100 / (1 + ganhos / perdas);

    if (rsi > 50 && rsi < 70) s += 2;
    else if (rsi < 50 && rsi > 30) s -= 2;

    const sinal = Number(hora) === 3 && s <= -5
      ? "PUT"
      : "AGUARDAR";

    return {
      sinal,
      pontuacao: s,
      rsi: Number(rsi.toFixed(1))
    };
  }

  window.GPT6Experimental = { analisar };
})();
