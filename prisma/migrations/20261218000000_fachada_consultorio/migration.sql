-- Foto de la fachada de cada consultorio (se publica en la ficha del directorio médico).
-- AlterTable
ALTER TABLE "Consultorio" ADD COLUMN     "fachadaId" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "Consultorio_fachadaId_key" ON "Consultorio"("fachadaId");

-- AddForeignKey
ALTER TABLE "Consultorio" ADD CONSTRAINT "Consultorio_fachadaId_fkey" FOREIGN KEY ("fachadaId") REFERENCES "Archivo"("id") ON DELETE SET NULL ON UPDATE CASCADE;

