import React, { memo } from 'react';

const SeoSettingsTab = memo(function SeoSettingsTab({ seoSettings, setSeoSettings }) {
  return (
    <div className="space-y-6">
      <h3 className="text-lg font-medium text-gray-900">SEO Settings</h3>
      {Object.entries(seoSettings).map(([key, value]) => (
        <div key={key} className="bg-gray-50 p-4 rounded-lg mb-6">
          <h4 className="text-md font-medium text-gray-900 mb-4">{key.replace(/([A-Z])/g, ' $1').replace('Seo', ' SEO')}</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
              <input
                type="text"
                value={value.title}
                onChange={(e) => setSeoSettings(prev => ({ ...prev, [key]: { ...prev[key], title: e.target.value } }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                rows={3}
                value={value.description}
                onChange={(e) => setSeoSettings(prev => ({ ...prev, [key]: { ...prev[key], description: e.target.value } }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Keywords</label>
              <input
                type="text"
                value={value.keywords}
                onChange={(e) => setSeoSettings(prev => ({ ...prev, [key]: { ...prev[key], keywords: e.target.value } }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Canonical</label>
              <input
                type="text"
                value={value.cannonical}
                onChange={(e) => setSeoSettings(prev => ({ ...prev, [key]: { ...prev[key], cannonical: e.target.value } }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
});

export default SeoSettingsTab;