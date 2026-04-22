import React, { useState, useEffect } from 'react';
import { useData } from '../../contexts/DataContext';
import { Link } from 'react-router-dom';
import logger from '../../utils/logger.utils';
import { motion, AnimatePresence } from 'framer-motion';

export default function CookieConsentModal() {
  const { consent, preferences, cookiePolicy, saveCookieSettings } = useData();
  const [visible, setVisible] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [localPrefs, setLocalPrefs] = useState({});

  const hasDecision = preferences && Object.keys(preferences).length > 0;

  // Initialize preferences
  useEffect(() => {
    if (cookiePolicy) {
      const base = {};
      cookiePolicy.categories.forEach((c) => {
        base[c.name] = c.required
          ? true
          : preferences?.[c.name] ?? c.enabled;
      });
      setLocalPrefs(base);
    }
  }, [cookiePolicy, preferences]);

  // Visibility logic
  useEffect(() => {
    if (!cookiePolicy) {
      setVisible(false);
      return;
    }

    if (!consent || !hasDecision) {
      setVisible(true);
      return;
    }

    const categories = cookiePolicy.categories || [];
    const requiredCats = categories.filter((c) => c.required);
    const optionalCats = categories.filter((c) => !c.required);

    const acceptedOptional = optionalCats.filter(
      (c) => preferences?.[c.name]
    );

    const allOptionalAccepted =
      optionalCats.length > 0 &&
      acceptedOptional.length === optionalCats.length;

    const anyOptionalAccepted = acceptedOptional.length > 0;
    const hasRequired = requiredCats.length > 0;

    const onlyRequiredAccepted = hasRequired && !anyOptionalAccepted;
    const noRequiredAllRejected = !hasRequired && !anyOptionalAccepted;

    if (allOptionalAccepted) {
      setVisible(false);
      return;
    }

    if (noRequiredAllRejected) {
      setVisible(true);
      return;
    }

    if (onlyRequiredAccepted) {
      const LS_KEY = 'cookieConsentModalLastShown';
      const now = Date.now();
      const last =
        parseInt(localStorage.getItem(LS_KEY) || '0', 10) || 0;

      const TWO_DAYS = 2 * 24 * 60 * 60 * 1000;

      if (now - last > TWO_DAYS) {
        setVisible(true);
      } else {
        setVisible(false);
      }

      return;
    }

    setVisible(false);
  }, [consent, hasDecision, cookiePolicy, preferences]);

  // Track last shown
  useEffect(() => {
    if (visible) {
      try {
        localStorage.setItem(
          'cookieConsentModalLastShown',
          Date.now().toString()
        );
      } catch (e) {}
    }
  }, [visible]);

  const togglePref = (name) => {
    if (
      cookiePolicy?.categories.find((c) => c.name === name)?.required
    )
      return;

    setLocalPrefs((p) => ({
      ...p,
      [name]: !p[name],
    }));
  };

  const acceptAll = () => {
    if (!cookiePolicy) return;

    const all = {};
    cookiePolicy.categories.forEach((c) => (all[c.name] = true));

    setLocalPrefs(all);
    save(all);
  };

  const essentialOnly = () => {
    if (!cookiePolicy) return;

    const req = {};
    cookiePolicy.categories.forEach(
      (c) => (req[c.name] = !!c.required)
    );

    logger.log('[analytics] consent event tracked');

    setLocalPrefs(req);
    save(req);
  };

  const save = async (currentPrefs) => {
    if (!cookiePolicy) return;

    const prefsToSave = currentPrefs || localPrefs;

    if (
      !prefsToSave ||
      typeof prefsToSave !== 'object' ||
      !Object.keys(prefsToSave).length
    ) {
      logger.warn('[cookie-consent] No preferences to save');
      return;
    }

    await saveCookieSettings(
      prefsToSave,
      cookiePolicy.version
    );

    setVisible(false);
  };

  if (!visible) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 40 }}
        transition={{ duration: 0.25 }}
        className="fixed inset-x-0 bottom-0 sm:bottom-4 sm:left-4 z-[9999] flex justify-center sm:justify-start px-3 sm:px-0"
      >
        <div
          className="
            w-full
            sm:w-[380px]
            max-w-[520px]
            bg-white
            dark:bg-gray-900
            border
            border-gray-200
            dark:border-gray-700
            shadow-2xl
            rounded-2xl
            overflow-hidden
            backdrop-blur
            text-gray-800
            dark:text-gray-200
          "
        >
          {/* Header */}
          <div className="px-4 py-3">
            <p className="text-sm font-semibold mb-1">
              Your Privacy Choices
            </p>

            <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-400">
              We use cookies to improve your experience. You can adjust
              categories below or later in settings.
            </p>

            <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-medium text-primary-600 dark:text-primary-400">
              <Link to="/privacy-policy" className="hover:underline">
                Privacy Policy
              </Link>

              <span className="opacity-50">•</span>

              <Link to="/cookies" className="hover:underline">
                Cookie Policy
              </Link>
            </div>
          </div>

          {/* Categories */}
          <AnimatePresence>
            {expanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="px-4 pb-3 space-y-2 max-h-56 overflow-y-auto custom-scrollbar"
              >
                {cookiePolicy?.categories.map((cat) => {
                  const enabled = localPrefs[cat.name];

                  return (
                    <div
                      key={cat._id}
                      className="
                        flex
                        items-start
                        justify-between
                        gap-3
                        border
                        border-gray-100
                        dark:border-gray-700
                        rounded-xl
                        p-3
                        hover:bg-gray-50
                        dark:hover:bg-gray-800/50
                        transition
                      "
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold flex items-center gap-1">
                          {cat.name}

                          {cat.required && (
                            <span
                              className="
                                px-1.5
                                py-0.5
                                bg-gray-200
                                dark:bg-gray-700
                                rounded-full
                                text-[9px]
                                font-normal
                              "
                            >
                              Required
                            </span>
                          )}
                        </p>

                        <p className="text-[11px] text-gray-500 dark:text-gray-400 line-clamp-3">
                          {cat.description}
                        </p>
                      </div>

                      <button
                        onClick={() => togglePref(cat.name)}
                        disabled={cat.required}
                        className={`
                          relative
                          inline-flex
                          h-5
                          w-9
                          flex-shrink-0
                          cursor-pointer
                          rounded-full
                          transition-colors
                          duration-200
                          focus:outline-none
                          focus:ring-2
                          focus:ring-primary-500
                          ${
                            enabled
                              ? 'bg-primary-600'
                              : 'bg-gray-300 dark:bg-gray-700'
                          }
                          ${
                            cat.required
                              ? 'opacity-50 cursor-not-allowed'
                              : ''
                          }
                        `}
                      >
                        <span
                          className={`
                            pointer-events-none
                            inline-block
                            h-4
                            w-4
                            transform
                            rounded-full
                            bg-white
                            shadow
                            transition
                            duration-200
                            ${
                              enabled
                                ? 'translate-x-4'
                                : 'translate-x-0'
                            }
                          `}
                        />
                      </button>
                    </div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Footer */}
          <div
            className="
              px-4
              py-3
              border-t
              border-gray-200
              dark:border-gray-700
              flex
              flex-col
              sm:flex-row
              flex-wrap
              gap-2
              items-stretch
              sm:items-center
            "
          >
            <button
              onClick={acceptAll}
              className="
                px-3
                py-2
                bg-primary-600
                hover:bg-primary-700
                text-white
                text-xs
                font-medium
                rounded-lg
                transition
                w-full
                sm:w-auto
              "
            >
              Accept All
            </button>

            <button
              onClick={essentialOnly}
              className="
                px-3
                py-2
                bg-gray-200
                dark:bg-gray-700
                hover:bg-gray-300
                dark:hover:bg-gray-600
                text-gray-800
                dark:text-gray-200
                text-xs
                font-medium
                rounded-lg
                transition
                w-full
                sm:w-auto
              "
            >
              Essential Only
            </button>

            <button
              onClick={() => setExpanded((e) => !e)}
              className="
                px-3
                py-2
                bg-indigo-600
                hover:bg-indigo-700
                text-white
                text-xs
                font-medium
                rounded-lg
                transition
                w-full
                sm:w-auto
              "
            >
              {expanded ? 'Hide' : 'Customize'}
            </button>

            <button
              onClick={save}
              className="
                px-3
                py-2
                bg-green-600
                hover:bg-green-700
                text-white
                text-xs
                font-medium
                rounded-lg
                transition
                w-full
                sm:w-auto
                sm:ml-auto
              "
            >
              Save
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}