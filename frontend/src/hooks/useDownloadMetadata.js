import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { tryDownloadFile } from '../store-slice/upload-slice';

// Centralized hook for fetching and exposing download metadata
export const useDownloadMetadata = (id) => {
	const dispatch = useDispatch();
	const { isLoading, downloadingFile, error } = useSelector((state) => state.uploads);

	useEffect(() => {
		if (id && !downloadingFile) {
			dispatch(tryDownloadFile(id));
		}
	}, [id, downloadingFile, dispatch]);

	return { isLoading, downloadingFile, error };
};

export default useDownloadMetadata;
