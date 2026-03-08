import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService, complaintService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Camera, MapPin, Loader2 } from 'lucide-react';

const SubmitComplaint = () => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      if (file) {
        formData.append('file', file);
      }
      // Default location if not provided
      formData.append('latitude', '0');
      formData.append('longitude', '0');

      await complaintService.createComplaint(formData);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to submit complaint');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto mt-10 p-8 bg-white rounded-xl shadow-lg border border-gray-100">
      <h2 className="text-3xl font-bold mb-8 text-gray-800">Report an Issue</h2>
      {error && (
        <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-lg border border-red-100">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Issue Title</label>
          <input
            type="text"
            className="w-full p-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
            placeholder="e.g. Large Pothole on Main St"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Description</label>
          <textarea
            className="w-full p-3 border border-gray-200 rounded-lg h-32 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
            placeholder="Describe the issue in detail..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Upload Photo (Optional)</label>
          <div className="relative border-2 border-dashed border-gray-200 rounded-lg p-6 hover:border-blue-500 transition cursor-pointer group text-center">
            <input
              type="file"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              accept="image/*"
            />
            <div className="flex flex-col items-center">
              <Camera className="w-10 h-10 text-gray-400 group-hover:text-blue-500 mb-2" />
              <p className="text-sm text-gray-500">
                {file ? file.name : 'Click to upload or drag and drop'}
              </p>
            </div>
          </div>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white py-4 rounded-lg font-bold hover:bg-blue-700 transition disabled:bg-blue-300 flex justify-center items-center gap-2 shadow-md"
        >
          {loading ? (
            <><Loader2 className="w-5 h-5 animate-spin" /> Processing with AI...</>
          ) : (
            'Submit Report'
          )}
        </button>
      </form>
    </div>
  );
};

export default SubmitComplaint;
