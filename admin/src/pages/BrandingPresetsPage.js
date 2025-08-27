import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
    fetchAllBrandingPresets,
    deleteBrandingSingle,
    deleteBulkBrandingPresets,
} from '../store-slice/branding-slice';
import { format } from 'date-fns';
import { useSearchParams } from 'react-router-dom';

export const BrandingPresetsPage = () => {
    const dispatch = useDispatch();
    const { presets,pagination, loading, error } = useSelector(state => state.branding);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
	const [searchTerm, setSearchTerm] = useState('');
    const [selected, setSelected] = useState([]);
    const [filters, setFilters] = useState({
        userId: '',
        fileId: '',
        color: '',
        dateFrom: '',
        dateTo: ''
    });
	const [overlayImg, setOverlayImg] = useState(null);
	const [searchParams, setSearchParams] = useSearchParams();
	const lastFetchRef = useRef('');
	const handleToggleFilterParam = (key, value) => {
		const currentValue = searchParams.get(key);
		const newParams = new URLSearchParams(searchParams.toString());

		if (!value || value === '' || value === 'all') {
			if (currentValue) {
				newParams.delete(key);
			}
		} else if (currentValue !== value) {
			newParams.set(key, value);
		}
		setSearchParams(newParams, { replace: true });
		setPage(1); // reset to first page when filter changes
	};
	const handleFindKeyword = (e) => {
        e.preventDefault();
        handleToggleFilterParam('keyword', searchTerm.trim());
    }
    const handleSelect = id => {
        setSelected(sel =>
            sel.includes(id) ? sel.filter(_id => _id !== id) : [...sel, id]
        );
    };

    const handleDeleteSelected = () => {
        if (selected.length > 0) {
            dispatch(deleteBulkBrandingPresets(selected));
            setSelected([]);
        }
    };

    const handleDeleteSingle = id => {
        dispatch(deleteBrandingSingle(id));
        setSelected(selected.filter(_id => _id !== id));
    };

	const nextPage = () => {
		if (pagination && page >= pagination.totalPages) return;
        setPage(p => p + 1);
    };
    const previousPage = () => {
		if (page <= 1) return;
        setPage(p => p - 1);
    };
	const refreshAllBrandPreset = (page, limit) => {
		dispatch(fetchAllBrandingPresets({ page, limit }));
	}
	const getFilterValue = (key) => {
		return searchParams.get(key) || '';
	}
	useEffect(() => {
		const keyword = searchParams.get('keyword') || undefined;
		const dateFrom = searchParams.get('dateFrom') || undefined;
		const dateTo = searchParams.get('dateTo') || undefined;
		const color = searchParams.get('color') || undefined;

		const fetchKey = JSON.stringify({ page, limit, keyword, dateFrom, dateTo, color });
		if (fetchKey === lastFetchRef.current) return; // prevent identical repeat
		lastFetchRef.current = fetchKey;
		refreshAllBrandPreset(page, limit);
	}, [page, limit, searchParams, refreshAllBrandPreset]);
	useEffect(() => {
		if (!pagination) return;
		setPage(p => (p === pagination.page ? p : pagination.page));
		setLimit(l => (l === pagination.limit ? l : pagination.limit));
	}, [pagination]);

    return (
        <div className="max-w-7xl mx-auto px-4 py-8">
            <h1 className="text-2xl font-bold mb-6">Branding Presets</h1>
            <div className="mb-4 flex flex-wrap gap-4 items-center">
				<form onSubmit={handleFindKeyword}>
					<input
						type="text"
						name="keyword"
						value={searchTerm}
						onChange={e => setSearchTerm(e.target.value)}
						placeholder="Search by keyword"
						className="border rounded px-2 py-1"
					/>
				</form>
                <input
                    type="text"
                    name="color"
                    value={getFilterValue('color')}
                    onChange={(e) => handleToggleFilterParam("color", e.target.value)}
                    placeholder="Color (primary/text/bg)"
                    className="border rounded px-2 py-1"
                />
                <input
                    type="date"
                    name="dateFrom"
                    value={getFilterValue('dateFrom')}
                    onChange={(e) => handleToggleFilterParam("dateFrom", e.target.value)}
                    className="border rounded px-2 py-1"
                />
                <input
                    type="date"
                    name="dateTo"
                    value={getFilterValue('dateTo')}
                    onChange={(e) => handleToggleFilterParam("dateTo", e.target.value)}
                    className="border rounded px-2 py-1"
                />
                <button variant="outline" onClick={() => setSearchParams({})}>
                    Clear Filters
                </button>
            </div>
            {loading ? (
                <p>Loading...</p>
            ) : error ? (
                <p className="text-red-500">{error}</p>
            ) : (
                <>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-2"></th>
                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Preset ID</th>
                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">File ID</th>
                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">User</th>
                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Primary Color</th>
                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">BG Start</th>
                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">BG End</th>
                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Text Color</th>
                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Logo</th>
                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Background</th>
                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Created At</th>
                                <th className="px-4 py-2"></th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {presets.map(preset => (
                                <tr key={preset._id}>
                                    <td className="px-4 py-2">
                                        <input
                                            type="checkbox"
                                            checked={selected.includes(preset._id)}
                                            onChange={() => handleSelect(preset._id)}
                                        />
                                    </td>
                                    <td className="px-4 py-2 text-xs">{preset._id}</td>
                                    <td className="px-4 py-2 text-xs">{preset.fileId}</td>
                                    <td className="px-4 py-2 text-xs">{preset?.userId?.name || preset?.userId?.email || preset.userId || "No-UserId"}</td>
                                    <td className="px-4 py-2">
                                        <span className="inline-block w-6 h-6 rounded" style={{ background: preset.primaryColor }}></span>
                                        <span className="ml-2 text-xs">{preset.primaryColor}</span>
                                    </td>
                                    <td className="px-4 py-2">
                                        <span className="inline-block w-6 h-6 rounded" style={{ background: preset.backgroundStart }}></span>
                                        <span className="ml-2 text-xs">{preset.backgroundStart}</span>
                                    </td>
                                    <td className="px-4 py-2">
                                        <span className="inline-block w-6 h-6 rounded" style={{ background: preset.backgroundEnd }}></span>
                                        <span className="ml-2 text-xs">{preset.backgroundEnd}</span>
                                    </td>
                                    <td className="px-4 py-2">
                                        <span className="inline-block w-6 h-6 rounded" style={{ background: preset.textColor }}></span>
                                        <span className="ml-2 text-xs">{preset.textColor}</span>
                                    </td>
                                    <td className="px-4 py-2">
                                        {preset.logoUrl ? (
                                            <img 
												src={preset.logoUrl} 
												alt="Logo" 
												className="h-8 w-8 rounded border" 
												onClick={() => setOverlayImg(preset.logoUrl)}
											/>
                                        ) : (
                                            <span className="text-gray-400 text-xs">No Logo</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-2">
                                        {preset.backgroundUrl ? (
                                            <img 
												src={preset.backgroundUrl} 
												alt="BG" 
												className="h-8 w-12 rounded border object-cover" 
												onClick={() => setOverlayImg(preset.backgroundUrl)}
											/>
                                        ) : (
                                            <span className="text-gray-400 text-xs">No BG</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-2 text-xs">{preset.createdAt ? format(new Date(preset.createdAt), 'yyyy-MM-dd HH:mm') : ''}</td>
                                    <td className="px-4 py-2">
                                        <button
                                            size="xs"
                                            variant="danger"
                                            onClick={() => handleDeleteSingle(preset._id)}
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {/* Pagination Buttons */}
                {pagination && pagination.totalPages > 1 && (
                    <div className="flex justify-center items-center gap-2 mt-6">
                        <button
                            className="px-3 py-1 rounded bg-gray-200 text-gray-700 disabled:opacity-50"
                            disabled={page === 1}
                            onClick={previousPage}
                        >
                            Prev
                        </button>
                        {[...Array(pagination.totalPages)].map((_, idx) => (
                            <button
                                key={idx}
                                className={`px-3 py-1 rounded ${page === idx + 1 ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700'}`}
                                onClick={() => setPage(idx + 1)}
                            >
                                {idx + 1}
                            </button>
                        ))}
                        <button
                            className="px-3 py-1 rounded bg-gray-200 text-gray-700 disabled:opacity-50"
                            disabled={page === pagination.totalPages}
                            onClick={nextPage}
                        >
                            Next
                        </button>
                    </div>
                )}
                </>
            )}
            {selected.length > 0 && (
                <div className="mt-4 flex gap-2">
                    <button variant="danger" onClick={handleDeleteSelected}>
                        Delete Selected
                    </button>
                    <button variant="outline" onClick={() => setSelected([])}>
                        Clear Selection
                    </button>
                </div>
            )}
			{overlayImg && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70"
                    onClick={() => setOverlayImg(null)}
                >
                    <img
                        src={overlayImg}
                        alt="Preview"
                        className="max-h-[80vh] max-w-[90vw] rounded shadow-lg border-4 border-white"
                        onClick={e => e.stopPropagation()}
                    />
                    <button
                        className="absolute top-6 right-8 text-white text-3xl font-bold"
                        onClick={() => setOverlayImg(null)}
                        aria-label="Close"
                    >
                        &times;
                    </button>
                </div>
            )}
        </div>
    );
};

export default BrandingPresetsPage;