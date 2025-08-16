import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchAllLiveShares, clearError } from '../store-slice/live-share-slice';
import { Search, Users, Lock, Clock, Activity } from 'lucide-react';
import { useToast } from '../context/ToastContext';

export const LiveShares = () => {
  const dispatch = useDispatch();
  const { toast } = useToast();
  const { liveShares, pagination, isLoading, error } = useSelector(s => s.liveShares);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [keyWord, setKeyWord] = useState('');

  useEffect(() => { dispatch(fetchAllLiveShares({ page, limit, keyWord })); }, [page, limit, keyWord]);
  useEffect(() => { if (error) { toast('error', error); dispatch(clearError()); } }, [error]);

  const nextPage = () => { if (page < (pagination?.totalPages || 1)) setPage(p => p + 1); };
  const prevPage = () => { if (page > 1) setPage(p => p - 1); };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-semibold text-gray-900">Live Share Rooms</h1>
        <div className="flex items-center gap-3 flex-wrap">
          <label className="text-sm text-gray-600 flex items-center gap-2">Per Page:
            <select value={limit} onChange={e => { setPage(1); setLimit(Number(e.target.value)); }} className="border rounded px-2 py-1 text-sm">
              {[5,10,20,50].map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        </div>
      </div>

      <div className="bg-white shadow rounded-lg p-4">
        <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4">
          <form className="relative flex-grow" onSubmit={e => e.preventDefault()}>
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400" />
            </div>
            <input value={keyWord} onChange={e => setKeyWord(e.target.value)} placeholder="Search by name or code" className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 sm:text-sm" />
          </form>
        </div>
      </div>

      <div className="bg-white shadow overflow-hidden rounded-lg">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Room</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Owner</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Users</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Files Shared</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">First Share</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Last Share</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Expires</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {isLoading && (
                <tr><td colSpan={8} className="px-4 py-6 text-center text-sm text-gray-500">Loading...</td></tr>
              )}
              {!isLoading && liveShares?.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-6 text-center text-sm text-gray-500">No live share rooms found.</td></tr>
              )}
              {liveShares?.map(room => (
                <tr key={room._id} className="hover:bg-gray-50">
                  <td className="px-4 py-2 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{room.name}</div>
                    <div className="text-xs text-gray-500">{room.roomId}</div>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">{room?.createdBy?.email || '—'}</td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500 flex items-center gap-1">
                    <Users className="h-4 w-4 text-indigo-500" />{room.joinedUsers?.length || 0}/{room.maxUsers || '∞'}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">{room.totalFilesShared}</td>
                  <td className="px-4 py-2 whitespace-nowrap text-xs text-gray-500">{room.firstShareAt ? new Date(room.firstShareAt).toLocaleString() : '—'}</td>
                  <td className="px-4 py-2 whitespace-nowrap text-xs text-gray-500">{room.lastShareAt ? new Date(room.lastShareAt).toLocaleString() : '—'}</td>
                  <td className="px-4 py-2 whitespace-nowrap text-xs text-gray-500">{room.expiresAt ? new Date(room.expiresAt).toLocaleString() : '—'}</td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${room.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{room.isActive ? 'Active' : 'Inactive'}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200">
          <div className="text-sm text-gray-700">Page {pagination?.page || page} of {pagination?.totalPages || 1}</div>
          <div className="space-x-2">
            <button disabled={page===1} onClick={prevPage} className="px-3 py-1 text-sm border rounded disabled:opacity-40">Prev</button>
            <button disabled={page===(pagination?.totalPages||1)} onClick={nextPage} className="px-3 py-1 text-sm border rounded disabled:opacity-40">Next</button>
          </div>
        </div>
      </div>
    </div>
  );
};
