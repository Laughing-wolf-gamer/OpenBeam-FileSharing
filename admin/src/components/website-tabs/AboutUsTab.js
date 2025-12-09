import React, { memo } from 'react';
import * as LucidIcon from 'lucide-react';

const AboutUsTab = memo(function AboutUsTab({
  aboutMeta,
  setAboutMeta,
  renderPageMeta,
  aboutSections,
  setAboutSections,
  isEditing,
  setIsEditing,
  teamMembers,
  setTeamMembers,
  medias,
  addTeamMember,
  updateTeamMember,
  deleteTeamMember,
  toggleTeamMemberVisibility,
  handleSaveTeamMembersSettings,
  toggleTeamMemberVisible
}) {
  const renderSectionsEditor = (sections, setSections, title) => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium text-gray-900">{title}</h3>
        <button
          onClick={() => {
            const newSection = { id: Date.now().toString(), title: '', content: '', visible: true };
            setSections([...sections, newSection]);
            setIsEditing(sections.length + 1);
          }}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
        >
          <LucidIcon.Plus className="h-4 w-4 mr-2" /> Add Section
        </button>
      </div>

      {sections.map((section, index) => (
        <div key={index} className={`bg-white shadow rounded-lg p-6 border-l-4 ${section.visible ? 'border-green-400' : 'border-gray-300'}`}>
          {/* Simplified editor (you can expand like others) */}
          <div className="space-y-2">
            <input
              value={section.title}
              onChange={(e) => setSections(sections.map((s, i) => i === index ? { ...s, title: e.target.value } : s))}
              className="w-full px-3 py-2 border rounded-md"
              placeholder="Section Title"
            />
            <textarea
              rows={4}
              value={section.content}
              onChange={(e) => setSections(sections.map((s, i) => i === index ? { ...s, content: e.target.value } : s))}
              className="w-full px-3 py-2 border rounded-md"
              placeholder="Section Content"
            />
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      {renderPageMeta(aboutMeta, setAboutMeta)}
      {renderSectionsEditor(aboutSections, setAboutSections, 'About Us Sections')}

      <div className="border-t pt-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-medium text-gray-900">Team Members</h3>
          <button onClick={addTeamMember} className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700">
            <LucidIcon.Plus className="h-4 w-4 mr-2" /> Add Team Member
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {teamMembers.map((member, index) => (
            <div key={index} className={`bg-white shadow rounded-lg p-6 border-l-4 ${member.visible ? 'border-green-400' : 'border-gray-300'}`}>
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center space-x-3">
                  <h4 className="text-md font-medium text-gray-900">{member.name || 'New Team Member'}</h4>
                  <button
                    onClick={() => (toggleTeamMemberVisibility(index), toggleTeamMemberVisible(member._id))}
                    className={`p-1 rounded ${member.visible ? 'text-green-600 hover:text-green-800' : 'text-gray-400 hover:text-gray-600'}`}
                    title={member.visible ? 'Hide member' : 'Show member'}
                  >
                    {member.visible ? <LucidIcon.Eye className="h-4 w-4" /> : <LucidIcon.EyeOff className="h-4 w-4 opacity-50" />}
                  </button>
                </div>
                <div className="flex space-x-2">
                  <button onClick={() => setIsEditing(isEditing === index ? null : index)} className="text-indigo-600 hover:text-indigo-900">
                    <LucidIcon.Edit3 className="h-4 w-4" />
                  </button>
                  <button onClick={() => (deleteTeamMember(index))} className="text-red-600 hover:text-red-900">
                    <LucidIcon.Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {isEditing === index ? (
                <div className="space-y-4">
                  <input
                    value={member.name}
                    onChange={(e) => updateTeamMember(index, { name: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md"
                    placeholder="Name"
                  />
                  <input
                    value={member.role}
                    onChange={(e) => updateTeamMember(index, { role: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md"
                    placeholder="Role"
                  />
                  <textarea
                    rows={3}
                    value={member.bio}
                    onChange={(e) => updateTeamMember(index, { bio: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md"
                    placeholder="Bio"
                  />
                  <select
                    className="w-full px-3 mb-4 py-2 border rounded-md"
                    value={member.image}
                    onChange={(e) => updateTeamMember(index, { image: e.target.value })}
                  >
                    <option value="">Select an image</option>
                    {medias?.map((item, i) => (
                      <option key={i} value={item.url}>{item.name}</option>
                    ))}
                  </select>
                  {member.image && <img src={member.image} alt={member.name} className="w-max h-min object-cover mb-6" />}
                  <div>
                    <button
                      onClick={() => handleSaveTeamMembersSettings(index)}
                      className="w-full px-3 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                    >
                      Save
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center space-x-3 mb-3">
                    {member.image && <img src={member.image} alt={member.name} className="w-12 h-12 rounded-full object-cover" />}
                    <div>
                      <p className="font-medium text-gray-900">{member.role}</p>
                      <p className="text-sm text-gray-600">{member.email}</p>
                    </div>
                  </div>
                  <p className="text-sm text-gray-700">{member.bio}</p>
                  <div className="text-xs text-gray-500">Order: {member.order}</div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});

export default AboutUsTab;