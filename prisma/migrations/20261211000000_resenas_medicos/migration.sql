-- Reseñas de pacientes en el directorio médico (se publican al confirmar el correo).
-- CreateEnum
CREATE TYPE "EstadoResena" AS ENUM ('SIN_CONFIRMAR', 'PUBLICADA', 'EN_REVISION', 'RETIRADA');

-- CreateTable
CREATE TABLE "ResenaMedico" (
    "id" UUID NOT NULL,
    "medicoId" UUID NOT NULL,
    "correo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "calificacion" INTEGER NOT NULL,
    "trato" INTEGER,
    "puntualidad" INTEGER,
    "claridad" INTEGER,
    "comentario" TEXT,
    "estado" "EstadoResena" NOT NULL DEFAULT 'SIN_CONFIRMAR',
    "tokenHash" TEXT,
    "expiraEn" TIMESTAMP(3),
    "confirmadaEn" TIMESTAMP(3),
    "reportes" INTEGER NOT NULL DEFAULT 0,
    "huella" TEXT NOT NULL,
    "revisadaPorId" UUID,
    "revisadaEn" TIMESTAMP(3),
    "motivoRetiro" TEXT,
    "creadaEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResenaMedico_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ResenaMedico_tokenHash_key" ON "ResenaMedico"("tokenHash");

-- CreateIndex
CREATE INDEX "ResenaMedico_medicoId_estado_idx" ON "ResenaMedico"("medicoId", "estado");

-- CreateIndex
CREATE INDEX "ResenaMedico_estado_actualizadoEn_idx" ON "ResenaMedico"("estado", "actualizadoEn");

-- CreateIndex
CREATE UNIQUE INDEX "ResenaMedico_medicoId_correo_key" ON "ResenaMedico"("medicoId", "correo");

-- AddForeignKey
ALTER TABLE "ResenaMedico" ADD CONSTRAINT "ResenaMedico_medicoId_fkey" FOREIGN KEY ("medicoId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResenaMedico" ADD CONSTRAINT "ResenaMedico_revisadaPorId_fkey" FOREIGN KEY ("revisadaPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

