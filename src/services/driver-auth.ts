export type DriverAuthSession = {
  accessToken: string;
  expiresAt: string;
  driverId: string;
  status: number;
};

export async function loginDriver(baseUrl: string, username: string, password: string): Promise<DriverAuthSession> {
  if (!baseUrl.trim()) throw new Error('Dịch vụ đăng nhập chưa sẵn sàng. Vui lòng thử lại sau.');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    let response: Response;
    try {
      response = await fetch(`${baseUrl.trim().replace(/\/+$/, '')}/api/driver/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
        signal: controller.signal,
      });
    } catch {
      throw new Error('Không thể kết nối YMo. Vui lòng kiểm tra kết nối mạng và thử lại.');
    }
    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      if (response.status === 401) throw new Error('Email hoặc mật khẩu không đúng. Vui lòng thử lại.');
      if (response.status === 429) throw new Error('Bạn đã thử quá nhiều lần. Vui lòng thử lại sau một phút.');
      throw new Error('Đăng nhập chưa thành công. Vui lòng thử lại sau.');
    }
    const session = payload as Partial<DriverAuthSession> | null;
    if (!session || typeof session.accessToken !== 'string' || !session.accessToken ||
        typeof session.driverId !== 'string' || !session.driverId || typeof session.status !== 'number' ||
        typeof session.expiresAt !== 'string' || !(Date.parse(session.expiresAt) > Date.now()))
      throw new Error('Phản hồi đăng nhập không hợp lệ. Vui lòng thử lại.');
    return session as DriverAuthSession;
  } finally { clearTimeout(timeout); }
}
