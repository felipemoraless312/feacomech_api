-- Directorio médico: ficha pública del médico (slug, semblanza, servicios) y sus consultorios.

-- AlterTable
ALTER TABLE "PerfilProfesional" ADD COLUMN     "semblanza" TEXT,
ADD COLUMN     "servicios" TEXT,
ADD COLUMN     "slug" TEXT;

-- CreateTable
CREATE TABLE "Consultorio" (
    "id" UUID NOT NULL,
    "usuarioId" UUID NOT NULL,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "nombre" TEXT,
    "direccion" TEXT NOT NULL,
    "colonia" TEXT,
    "codigoPostal" TEXT,
    "municipioId" UUID NOT NULL,
    "telefono" TEXT,
    "whatsapp" TEXT,
    "horario" TEXT,
    "mapaUrl" TEXT,
    "latitud" DOUBLE PRECISION,
    "longitud" DOUBLE PRECISION,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Consultorio_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Consultorio_usuarioId_idx" ON "Consultorio"("usuarioId");

-- CreateIndex
CREATE INDEX "Consultorio_municipioId_idx" ON "Consultorio"("municipioId");

-- CreateIndex
CREATE UNIQUE INDEX "PerfilProfesional_slug_key" ON "PerfilProfesional"("slug");

-- AddForeignKey
ALTER TABLE "Consultorio" ADD CONSTRAINT "Consultorio_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "PerfilProfesional"("usuarioId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Consultorio" ADD CONSTRAINT "Consultorio_municipioId_fkey" FOREIGN KEY ("municipioId") REFERENCES "Municipio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Dirección de la ficha para los perfiles que ya existen: nombre completo sin acentos, en
-- minúsculas y con guiones; si dos personas coinciden, la segunda lleva «-2», y así.
WITH base AS (
  SELECT p."usuarioId",
         trim(both '-' from regexp_replace(
           translate(lower(concat_ws(' ', u."nombre", u."apellidoPaterno", u."apellidoMaterno")),
                     'áàäâéèëêíìïîóòöôúùüûñç', 'aaaaeeeeiiiioooouuuunc'),
           '[^a-z0-9]+', '-', 'g')) AS s
  FROM "PerfilProfesional" p JOIN "Usuario" u ON u."id" = p."usuarioId"
), numerados AS (
  SELECT "usuarioId", s, row_number() OVER (PARTITION BY s ORDER BY "usuarioId") AS n FROM base WHERE s <> ''
)
UPDATE "PerfilProfesional" p
SET "slug" = CASE WHEN n.n = 1 THEN n.s ELSE n.s || '-' || n.n END
FROM numerados n WHERE n."usuarioId" = p."usuarioId";
