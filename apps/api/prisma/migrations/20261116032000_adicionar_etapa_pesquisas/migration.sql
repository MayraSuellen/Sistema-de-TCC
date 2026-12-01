UPDATE "Etapa" e
SET "ordem" = e."ordem" + 1
WHERE NOT EXISTS (
  SELECT 1
  FROM "Etapa" p
  WHERE p."tccId" = e."tccId"
    AND p."nome" = 'Pesquisas'
);

INSERT INTO "Etapa" ("nome", "tipo", "ordem", "tccId")
SELECT 'Pesquisas', 'CAPITULO', 1, t."id"
FROM "Tcc" t
WHERE NOT EXISTS (
  SELECT 1
  FROM "Etapa" e
  WHERE e."tccId" = t."id"
    AND e."nome" = 'Pesquisas'
);