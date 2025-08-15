import { createContext, useContext, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchFullMedia, removeBulkMedia, removeSingleMedia, updateMedia } from "../store-slice/media-slice";
import { useAuth } from "./AuthContext";

const DataContext = createContext(undefined);

export function useData() {
	const context = useContext(DataContext);
	if (context === undefined) {
		throw new Error('useData must be used within a DataProvider');
	}
	return context;
}
export function DataProvider({ children }) {
	const{user} = useAuth();
	const {
		isLoading:mediaLoading,
		medias,
		pagination:mediaPagination,
		media:mediaSingle,
		error:mediaError,
		message:mediaMessage
	} = useSelector(state=> state.media);
	const dispatch = useDispatch();
	const createNewMedia = (mediaData) => {
		dispatch(updateMedia(mediaData));
	};
	const deleteMedia = (id)=>{
		dispatch(removeSingleMedia(id));
	}
	const deleteBulkMedia = (selectedIds)=>{
		dispatch(removeBulkMedia(selectedIds));
	}
	const refreshAllMedia = (page = 1, limit = 10) => {
		dispatch(fetchFullMedia({ page, limit}));
	};
	useEffect(()=>{
		if(user){
			refreshAllMedia(1, 10);
		}
	},[user])
	return <DataContext.Provider value={{
		mediaLoading,
		medias,
		mediaPagination,
		mediaSingle,
		createNewMedia,
		deleteMedia,
		deleteBulkMedia,
		refreshAllMedia
	}}>{children}</DataContext.Provider>;
}
