import axios from '../axios';

export const getAllPackages = (lang = 'vi') => {
    return axios.get('/api/packages/all', { params: { lang } });
};

export const getFeaturedPackages = (lang = 'vi') => {
    return axios.get('/api/packages/featured', { params: { lang } });
};

export const getPackageById = (id, lang = 'vi') => {
    return axios.get(`/api/packages/${id}`, { params: { lang } });
};

export const searchPackages = (params) => {
    return axios.get('/api/packages/search', { params });
};

export const getFilterOptions = (lang = 'vi') => {
    return axios.get('/api/packages/filter-options', { params: { lang } });
};

export const createPackage = (data) => {
    return axios.post('/api/packages/create', data);
};

export const updatePackage = (id, data) => {
    return axios.put(`/api/packages/update/${id}`, data);
};

export const deletePackage = (id) => {
    return axios.delete(`/api/packages/delete/${id}`);
};

export const getPackageBookingSlots = (facilityId, date, doctorId, lang = 'vi', specialtyId = null) => {
    const params = { facilityId, date, doctorId, lang };
    if (specialtyId) params.specialtyId = specialtyId;
    return axios.get('/api/packages/booking-slots', { params });
};