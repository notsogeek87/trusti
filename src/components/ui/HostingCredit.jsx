import React from 'react';
import { t } from '../../i18n/index.js';

/**
 * Mention d'hébergement, affichée seulement quand le build la demande
 * (VITE_HOSTED_BY=hyperfluid, posé dans le Dockerfile de l'image Hyperfluid).
 * Sans cette variable (build local, relais Vercel temporaire), rien ne s'affiche.
 */
const HOSTS = {
  hyperfluid: {
    labelKey: 'ui.hosting.hyperfluid',
    shortLabelKey: 'ui.hosting.hyperfluidShort',
    url: 'https://www.hyperfluid.cloud/',
    // Copié dans l'image au build (workflow hyperfluid-image) : aucune requête vers un tiers.
    logo: '/hosting/hyperfluid.svg',
  },
};

const HostingCredit = ({ compactOnMobile = false, className = '', size = 'text-[11px]' }) => {
  const host = HOSTS[import.meta.env.VITE_HOSTED_BY];
  const [logoOk, setLogoOk] = React.useState(true);
  if (!host) return null;
  return (
    <p className={`${size} text-slate-500 ${className}`}>
      <a
        href={host.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex max-w-full items-center gap-1 underline decoration-slate-600 underline-offset-2 hover:text-slate-300"
      >
        {compactOnMobile ? (
          <>
            <span className="sm:hidden">{t(host.shortLabelKey)}</span>
            <span className="hidden sm:inline">{t(host.labelKey)}</span>
          </>
        ) : t(host.labelKey)}
        {host.logo && logoOk && (
          <img
            src={host.logo}
            alt=""
            aria-hidden="true"
            className="h-3 w-3 shrink-0 object-contain"
            onError={() => setLogoOk(false)}
          />
        )}
      </a>
    </p>
  );
};

export default HostingCredit;
