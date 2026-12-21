export type ReviewedDocument = {
  status: number; frontImageUrl: string | null; backImageUrl: string | null;
  issuedDate: string | null; expiryDate?: string | null;
};
export type DriverOnboarding = {
  profile: {
    id: string; fullName: string | null; avatarUrl: string | null; dateOfBirth: string | null;
    gender: number; operatingArea: string | null; status: number; isOnline: boolean;
    averageRating: number; ratingCount: number;
  };
  vehicle: null | { id: string; vehicleType: number; brand: string | null; color: string | null;
    licensePlate: string | null; seatCount: number | null; status: number };
  documents: {
    identityCard: (ReviewedDocument & { number: string | null; fullName: string | null; dateOfBirth: string | null; address: string | null }) | null;
    drivingLicense: (ReviewedDocument & { licenseNumber: string | null; licenseClass: string | null }) | null;
    vehicleRegistration: (ReviewedDocument & { registrationNumber: string | null; ownerName: string | null; licensePlate: string | null; engineNumber: string | null; chassisNumber: string | null }) | null;
    vehicleInspection: { status: number } | null;
    contract: { contractNumber: string | null; version: string | null; fileUrl: string | null; signedAt: string | null; isAccepted: boolean } | null;
  };
};

export async function driverRequest<T>(baseUrl: string, token: string, path: string, body?: unknown): Promise<T> {
  if (!baseUrl.trim()) throw new Error('Chưa cấu hình kết nối YMo.');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`${baseUrl.trim().replace(/\/+$/, '')}/api/driver/${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: controller.signal,
    });
    if (!response.ok) throw new Error(response.status === 401 ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' : 'Không thể tải dữ liệu YMo. Vui lòng thử lại.');
    return response.status === 204 ? undefined as T : await response.json() as T;
  } catch (error) {
    if (error instanceof Error && !['AbortError', 'TypeError'].includes(error.name)) throw error;
    throw new Error('Không thể tải dữ liệu YMo. Kiểm tra kết nối và thử lại.');
  } finally { clearTimeout(timer); }
}

export async function fetchDriverProfile(baseUrl: string, token: string): Promise<DriverOnboarding> {
  const data = await driverRequest<DriverOnboarding>(baseUrl, token, 'profile');
  if (!data?.profile?.id || !data.documents) throw new Error('Dữ liệu hồ sơ YMo không hợp lệ.');
  return data;
}

export function driverImageSource(baseUrl: string, token: string, reference?: string | null) {
  if (!reference) return undefined;
  if (reference.startsWith('https://')) return { uri: reference };
  if (!baseUrl.trim() || !/^drivers\/[a-zA-Z0-9-]+\/[a-zA-Z0-9/._-]+$/.test(reference) || reference.includes('..')) return undefined;
  return { uri: `${baseUrl.trim().replace(/\/+$/, '')}/api/driver/files?key=${encodeURIComponent(reference)}`, headers: { Authorization: `Bearer ${token}` } };
}
