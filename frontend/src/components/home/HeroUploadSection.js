import React, { Suspense, lazy, useEffect, useState, memo } from "react";
import { motion } from "framer-motion";
import { CloudUploadIcon, File, Cloud } from "lucide-react";
import { FEATURE_TRAIN_ITEMS } from "../../config";

import SimpleFileUploader from "../layouts/SimpleFileUploader";

const SimpleFolderUploader = lazy(() =>
  import("../layouts/SimpleFolderUploader")
);

const HeroUploadSection = ({
  mounted,
  blob1Y,
  blob2Y,
  blob3Y,
  icon1Y,
  icon2Y,
  icon3Y,
  scrollRef,
  activeTabs,
  updateActiveTabs,
  onTabKeyDown,
}) => {
  // Delay heavy visual effects until after initial paint
  const [showEffects, setShowEffects] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setShowEffects(true), 1200);
    return () => clearTimeout(timer);
  }, []);

  return (
    <section
      ref={scrollRef}
      className="fixed inset-0 z-0 overflow-hidden flex flex-col justify-center items-center"
      aria-label="File and folder upload section"
    >
      {/* Background gradients */}

      <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-white to-green-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900" />

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/60 via-white/50 to-gray-100/40 dark:from-gray-900/85 dark:via-gray-800/70 dark:to-gray-900/75" />
      {mounted && showEffects && (
        <>
          <motion.div
            style={{ y: blob1Y }}
            className="absolute -top-40 -left-40 w-96 h-96 bg-gradient-to-r from-blue-400 to-cyan-500 rounded-full blur-xl opacity-30 animate-pulse transform-gpu will-change-transform"
          />

          <motion.div
            style={{ y: blob2Y }}
            className="absolute top-16 -right-24 w-80 h-80 bg-gradient-to-r from-teal-400 to-green-500 rounded-full blur-xl opacity-25 animate-pulse delay-700 transform-gpu will-change-transform"
          />

          <motion.div
            style={{ y: blob3Y }}
            className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[480px] h-[480px] bg-gradient-to-r from-blue-300 to-green-300 rounded-full blur-xl opacity-20 animate-pulse delay-1500 transform-gpu will-change-transform"
          />

          <motion.div
            style={{ y: icon2Y }}
            className="absolute top-1/2 left-1/3 -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-gradient-to-r from-gray-200 to-gray-100 rounded-full blur-2xl opacity-30 transform-gpu"
          />

          <motion.span style={{ y: icon1Y }} className="absolute transform-gpu">
            <CloudUploadIcon
              className="floating-icon left-[10%] top-[22%] text-blue-500 opacity-40 drop-shadow-sm"
              size={52}
            />
          </motion.span>

          <motion.span style={{ y: icon2Y }} className="absolute transform-gpu">
            <File
              className="floating-icon right-[15%] top-[30%] text-teal-500 opacity-40 drop-shadow-sm"
              size={48}
            />
          </motion.span>

          <motion.span style={{ y: icon3Y }} className="absolute transform-gpu">
            <Cloud
              className="floating-icon left-[22%] bottom-[26%] text-green-500 opacity-40 drop-shadow-sm"
              size={56}
            />
          </motion.span>
        </>
      )}

      <div className="relative z-10 w-full h-fit max-w-7xl mx-auto px-6 flex justify-center">
        <motion.div
          initial={false}
          className="w-full max-w-[30rem] sm:max-w-md mt-32 md:max-w-2xl backdrop-blur-sm bg-white/70 dark:bg-gray-800/60 rounded-xl shadow-lg border border-blue-100 dark:border-gray-700"
        >

          <header className="sr-only text-center px-6 pt-6">
            <h1>Send Files and Folders Instantly Between Devices</h1>

            <p>
              Fast, secure device-to-device file sharing without complicated
              setup.
            </p>
          </header>

          {/* Tabs */}

          <div
            role="tablist"
            aria-label="Upload type"
            onKeyDown={onTabKeyDown}
            className="flex items-center justify-center gap-2 sm:gap-4 px-4 pt-4"
          >
            <button
              id="file-tab"
              type="button"
              role="tab"
              aria-selected={activeTabs === "file"}
              aria-controls="file-panel"
              tabIndex={activeTabs === "file" ? 0 : -1}
              onClick={() => updateActiveTabs("file")}
              className={`text-xs sm:text-sm font-medium px-3 sm:px-4 py-2 rounded-full transition
              ${
                activeTabs === "file"
                  ? "bg-blue-600 text-white shadow"
                  : "bg-white/60 dark:bg-gray-700/50 text-gray-700 dark:text-gray-200 hover:bg-blue-100 dark:hover:bg-gray-600"
              }`}
            >
              Files
            </button>

            <button
              id="folder-tab"
              type="button"
              role="tab"
              aria-selected={activeTabs === "folder"}
              aria-controls="folder-panel"
              tabIndex={activeTabs === "folder" ? 0 : -1}
              onClick={() => updateActiveTabs("folder")}
              className={`text-xs sm:text-sm font-medium px-3 sm:px-4 py-2 rounded-full transition
              ${
                activeTabs === "folder"
                  ? "bg-green-600 text-white shadow"
                  : "bg-white/60 dark:bg-gray-700/50 text-gray-700 dark:text-gray-200 hover:bg-green-100 dark:hover:bg-gray-600"
              }`}
            >
              Folders
            </button>
          </div>

          {/* Uploaders */}

          <Suspense
            fallback={
              <div
                aria-live="polite"
                className="min-h-[160px] flex flex-col items-center justify-center w-full"
              >
                <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />

                <p className="mt-3 text-gray-600 dark:text-gray-300 text-sm font-medium">
                  Loading...
                </p>
              </div>
            }
          >
            {activeTabs === "file" && (
              <div
                id="file-panel"
                role="tabpanel"
                aria-labelledby="file-tab"
                className="px-2 pb-6 pt-2"
              >
                <SimpleFileUploader />
              </div>
            )}

            {activeTabs === "folder" && (
              <div
                id="folder-panel"
                role="tabpanel"
                aria-labelledby="folder-tab"
                className="px-2 pb-6 pt-2"
              >
                <SimpleFolderUploader />
              </div>
            )}
          </Suspense>

          {/* Feature train */}

          <div className="relative mt-2 mb-4">
            <div className="overflow-hidden rounded-full border border-gray-200 dark:border-gray-700 bg-white/60 dark:bg-gray-800/50 backdrop-blur-sm">
              <div
                role="list"
                className="flex whitespace-nowrap animate-feature-train will-change-transform"
              >
                {FEATURE_TRAIN_ITEMS.concat(FEATURE_TRAIN_ITEMS).map(
                  (item, i) => (
                    <span
                      role="listitem"
                      key={`${item}-${i}`}
                      className="px-4 py-2 text-[11px] sm:text-xs md:text-sm font-medium text-gray-700 dark:text-gray-200 flex items-center gap-1"
                    >
                      <span className="inline-block h-2 w-2 rounded-full bg-gradient-to-br from-blue-500 to-green-500" />

                      {item}
                    </span>
                  )
                )}
              </div>
            </div>

            <div className="absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-white dark:from-gray-800 to-transparent pointer-events-none" />

            <div className="absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-white dark:from-gray-800 to-transparent pointer-events-none" />
          </div>
        </motion.div>
      </div>

      <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-b from-transparent via-white/40 to-white dark:via-gray-800/30 dark:to-gray-900 pointer-events-none" />
    </section>
  );
};

export default memo(HeroUploadSection);