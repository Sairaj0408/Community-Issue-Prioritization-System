import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { complaintService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { AlertCircle, Clock, CheckCircle2, Plus, RefreshCw } from 'lucide-react';

const CitizenDashboard = () => {
  const { user } = useAuth();
  const { data: complaints, isLoading, refetch } = useQuery({
    queryKey: ['complaints'],
    queryFn: () => complaintService.getComplaints().then(res => res.data),
    refetchInterval: 5000, // Auto-refresh every 5 seconds
    refetchOnWindowFocus: true // Refresh when tab comes back to focus
  });

  const getStatusIcon = (status: string, approved: boolean) => {
    if (approved) return <CheckCircle2 className="text-green-500" />;
    switch (status) {
      case 'pending': return <Clock className="text-yellow-500" />;
      case 'in_progress': return <AlertCircle className="text-blue-500" />;
      case 'resolved': return <CheckCircle2 className="text-purple-500" />;
      default: return <AlertCircle className="text-gray-500" />;
    }
  };

  const getProgressColor = (progress?: string) => {
    switch (progress) {
      case 'not_started': return 'bg-gray-100 text-gray-700';
      case 'in_progress': return 'bg-blue-100 text-blue-700';
      case 'completed': return 'bg-purple-100 text-purple-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-2xl font-bold">My Complaints</h2>
        <div className="flex gap-2">
          <button
            onClick={() => refetch()}
            className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition flex items-center gap-2"
            title="Refresh status"
          >
            <RefreshCw size={18} />
            Refresh
          </button>
          <Link 
            to="/submit" 
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition flex items-center gap-2"
          >
            <Plus size={18} />
            Report New Issue
          </Link>
        </div>
      </div>

      {isLoading ? (
        <p>Loading...</p>
      ) : (
        <div className="grid gap-4">
          {complaints?.map((complaint: any) => (
            <div key={complaint.id} className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold mb-1">{complaint.title}</h3>
                  <p className="text-gray-600">{complaint.description}</p>
                </div>
                <div className="flex flex-col items-end">
                  {getStatusIcon(complaint.status, complaint.admin_approved)}
                  <span className="text-xs text-gray-400 mt-2">
                    {new Date(complaint.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 mb-4">
                <span className="px-2 py-1 bg-gray-100 rounded text-gray-700 text-sm capitalize">
                  {complaint.category || 'Processing...'}
                </span>
                <span className={`px-2 py-1 rounded text-sm capitalize ${
                  complaint.severity === 'high' ? 'bg-red-100 text-red-700' : 
                  complaint.severity === 'medium' ? 'bg-yellow-100 text-yellow-700' : 
                  'bg-green-100 text-green-700'
                }`}>
                  {complaint.severity || 'Analysing...'}
                </span>
                <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-sm font-medium">
                  Priority: {complaint.priority_score || '?'}
                </span>
              </div>

              {/* Contractor Assignment Status */}
              <div className="border-t pt-4 mt-4">
                {!complaint.assigned_contractor_id ? (
                  <div className="flex items-center gap-2 text-yellow-600">
                    <Clock size={16} />
                    <span className="text-sm">Waiting for contractor assignment...</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-green-600">
                      <CheckCircle2 size={16} />
                      <span className="text-sm font-medium">Contractor Assigned</span>
                    </div>
                    
                    {complaint.contractor_progress && (
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-500">Progress:</span>
                        <span className={`px-2 py-0.5 rounded text-xs capitalize ${getProgressColor(complaint.contractor_progress)}`}>
                          {complaint.contractor_progress.replace('_', ' ')}
                        </span>
                      </div>
                    )}

                    {complaint.contractor_notes && (
                      <div className="bg-gray-50 rounded p-2 mt-2">
                        <span className="text-xs text-gray-500">Contractor Update:</span>
                        <p className="text-sm text-gray-700 mt-1">{complaint.contractor_notes}</p>
                      </div>
                    )}

                    {complaint.contractor_progress === 'completed' && !complaint.admin_approved && (
                      <div className="flex items-center gap-2 text-purple-600 bg-purple-50 p-2 rounded">
                        <AlertCircle size={16} />
                        <span className="text-sm">Work completed - waiting for admin approval</span>
                      </div>
                    )}

                    {complaint.admin_approved && (
                      <div className="flex items-center gap-2 text-green-600 bg-green-50 p-2 rounded">
                        <CheckCircle2 size={16} />
                        <span className="text-sm font-medium">✓ Issue Resolved & Approved</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
          {complaints?.length === 0 && (
            <div className="text-center py-10 bg-white rounded-lg border-2 border-dashed">
              <p className="text-gray-500">No complaints reported yet.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CitizenDashboard;
