import React, { memo } from 'react';
import * as LucidIcon from 'lucide-react';
import { SortableList } from '../helpers/SortableList';

const CookiePolicyTab = memo(function CookiePolicyTab({
  cookiePolicy,
  setCookiePolicy,
  iconOptions,
  isEditing,
  setIsEditing,
  addCookieCategory,
  updateCookieCategory,
  deleteCookieCategory,
  toggleCookieCategoryEnabled,
  addCookieToCategory,
  updateCookieInCategory,
  deleteCookieInCategory
}) {
  return (
    <div className="space-y-6">
      <div className="bg-gray-50 p-4 rounded-lg mb-6">
        <h4 className="text-md font-medium text-gray-900 mb-4">Cookie Policy Info</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Version</label>
            <input
              type="text"
              value={cookiePolicy.version}
              onChange={(e) => setCookiePolicy({ ...cookiePolicy, version: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Effective Date</label>
            <input
              type="date"
              value={cookiePolicy.effectiveDate}
              onChange={(e) => setCookiePolicy({ ...cookiePolicy, effectiveDate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Last Updated</label>
            <input
              type="date"
              value={cookiePolicy.lastUpdated}
              onChange={(e) => setCookiePolicy({ ...cookiePolicy, lastUpdated: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
      </div>

      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium text-gray-900">Cookie Categories</h3>
        <button onClick={addCookieCategory} className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700">
          <LucidIcon.Plus className="h-4 w-4 mr-2" /> Add Category
        </button>
      </div>

      <div className="space-y-4">
        <SortableList
          items={cookiePolicy.categories}
          onReorder={(newList) => setCookiePolicy({ ...cookiePolicy, categories: newList })}
          getId={(item) => item._id || item.id || item.name || `Cat-${Math.random()}`}
          renderItem={(category, index) => (
            <div key={index} className={`bg-white shadow rounded-lg p-6 border-l-4 ${category.enabled ? 'border-green-400' : 'border-gray-300'}`}>
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center space-x-3">
                  <h4 className="text-md font-medium text-gray-900">{category.name || 'New Category'}</h4>
                  <button
                    onClick={() => toggleCookieCategoryEnabled(index)}
                    className={`p-1 rounded ${category.enabled ? 'text-green-600 hover:text-green-800' : 'text-gray-400 hover:text-gray-600'}`}
                  >
                    {category.enabled ? <LucidIcon.Eye className="h-4 w-4" /> : <LucidIcon.EyeOff className="h-4 w-4" />}
                  </button>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${category.enabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                    {category.enabled ? 'Enabled' : 'Disabled'}
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <button onClick={() => setIsEditing(`cookie-cat-${index}`)} className="p-1 hover:bg-gray-100 rounded">
                    <LucidIcon.Edit3 className="h-4 w-4" />
                  </button>
                  <button onClick={() => deleteCookieCategory(index)} className="p-1 hover:bg-red-50 text-red-600 rounded">
                    <LucidIcon.Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {isEditing === `cookie-cat-${index}` ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                      <input
                        type="text"
                        value={category.name}
                        onChange={(e) => updateCookieCategory(index, { name: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Icon</label>
                      <div className="grid grid-cols-3 gap-2 p-2 bg-white border border-gray-300 rounded-md">
                        {iconOptions.map((option) => (
                          <button
                            key={option}
                            onClick={() => updateCookieCategory(index, { icon: option })}
                            className={`flex items-center space-x-2 p-2 border rounded-md hover:border-indigo-500 ${
                              category?.icon === option ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200'
                            }`}
                          >
                            {LucidIcon[option]
                              ? React.createElement(LucidIcon[option], { className: 'w-5 h-5' })
                              : <LucidIcon.HelpCircle className="w-5 h-5 text-gray-400" />}
                            <span className="text-xs text-gray-700">{option}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Required</label>
                      <select
                        value={category.required}
                        onChange={(e) => updateCookieCategory(index, { required: e.target.value === 'true' })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="true">Yes</option>
                        <option value="false">No</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                    <textarea
                      rows={3}
                      value={category.description}
                      onChange={(e) => updateCookieCategory(index, { description: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="flex justify-between items-center mt-4">
                    <h5 className="text-sm font-medium text-gray-900">Cookies</h5>
                    <button onClick={() => addCookieToCategory(index)} className="inline-flex items-center px-3 py-1.5 border text-xs font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700">
                      <LucidIcon.Plus className="h-4 w-4 mr-1" /> Add Cookie
                    </button>
                  </div>

                  <div className="space-y-3 mt-2">
                    {category.cookies?.map((ck, ci) => (
                      <div key={ci} className="p-4 bg-gray-50 rounded-lg border relative">
                        <button className="absolute top-2 right-2 text-red-500 hover:text-red-700" onClick={() => deleteCookieInCategory(index, ci)}>
                          <LucidIcon.Trash2 className="h-4 w-4" />
                        </button>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Name</label>
                            <input type="text" value={ck.name} onChange={(e) => updateCookieInCategory(index, ci, { name: e.target.value })} className="w-full px-2 py-1 border rounded text-xs" />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Purpose</label>
                            <input type="text" value={ck.purpose} onChange={(e) => updateCookieInCategory(index, ci, { purpose: e.target.value })} className="w-full px-2 py-1 border rounded text-xs" />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Duration</label>
                            <input type="text" value={ck.duration} onChange={(e) => updateCookieInCategory(index, ci, { duration: e.target.value })} className="w-full px-2 py-1 border rounded text-xs" />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Type</label>
                            <input type="text" value={ck.type} onChange={(e) => updateCookieInCategory(index, ci, { type: e.target.value })} className="w-full px-2 py-1 border rounded text-xs" />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Domain</label>
                            <input type="text" value={ck.domain} onChange={(e) => updateCookieInCategory(index, ci, { domain: e.target.value })} className="w-full px-2 py-1 border rounded text-xs" />
                          </div>
                          <div className="md:col-span-3">
                            <label className="block text-xs font-medium text-gray-700 mb-1">Data Collected (comma separated)</label>
                            <input
                              type="text"
                              value={ck.dataCollected?.join(', ') || ''}
                              onChange={(e) => updateCookieInCategory(index, ci, { dataCollected: e.target.value.split(',').map(v => v.trim()).filter(Boolean) })}
                              className="w-full px-2 py-1 border rounded text-xs"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm text-gray-700 flex items-center gap-2">
                    {category.icon && LucidIcon[category.icon] ? React.createElement(LucidIcon[category.icon], { className: 'w-5 h-5' }) : null}
                    <span>{category.description}</span>
                  </p>
                  <div className="text-xs text-gray-500">Cookies: {category.cookies?.length || 0}</div>
                </div>
              )}
            </div>
          )}
        />
      </div>
    </div>
  );
});

export default CookiePolicyTab;