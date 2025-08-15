import React, { useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchAnalyticsSummary, fetchAnalyticsEvents, setAnalyticsFilter } from '../store-slice/analytics-slice';
import { Calendar, RefreshCw, Activity, BarChart3, Filter, List, Clock } from 'lucide-react';

export const AnalyticsPage = () => {
  const dispatch = useDispatch();
  const { loadingSummary, loadingEvents, summary, events, filter } = useSelector(s=>s.analytics);

  const buildQuery = ()=>{
    const params = new URLSearchParams();
    if(filter.from) params.append('from', filter.from);
    if(filter.to) params.append('to', filter.to);
    if(filter.path) params.append('path', filter.path);
    return '?' + params.toString();
  };

  useEffect(()=>{ dispatch(fetchAnalyticsSummary(buildQuery())); }, [filter.from, filter.to, filter.path]);
  useEffect(()=>{ dispatch(fetchAnalyticsEvents(filter.event ? `?event=${filter.event}&limit=${filter.limit}` : `?limit=${filter.limit}`)); }, [filter.event, filter.limit]);

  const rows = useMemo(()=> events.map(e=>({
    id: e._id,
    time: new Date(e.ts || e.createdAt).toLocaleString(),
    event: e.event,
    path: e.path,
    ref: e.referrer?.slice(0,60) || '',
    meta: typeof e.meta === 'object' ? JSON.stringify(e.meta) : (e.meta||'')
  })), [events]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900 flex items-center gap-2"><Activity className="h-6 w-6"/> Analytics</h1>
        <button onClick={()=>{dispatch(fetchAnalyticsSummary(buildQuery())); dispatch(fetchAnalyticsEvents(filter.event ? `?event=${filter.event}&limit=${filter.limit}` : `?limit=${filter.limit}`));}} className="inline-flex items-center gap-2 px-3 py-2 rounded bg-indigo-600 text-white text-sm"><RefreshCw className="h-4 w-4"/> Refresh</button>
      </div>

      <div className="grid md:grid-cols-4 gap-4">
        <StatCard loading={loadingSummary} label="Total Events" value={summary?.totalEvents} icon={BarChart3} />
        <StatCard loading={loadingSummary} label="Pageviews" value={summary?.pageviews} icon={Activity} />
        <StatCard loading={loadingSummary} label="Clicks" value={summary?.clicks} icon={List} />
        <StatCard loading={loadingSummary} label="Unique Visitors" value={summary?.uniqueVisitors} icon={Clock} />
      </div>

      <Filters filter={filter} setFilter={(p)=>dispatch(setAnalyticsFilter(p))} />

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b flex items-center justify-between">
          <h2 className="font-medium flex items-center gap-2"><List className="h-4 w-4"/> Recent Events</h2>
          {loadingEvents && <span className="text-xs text-gray-500">Loading...</span>}
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <Th>Time</Th><Th>Event</Th><Th>Path</Th><Th>Referrer</Th><Th>Meta</Th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map(r=> (
                <tr key={r.id} className="hover:bg-gray-50">
                  <Td>{r.time}</Td>
                  <Td>{r.event}</Td>
                  <Td>{r.path}</Td>
                  <Td title={r.ref}>{r.ref}</Td>
                  <Td className="max-w-xs truncate" title={r.meta}>{r.meta}</Td>
                </tr>
              ))}
              {!rows.length && !loadingEvents && <tr><td colSpan={5} className="py-6 text-center text-gray-500">No events</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({label, value, icon:Icon, loading}) => (
  <div className="bg-white shadow rounded-lg p-4">
    <div className="flex items-center gap-3">
      <div className="h-10 w-10 rounded bg-indigo-100 flex items-center justify-center"><Icon className="h-5 w-5 text-indigo-600"/></div>
      <div>
        <p className="text-xs uppercase tracking-wide text-gray-500">{label}</p>
        <p className="text-lg font-semibold text-gray-900">{loading ? '...' : (value ?? 0)}</p>
      </div>
    </div>
  </div>
);

const Filters = ({ filter, setFilter }) => {
  return (
    <div className="bg-white shadow rounded-lg p-4 space-y-4">
      <h3 className="font-medium flex items-center gap-2 text-sm"><Filter className="h-4 w-4"/> Filters</h3>
      <div className="grid md:grid-cols-5 gap-3 items-end">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">From</label>
          <input type="date" value={filter.from} onChange={e=>setFilter({ from:e.target.value })} className="w-full border rounded px-2 py-1 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">To</label>
          <input type="date" value={filter.to} onChange={e=>setFilter({ to:e.target.value })} className="w-full border rounded px-2 py-1 text-sm" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-medium text-gray-600 mb-1">Path</label>
          <input placeholder="/upload" value={filter.path} onChange={e=>setFilter({ path:e.target.value })} className="w-full border rounded px-2 py-1 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Event Type</label>
          <select value={filter.event} onChange={e=>setFilter({ event:e.target.value })} className="w-full border rounded px-2 py-1 text-sm">
            <option value="">All</option>
            <option value="pageview">Pageview</option>
            <option value="click">Click</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Limit</label>
          <select value={filter.limit} onChange={e=>setFilter({ limit:e.target.value })} className="w-full border rounded px-2 py-1 text-sm">
            {[25,50,100,250].map(n=> <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
      </div>
    </div>
  );
};

const Th = ({children}) => <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">{children}</th>;
const Td = ({children, className='', ...rest}) => <td className={`px-3 py-2 whitespace-nowrap text-sm text-gray-700 ${className}`} {...rest}>{children}</td>;

export default AnalyticsPage;
