import { logger } from "redux-logger";
import thunkMiddleware from "redux-thunk";
import { routerMiddleware } from 'connected-react-router';
import { createBrowserHistory } from 'history';

import { createStore, applyMiddleware, compose } from 'redux';
import { createStateSyncMiddleware } from 'redux-state-sync';
import { persistStore } from 'redux-persist';

import createRootReducer from './store/reducers/rootReducer';
import actionTypes from './store/actions/actionTypes';
import { bindDraftOwner, clearAllDrafts } from "./utils/formDraft";
import { setTrLanguage } from "./utils/tr";

const environment = process.env.NODE_ENV || "development";
let isDevelopment = environment === "development";

//hide redux logs
isDevelopment = false;


export const history = createBrowserHistory({ basename: process.env.REACT_APP_ROUTER_BASE_NAME });

const reduxStateSyncConfig = {
    whitelist: [
        actionTypes.APP_START_UP_COMPLETE,
        actionTypes.CHANGE_LANGUAGE,
    ]
}

const rootReducer = createRootReducer(history);
const middleware = [
    routerMiddleware(history),
    thunkMiddleware,
    createStateSyncMiddleware(reduxStateSyncConfig),
]
if (isDevelopment) middleware.push(logger);

const composeEnhancers = (isDevelopment && window.__REDUX_DEVTOOLS_EXTENSION_COMPOSE__) ? window.__REDUX_DEVTOOLS_EXTENSION_COMPOSE__ : compose;

const reduxStore = createStore(
    rootReducer,
    composeEnhancers(applyMiddleware(...middleware)),
)

// Nháp form gắn với tài khoản đang đăng nhập; đăng xuất thì xoá hết
const draftOwner = () => {
    // Nhân viên nằm ở state.user, bệnh nhân ở state.patient
    const { user, patient } = reduxStore.getState();
    if (user && user.isLoggedIn && user.userInfo) return user.userInfo.id;
    if (patient && patient.isLoggedInPatient && patient.patientInfo) return patient.patientInfo.id;
    return null;
};
bindDraftOwner(draftOwner);
let lastOwner = draftOwner();
reduxStore.subscribe(() => {
    const owner = draftOwner();
    if (lastOwner && !owner) clearAllDrafts();
    lastOwner = owner;
});

// Cho hàm tr() biết ngôn ngữ đang chọn; đăng ký trước khi React đăng ký nên lần vẽ lại đã thấy giá trị mới
const syncLanguage = () => setTrLanguage(reduxStore.getState().app.language);
syncLanguage();
reduxStore.subscribe(syncLanguage);

export const dispatch = reduxStore.dispatch;

export const persistor = persistStore(reduxStore);

export default reduxStore;