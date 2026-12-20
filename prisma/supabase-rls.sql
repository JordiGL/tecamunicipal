-- Activa Row Level Security (RLS) en TODAS las tablas de Supabase (PLANTILLA.md punto 9).
-- Sin políticas abiertas para `anon`/`authenticated`, PostgREST no expone ninguna tabla
-- directamente: todo el acceso pasa únicamente por el servidor Next.js (Prisma + permissions.ts).

ALTER TABLE "Source" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Category" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Document" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "RemovalRequest" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Session" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MagicLinkToken" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PasskeyCredential" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AuthChallenge" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Subscription" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Notification" ENABLE ROW LEVEL SECURITY;
