// Create a instance of axios to use the same base url.
import router from '@/router';
import { useSession } from '@/stores/shared/session';
import axios from 'axios';

const axiosAPI = axios.create({
    baseURL: '' // it's not recommended to have this info here.
});

const PERMISSION_ERROR_MESSAGE = 'No tiene los permisos necesarios para realizar esta accion.';

function normalizeApiError(err) {
    if (err.response?.status === 403) {
        return {
            ...(err.response.data || {}),
            error: true,
            status: 403,
            message: err.response.data?.message || PERMISSION_ERROR_MESSAGE
        };
    }

    return {
        ...(err.response?.data || {}),
        error: true,
        status: err.response?.status,
        message: err.response?.data?.message || err.message
    };
}

const getEnviroment = () => {
    const sessionStore = useSession();
    const headers = {
        'Content-Type': 'application/json'
    };

    if (sessionStore._session.token) {
        headers.Authorization = `Bearer ${sessionStore._session.token}`;
    }

    return {
        endpoint: import.meta.env.VITE_BASE_URL_END_POINT,
        headers
    };
};

// implement a method to execute all the request from here.
const apiRequest = async (method, url, request) => {
    const Enviroment = getEnviroment();

    try {
        const res = await axiosAPI({
            method,
            url: Enviroment.endpoint + url,
            data: request,
            headers: Enviroment.headers
        });
        return await Promise.resolve({ data: res.data.data || res.data, countItems: +res.data.count || 0 });
    } catch (err) {
        console.error('err :: ', err);
        if (err.response?.status == 401) {
            router.push({ name: 'login' });
        }
        return normalizeApiError(err);
    }
};

const ApiUpload = async (url, data) => {
    const Enviroment = getEnviroment();
    Enviroment.headers['Content-Type'] = 'multipart/form-data';

    try {
        const res = await axiosAPI({
            method: 'post',
            url: Enviroment.endpoint + url,
            data,
            headers: Enviroment.headers
        });
        return await Promise.resolve({ data: res.data });
    } catch (err) {
        console.log('err :: ', err);
        if (err.response?.status == 401) {
            router.push({ name: 'login' });
        }
        return normalizeApiError(err);
    }
};

// function to execute the http get request
const get = (url, request) => apiRequest('get', url, request);

const download = async (url, fallbackFilename = 'export.xlsx', request = null) => {
    const environment = getEnviroment();

    try {
        const response = await axiosAPI({
            method: request === null ? 'get' : 'post',
            url: environment.endpoint + url,
            data: request,
            headers: environment.headers,
            responseType: 'blob'
        });
        const disposition = response.headers['content-disposition'];
        const encodedFilename = disposition?.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
        const filename = encodedFilename ? decodeURIComponent(encodedFilename) : disposition?.match(/filename="?([^";]+)"?/)?.[1] || fallbackFilename;
        const objectUrl = window.URL.createObjectURL(response.data);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => window.URL.revokeObjectURL(objectUrl), 1000);
    } catch (error) {
        if (error.response?.status === 401) router.push({ name: 'login' });
        throw error;
    }
};

// function to execute the http delete request
const deleteRequest = (url, request) => apiRequest('delete', url, request);

// function to execute the http post request
const post = (url, request) => apiRequest('post', url, request);

// function to execute the http post form data request
const postFormData = (url, request) => ApiUpload(url, request);

// function to execute the http put request
const put = (url, request) => apiRequest('put', url, request);

// function to execute the http path request
const patch = (url, request) => apiRequest('patch', url, request);

//fucntion to download templates
const downloadTemplate = async (url, request) => {
    const Enviroment = getEnviroment();
    const newUrl = Enviroment.endpoint + url;
    try {
        const response = await axiosAPI({
            method: 'GET',
            url: newUrl,
            data: request,
            headers: Enviroment.headers,
            responseType: 'blob'
        });
        // Set filename from response headers
        const disposition = response.headers['content-disposition'];
        const match = disposition && disposition.match(/filename="?([^"]+)"?/);
        const filename = match ? match[1] : 'export.xlsx';
        // Create a link to download the file
        const urlFile = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = urlFile;
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    } catch (error) {
        console.error('Error al exportar el archivo:', error.response || error);
        alert(`Error al exportar el archivo: ${error.response ? error.response.data.message : error.message}`);
    } finally {
        return { status: 200, success: true, message: 'Listorti' };
    }
};

//function to execute to download a file
const exportCatalogue = async (url, request) => {
    const Enviroment = getEnviroment();
    const newUrl = Enviroment.endpoint + 'impExp/export?model=' + url;
    try {
        const response = await axiosAPI({
            method: 'GET',
            url: newUrl,
            data: request,
            headers: Enviroment.headers,
            responseType: 'blob'
        });
        // Set filename from response headers
        const disposition = response.headers['content-disposition'];
        const match = disposition && disposition.match(/filename="?([^"]+)"?/);
        const filename = match ? match[1] : 'export.xlsx';
        // Create a link to download the file
        const urlFile = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = urlFile;
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    } catch (error) {
        console.error('Error al exportar el archivo:', error.response || error);
        alert(`Error al exportar el archivo: ${error.response ? error.response.data.message : error.message}`);
    } finally {
        return { status: 200, success: true, message: 'Listorti' };
    }
};

// expose your method to other services or actions
const API = {
    get,
    download,
    delete: deleteRequest,
    post,
    postFormData,
    put,
    patch,
    exportCatalogue,
    downloadTemplate
};
export default API;
