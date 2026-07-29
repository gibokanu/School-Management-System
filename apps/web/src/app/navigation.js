export const routeMap = {
  login: '/login',
  dashboard: '/',
};

export function navigateTo(path) {
  window.history.pushState({}, '', path);
  window.dispatchEvent(new Event('ssms:navigate'));
}
