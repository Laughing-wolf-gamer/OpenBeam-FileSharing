import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { FileUp, Users, HardDrive, Clock, BarChart3, ArrowUpRight } from 'lucide-react';
import { Bar } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    BarElement,
    CategoryScale,
    LinearScale,
    Tooltip,
    Legend,
    LineElement,
    PointElement,
    BarController,
    LineController,
} from 'chart.js';
import { useDispatch, useSelector } from 'react-redux';
import {
    // NEW summary
    getDashboardSummary,
    getActiveFileSharers,
    getAverageFiles,
    getAverageUser,
    getDashboardChart,
    getDashboardData,
    getDashboardUser,
    getFolderUploadFrequency,
    getNewUsersPerDay,
    getTotalUploadsPerDay,
    getUserGrowthRate,
    getVisitorEngagement
} from '../store-slice/dashboard-slice';
import { fetchAllFilesByQuery } from '../store-slice/files-slice';
import { formatBytes } from '../config';
import { useNavigate } from 'react-router-dom';

// Avoid re-registering chartJS on HMR
let chartRegistered = false;
if (!chartRegistered) {
    ChartJS.register(
        CategoryScale,
        LinearScale,
        BarElement,
        LineElement,
        PointElement,
        Tooltip,
        Legend,
        BarController,
        LineController
    );
    chartRegistered = true;
}

// Small debounce hook (local)
const useDebounce = (value, delay = 200) => {
    const [v, setV] = useState(value);
    useEffect(() => {
        const id = setTimeout(() => setV(value), delay);
        return () => clearTimeout(id);
    }, [value, delay]);
    return v;
};

export const Dashboard = () => {
    const navigate = useNavigate();
    const{
        isLoading,
        AverageUser,
        AverageFiles,
        AverageExpiresTime,
        DashboardChart,
        UserGrowthRate,
        TotalUploadsPerDay,
        NewUsersPerDay,
        ActiveFileSharers,
        VisitorEngagement,
        FolderUploadFrequency,
		StorageStats,
		EngagementSummary,
		UploadsByHour
    } = useSelector(state => state.dashboard);
    const{files} = useSelector(state => state.files);
    const dispatch = useDispatch();

    const [range, setRange] = useState('last7days');
    const [lastRefreshed, setLastRefreshed] = useState(new Date());

    // Filters
    const [usersChartDays, setUsersChartDays] = useState(7);
    const [uploadsChartDays, setUploadsChartDays] = useState(7);
    const [growthChartDays, setGrowthChartDays] = useState(7);
    const [visitorEngagementDays, setVisitorEngagementDays] = useState(7);

    // NEW: summary controls
    const [sharersLimit, setSharersLimit] = useState(10);
    const [avgExpireDays, setAvgExpireDays] = useState(30);
    const [summaryDays, setSummaryDays] = useState(7);

    // Debounced filter values to avoid spamming API on rapid changes
    const debUsersDays = useDebounce(usersChartDays, 200);
    const debUploadsDays = useDebounce(uploadsChartDays, 200);
    const debGrowthDays = useDebounce(growthChartDays, 200);
    const debVisitorDays = useDebounce(visitorEngagementDays, 200);
    const debRange = useDebounce(range, 200);

    // Compute stats in one pass (avoid setState churn)
    const stats = useMemo(() => {
        return [
            {
                name: 'Total Files',
                value: AverageFiles?.currentPeriodCount ?? '—',
                icon: FileUp,
                change: AverageFiles?.percentageChange ?? '—',
                changeType: AverageFiles?.changeType ?? 'increase'
            },
            {
                name: 'Average Users increase',
                value: AverageUser?.currentPeriodCount ?? '—',
                icon: Users,
                change: AverageUser?.percentageChange ?? '—',
                changeType: AverageUser?.changeType ?? 'increase'
            },
            {
                name: 'Storage Used',
                value: 'Not Set',
                icon: HardDrive,
                change: 'Not set',
                changeType: 'increase'
            },
            {
                name: 'Avg. Expiry Time',
                value: AverageExpiresTime?.currentAvg ? `${AverageExpiresTime.currentAvg} days` : '—',
                icon: Clock,
                change: AverageExpiresTime?.percentageChange ?? '—',
                changeType: AverageExpiresTime?.changeType ?? 'decrease'
            },
        ];
    }, [AverageFiles, AverageUser, AverageExpiresTime]);
    useEffect(() => {
        // Use current summary control values
        dispatch(getDashboardSummary({ chartType: 'last7days', days: summaryDays, sharersLimit, avgExpireDays }));
        dispatch(getDashboardUser());
        dispatch(fetchAllFilesByQuery({ page: 1, limit: 5, keyWord: '' }));
    }, [dispatch]);

    // Chart fetches (debounced) remain for dynamic filters
    useEffect(() => {
        dispatch(getDashboardChart(`?chartType=${debRange}`));
    }, [dispatch, debRange]);

    useEffect(() => {
        dispatch(getNewUsersPerDay({ days: debUsersDays }));
    }, [dispatch, debUsersDays]);

    useEffect(() => {
        dispatch(getTotalUploadsPerDay({ days: debUploadsDays }));
    }, [dispatch, debUploadsDays]);

    useEffect(() => {
        dispatch(getUserGrowthRate({ days: debGrowthDays }));
    }, [dispatch, debGrowthDays]);

    useEffect(() => {
        dispatch(getVisitorEngagement({ days: debVisitorDays }));
    }, [dispatch, debVisitorDays]);

    const refreshDashboard = useCallback(() => {
        // Use current summary control values
        dispatch(getDashboardSummary({ chartType: range, days: summaryDays, sharersLimit, avgExpireDays }));
        dispatch(getDashboardUser());
        dispatch(fetchAllFilesByQuery({ page: 1, limit: 5, keyWord: '' }));
        dispatch(getUserGrowthRate({ days: growthChartDays }));
        dispatch(getNewUsersPerDay({ days: usersChartDays }));
        dispatch(getTotalUploadsPerDay({ days: uploadsChartDays }));
        dispatch(getVisitorEngagement({ days: visitorEngagementDays }));
        setLastRefreshed(new Date());
    }, [dispatch, range, summaryDays, growthChartDays, usersChartDays, uploadsChartDays, visitorEngagementDays, sharersLimit, avgExpireDays]);

    // Memoize chart configs to avoid re-renders of <Bar/>
    const chartConfig = useMemo(() => ({
        labels: DashboardChart?.labels || [],
        datasets: [
            {
                label: 'Files Uploaded',
                data: DashboardChart?.counts || [],
                backgroundColor: '#4F46E5',
                borderRadius: 4,
            },
        ],
    }), [DashboardChart]);

    // Visitor Engagement chart config
    const formatSeconds = useCallback((sec = 0) => {
        const s = Math.max(0, Number(sec) || 0);
        const h = Math.floor(s / 3600);
        const m = Math.floor((s % 3600) / 60);
        const r = s % 60;
        return [h, m, r].map(v => String(v).padStart(2, '0')).join(':');
    }, []);
	// logger.debug('AverageFiles:', AverageFiles);

    const visitorChartData = useMemo(() => {
        const ve = Array.isArray(VisitorEngagement) ? VisitorEngagement : [];
        return {
            labels: ve.map(d => d.date),
            datasets: [
                {
                    type: 'bar',
                    label: 'First-Time Visitors',
                    data: ve.map(d => d.firstTime || 0),
                    backgroundColor: '#38BDF8',
                    borderRadius: 4,
                    stack: 'visitors'
                },
                {
                    type: 'bar',
                    label: 'Repeat Visitors',
                    data: ve.map(d => d.repeat || 0),
                    backgroundColor: '#F59E42',
                    borderRadius: 4,
                    stack: 'visitors'
                },
                {
                    type: 'line',
                    label: 'Sessions',
                    data: ve.map(d => d.sessions || 0),
                    borderColor: '#6366F1',
                    backgroundColor: 'rgba(99,102,241,0.2)',
                    yAxisID: 'y1',
                    tension: 0.3,
                    pointRadius: 2,
                    fill: false
                }
            ]
        };
    }, [VisitorEngagement]);

    const visitorChartOptions = useMemo(() => ({
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        scales: {
            x: { stacked: true },
            y: {
                title: { display: true, text: 'Visitors' },
                beginAtZero: true,
                stacked: true
            },
            y1: {
                title: { display: true, text: 'Sessions' },
                beginAtZero: true,
                position: 'right',
                grid: { drawOnChartArea: false }
            }
        },
        plugins: {
            tooltip: {
                callbacks: {
                    afterBody: (items) => {
                        if (!items?.length) return [];
                        const idx = items[0].dataIndex;
                        const row = (VisitorEngagement || [])[idx];
                        if (!row) return [];
                        const lines = [];
                        lines.push(`Unique Visitors: ${row.uniqueVisitors ?? 0}`);
                        lines.push(`Avg Session: ${formatSeconds(row.avgSessionDurationSec ?? 0)}`);
                        lines.push(`Total Pages: ${row.totalPages ?? 0}`);
                        const devices = row.devices || { desktop: 0, mobile: 0, tablet: 0, other: 0 };
                        lines.push(`Devices: D:${devices.desktop||0} M:${devices.mobile||0} T:${devices.tablet||0} O:${devices.other||0}`);
                        return lines;
                    }
                }
            },
            legend: { position: 'top' }
        }
    }), [VisitorEngagement, formatSeconds]);

    return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
				<div className="flex items-center space-x-3">
                    <div className="flex items-center space-x-2">
                        <label className="text-sm text-gray-600">Summary (days)</label>
                        <select
                          value={summaryDays}
                          onChange={(e)=>setSummaryDays(Number(e.target.value))}
                          className="pl-2 pr-6 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                        >
                            <option value={7}>7</option>
                            <option value={14}>14</option>
                            <option value={30}>30</option>
                            <option value={90}>90</option>
                        </select>
                    </div>
                    {/* NEW: Summary controls */}
                    <div className="flex items-center space-x-2">
                        <label className="text-sm text-gray-600">Sharers limit</label>
                        <input
                            type="number"
                            min={1}
                            max={100}
                            value={sharersLimit}
                            onChange={(e) =>
                                setSharersLimit(
                                    Math.max(1, Math.min(100, Number(e.target.value) || 1))
                                )
                            }
                            className="w-20 pl-2 pr-2 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                        />
                    </div>
                    <div className="flex items-center space-x-2">
                        <label className="text-sm text-gray-600">Avg expiry (days)</label>
                        <input
                            type="number"
                            min={1}
                            max={365}
                            value={avgExpireDays}
                            onChange={(e) =>
                                setAvgExpireDays(
                                    Math.max(1, Math.min(365, Number(e.target.value) || 1))
                                )
                            }
                            className="w-24 pl-2 pr-2 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                        />
                    </div>
					<button
						onClick={refreshDashboard}
						className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 focus:outline-none"
					>
						Refresh
					</button>
					<div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-indigo-100 text-indigo-800">
						<span className="mr-1">Last refreshed:</span> {lastRefreshed.toLocaleString()}
					</div>
				</div>
			</div>

			{/* Stats Grid */}
			<div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
				{stats.map((stat,index) => {
					const Icon = stat.icon;
					return (
						<div key={index} className="bg-white overflow-hidden shadow rounded-lg">
							<div className="p-5">
								<div className="flex items-center">
									<div className="flex-shrink-0">
										<Icon className="h-6 w-6 text-gray-400" aria-hidden="true" />
									</div>
									<div className="ml-5 w-0 flex-1">
										<dl>
											<dt className="text-sm font-medium text-gray-500 truncate">{stat.name}</dt>
											<dd>
												<div className="text-lg font-medium text-gray-900">{stat.value}</div>
											</dd>
										</dl>
									</div>
								</div>
							</div>
							<div className={`bg-gray-50 px-5 py-3 flex items-center justify-between ${
								stat.changeType === 'increase' ? 'text-green-600' : 'text-red-600'
							}`}>
								<div className="text-sm">
									{stat.change}
								</div>
									<ArrowUpRight className={`h-4 w-4 ${
									stat.changeType === 'increase' ? 'text-green-500' : 'text-red-500 transform rotate-180'
								}`} />
							</div>
						</div>
					);
				})}
			</div>

			{/* Activity Chart */}
			<div className="bg-white shadow rounded-lg p-6">
				<div className="flex items-center justify-between mb-4">
					<h2 className="text-lg font-medium text-gray-900">File Activity</h2>
					<div className="flex space-x-3">
						<select value={range} onChange={(e) => setRange(e.target.value)} className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md">
							<option value={"today"}>Today</option>
							<option value={"yesterday"}>Yesterday</option>
							<option value={"last7days"}>Last 7 days</option>
							<option value={"last30days"}>Last 30 days</option>
							<option value={"last365days"}>Last 365 days</option>
						</select>
					</div>
				</div>
				<div className="relative h-80 flex items-center justify-center bg-gray-50 rounded p-4">
					{isLoading ? (
						<p className="text-gray-500 text-sm">Loading chart...</p>
					) : (DashboardChart?.labels?.length || 0) === 0 ? (
						<>
							<BarChart3 className="h-40 w-40 text-gray-300" />
							<div className="absolute inset-0 flex items-center justify-center">
								<p className="text-gray-500 text-sm">No activity found for selected range</p>
							</div>
						</>
					) : (
						<Bar data={chartConfig} options={{ responsive: true, maintainAspectRatio: false }} />
					)}
				</div>
			</div>

			{/* Recent Files */}
			<div className="bg-white shadow rounded-lg">
				<div className="px-6 py-5 border-b border-gray-200">
					<h3 className="text-lg leading-6 font-medium text-gray-900">Recent Files</h3>
				</div>
				<div className="overflow-x-auto">
					<table className="min-w-full divide-y divide-gray-200">
						<thead className="bg-gray-50">
							<tr>
								<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
									Name
								</th>
								<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
									Size
								</th>
								<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
									Owner
								</th>
								<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
									Shared With
								</th>
								<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
									Status
								</th>
							</tr>
						</thead>
						<tbody className="bg-white divide-y divide-gray-200">
							{files && files.length > 0 && files.map((file) => (
								<tr key={file._id} className="hover:bg-gray-50">
									<td className="px-6 py-4 whitespace-nowrap">
										<div className="flex items-center">
											<div className="flex-shrink-0 h-10 w-10 flex items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
												<FileUp className="h-5 w-5" />
											</div>
											<div className="ml-4">
												<div className="text-sm font-medium text-gray-900">{file?.filename}</div>
											</div>
										</div>
									</td>
									<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
										{formatBytes(file.size)}
									</td>
									<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
										{file?.userId?.email || file?.uploadedBy}
									</td>
									<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
										<div className="flex items-center">
										<span className="bg-indigo-100 text-indigo-800 px-2 py-1 rounded-full text-xs">
											{file.sharedWith} recipients
										</span>
										</div>
									</td>
									<td className="px-6 py-4 whitespace-nowrap">
										<span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
										!file.blocked 
											? 'bg-green-100 text-green-800' 
											: 'bg-red-100 text-red-800'
										}`}>
										{file.blocked ? 'Blocked' : 'Active'}
										</span>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
				<div className="px-6 py-4 border-t border-gray-200">
					<button
                        onClick={()=>navigate('/files')}
                        className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
                    >
						View all files →
					</button>
				</div>
			</div>

			{/* New Users Per Day Chart */}
			<div className="bg-white shadow rounded-lg p-6 mt-6">
				<div className="flex items-center justify-between mb-4">
					<h2 className="text-lg font-medium text-gray-900">New Users Per Day</h2>
					<select
						value={usersChartDays}
						onChange={e => setUsersChartDays(Number(e.target.value))}
						className="block pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
					>
						<option value={7}>Last 7 days</option>
						<option value={14}>Last 14 days</option>
						<option value={30}>Last 30 days</option>
						<option value={90}>Last 90 days</option>
					</select>
				</div>
				<div className="relative h-64 flex items-center justify-center bg-gray-50 rounded p-4">
					{isLoading ? (
						<p className="text-gray-500 text-sm">Loading chart...</p>
					) : NewUsersPerDay?.length === 0 ? (
						<p className="text-gray-500 text-sm">No new users found for selected range</p>
					) : (
						<Bar
							data={{
								labels: NewUsersPerDay?.map(d => d.date),
								datasets: [{
									label: 'New Users',
									data: NewUsersPerDay?.map(d => d.count),
									backgroundColor: '#10B981',
									borderRadius: 4,
								}]
							}}
							options={{ responsive: true, maintainAspectRatio: false }}
						/>
					)}
				</div>
			</div>

			{/* Total Uploads Per Day Chart */}
			<div className="bg-white shadow rounded-lg p-6 mt-6">
				<div className="flex items-center justify-between mb-4">
					<h2 className="text-lg font-medium text-gray-900">Total Uploads Per Day</h2>
					<select
						value={uploadsChartDays}
						onChange={e => setUploadsChartDays(Number(e.target.value))}
						className="block pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
					>
						<option value={7}>Last 7 days</option>
						<option value={14}>Last 14 days</option>
						<option value={30}>Last 30 days</option>
						<option value={90}>Last 90 days</option>
					</select>
				</div>
				<div className="relative h-64 flex items-center justify-center bg-gray-50 rounded p-4">
					{isLoading ? (
						<p className="text-gray-500 text-sm">Loading chart...</p>
					) : TotalUploadsPerDay?.length === 0 ? (
						<p className="text-gray-500 text-sm">No uploads found for selected range</p>
					) : (
						<Bar
							data={{
								labels: TotalUploadsPerDay?.map(d => d.date),
								datasets: [{
									label: 'Uploads',
									data: TotalUploadsPerDay?.map(d => d.count),
									backgroundColor: '#6366F1',
									borderRadius: 4,
								}]
							}}
							options={{ responsive: true, maintainAspectRatio: false }}
						/>
					)}
				</div>
			</div>

			{/* User Growth Rate Card */}
			<div className="bg-white shadow rounded-lg p-6 mt-6 flex flex-col sm:flex-row items-center justify-between">
				<div>
					<div className="flex items-center justify-between mb-2">
						<h2 className="text-lg font-medium text-gray-900">User Growth Rate</h2>
						<select
							value={growthChartDays}
							onChange={e => setGrowthChartDays(Number(e.target.value))}
							className="block pl-3 pr-10 py-1 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
						>
							<option value={7}>Last 7 days</option>
							<option value={14}>Last 14 days</option>
							<option value={30}>Last 30 days</option>
							<option value={90}>Last 90 days</option>
						</select>
					</div>
					<div className="flex items-center gap-6">
						<div>
							<div className="text-xs text-gray-500">Current Period</div>
							<div className="text-xl font-bold text-indigo-700">{UserGrowthRate?.currentPeriodCount ?? 0}</div>
						</div>
						<div>
							<div className="text-xs text-gray-500">Previous Period</div>
							<div className="text-xl font-bold text-gray-700">{UserGrowthRate?.previousPeriodCount ?? 0}</div>
						</div>
						<div>
							<div className="text-xs text-gray-500">Growth Rate</div>
							<div className={`text-xl font-bold ${parseFloat(UserGrowthRate?.growthRate) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
								{UserGrowthRate?.growthRate ?? '0%'}
							</div>
						</div>
					</div>
				</div>
				<div className="mt-4 sm:mt-0">
					<span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
						parseFloat(UserGrowthRate?.growthRate) >= 0 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
					}`}>
						{parseFloat(UserGrowthRate?.growthRate) >= 0 ? '▲' : '▼'} {UserGrowthRate?.growthRate ?? '0%'}
					</span>
				</div>
			</div>

			{/* Most Active File Sharers Chart & Table */}
			<div className="bg-white shadow rounded-lg p-6 mt-6">
				<div className="flex items-center justify-between mb-4">
					<h2 className="text-lg font-medium text-gray-900">
                        Most Active File Sharers <span className="text-sm text-gray-500">(Top {sharersLimit})</span>
                    </h2>
				</div>
				<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
					{/* Bar Chart */}
					<div className="relative h-64 flex items-center justify-center bg-gray-50 rounded p-4">
						{!ActiveFileSharers || ActiveFileSharers.length === 0 ? (
							<p className="text-gray-500 text-sm">No data found</p>
						) : (
							<Bar
								data={{
									labels: ActiveFileSharers?.map(d => d.email),
									datasets: [{
										label: 'Uploads',
										data: ActiveFileSharers?.map(d => d.uploads),
										backgroundColor: '#F59E42', // Amber-500
										borderRadius: 4,
									}]
								}}
								options={{
									responsive: true,
									maintainAspectRatio: false,
									indexAxis: 'y',
									scales: {
										x: { beginAtZero: true }
									}
								}}
							/>
						)}
					</div>
					{/* Table */}
					<div className="overflow-x-auto">
						<table className="min-w-full divide-y divide-gray-200">
							<thead className="bg-gray-50">
								<tr>
									<th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
									<th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Uploads</th>
								</tr>
							</thead>
							<tbody className="bg-white divide-y divide-gray-200">
								{ActiveFileSharers && ActiveFileSharers.length > 0 ? (
									ActiveFileSharers.map((sharer, idx) => (
										<tr key={idx}>
											<td className="px-4 py-2 text-sm text-gray-700">{sharer.email}</td>
											<td className="px-4 py-2 text-sm text-indigo-700 font-bold">{sharer.uploads}</td>
										</tr>
									))
								) : (
									<tr>
										<td colSpan={2} className="px-4 py-2 text-sm text-gray-500">No data found</td>
									</tr>
								)}
							</tbody>
						</table>
					</div>
				</div>
			</div>

			{/* Visitor Engagement Chart */}
			<div className="bg-white shadow rounded-lg p-6 mt-6">
				<div className="flex items-center justify-between mb-4">
					<h2 className="text-lg font-medium text-gray-900">Visitor Engagement</h2>
					<select
						value={visitorEngagementDays}
						onChange={e => setVisitorEngagementDays(Number(e.target.value))}
						className="block pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
					>
						<option value={7}>Last 7 days</option>
						<option value={14}>Last 14 days</option>
						<option value={30}>Last 30 days</option>
						<option value={90}>Last 90 days</option>
					</select>
				</div>
				<div className="relative h-64 flex items-center justify-center bg-gray-50 rounded p-4">
					{!VisitorEngagement || VisitorEngagement.length === 0 ? (
						<p className="text-gray-500 text-sm">No visitor data found</p>
					) : (
						<Bar
							data={visitorChartData}
							options={visitorChartOptions}
						/>
					)}
				</div>
			</div>

			{/* Website Performance Summary */}
			<div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <PerfCard
                    title="Storage Used"
                    value={formatBytes(StorageStats?.currentTotalBytes) || 0}
                    change={StorageStats?.percentageChange || '—'}
                    changeType={StorageStats?.changeType || 'increase'}
                />
                <PerfCard
                    title="Avg File Size"
                    value={formatBytes(StorageStats?.currentAvgBytes) || 0}
                    change="—"
                    changeType="increase"
                />
                <PerfCard
                    title="Unique Visitors"
                    value={EngagementSummary?.uniqueVisitors ?? '—'}
                    change={`${EngagementSummary?.bounceRatePercent ?? 0}% bounce`}
                    changeType="decrease"
                />
                <PerfCard
                    title="Avg Session Duration"
                    value={formatSeconds(EngagementSummary?.avgSessionDurationSec || 0)}
                    change={`${EngagementSummary?.avgPagesPerSession ?? 0} pages/session`}
                    changeType="increase"
                />
            </div>

			{/* Uploads by Hour */}
			<div className="bg-white shadow rounded-lg p-6 mt-6">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-medium text-gray-900">Uploads by Hour</h2>
                    <span className="text-sm text-gray-500">Based on last {summaryDays} days</span>
                </div>
                <div className="relative h-64 bg-gray-50 rounded p-4">
                    {(!UploadsByHour?.counts?.length) ? (
                        <p className="text-gray-500 text-sm">No data</p>
                    ) : (
                        <Bar
                            data={{
                                labels: (UploadsByHour?.labels || []).map(h => `${String(h).padStart(2,'0')}:00`),
                                datasets: [{
                                    label: 'Uploads',
                                    data: UploadsByHour?.counts || [],
                                    backgroundColor: '#22C55E',
                                    borderRadius: 4,
                                }]
                            }}
                            options={{ responsive: true, maintainAspectRatio: false }}
                        />
                    )}
                </div>
            </div>
		</div>
	);
};

// Helper small card component (place near top or bottom of file)
function PerfCard({ title, value, change, changeType }) {
    return (
        <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
                <div className="flex items-center">
                    <div className="ml-0 w-0 flex-1">
                        <dl>
                            <dt className="text-sm font-medium text-gray-500 truncate">{title}</dt>
                            <dd>
                                <div className="text-lg font-medium text-gray-900">{value}</div>
                            </dd>
                        </dl>
                    </div>
                </div>
            </div>
            <div className={`bg-gray-50 px-5 py-3 flex items-center justify-between ${
                changeType === 'increase' ? 'text-green-600' : 'text-red-600'
            }`}>
                <div className="text-sm">{change}</div>
            </div>
        </div>
    );
}