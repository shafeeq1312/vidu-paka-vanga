// Temporary development auth context bridge.
// When Member 1's Authentication module is integrated, req.user will be populated
// by the shared JWT/session middleware. Until then, this reads optional dev headers
// (x-dev-user-id / x-dev-user-name / x-dev-user-role) or falls back to a mock user.

export function attachUserContext(req, _res, next) {
  if (req.user && req.user.id) {
    return next();
  }

  const devUserId = req.headers['x-dev-user-id'];
  const devUserName = req.headers['x-dev-user-name'];
  const devUserRole = req.headers['x-dev-user-role'];

  req.user = {
    id: typeof devUserId === 'string' && devUserId.trim() ? devUserId.trim() : 'user-demo-buyer',
    name: typeof devUserName === 'string' && devUserName.trim() ? devUserName.trim() : 'Aarav Sharma',
    role: typeof devUserRole === 'string' && devUserRole.trim() ? devUserRole.trim() : 'buyer',
    isMock: true,
  };

  next();
}
