type NotificationEntry = { id: string; date: string; time: string; read: boolean };

export function unreadNotificationCount(items: readonly Pick<NotificationEntry, 'id' | 'read'>[], readIds: ReadonlySet<string>): number {
  return items.filter(item => !item.read && !readIds.has(item.id)).length;
}

export function getNotificationSections<T extends NotificationEntry>(items: readonly T[], unreadOnly: boolean, readIds: ReadonlySet<string>): { date: string; data: T[] }[] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    if (unreadOnly && (item.read || readIds.has(item.id))) continue;
    const group = groups.get(item.date) ?? [];
    group.push(item); groups.set(item.date, group);
  }
  return [...groups.entries()].sort(([a], [b]) => b.localeCompare(a))
    .map(([date, data]) => ({ date, data: data.sort((a, b) => b.time.localeCompare(a.time)) }));
}
