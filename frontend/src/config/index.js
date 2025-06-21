export const BASE_URL = `${process.env.REACT_APP_BASE_API}/api`;
export const SOCKET_APP_BASE_API = process.env.REACT_APP_BASE_API;
export const inProduction = process.env.REACT_APP_NODE_ENV === 'production';
export const headerConfig = ()=>{
	const parseRememberMe = localStorage.getItem('remember-me')
    let token = ''
	if(parseRememberMe === 'true'){
		token = localStorage.getItem("token");
	}else{
		token = sessionStorage.getItem('token')
	}
    console.log("Header Token: ",token);
    const headers = {
        withCredentials:true,
        headers: {
            Authorization:`Bearer ${token}`,
            "Cache-Control": "no-cache, must-revalidate, proxy-revalidate"
        },
    }
    return headers;
}
export const sortOptions = [
	{ value: 'date', label: 'Upload Date' },
	{ value: 'name', label: 'Name' },
	{ value: 'size', label: 'File Size' },
	{ value: 'downloads', label: 'Downloads' },
	{ value: 'type', label: 'File Type' }
];

export const fileTypeOptions = [
	{ value: '', label: 'All Types' },
	{ value: 'image/', label: 'Images' },
	{ value: 'video/', label: 'Videos' },
	{ value: 'audio/', label: 'Audio' },
	{ value: 'application/pdf', label: 'PDFs' },
	{ value: 'application/', label: 'Documents' }
];

export const fileExpires = [
	{
		label: "1 min",
		value: '1m',
	},
	{
		label:"2 min",
		value: '2m',
	},
	{
		label: "10 min",
		value: '10m',
	},
	{
		label: "30 min",
		value: '30m',
	},
	{
		label: "1 Hour",
		value: '60m',
	},
	{
		label: "1 Day",
		value: '1',
	},
	{
		label: "3 Days",
		value: '3',
	},
	{
		label: "7 Days",
		value: '7',
	},
	{
		label: "14 Days",
		value: '14',
	},
	{
		label: "30 Days",
		value: '30',
	},
	{
		label: "90 Days",
		value: '90',
	},
]
export const getExpiresTime = (expiration) => {
	const expiresAt = new Date();
	switch(expiration){
		case "1m":
			expiresAt.setMinutes(expiresAt.getMinutes() + 1);
			break;
		case "2m":
			expiresAt.setMinutes(expiresAt.getMinutes() + 2);
			break;
		case "10m":
			expiresAt.setMinutes(expiresAt.getMinutes() + 10);
			break;
		case "30m":
			expiresAt.setMinutes(expiresAt.getMinutes() + 30);
			break;
		case '60m':
			expiresAt.setMinutes(expiresAt.getMinutes() + 60);
			break;
		default:
			expiresAt.setDate(expiresAt.getDate() + parseInt(expiration));
			break
	}
	return expiresAt;
}
export const generateRoomRandId = () => Math.random().toString(36).substring(2, 8).toUpperCase();
export const generateRandomRoomId = () => crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`;
export const CHUNK_SIZE = 5 * 1024 * 1024; // 5MB chunk size
export const MAX_RETRIES = 3;