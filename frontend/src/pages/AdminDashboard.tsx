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

interface Contractor {
  id: string;
  full_name: string;
  email: string;
}

const AdminDashboard = () => {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [contractors, setContractors] = useState<Contractor[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [selectedContractor, setSelectedContractor] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [complaintsRes, contractorsRes] = await Promise.all([
        complaintService.getAll(),
        complaintService.getContractors()
      ]);
      setComplaints(complaintsRes.data);
      setContractors(contractorsRes.data);
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAssign = async (complaintId: string) => {
    if (!selectedContractor) return;
    try {
      await complaintService.assignContractor(complaintId, selectedContractor);
      fetchData();
      setSelectedComplaint(null);
      setSelectedContractor('');
    } catch (err) {
      console.error('Failed to assign contractor:', err);
    }
  };

  const handleApprove = async (complaintId: string) => {
    try {
      await complaintService.approveCompletion(complaintId);
      fetchData();
    } catch (err) {
      console.error('Failed to approve:', err);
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

  if (loading) return <div className="p-8">Loading...</div>;

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <h1 className="text-3xl font-bold mb-6 text-gray-800">Admin Dashboard</h1>
      
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold">All Complaints</h2>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Title</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Severity</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Priority</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Contractor</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Progress</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {complaints.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium text-gray-900">{c.title}</td>
                  <td className="px-6 py-4 text-gray-600">{c.category}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      c.severity === 'high' ? 'bg-red-100 text-red-800' :
                      c.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-green-100 text-green-800'
                    }`}>
                      {c.severity}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-600">{c.priority_score}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(c.status, c.admin_approved)}`}>
                      {c.admin_approved ? 'Approved' : c.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {c.assigned_contractor_id ? 
                      contractors.find(co => co.id === c.assigned_contractor_id)?.full_name || 'Assigned' 
                      : 'Not Assigned'}
                  </td>
                  <td className="px-6 py-4 text-gray-600">{c.contractor_progress || '-'}</td>
                  <td className="px-6 py-4">
                    {!c.assigned_contractor_id && (
                      <button
                        onClick={() => setSelectedComplaint(c)}
                        className="text-blue-600 hover:text-blue-800 font-medium"
                      >
                        Assign
                      </button>
                    )}
                    {c.contractor_progress === 'completed' && !c.admin_approved && (
                      <button
                        onClick={() => handleApprove(c.id)}
                        className="text-green-600 hover:text-green-800 font-medium"
                      >
                        Approve
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Assign Modal */}
      {selectedComplaint && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-xl font-bold mb-4">Assign Contractor</h3>
            <p className="text-gray-600 mb-4">Complaint: {selectedComplaint.title}</p>
            
            <select
              value={selectedContractor}
              onChange={(e) => setSelectedContractor(e.target.value)}
              className="w-full p-3 border border-gray-200 rounded-lg mb-4"
            >
              <option value="">Select Contractor</option>
              {contractors.map((co) => (
                <option key={co.id} value={co.id}>{co.full_name} ({co.email})</option>
              ))}
            </select>
            
            <div className="flex gap-3">
              <button
                onClick={() => handleAssign(selectedComplaint.id)}
                disabled={!selectedContractor}
                className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-300"
              >
                Assign
              </button>
              <button
                onClick={() => {setSelectedComplaint(null); setSelectedContractor('');}}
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

export default AdminDashboard;
