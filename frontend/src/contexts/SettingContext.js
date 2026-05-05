import { createContext, useContext, useEffect, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
	clearError,
	clearMessage,
	fetchFullSettings,
	subscribeToNewsLetter,
} from "../store-slice/setting-slice";
import { useToast } from "../hooks/use-toast";
import logger from "../utils/logger.utils";

const SettingContext = createContext(undefined);

export const SettingsProvider = ({ children }) => {
	const dispatch = useDispatch();
	const { toast } = useToast();

	const {
		Setting,
		hasLoaded,
		isSubscribing,
		isLoading,
		error,
		message,
	} = useSelector((state) => state.setting);

	const subscribeToNewsletterHandler = useCallback(
		(email) => {
			dispatch(subscribeToNewsLetter(email));
		},
		[dispatch]
	);

	useEffect(() => {
		if (!hasLoaded) {
			dispatch(fetchFullSettings());
		}
	}, [Setting, isLoading, dispatch]);
	useEffect(() => {
		if (!error && !message) return;

		const isError = Boolean(error);

		toast({
			title: isError ? "Error" : "Success",
			description: error || message,
			variant: isError ? "destructive" : "success",
		});

		const timer = setTimeout(() => {
			dispatch(isError ? clearError() : clearMessage());
		}, 3000);

		return () => clearTimeout(timer);
	}, [error, message, dispatch, toast]);

	const authFlags = Setting?.authSettings || {};
	logger.info("Auth Flags:", Setting);

	return (
		<SettingContext.Provider
			value={{
				Setting,
				isLoading,
				isSubscribing,
				authFlags,
				subscribeToNewsletter:subscribeToNewsletterHandler,
			}}
		>
			{children}
		</SettingContext.Provider>
	);
};

export const useSettings = () => {
	const context = useContext(SettingContext);

	if (!context) {
		throw new Error(
			"useSettings must be used within SettingsProvider"
		);
	}

	return context;
};