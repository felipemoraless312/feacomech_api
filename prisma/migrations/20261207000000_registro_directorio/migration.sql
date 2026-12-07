-- CreateEnum
CREATE TYPE "EstadoSolicitudDirectorio" AS ENUM ('PENDIENTE', 'APROBADA', 'RECHAZADA');

-- AlterTable
ALTER TABLE "PerfilProfesional" ADD COLUMN "directorioAprobadoEn" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "SolicitudDirectorio" (
    "id" UUID NOT NULL,
    "estado" "EstadoSolicitudDirectorio" NOT NULL DEFAULT 'PENDIENTE',
    "nombre" TEXT NOT NULL,
    "apellidoPaterno" TEXT NOT NULL,
    "apellidoMaterno" TEXT,
    "correo" TEXT NOT NULL,
    "telefono" TEXT NOT NULL,
    "cedula" TEXT NOT NULL,
    "datos" JSONB NOT NULL,
    "fotoId" UUID,
    "ip" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revisadaEn" TIMESTAMP(3),
    "revisadaPorId" UUID,
    "motivoRechazo" TEXT,
    "usuarioId" UUID,

    CONSTRAINT "SolicitudDirectorio_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SolicitudDirectorio_fotoId_key" ON "SolicitudDirectorio"("fotoId");
CREATE INDEX "SolicitudDirectorio_estado_creadoEn_idx" ON "SolicitudDirectorio"("estado", "creadoEn");
CREATE INDEX "SolicitudDirectorio_correo_idx" ON "SolicitudDirectorio"("correo");

-- AddForeignKey
ALTER TABLE "SolicitudDirectorio" ADD CONSTRAINT "SolicitudDirectorio_fotoId_fkey" FOREIGN KEY ("fotoId") REFERENCES "Archivo"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "SolicitudDirectorio" ADD CONSTRAINT "SolicitudDirectorio_revisadaPorId_fkey" FOREIGN KEY ("revisadaPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "SolicitudDirectorio" ADD CONSTRAINT "SolicitudDirectorio_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
