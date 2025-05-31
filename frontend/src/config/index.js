export const BASE_URL = `${process.env.REACT_APP_BASE_API}/api`;
export const inProduction = process.env.REACT_APP_NODE_ENV === 'production';
export const headerConfig = ()=>{
    const token = localStorage.getItem("token");
    // console.log("Header Token: ",token);
    const headers = {
        withCredentials:true,
        headers: {
            Authorization:`Bearer ${token}`,
            "Cache-Control": "no-cache, must-revalidate, proxy-revalidate"
        },
    }
    return headers;
}
export const CHUNK_SIZE = 5 * 1024 * 1024; // 5MB chunk size
export const MAX_RETRIES = 3;