-- Qualificacao e defesa sao unicas por TCC.
-- Entregas parciais e prazos gerais podem se repetir.
CREATE UNIQUE INDEX "Prazo_tccId_tipo_exclusivo_key"
ON "Prazo" ("tccId", "tipo")
WHERE "tccId" IS NOT NULL
  AND "tipo" IN ('QUALIFICACAO', 'DEFESA');
