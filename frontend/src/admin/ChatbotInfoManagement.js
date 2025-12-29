import React, { useEffect, useState, useContext } from 'react';
import axios from '../utils/axiosConfig';
import { AdminAuthContext } from '../context/AdminAuthContext';
import socketService from '../services/socketService';
import './ContentManagement.css';

export default function ChatbotInfoManagement() {
  const { adminUser } = useContext(AdminAuthContext);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: '', prompt: '', visibility: 'private' });
  const [saving, setSaving] = useState(false);

  const fetchList = async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await axios.get('/api/admin/chatbot-info');
      const data = resp.data?.data || resp.data || [];
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed fetching chatbot info:', err);
      setError('Failed to load entries');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    fetchList();
    
    // Listen for real-time chatbot instruction updates via Socket.io
    const socket = socketService.getSocket();
    if (socket) {
      socket.on('chatbotInfoUpdated', (data) => {
        console.log('Chatbot instructions updated:', data);
        fetchList();
      });

      return () => {
        socket.off('chatbotInfoUpdated');
      };
    }
  }, []);

  const startCreate = () => {
    setEditing(null);
    setForm({ title: '', prompt: '', visibility: 'private' });
  };

  const startEdit = async (id) => {
    try {
      const resp = await axios.get(`/api/admin/chatbot-info/${id}`);
      const data = resp.data?.data || {};
      setEditing(id);
      setForm({
        title: data.title || '',
        prompt: data.prompt || '',
        visibility: data.visibility || 'private'
      });
    } catch (err) {
      console.error('Failed to load entry:', err);
      alert('Failed to load entry for editing');
    }
  };

  const save = async (e) => {
    e && e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await axios.put(`/api/admin/chatbot-info/${editing}`, form);
      } else {
        await axios.post('/api/admin/chatbot-info', form);
      }
      await fetchList();
      setEditing(null);
      setForm({ title: '', prompt: '', visibility: 'private' });
    } catch (err) {
      console.error('Save failed:', err);
      alert('Save failed');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this Chatbot entry?')) return;
    try {
      await axios.delete(`/api/admin/chatbot-info/${id}`);
      await fetchList();
    } catch (err) {
      console.error('Delete failed:', err);
      alert('Delete failed');
    }
  };

  const setAsActive = async (id) => {
    try {
      setSaving(true);
      await axios.put(`/api/admin/chatbot-info/${id}/set-active`);
      await fetchList();
      alert('✅ Chatbot instructions have been activated! The AI will now follow these guidelines.');
    } catch (err) {
      console.error('Failed to set active:', err);
      alert('Failed to activate chatbot instructions');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="content-management">
      <div className="section-header">
        <h2>Chatbot Information</h2>
        <p>Define training prompts and assistant behavior. Stored securely.</p>
        <div style={{marginTop:10}}>
          <button className="btn" onClick={startCreate}>+ Create New</button>
        </div>
      </div>

      {/* Show which instructions are currently active */}
      {items.some(i => i.isActive) && (
        <div style={{ 
          backgroundColor: '#e8f8f5', 
          border: '2px solid #27ae60', 
          padding: '16px', 
          borderRadius: '8px', 
          marginBottom: '2rem',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '12px',
          boxShadow: '0 2px 6px rgba(39, 174, 96, 0.1)'
        }}>
          <span style={{ fontSize: '24px', marginTop: '2px' }}>✓</span>
          <div>
            <div style={{ fontWeight: '600', color: '#16a085', marginBottom: '4px', fontSize: '15px' }}>
              Active Instructions
            </div>
            <p style={{ margin: '0', color: '#27ae60', fontSize: '13px', lineHeight: '1.5' }}>
              "{items.find(i => i.isActive)?.title}" • The AI chatbot is now using these communication guidelines and instructions.
            </p>
          </div>
        </div>
      )}

      <div className="content-section">
        {loading ? (
          <p style={{ textAlign: 'center', color: '#7f8c8d', padding: '2rem' }}>⏳ Loading instructions...</p>
        ) : (
          <table className="table" style={{ borderCollapse: 'collapse', width: '100%' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #e0e0e0' }}>
                <th style={{ padding: '14px', textAlign: 'left', fontWeight: '600', color: '#2c3e50', fontSize: '13px' }}>Title</th>
                <th style={{ padding: '14px', textAlign: 'center', fontWeight: '600', color: '#2c3e50', fontSize: '13px' }}>Status</th>
                <th style={{ padding: '14px', textAlign: 'left', fontWeight: '600', color: '#2c3e50', fontSize: '13px' }}>Updated</th>
                <th style={{ padding: '14px', textAlign: 'center', fontWeight: '600', color: '#2c3e50', fontSize: '13px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((i, idx) => (
                <tr 
                  key={i._id}
                  style={{ 
                    backgroundColor: idx % 2 === 0 ? '#fff' : '#f8f9fa',
                    borderBottom: '1px solid #ecf0f1',
                    transition: 'background-color 0.2s ease'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f0f7ff'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = idx % 2 === 0 ? '#fff' : '#f8f9fa'}
                >
                  <td style={{ padding: '14px', color: '#2c3e50', fontWeight: '500' }}>{i.title}</td>
                  <td style={{ padding: '14px', textAlign: 'center' }}>
                    {i.isActive ? (
                      <span style={{ 
                        color: '#27ae60', 
                        fontWeight: '600', 
                        display: 'inline-flex',
                        alignItems: 'center', 
                        gap: '4px',
                        backgroundColor: '#e8f8f5',
                        padding: '4px 10px',
                        borderRadius: '20px',
                        fontSize: '12px'
                      }}>
                        ✓ Active
                      </span>
                    ) : (
                      <span style={{ 
                        color: '#95a5a6', 
                        fontSize: '12px',
                        fontWeight: '500'
                      }}>Inactive</span>
                    )}
                  </td>
                  <td style={{ padding: '14px', color: '#7f8c8d', fontSize: '13px' }}>
                    {new Date(i.updatedAt).toLocaleDateString('en-US', { 
                      month: 'short', 
                      day: 'numeric', 
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </td>
                  <td style={{ padding: '14px', textAlign: 'center' }}>
                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', alignItems: 'center' }}>
                      <button 
                        className="action-btn edit-btn" 
                        onClick={() => startEdit(i._id)}
                        style={{ 
                          padding: '6px 12px',
                          fontSize: '12px',
                          fontWeight: '500',
                          border: '1px solid #3498db',
                          borderRadius: '5px',
                          backgroundColor: '#ecf8ff',
                          color: '#2980b9',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.target.style.backgroundColor = '#3498db';
                          e.target.style.color = '#fff';
                        }}
                        onMouseLeave={(e) => {
                          e.target.style.backgroundColor = '#ecf8ff';
                          e.target.style.color = '#2980b9';
                        }}
                      >
                        Edit
                      </button>
                      {!i.isActive && (
                        <button 
                          onClick={() => setAsActive(i._id)}
                          disabled={saving}
                          style={{ 
                            padding: '6px 12px',
                            fontSize: '12px',
                            fontWeight: '500',
                            border: 'none',
                            borderRadius: '5px',
                            backgroundColor: '#27ae60',
                            color: 'white',
                            cursor: saving ? 'not-allowed' : 'pointer',
                            transition: 'all 0.2s ease',
                            opacity: saving ? 0.6 : 1
                          }}
                          onMouseEnter={(e) => !saving && (e.target.style.backgroundColor = '#229954')}
                          onMouseLeave={(e) => !saving && (e.target.style.backgroundColor = '#27ae60')}
                        >
                          Activate
                        </button>
                      )}
                      <button 
                        className="action-btn delete-btn" 
                        onClick={() => remove(i._id)}
                        style={{ 
                          padding: '6px 12px',
                          fontSize: '12px',
                          fontWeight: '500',
                          border: '1px solid #e74c3c',
                          borderRadius: '5px',
                          backgroundColor: '#fadbd8',
                          color: '#c0392b',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.target.style.backgroundColor = '#e74c3c';
                          e.target.style.color = '#fff';
                        }}
                        onMouseLeave={(e) => {
                          e.target.style.backgroundColor = '#fadbd8';
                          e.target.style.color = '#c0392b';
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={4} style={{textAlign: 'center', padding: '2rem', color: '#95a5a6'}}>
                    <p style={{ margin: 0, fontSize: '14px' }}>📋 No instructions yet. Create one to get started!</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      <div className="content-section">
        <h3 style={{ 
          marginBottom: '2rem', 
          fontSize: '1.4rem',
          fontWeight: '600',
          color: '#1a1a1a',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          {editing ? '📝 Edit Instructions' : '🚀 Create New Instructions'}
        </h3>
        <form onSubmit={save} className="content-form" style={{ maxWidth: '900px' }}>
          <div className="form-group" style={{ marginBottom: '1.8rem' }}>
            <label style={{ 
              fontWeight: '600', 
              marginBottom: '0.8rem', 
              display: 'block',
              fontSize: '0.95rem',
              color: '#2c3e50'
            }}>
              Title <span style={{ color: '#e74c3c' }}>*</span>
            </label>
            <input 
              value={form.title} 
              onChange={e => setForm({...form, title: e.target.value})} 
              placeholder="e.g., Friendly Support, Professional B2B, Casual Helper"
              required 
              style={{ 
                width: '100%', 
                padding: '12px 14px', 
                fontSize: '14px',
                border: '2px solid #e0e0e0',
                borderRadius: '8px',
                transition: 'all 0.3s ease',
                fontFamily: 'inherit',
                boxSizing: 'border-box'
              }}
              onFocus={(e) => e.target.style.borderColor = '#27ae60'}
              onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
            />
            <p style={{ fontSize: '12px', color: '#7f8c8d', marginTop: '0.5rem' }}>
              Give your instruction set a descriptive name
            </p>
          </div>

          <div className="form-group" style={{ marginBottom: '1.8rem' }}>
            <label style={{ 
              fontWeight: '600', 
              marginBottom: '0.8rem', 
              display: 'block',
              fontSize: '0.95rem',
              color: '#2c3e50'
            }}>
              Instructions <span style={{ color: '#e74c3c' }}>*</span>
            </label>
            <textarea 
              rows={12} 
              value={form.prompt} 
              onChange={e => setForm({...form, prompt: e.target.value})} 
              placeholder="Define all chatbot behavior, tone, and guidelines here. Be specific about:
• Tone and personality (friendly, professional, casual, etc.)
• Response style (concise, detailed, with examples, etc.)
• What to do and avoid
• Special instructions and edge cases

Example: Be friendly and use plant emojis. Ask follow-up questions to understand customer needs. Suggest complementary products naturally."
              required 
              style={{ 
                width: '100%', 
                padding: '14px', 
                fontSize: '13px', 
                fontFamily: 'Menlo, Monaco, Courier New, monospace',
                border: '2px solid #e0e0e0',
                borderRadius: '8px',
                resize: 'vertical',
                minHeight: '280px',
                transition: 'all 0.3s ease',
                boxSizing: 'border-box',
                lineHeight: '1.5'
              }}
              onFocus={(e) => e.target.style.borderColor = '#27ae60'}
              onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
            />
            <p style={{ fontSize: '12px', color: '#7f8c8d', marginTop: '0.5rem' }}>
              Complete guidelines for AI behavior. User defines everything here.
            </p>
          </div>

          <div className="form-group" style={{ marginBottom: '2rem' }}>
            <label style={{ 
              fontWeight: '600', 
              marginBottom: '0.8rem', 
              display: 'block',
              fontSize: '0.95rem',
              color: '#2c3e50'
            }}>
              Visibility
            </label>
            <select 
              value={form.visibility} 
              onChange={e => setForm({...form, visibility: e.target.value})}
              style={{ 
                width: '100%', 
                padding: '12px 14px', 
                fontSize: '14px',
                border: '2px solid #e0e0e0',
                borderRadius: '8px',
                transition: 'all 0.3s ease',
                fontFamily: 'inherit',
                backgroundColor: '#fff',
                cursor: 'pointer',
                boxSizing: 'border-box'
              }}
              onFocus={(e) => e.target.style.borderColor = '#27ae60'}
              onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
            >
              <option value="private">🔒 Private (Only visible to admins)</option>
              <option value="public">🌐 Public (Can be viewed by others)</option>
            </select>
            <p style={{ fontSize: '12px', color: '#7f8c8d', marginTop: '0.5rem' }}>
              Control who can see these instructions
            </p>
          </div>

          <div className="form-actions" style={{ 
            marginTop: '2.5rem', 
            display: 'flex', 
            gap: '12px',
            alignItems: 'center'
          }}>
            <button 
              type="submit" 
              disabled={saving}
              style={{ 
                flex: 1, 
                padding: '14px 20px', 
                fontSize: '15px', 
                fontWeight: '600',
                border: 'none',
                borderRadius: '8px',
                backgroundColor: saving ? '#bdc3c7' : '#27ae60',
                color: 'white',
                cursor: saving ? 'not-allowed' : 'pointer',
                transition: 'all 0.3s ease',
                boxShadow: '0 2px 8px rgba(39, 174, 96, 0.2)',
                opacity: saving ? 0.7 : 1
              }}
              onMouseEnter={(e) => !saving && (e.target.style.backgroundColor = '#229954')}
              onMouseLeave={(e) => !saving && (e.target.style.backgroundColor = '#27ae60')}
            >
              {saving ? '⏳ Saving...' : (editing ? '✓ Update' : '➕ Create')}
            </button>
            {editing && (
              <button 
                type="button" 
                onClick={() => { 
                  setEditing(null); 
                  setForm({ title:'', prompt:'', visibility:'private' }) 
                }}
                style={{ 
                  padding: '14px 24px',
                  fontSize: '14px',
                  fontWeight: '600',
                  border: '2px solid #95a5a6',
                  borderRadius: '8px',
                  backgroundColor: 'transparent',
                  color: '#2c3e50',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.target.style.backgroundColor = '#ecf0f1';
                  e.target.style.borderColor = '#34495e';
                }}
                onMouseLeave={(e) => {
                  e.target.style.backgroundColor = 'transparent';
                  e.target.style.borderColor = '#95a5a6';
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
