module.exports = ({ config }) => {
  const teste = process.env.DRINKWATER_TESTE === "1";

  return {
    ...config,
    name: teste ? "DrinkWater Teste" : config.name,
    scheme: teste ? "drinkwater-teste" : config.scheme,
    android: {
      ...config.android,
      package: teste
        ? "com.jcorreiacarvalho.drinkwater.teste"
        : config.android.package,
    },
  };
};