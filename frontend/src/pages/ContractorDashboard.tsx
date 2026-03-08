import React, { useState, useEffect } from 'react';
import { complaintService } from '../services/api';

interface Complaint {
  id: string;
  title: string;
  description: string;
  category: string;
  severity: string;
  priority_score: number;
  status: string;
  citizen_id: string;
  created_at: string;
  assigned_contractor_id?: string;
  contractor_progress?: string;
  contractor_notes?: string;
  admin_approved: boolean;
  completed_at?: string;
}

const ContractorDashboard = () => {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [progress, setProgress] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    fetchComplaints();
  }, []);

  const fetchComplaints = async () => {
    try {
      const res = await complaintService.getComplaints();
      setComplaints(res.data);
    } catch (err) {
      console.error('Failed to fetch complaints:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProgress = async (complaintId: string) => {
    try {
      await complaintService.updateProgress(complaintId, progress, notes);
      fetchComplaints();
      setSelectedComplaint(null);
      setProgress('');
      setNotes('');
    } catch (err) {
      console.error('Failed to update progress:', err);
    }
  };

  const getStatusColor = (status: string, approved: boolean) => {
    if (approved) return 'bg-green-100 text-green-800';
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'in_progress': return 'bg-blue-100 text-blue-800';
      case 'resolved': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getProgressColor = (progress: string) => {
    switch (progress) {
      case 'not_started': return 'bg-gray-100 text-gray-800';
      case 'in_progress': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) return <div className="p-8">Loading...</div>;

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <h1 className="text-3xl font-bold mb-6 text-gray-800">Contractor Dashboard</h1>
      <p className="text-gray-600 mb-6">View and update your assigned tasks</p>
      
      {complaints.length === 0 ? (
        <div className="bg-white rounded-xl shadow-lg p-8 text-center">
          <p className="text-gray-500">No tasks assigned yet</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {complaints.map((c) => (
            <div key={c.id} className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100">
              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-lg font-bold text-gray-900">{c.title}</h3>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    c.severity === 'high' ? 'bg-red-100 text-red-800' :
                    c.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-green-100 text-green-800'
                  }`}>
                    {c.severity}
                  </span>
                </div>
                
                <p className="text-gray-600 text-sm mb-4 line-clamp-2">{c.description}</p>
                
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Category:</span>
                    <span className="font-medium">{c.category}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Priority Score:</span>
                    <span className="font-medium">{c.priority_score}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Status:</span>
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(c.status, c.admin_approved)}`}>
                      {c.admin_approved ? 'Approved' : c.status}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Progress:</span>
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${getProgressColor(c.contractor_progress || '')}`}>
                      {c.contractor_progress || 'Not Started'}
                    </span>
                  </div>
                </div>

                {c.contractor_notes && (
                  <div className="bg-gray-50 rounded-lg p-3 mb-4">
                    <p className="text-xs text-gray-500 mb-1">Your Notes:</p>
                    <p className="text-sm text-gray-700">{c.contractor_notes}</p>
                  </div>
                )}

                {c.admin_approved && (
                  <div className="bg-green-50 rounded-lg p-3 mb-4">
                    <p className="text-sm text-green-700 font-medium">✓ Approved by Admin</p>
                  </div>
                )}

                {!c.admin_approved && (
                  <button
                    onClick={() => {
                      setSelectedComplaint(c);
                      setProgress(c.contractor_progress || 'not_started');
                      setNotes(c.contractor_notes || '');
                    }}
                    className="w-full bg-blue-600 text-white py-2 rounded-lg font-medium hover:bg-blue-700 transition"
                  >
                    Update Progress
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Update Progress Modal */}
      {selectedComplaint && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-xl font-bold mb-4">Update Progress</h3>
            <p className="text-gray-600 mb-4">{selectedComplaint.title}</p>
            
            <label className="block text-sm font-medium text-gray-700 mb-2">Progress Status</label>
            <select
              value={progress}
              onChange={(e) => setProgress(e.target.value)}
              className="w-full p-3 border border-gray-200 rounded-lg mb-4"
            >
              <option value="not_started">Not Started</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>

            <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Update your progress notes..."
              className="w-full p-3 border border-gray-200 rounded-lg mb-4 h-24 resize-none"
            />

            {progress === 'completed' && (
              <div className="bg-yellow-50 rounded-lg p-3 mb-4">
                <p className="text-sm text-yellow-700">
                  ⚠️ Marking as completed will notify admin for approval.
                </p>
              </div>
            )}
            
            <div className="flex gap-3">
              <button
                onClick={() => handleUpdateProgress(selectedComplaint.id)}
                className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-medium hover:bg-blue-700"
              >
                Save Update
              </button>
              <button
                onClick={() => {setSelectedComplaint(null); setProgress(''); setNotes('');}}
                className="flex-1 bg-gray-200 text-gray-800 py-2 rounded-lg font-medium hover:bg-gray-300"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContractorDashboard;
