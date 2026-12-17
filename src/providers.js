export function normalizeProviderName(name) {
  return name.trim().toLowerCase();
}

export function loadProviders(env = process.env) {
  const names = (env.OMNIROUTE_PROVIDERS || "")
    .split(",")
    .map(normalizeProviderName)
    .filter(Boolean);

  return names.flatMap((name) => {
    const prefix = `OMNIROUTE_${name.toUpperCase().replace(/[^A-Z0-9]/g, "_")}`;
    const baseUrl = env[`${prefix}_URL`];
    const apiKey = env[`${prefix}_API_KEY`];

    if (!baseUrl || !apiKey) {
      return [];
    }

    return [{
      name,
      baseUrl: baseUrl.replace(/\/$/, ""),
      apiKey,
      models: (env[`${prefix}_MODELS`] || "")
        .split(",")
        .map((model) => model.trim())
        .filter(Boolean)
    }];
  });
}

export function resolveProvider(providers, model, requestedProvider) {
  const providerName = normalizeProviderName(
    requestedProvider || process.env.OMNIROUTE_DEFAULT_PROVIDER || providers[0]?.name || ""
  );

  const provider = providers.find((candidate) =>
    candidate.name === providerName &&
    (!candidate.models.length || candidate.models.includes(model))
  );

  if (provider) {
    return provider;
  }

  return providers.find((candidate) =>
    !candidate.models.length || candidate.models.includes(model)
  );
}
