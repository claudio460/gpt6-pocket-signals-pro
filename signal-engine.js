
(function (root) {
  "use strict";

  function calcularEMA(valores, periodo) {
    const resultado = [];
    const k = 2 / (periodo + 1);
    let media = valores[0];

    resultado.push(media);

    for (let i = 1; i < valores.length; i++) {
      media = valores[i] * k + media * (1 - k);
      resultado.push(media);
    }

    return resultado;
  }

  function calcularRSI(valores, periodo = 14) {
    if (valores.length <= periodo) return null;

    let ganhos = 0;
    let perdas = 0;

    for (let i = 1; i <= periodo; i++) {
      const diferenca = valores[i] - valores[i - 1];
      if (diferenca > 0) ganhos += diferenca;
      else perdas -= diferenca;
    }

    let ganhoMedio = ganhos / periodo;
    let perdaMedia = perdas / periodo;

    for (let i = periodo + 1; i < valores.length; i++) {
      const diferenca = valores[i] - valores[i - 1];

      ganhoMedio = (ganhoMedio * 13 + Math.max(diferenca, 0)) / 14;
      perdaMedia = (perdaMedia * 13 + Math.max(-diferenca, 0)) / 14;
    }

    if (perdaMedia === 0) return 100;

    return 100 - 100 / (1 + ganhoMedio / perdaMedia);
  }

  function analisar(velas) {
    if (!Array.isArray(velas) || velas.length < 60) {
      return {
        sinal: "AGUARDAR",
        motivo: "São necessárias 60 velas."
      };
    }

    const fechamentos = velas.map(v => Number(v.close));

    if (!fechamentos.every(Number.isFinite)) {
      return {
        sinal: "AGUARDAR",
        motivo: "Dados inválidos."
      };
    }

    const ema9 = calcularEMA(fechamentos, 9);
    const ema21 = calcularEMA(fechamentos, 21);
    const ema12 = calcularEMA(fechamentos, 12);
    const ema26 = calcularEMA(fechamentos, 26);

    const macd = ema12.map((v, i) => v - ema26[i]);
    const linhaSinal = calcularEMA(macd, 9);

    const rsi = calcularRSI(fechamentos);

    const ultimo = fechamentos.length - 1;

    let call = 0;
    let put = 0;

    if (ema9[ultimo] > ema21[ultimo]) call += 2;
    if (ema9[ultimo] < ema21[ultimo]) put += 2;

    if (ema9[ultimo] > ema9[ultimo - 1]) call++;
    if (ema9[ultimo] < ema9[ultimo - 1]) put++;

    if (macd[ultimo] > linhaSinal[ultimo]) call += 2;
    if (macd[ultimo] < linhaSinal[ultimo]) put += 2;

    if (rsi >= 50 && rsi <= 68) call++;
    if (rsi <= 50 && rsi >= 32) put++;

    const diferenca = Math.abs(call - put);

    if (diferenca < 3) {
      return {
        sinal: "AGUARDAR",
        motivo: "Indicadores sem concordância.",
        rsi: Number(rsi.toFixed(1))
      };
    }

    return {
      sinal: call > put ? "CALL" : "PUT",
      pontuacao: Math.max(call, put),
      rsi: Number(rsi.toFixed(1)),
      motivo: "Sinal técnico experimental. Não garante lucro."
    };
  }

  root.GPT6SignalEngine = {
    analisar: analisar
  };

})(typeof window !== "undefined" ? window : globalThis);
