import { getOrigin, isBrowser } from "../utils/browser.js";

const API_HOST =
	process.env.REACT_APP_BASE_API ||
	process.env.API_URL ||
	"http://localhost:1020";

export const BASE_URL = `${API_HOST}/api`;

export const CLIENT_URL = process.env.REACT_APP_CLIENT_URL || getOrigin();

export const inProduction = process.env.REACT_APP_NODE_ENV === 'production';
export const GA_MEASUREMENT_ID = process.env.REACT_APP_G_TAG

export const maxFileUploadSize = 20 * 1024 * 1024 * 1024;
export const formatBytes = (bytes) => {
	if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
	const units = ['B', 'KB', 'MB', 'GB', 'TB'];
	let i = 0;
	let n = bytes;
	while (n >= 1024 && i < units.length - 1) {
		n /= 1024;
		i++;
	}
	const fixed = n < 10 && i > 1 ? n.toFixed(2) : n < 100 && i > 1 ? n.toFixed(1) : Math.round(n);
	return `${fixed} ${units[i]}`;
};
export const openSocial = (platform, link) => {
    if (!link) return;
    let raw = link.trim();
    if (!raw) return;
    const isFull = /^https?:\/\//i.test(raw);
    let url = raw;

    if (!isFull) {
        if (platform === 'twitter') {
            const handle = raw.replace(/^@/, '');
            url = `https://twitter.com/${handle}`;
        } else if (platform === 'instagram') {
            const handle = raw.replace(/^@/, '');
            url = `https://instagram.com/${handle}`;
        } else if (platform === 'linkedin') {
            if (/^in\//i.test(raw) || /^company\//i.test(raw)) {
                url = `https://www.linkedin.com/${raw}`;
            } else {
                url = `https://www.linkedin.com/in/${raw}`;
            }
        } else if (platform === 'github') {
            const handle = raw.replace(/^@/, '');
            url = `https://github.com/${handle}`;
        } else if (platform === 'facebook') {
            const handle = raw.replace(/^@/, '');
            url = `https://facebook.com/${handle}`;
        } else if (platform === 'youtube') {
            const handle = raw.replace(/^@/, '');
            url = `https://youtube.com/${handle}`;
        } else if (platform === 'tiktok') {
            const handle = raw.replace(/^@/, '');
            url = `https://www.tiktok.com/@${handle}`;
        } else if (platform === 'website') {
            url = `https://${raw}`;
        }else if (platform === 'reddit') {
            const handle = raw.replace(/^@/, '');
            url = `https://reddit.com/user/${handle}`;
        }
    }
	if(isBrowser){
    	window.open(url, '_blank', 'noopener,noreferrer');
	}
};


export const FEATURE_TRAIN_ITEMS = [
	'Branding Customization',
	'Folders Uploading',
	'RealTime Files share with End-to-End Encryption',
	'Logo & Colors',
	'Expiring Links',
	'Access Controls',
	'Secure Passwords',
	'Auto Extend',
	'Folder Uploads',
	'ZIP Merge',
];
export const getTimeAgo = (date) => {
	const now = new Date();
	const created = new Date(date);
	const diffMs = now - created;

	const diffSecs = Math.floor(diffMs / 1000);
	if (diffSecs < 60) {
		return `${diffSecs} second${diffSecs !== 1 ? 's' : ''} ago`;
	}

	const diffMins = Math.floor(diffSecs / 60);
	if (diffMins < 60) {
		return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
	}

	const diffHours = Math.floor(diffMins / 60);
	if (diffHours < 24) {
		return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
	}

	const diffDays = Math.floor(diffHours / 24);
	return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
};



export const headerConfig = ()=>{
	const parseRememberMe = localStorage.getItem('remember-me')
    let token = 'N/A'
	if(parseRememberMe === 'true'){
		token = localStorage.getItem("token");
	}else{
		token = sessionStorage.getItem('token')
	}
    const headers = {
        withCredentials:true,
        headers: {
            Authorization:`Bearer ${token}`,
            "Cache-Control": "no-cache, must-revalidate, proxy-revalidate"
        },
    }
    return headers;
}


export function getInitials(name) {
  if (!name) return 'N/A';

  return name
    .split(' ')
    .filter(word => word.length > 0)
    .map(word => word[0].toUpperCase())
    .join('');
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
	{ label: "1 min", value: "1m", locked: false },
	{ label: "2 min", value: "2m", locked: false },
	{ label: "10 min", value: "10m", locked: false },
	{ label: "30 min", value: "30m", locked: false },
	{ label: "60 min", value: "60m", locked: false },
];

export const getExpiresTime = (expiration) => {
	const addTime = (date, amount, unit) => {
		const newDate = new Date(date);
		switch (unit) {
			case 's':
				newDate.setSeconds(newDate.getSeconds() + amount);
				break;
			case 'm':
				newDate.setMinutes(newDate.getMinutes() + amount);
				break;
			case 'h':
				newDate.setHours(newDate.getHours() + amount);
				break;
			case 'd':
				newDate.setDate(newDate.getDate() + amount);
				break;
			default:
				throw new Error(`Unsupported time unit: ${unit}`);
		}
		return newDate;
	};

	const now = new Date();

	const match = /^(\d+)([smhd])$/.exec(expiration);
	if (match) {
		const value = parseInt(match[1], 10);
		const unit = match[2];
		return addTime(now, value, unit);
	}

	throw new Error(`Invalid expiration format: ${expiration}`);
};


export const postWritingFontSize = [
    {value:'1',label:'10px'},
    {value:'2',label:'13px'},
    {value:'3',label:'16px'},
    {value:'4',label:'18px'},
    {value:'5',label:'24px'},
    {value:'6',label:'32px'},
    {value:'7',label:'40px'},
    {value:'8',label:'48px'},
    {value:'9',label:'56px'},
    {value:'10',label:'64px'},
]
export const editorInputTool =[
	{ value: 'bold', label: 'B', suffix: 'Bold' },
	{ value: 'italic', label: 'I', suffix: 'Italic' },
	{ value: 'underline', label: 'U', suffix: 'Underline' },
	{ value: 'strikethrough', label: 'ST', suffix: 'Strikethrough' },
	{ value: 'subscript', label: 'Ss', suffix: 'Subscript' },
	{ value: 'superscript', label: 'Sup', suffix: 'Superscript' },
	{ value: 'blockquote', label: '❝', suffix: 'Blockquote' },
]

export const fontType = [
    {value:'Arial',label:'Arial'},
    {value:'Georgia',label:'Georgia'},
    {value:'Courier',label:'Courier'},
    {value:'Times New Roman',label:'Times New Roman'},
    {value:'Verdana',label:'Verdana'},
    {value:'Tahoma',label:'Tahoma'},
    {value:'Trebuchet MS',label:'Trebuchet MS'},
    {value:'Impact',label:'Impact'},
    {value:'Comic Sans MS',label:'Comic Sans MS'},
    {value:'Lucida Console',label:'Lucida Console'},
    {value:'Courier New',label:'Courier New'},
]
export const slugifyFileName = (fileName) => {
  return fileName
    .toLowerCase()
    .replace(/\.[^/.]+$/, "") // remove extension
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
};

export const generateId = () => {
  	return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};


export const generateRoomRandId = () => Math.random().toString(36).substring(2, 8).toUpperCase();
export const generateRandomRoomId = () => crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`;

export const CHUNK_SIZE = 5 * 1024 * 1024; // 5MB chunk size
export const MAX_RETRIES = 3;

export function getOrCreateVisitorId() {
	const generateId = () => {
        const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let id = '';
        for (let i = 0; i < 16; i++) {
            id += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return id;
    };
    let visitorId = localStorage.getItem('visitorId');
    if (!visitorId) {
        visitorId = generateId();
        localStorage.setItem('visitorId', visitorId);
    }
    return visitorId;
}