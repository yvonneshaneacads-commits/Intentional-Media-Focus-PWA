import type { MediaItem, PlaylistFolder } from "@/types/schema.ts";

export type FolderNode = { folder: PlaylistFolder; depth: number };

/** Root-first tree flattening for selects and the sidebar list. */
export function folderTree(folders: PlaylistFolder[]): FolderNode[] {
  const nodes: FolderNode[] = [];
  const visit = (parentId: string | null, depth: number) => {
    for (const folder of folders.filter((entry) => entry.parentId === parentId)) {
      nodes.push({ folder, depth });
      visit(folder.id, depth + 1);
    }
  };
  visit(null, 0);
  return nodes;
}

export function descendantFolderIds(folders: PlaylistFolder[], id: string): string[] {
  const ids = [id];
  let index = 0;
  while (index < ids.length) {
    const current = ids[index];
    for (const folder of folders) {
      if (folder.parentId === current && !ids.includes(folder.id)) ids.push(folder.id);
    }
    index += 1;
  }
  return ids;
}

export function folderMedia(
  folders: PlaylistFolder[],
  media: MediaItem[],
  folderId: string,
  includeChildren = true,
): MediaItem[] {
  const ids = includeChildren ? descendantFolderIds(folders, folderId) : [folderId];
  return media.filter((item) => item.folderId && ids.includes(item.folderId));
}

export function folderPath(folders: PlaylistFolder[], id: string | null): string {
  if (!id) return "Unfiled";
  const parts: string[] = [];
  let cursor = folders.find((folder) => folder.id === id);
  let guard = 0;
  while (cursor && guard < 12) {
    parts.unshift(cursor.name);
    cursor = cursor.parentId ? folders.find((folder) => folder.id === cursor?.parentId) : undefined;
    guard += 1;
  }
  return parts.join(" / ");
}

export function rootFolders(folders: PlaylistFolder[]): PlaylistFolder[] {
  return folders.filter((folder) => !folder.parentId);
}
