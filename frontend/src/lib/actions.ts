"use server";

import prisma from "@/lib/prisma";

// ============================================================
// SERVER ACTIONS – VCT Dashboard
// Direkte Datenbankoperationen ohne API-Endpunkt
// ============================================================

// ------------------------------------------------------------
// USER ACTIONS
// ------------------------------------------------------------

// CREATE – Neuen User registrieren
export async function createUser(email: string, password: string, name: string) {
  return prisma.user.create({
    data: { email, password, name },
  });
}

// READ – User anhand der Email suchen
export async function getUserByEmail(email: string) {
  return prisma.user.findUnique({
    where: { email },
  });
}

// READ – User anhand der ID suchen
export async function getUserById(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
  });
}

// UPDATE – Passwort ändern
export async function updatePassword(userId: string, newPassword: string) {
  return prisma.user.update({
    where: { id: userId },
    data: { password: newPassword },
  });
}

// DELETE – Account löschen (löscht auch alle Favoriten via Cascade)
export async function deleteUser(userId: string) {
  return prisma.user.delete({
    where: { id: userId },
  });
}

// ------------------------------------------------------------
// FAVORITE ACTIONS
// ------------------------------------------------------------

// CREATE/DELETE – Favorit toggeln
export async function toggleFavorite(userId: string, teamId: string) {
  const existing = await prisma.favoriteTeam.findUnique({
    where: { userId_teamId: { userId, teamId } },
  });

  if (existing) {
    await prisma.favoriteTeam.delete({ where: { id: existing.id } });
    return { isFavorite: false };
  }

  await prisma.favoriteTeam.create({ data: { userId, teamId } });
  return { isFavorite: true };
}

// READ – Alle Favoriten eines Users laden
export async function getFavoritesByUser(userId: string) {
  return prisma.favoriteTeam.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

// READ – Ist ein bestimmtes Team favorisiert?
export async function isFavoriteTeam(userId: string, teamId: string) {
  const favorite = await prisma.favoriteTeam.findUnique({
    where: { userId_teamId: { userId, teamId } },
  });
  return !!favorite;
}

// DELETE – Einzelnen Favoriten entfernen
export async function removeFavorite(userId: string, teamId: string) {
  return prisma.favoriteTeam.deleteMany({
    where: { userId, teamId },
  });
}

// DELETE – Alle Favoriten eines Users löschen
export async function clearAllFavorites(userId: string) {
  return prisma.favoriteTeam.deleteMany({
    where: { userId },
  });
}
