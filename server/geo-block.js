import geoip from 'geoip-country';

export function createGeoBlock(hostnames, configuredCountries = process.env.GEO_BLOCK_COUNTRIES) {
  const blockedCountries = new Set(
    (configuredCountries ?? '').toUpperCase().split(',').map(country => country.trim())
      .filter(country => /^[A-Z]{2}$/.test(country)),
  );
  const protectedHosts = new Set(hostnames);

  return (req, res, next) => {
    if (!blockedCountries.size || !protectedHosts.has(req.hostname?.toLowerCase())) return next();
    if (/^\/(?:api|mcp|healthz?)(?:\/|$)/i.test(req.path)) return next();
    if (!blockedCountries.has(geoip.lookup(req.ip || '')?.country)) return next();

    return res.set('Cache-Control', 'no-store').status(403).type('text').send('Forbidden');
  };
}
