-- Envío por correo de las constancias de las Jornadas: estado por destinatario.
CREATE TYPE "EstadoEnvioConstancia" AS ENUM ('EN_COLA', 'ENVIANDO', 'ENVIADO', 'ERROR');

CREATE TABLE "EnvioConstancia" (
    "id" UUID NOT NULL,
    "eventoSlug" TEXT NOT NULL,
    "correo" TEXT NOT NULL,
    "estado" "EstadoEnvioConstancia" NOT NULL,
    "intentos" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,
    "folios" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "enviadoEn" TIMESTAMP(3),
    "encoladoEn" TIMESTAMP(3),
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EnvioConstancia_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "EnvioConstancia_eventoSlug_correo_key" ON "EnvioConstancia"("eventoSlug", "correo");
CREATE INDEX "EnvioConstancia_estado_encoladoEn_idx" ON "EnvioConstancia"("estado", "encoladoEn");
