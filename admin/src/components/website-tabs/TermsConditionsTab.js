import React, { memo } from 'react';
import * as LucidIcon from 'lucide-react';
import { SortableList } from '../helpers/SortableList';

const TermsConditionsTab = memo(function TermsConditionsTab({
  termsMeta,
  setTermsMeta,
  termsSections,
  setTermsSections,
  iconOptions,
  isEditing,
  setIsEditing,
  isSubEditing,
  setSubIsEditing,
  renderPageMeta,
  updateTermsSection,
  toggleTermsSectionVisibility,
  deleteTermsSection,
  addTermsSubsection,
  updateTermsSubsection,
  deleteTermsSubsection
}) {
  return (
    <div className="space-y-6">
      {renderPageMeta(termsMeta, setTermsMeta)}

      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium text-gray-900">Terms & Conditions Sections</h3>
        <button
          onClick={() => {
            const newSection = { id: Date.now().toString(), title: '', content: '', visible: true };
            setTermsSections([...termsSections, newSection]);
            setIsEditing(termsSections.length + 1);
          }}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
        >
          <LucidIcon.Plus className="h-4 w-4 mr-2" /> Add Section
        </button>
      </div>

      <div className="space-y-4">
        <SortableList
          items={termsSections}
          onReorder={(newList) => setTermsSections(newList)}
          getId={(item) => item._id || item.title || `Item-${Math.random()}`}
          renderItem={(section, parentIndex) => (
            <div key={parentIndex} className={`bg-white shadow rounded-lg p-6 border-l-4 ${section.visible ? 'border-green-400' : 'border-gray-300'}`}>
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center space-x-3">
                  <h4 className="text-md font-medium text-gray-900">{section.title || 'New Section'}</h4>
                  <button
                    onClick={() => toggleTermsSectionVisibility(parentIndex)}
                    className={`p-1 rounded ${section.visible ? 'text-green-600 hover:text-green-800' : 'text-gray-400 hover:text-gray-600'}`}
                    title={section.visible ? 'Hide section' : 'Show section'}
                  >
                    {section.visible ? <LucidIcon.Eye className="h-4 w-4" /> : <LucidIcon.EyeOff className="h-4 w-4 opacity-50" />}
                  </button>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${section.visible ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                    {section.visible ? 'Visible' : 'Hidden'}
                  </span>
                </div>
                <div className="flex space-x-2">
                  <button onClick={() => setIsEditing(isEditing === parentIndex ? null : parentIndex)} className="text-indigo-600 hover:text-indigo-900">
                    <LucidIcon.Edit3 className="h-4 w-4" />
                  </button>
                  <button onClick={() => deleteTermsSection(parentIndex)} className="text-red-600 hover:text-red-900">
                    <LucidIcon.Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {isEditing === parentIndex ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Section Title</label>
                    <input
                      type="text"
                      value={section.title}
                      onChange={(e) => updateTermsSection(parentIndex, { title: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Section Icon</label>
                    <div className="grid grid-cols-3 gap-3 p-2 bg-white border border-gray-300 rounded-md">
                      {iconOptions.map((option) => (
                        <button
                          key={option}
                          onClick={() => updateTermsSection(parentIndex, { icon: option })}
                          className={`flex items-center space-x-2 p-2 border rounded-md hover:border-indigo-500 ${
                            section.icon === option ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200'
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
                    <label className="block text-sm font-medium text-gray-700 mb-1">Content</label>
                    <textarea
                      rows={6}
                      value={section.content}
                      onChange={(e) => updateTermsSection(parentIndex, { content: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Display Order</label>
                    <input
                      type="number"
                      value={section.order}
                      onChange={(e) => updateTermsSection(parentIndex, { order: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm text-gray-700">{section.content}</p>
                  <div className="text-xs text-gray-500">Icon: {section.icon}</div>
                </div>
              )}

              {section.subsections && section.subsections.length > 0 && (
                <div className="mt-6 pl-6 border-l-2 border-gray-200">
                  <div className="flex justify-between items-center mb-4">
                    <h5 className="text-sm font-medium text-gray-700">Subsections</h5>
                    <button
                      onClick={() => addTermsSubsection(parentIndex)}
                      className="inline-flex items-center px-2 py-1 border border-transparent text-xs font-medium rounded text-indigo-600 bg-indigo-100 hover:bg-indigo-200"
                    >
                      <LucidIcon.Plus className="h-3 w-3 mr-1" /> Add Subsection
                    </button>
                  </div>

                  <div className="space-y-3">
                    <SortableList
                      items={section.subsections}
                      getId={(item) => item._id || item.title || `Item-${Math.random()}`}
                      onReorder={(newList) => updateTermsSection(parentIndex, { subsections: newList })}
                      renderItem={(subsection, subIndex) => (
                        <div key={subIndex} className={`bg-gray-50 rounded-lg p-4 border-l-4 ${subsection.visible ? 'border-green-400' : 'border-gray-300'}`}>
                          <div className="flex justify-between items-start mb-2">
                            <div className="flex items-center space-x-2">
                              <div className="w-1/2 mr-2 flex-col space-y-1">
                                <h6 className="text-sm font-medium text-gray-900">{subsection.title || 'New Subsection'}</h6>
                                <h6 className="text-sm font-normal text-gray-600">{subsection.content || 'New Subsection'}</h6>
                                <h6 className="text-sm font-normal text-gray-800">{subsection.icon || 'Subsection Icon'}</h6>
                              </div>
                              <button
                                onClick={() => updateTermsSubsection(parentIndex, subIndex, { visible: !subsection.visible })}
                                className={`p-1 rounded ${subsection.visible ? 'text-green-600 hover:text-green-800' : 'text-gray-400 hover:text-gray-600'}`}
                              >
                                {subsection.visible ? <LucidIcon.Eye className="h-3 w-3" /> : <LucidIcon.EyeOff className="h-3 w-3" />}
                              </button>
                            </div>
                            <div className="flex space-x-1">
                              <button onClick={() => setSubIsEditing(isSubEditing === subIndex ? null : subIndex)} className="text-indigo-600 hover:text-indigo-900">
                                <LucidIcon.Edit3 className="h-3 w-3" />
                              </button>
                              <button onClick={() => deleteTermsSubsection(parentIndex, subIndex)} className="text-red-600 hover:text-red-900">
                                <LucidIcon.Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>

                          {isSubEditing === subIndex ? (
                            <div className="space-y-3">
                              <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Subsection Title</label>
                                <input
                                  type="text"
                                  value={subsection.title}
                                  onChange={(e) => updateTermsSubsection(parentIndex, subIndex, { title: e.target.value })}
                                  className="w-full px-2 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                />
                              </div>
                              <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Subsection Icon</label>
                                <div className="grid grid-cols-3 gap-3 p-2 bg-white border border-gray-300 rounded-md">
                                  {iconOptions.map((option) => (
                                    <button
                                      key={option}
                                      onClick={() => updateTermsSubsection(parentIndex, subIndex, { icon: option })}
                                      className={`flex items-center space-x-2 p-2 border rounded-md hover:border-indigo-500 ${
                                        subsection.icon === option ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200'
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
                                <label className="block text-xs font-medium text-gray-700 mb-1">Content</label>
                                <textarea
                                  rows={3}
                                  value={subsection.content}
                                  onChange={(e) => updateTermsSubsection(parentIndex, subIndex, { content: e.target.value })}
                                  className="w-full px-2 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Order</label>
                                <input
                                  type="number"
                                  value={subsection.order}
                                  onChange={(e) => updateTermsSubsection(parentIndex, subIndex, { order: parseInt(e.target.value) })}
                                  className="w-20 px-2 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                />
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-1">
                              <p className="text-xs text-gray-700">{subsection.content}</p>
                              <p className="text-lg text-gray-600">{subsection.icon}</p>
                            </div>
                          )}
                        </div>
                      )}
                    />
                  </div>
                </div>
              )}

              {!section.subsections || section.subsections.length === 0 ? (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <button
                    onClick={() => addTermsSubsection(parentIndex)}
                    className="inline-flex items-center px-3 py-1 border border-gray-300 text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50"
                  >
                    <LucidIcon.Plus className="h-3 w-3 mr-1" /> Add Subsection
                  </button>
                </div>
              ) : null}
            </div>
          )}
        />
      </div>
    </div>
  );
});

export default TermsConditionsTab;