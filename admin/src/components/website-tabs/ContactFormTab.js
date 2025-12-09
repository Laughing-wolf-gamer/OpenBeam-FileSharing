import React, { memo } from 'react';
import * as LucidIcon from 'lucide-react';
import { SortableList } from '../helpers/SortableList';

const ContactFormTab = memo(function ContactFormTab({
  contactFormMeta,
  setContactFormMeta,
  iconOptions,
  isEditing,
  setIsEditing,
  renderPageMeta,
  addContactFormInfo,
  updateContactFormInfo,
  deleteContactFormInfo,
  toggleContactFormInfoVisibility,
}) {
  return (
    <div className="space-y-6">
      {renderPageMeta(contactFormMeta, setContactFormMeta)}

      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium text-gray-900">Contact Form Info</h3>
        <button onClick={addContactFormInfo} className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700">
          <LucidIcon.Plus className="h-4 w-4 mr-2" /> Add Info
        </button>
      </div>

      <div className="space-y-4">
        {contactFormMeta.contactInfo && contactFormMeta.contactInfo.length > 0 && (
          <SortableList
            items={contactFormMeta.contactInfo}
            onReorder={(newList) => setContactFormMeta({ ...contactFormMeta, contactInfo: newList })}
            getId={(item) => item._id || item.label || `item-${Math.random()}`}
            renderItem={(field, index) => (
              <div key={index} className={`bg-white shadow rounded-lg p-6 border-l-4 ${field.visible ? 'border-green-400' : 'border-gray-300'}`}>
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center space-x-3">
                    <h4 className="text-md font-medium text-gray-900">{field.label || 'New Info'}</h4>
                    <button
                      onClick={() => toggleContactFormInfoVisibility(index)}
                      className={`p-1 rounded ${field.visible ? 'text-green-600 hover:text-green-800' : 'text-gray-400 hover:text-gray-600'}`}
                      title={field.visible ? 'Hide field' : 'Show field'}
                    >
                      {field.visible ? <LucidIcon.Eye className="h-4 w-4" /> : <LucidIcon.EyeOff className="h-4 w-4" />}
                    </button>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${field.visible ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                      {field.visible ? 'Visible' : 'Hidden'}
                    </span>
                    <span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">{field.type}</span>
                  </div>
                  <div className="flex space-x-2">
                    <button onClick={() => setIsEditing(isEditing === index ? null : index)} className="text-indigo-600 hover:text-indigo-900">
                      <LucidIcon.Edit3 className="h-4 w-4" />
                    </button>
                    <button onClick={() => deleteContactFormInfo(index)} className="text-red-600 hover:text-red-900">
                      <LucidIcon.Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {isEditing === index ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Icon</label>
                      <div className="grid grid-cols-3 gap-2 p-2 bg-white border border-gray-300 rounded-md">
                        {iconOptions.map((option) => (
                          <button
                            key={option}
                            type="button"
                            onClick={() => updateContactFormInfo(index, { icon: option })}
                            className={`flex items-center space-x-2 p-2 border rounded-md hover:border-indigo-500 ${
                              field.icon === option ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200'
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
                      <label className="block text-sm font-medium text-gray-700 mb-1">Label</label>
                      <input
                        type="text"
                        value={field.label}
                        onChange={(e) => updateContactFormInfo(index, { label: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="Field Label"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Field Type</label>
                      <select
                        value={field.type}
                        onChange={(e) => updateContactFormInfo(index, { type: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="text">Text</option>
                        <option value="email">Email</option>
                        <option value="tel">Phone</option>
                        <option value="number">Number</option>
                        <option value="url">URL</option>
                        <option value="textarea">Textarea</option>
                        <option value="select">Select Dropdown</option>
                        <option value="checkbox">Checkbox</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Value</label>
                      <input
                        type="text"
                        value={field.value}
                        onChange={(e) => updateContactFormInfo(index, { value: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Link</label>
                      <input
                        type="text"
                        value={field.link}
                        onChange={(e) => updateContactFormInfo(index, { link: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                      <textarea
                        rows={4}
                        value={field.description || ''}
                        onChange={(e) => updateContactFormInfo(index, { description: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="Description"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center space-x-4 text-sm text-gray-600">
                      <span><strong>Label:</strong> {field.label}</span>
                      <span><strong>Type:</strong> {field.type}</span>
                      <span><strong>Value:</strong> {field.value}</span>
                      <span><strong>Icon:</strong> {field.icon}</span>
                      <span><strong>Description:</strong> {field.description}</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          />
        )}
      </div>
    </div>
  );
});

export default ContactFormTab;