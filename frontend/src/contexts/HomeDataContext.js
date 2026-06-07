import { createContext, useContext, useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchHomePageContent } from "../store-slice/homepage-slice";

const HomeDataContext = createContext(undefined);

export const HomeDataContextProvider = ({ children }) => {
	const{
		HomePageContent
	} = useSelector((state)=> state.homePage);
	const dispatch = useDispatch();
	useEffect(() => {
		if (!HomePageContent) {
			dispatch(fetchHomePageContent());
		}
	}, [dispatch, HomePageContent]);
	const value = useMemo(()=>{
		return {
			HomePageContent
		}
	},[HomePageContent])
	
	return (
		<HomeDataContext.Provider value={value}>
			{children}
		</HomeDataContext.Provider>
	);
};
export const useHomeData = () => {
	const context = useContext(HomeDataContext);
	if(context === undefined){
		throw new Error("useHomeData must be used within HomeDataContextProvider");
	}
	return context;
}