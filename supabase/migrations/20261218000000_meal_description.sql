-- Descrizione facoltativa del pasto (es. "Avanzo di lunedì", "Cena fuori").
-- I piatti già in casa non hanno colonne nuove: sono `"atHome": true` dentro `portions`.
alter table diet_app.meals add column description text;

comment on column diet_app.meals.description is 'Descrizione facoltativa del pasto; null se assente.';
comment on column diet_app.meals.portions is
  '[{ "recipeId": "...", "participantIds": ["..."], "atHome": true? }]: un piatto per tutti o uno per persona';
