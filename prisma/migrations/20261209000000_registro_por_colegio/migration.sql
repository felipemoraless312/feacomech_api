-- Registro de médicos en dos pasos: la presidencia del colegio da el visto bueno y después
-- la Federación aprueba.

-- AlterEnum
ALTER TYPE "EstadoSolicitudDirectorio" ADD VALUE 'VALIDADA_COLEGIO' AFTER 'PENDIENTE';

-- AlterTable
ALTER TABLE "SolicitudDirectorio" ADD COLUMN "organizacionId" UUID,
ADD COLUMN "colegioRevisadaEn" TIMESTAMP(3),
ADD COLUMN "colegioRevisadaPorId" UUID;

-- CreateIndex
CREATE INDEX "SolicitudDirectorio_organizacionId_estado_idx" ON "SolicitudDirectorio"("organizacionId", "estado");

-- AddForeignKey
ALTER TABLE "SolicitudDirectorio" ADD CONSTRAINT "SolicitudDirectorio_organizacionId_fkey" FOREIGN KEY ("organizacionId") REFERENCES "Organizacion"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "SolicitudDirectorio" ADD CONSTRAINT "SolicitudDirectorio_colegioRevisadaPorId_fkey" FOREIGN KEY ("colegioRevisadaPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Solicitudes ya recibidas: su colegio se guardaba sólo en los datos (slug del directorio).
UPDATE "SolicitudDirectorio" s SET "organizacionId" = o."id"
FROM "Organizacion" o
WHERE o."slug" = s."datos"->>'colegio';

-- Quien ya aprobaba registros (permiso profesional.validar) conserva la aprobación final.
INSERT INTO "RolPermiso" ("rolId", "permiso", "alcance")
SELECT "rolId", 'registro.revisar', 'TOTAL' FROM "RolPermiso" WHERE "permiso" = 'profesional.validar'
ON CONFLICT DO NOTHING;
