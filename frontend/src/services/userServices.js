import axios from "../axios";
const registerUser = (data) => {
  return axios.post("/api/register", data);
};
const claimAccount = (data) => {
  return axios.post("/api/claim-account", data);
};
const handleLoginApi = (email, password) => {
  return axios.post("/api/login", { email, password });
};

// Gửi access token của Google/Facebook lên server để server tự xác thực
const handleLoginGoogleApi = (accessToken) => {
  return axios.post("/api/login-google", { accessToken });
};
const handleLoginFacebookApi = (accessToken) => {
  return axios.post("/api/login-facebook", { accessToken });
};

const handlePatientChatLogin = (email, password) => {
  return axios.post("/api/login-patient-chat", { email, password });
};

const postLogout = () => {
  return axios.post("/api/logout");
};

const handleGetAllUsers = (id) => {
  return axios.get(`/api/get_all_users?id=${id}`);
};
const createNewUsersServices = (data) => {
  return axios.post("/api/create_new_users", data);
};
const deleteUsersServices = (id) => {
  return axios.delete("/api/delete_users", {
    data: {
      id,
    },
  });
};
const editUsersServices = (data) => {
  return axios.put("/api/edit_users", data);
};
const getAllCodeServices = (inputType) => {
  return axios.get(`/api/allcode?type=${inputType}`);
};

const postVerifyBookAppointment = (data) => {
  return axios.post("/api/verify-book-appointment", data);
};
// Specialty Services
const createNewSpecialty = (data) => {
  return axios.post("/api/create-new-specialty", data);
};
const getAllSpecialty = (data) => {
  return axios.get(`/api/get-specialty?lang=${data.lang}`);
};
const getAllDetailSpecialtyById = (data) => {
  return axios.get(
    `/api/get-detail-specialty-by-id?id=${data.id}&location=${data.location}&lang=${data.lang}`
  );
};
// Bệnh viện (một cơ sở duy nhất)
const getHospital = (data) => {
  return axios.get(`/api/hospital?lang=${data.lang}`);
};
const getHospitalPortal = (lang = "vi") => {
  return axios.get(`/api/hospital/portal?lang=${lang}`);
};
const saveHospital = (data) => {
  return axios.put("/api/hospital", data);
};
// HandBook related services
const createNewHandBook = (data) => {
  return axios.post("/api/create-new-handbook", data);
};
const getAllHandBook = (data) => {
  return axios.get(`/api/get-handbook?lang=${data.lang}`);
};
const getAllDetailHandBookById = (data) => {
  return axios.get(
    `/api/get-detail-handbook-by-id?id=${data.id}&lang=${data.lang}`
  );
};
const getRelatedHandBooks = (data) => {
  return axios.get(
    `/api/get-related-handbooks?id=${data.id}&limit=${data.limit || 4}&lang=${data.lang
    }`
  );
};

const getAllPatientForDoctor = (data) => {
  console.log("data", data);
  return axios.get(
    `/api/get-list-patient-for-doctor?doctorId=${data.doctorId}&roleId=${data.roleId}&date=${data.date}&lang=${data.lang}`
  );
};
const postSendRemedy = (data) => {
  return axios.post("/api/send-remedy", data);
};
const getAllMedicines = () => {
  return axios.get("/api/get-medicines");
};
const postMedicalAppointmentStatus = (data) => {
  return axios.post("/api/update-medical-appointment-status", data);
};

const postSendPayment = (data) => {
  return axios.post("/api/send-payment", data);
};

const createPayOSPaymentLink = (data) => {
  return axios.post("/api/payos/create-payment-link", data);
};
const getPatientAppointments = (patientId) => {
  return axios.get(`/api/get-patient-appointments?patientId=${patientId}`);
};

const getPatientHistory = (patientId) => {
  return axios.get(`/api/get-patient-history?patientId=${patientId}`);
};

const getMedicalSummary = (data) => {
  return axios.post(`${process.env.REACT_APP_CHATBOT_URL}/summarize_history`, data);
};

const saveFCMTokenService = (data) => {
  return axios.post("/api/save-fcm-token", data);
};

export {
  registerUser,
  handleLoginApi,
  handleLoginGoogleApi,
  handleLoginFacebookApi,
  handleGetAllUsers,
  createNewUsersServices,
  deleteUsersServices,
  editUsersServices,
  getAllCodeServices,
  postVerifyBookAppointment,
  claimAccount,
  createNewSpecialty,
  getAllSpecialty,
  getAllDetailSpecialtyById,
  getHospital,
  getHospitalPortal,
  saveHospital,
  createNewHandBook,
  getAllHandBook,
  getAllDetailHandBookById,
  getRelatedHandBooks,
  getAllPatientForDoctor,
  postSendRemedy,
  getAllMedicines,
  postMedicalAppointmentStatus,
  postSendPayment,
  createPayOSPaymentLink,
  handlePatientChatLogin,
  getPatientAppointments,
  postLogout,
  getPatientHistory,
  getMedicalSummary,
  saveFCMTokenService,
};

export const getVisitRecord = (visitId, doctorId) => axios.get("/api/visit-record", { params: { visitId, doctorId } });

export const getIcd10Codes = () => axios.get("/api/icd10");
export const listAdminMedicines = () => axios.get("/api/admin/medicines");
export const saveAdminMedicine = (id, data) => (id ? axios.put(`/api/admin/medicines/${id}`, data) : axios.post("/api/admin/medicines", data));
export const listAdminIcd10 = () => axios.get("/api/admin/icd10");
export const saveAdminIcd10 = (code, data) => (code ? axios.put(`/api/admin/icd10/${code}`, data) : axios.post("/api/admin/icd10", data));
