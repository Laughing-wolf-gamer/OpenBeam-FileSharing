import React, { useEffect } from 'react';
import { useData } from '../../contexts/DataContext';
import { Link } from 'react-router-dom';

/*
 * Higher-Order Component that gates a component's rendering behind cookie consent acceptance.
 * By default it checks that there is a stored consent object and (optionally) that no withdrawal flag is set.
 * Options:
 *   requireCategories: array of category names that must be true in preferences (e.g. ['analytics'])
 *   fallback: custom React node to show instead of the default banner
 *   blockUntilChoice: if true, also blocks when preferences object is still empty (no decision yet)
 */
export default function withCookieConsent(Wrapped, options = {}) {
  const {
    requireCategories = [],
    fallback = null,
    blockUntilChoice = true,
  } = options;

  return function CookieConsentGate(props) {
    const { consent, preferences, version, loadCookieConcents } = useData();

    // If nothing loaded yet, attempt refresh once (non-blocking)
    useEffect(() => {
      if (!consent) {
        loadCookieConcents();
      }
    }, [consent, loadCookieConcents]);

    const hasDecision = preferences && Object.keys(preferences).length > 0;

    // Determine if required categories satisfied
    const categoriesOk = requireCategories.every(cat => preferences?.[cat]);

    // Conditions to allow rendering
    const allowed = !!consent && !consent.withdrawn && (!blockUntilChoice || hasDecision) && categoriesOk;

    if (allowed) return <Wrapped {...props} />;

    // Default fallback UI
    const defaultBanner = (
      <div className="p-6 border border-dashed rounded-lg text-center bg-amber-50 dark:bg-amber-900/30 border-amber-300 dark:border-amber-700">
        <p className="text-sm text-amber-800 dark:text-amber-200 mb-4 font-medium">
          This feature is hidden until you accept the required cookie categories{requireCategories.length ? `: ${requireCategories.join(', ')}` : ''}.
        </p>
        <Link
          to="/cookies"
          className="inline-flex items-center px-4 py-2 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow"
        >
          Review Cookie Settings
        </Link>
      </div>
    );

    return fallback || defaultBanner;
  };
}

// Component wrapper (render prop style) for convenience
export function CookieConsentOnly({ children, requireCategories = [], blockUntilChoice = true, fallback = null }){
  const { consent, preferences, loadCookieConcents } = useData();
  React.useEffect(()=>{ if(!consent) loadCookieConcents(); },[consent, loadCookieConcents]);
  const hasDecision = preferences && Object.keys(preferences).length > 0;
  const categoriesOk = requireCategories.every(cat => preferences?.[cat]);
  const allowed = !!consent && !consent.withdrawn && (!blockUntilChoice || hasDecision) && categoriesOk;
  if(allowed) return <>{children}</>;
  return fallback || (
    <div className="p-4 text-center text-xs text-gray-600 dark:text-gray-300">Feature requires cookie consent.</div>
  );
}
