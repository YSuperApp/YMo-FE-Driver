type CameraAccess = { granted: boolean; canAskAgain: boolean };
type PermissionMethod = () => Promise<CameraAccess>;

export async function ensureCameraAccess(getPermission: PermissionMethod, requestPermission: PermissionMethod): Promise<boolean> {
  const current = await getPermission();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await requestPermission()).granted;
}
