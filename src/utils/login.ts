export type LoginErrors = { username?: string; password?: string };

export function validateDriverLogin(username: string, password: string): LoginErrors {
  const errors: LoginErrors = {};
  if (!username.trim()) errors.username = 'Vui lòng nhập tài khoản.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(username.trim())) errors.username = 'Vui lòng nhập email đã đăng ký.';
  if (!password) errors.password = 'Vui lòng nhập mật khẩu.';
  return errors;
}
