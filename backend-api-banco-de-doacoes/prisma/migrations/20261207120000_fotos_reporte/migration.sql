-- Fotos anexadas ao relato de problema (URLs públicas no mesmo storage das fotos de item).
ALTER TABLE "ReporteProblema" ADD COLUMN "fotos" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
