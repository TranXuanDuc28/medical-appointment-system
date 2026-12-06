import { connectedRouterRedirect } from "redux-auth-wrapper/history4/redirect";

export const userIsAuthenticated = connectedRouterRedirect({
    authenticatedSelector: state => state.user.isLoggedIn,
    wrapperDisplayName: 'UserIsAuthenticated',
    redirectPath: '/login',
    allowRedirectBack: false
});

export const userIsNotAuthenticated = connectedRouterRedirect({
    // Sau khi đăng nhập luôn đi qua '/' (Home) để điều hướng đúng màn hình theo vai trò mới
    authenticatedSelector: state => !state.user.isLoggedIn,
    wrapperDisplayName: 'UserIsNotAuthenticated',
    redirectPath: '/',
    allowRedirectBack: false
});