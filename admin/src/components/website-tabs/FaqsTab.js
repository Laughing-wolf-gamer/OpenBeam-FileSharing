import React, { memo } from 'react';
import * as LucidIcon from 'lucide-react';
import { SortableList } from '../helpers/SortableList';

const FaqsTab = memo(function FaqsTab({
  faqsMeta,
  setFaqsMeta,
  faqs,
  setFaqs,
  faqCategories,
  setFaqCategories,
  isEditing,
  setIsEditing,
  renderPageMeta,
  addFAQ,
  updateFAQ,
  deleteFAQ,
  toggleFAQVisibility
}) {
  return (
    <div className="space-y-6">
      {renderPageMeta(faqsMeta, setFaqsMeta)}

      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium text-gray-900">FAQ Management</h3>
        <button onClick={addFAQ} className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700">
          <LucidIcon.Plus className="h-4 w-4 mr-2" /> Add FAQ
        </button>
      </div>

      <div className="rounded-xl p-6 border">
        <h2 className="text-xl font-semibold text-white mb-6">FAQ Categories</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {faqCategories?.map((category, index) => (
            <div key={index} className="flex items-center justify-between p-4 bg-gray-300 rounded-lg">
              <div className="flex items-center space-x-3">
                {LucidIcon[category.icon]
                  ? React.createElement(LucidIcon[category.icon], { className: 'w-6 h-6 text-gray-700' })
                  : <LucidIcon.HelpCircle className="w-6 h-6 text-gray-400" />}
                <span className="text-gray-600 font-medium">{category.name}</span>
              </div>
              <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                {faqs.filter(f => f.category === category.name && f.enabled).length}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <SortableList
          items={faqs}
          onReorder={(newList) => setFaqs(newList)}
          getId={(item) => item._id || item.question || `Item-${Math.random()}`}
          renderItem={(faq, index) => (
            <div key={index} className={`bg-white shadow rounded-lg p-6 border-l-4 ${faq.visible ? 'border-green-400' : 'border-gray-300'}`}>
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center space-x-3">
                  <h4 className="text-md font-medium text-gray-900">{faq.question || 'New FAQ'}</h4>
                  <button
                    onClick={() => toggleFAQVisibility(index)}
                    className={`p-1 rounded ${faq.visible ? 'text-green-600 hover:text-green-800' : 'text-gray-400 hover:text-gray-600'}`}
                  >
                    {faq.visible ? <LucidIcon.Eye className="h-4 w-4" /> : <LucidIcon.EyeOff className="h-4 w-4 opacity-50" />}
                  </button>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${faq.visible ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                    {faq.visible ? 'Visible' : 'Hidden'}
                  </span>
                  <span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">{faq.category}</span>
                </div>
                <div className="flex space-x-2">
                  <button onClick={() => setIsEditing(isEditing === index ? null : index)} className="text-indigo-600 hover:text-indigo-900">
                    <LucidIcon.Edit3 className="h-4 w-4" />
                  </button>
                  <button onClick={() => deleteFAQ(index)} className="text-red-600 hover:text-red-900">
                    <LucidIcon.Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {isEditing === index ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Question</label>
                    <input
                      type="text"
                      value={faq.question}
                      onChange={(e) => updateFAQ(index, { question: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Answer</label>
                    <textarea
                      rows={4}
                      value={faq.answer}
                      onChange={(e) => updateFAQ(index, { answer: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                      <select
                        value={faq.category}
                        onChange={(e) => updateFAQ(index, { category: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        {faqCategories.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Display Order</label>
                      <input
                        type="number"
                        value={faq.order}
                        onChange={(e) => updateFAQ(index, { order: parseInt(e.target.value) })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm text-gray-700">{faq.answer}</p>
                </div>
              )}
            </div>
          )}
        />
      </div>
    </div>
  );
});

export default FaqsTab;