import React from 'react';

export default function LocationConsentPopup({ open, onAccept, onDecline }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
      <div className="bg-white dark:bg-gray-900 rounded-lg shadow-lg p-6 max-w-md w-full">
        <h2 className="text-lg font-bold mb-2 text-gray-900 dark:text-white">Location Required</h2>
        <p className="mb-4 text-gray-700 dark:text-gray-300">
          The owner of this file has set a condition that requires your location to allow the download. Your location will only be used for this purpose and not stored otherwise.
        </p>
        <div className="flex justify-end gap-2">
          <button
            className="px-4 py-2 rounded bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-600"
            onClick={onDecline}
          >
            Decline
          </button>
          <button
            className="px-4 py-2 rounded bg-primary-600 text-white hover:bg-primary-700"
            onClick={onAccept}
          >
            Allow Location
          </button>
        </div>
      </div>
    </div>
  );
}
