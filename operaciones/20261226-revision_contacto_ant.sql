-- Revisión (solo lectura) del cálculo de contacto_ant de la grilla tem.
-- 0: ninguno, 1: solo mail, 2: solo teléfono, 3: mail y teléfono.
-- Mail: '@' precedida y seguida de letra o número. Teléfono: telms o movil con al menos 8 dígitos.
set search_path = base;

select t.operativo, t.enc,
    t.seleccionado_ant->>'email' as email,
    t.seleccionado_ant->>'telms' as telms,
    t.seleccionado_ant->>'movil' as movil,
    c.tiene_mail, c.tiene_tel,
    (case when c.tiene_mail then 1 else 0 end + case when c.tiene_tel then 2 else 0 end) as contacto_ant
  from tem t
    cross join lateral (
      select coalesce(t.seleccionado_ant->>'email' ~ '[[:alnum:]]@[[:alnum:]]', false) as tiene_mail,
             coalesce(length(regexp_replace(coalesce(t.seleccionado_ant->>'telms',''), '\D', '', 'g'))>=8
                   or length(regexp_replace(coalesce(t.seleccionado_ant->>'movil',''), '\D', '', 'g'))>=8, false) as tiene_tel
    ) c
  order by contacto_ant, t.operativo, t.enc;

-- Resumen: cantidad de casos por valor de contacto_ant
select (case when c.tiene_mail then 1 else 0 end + case when c.tiene_tel then 2 else 0 end) as contacto_ant,
    count(*) as cantidad
  from tem t
    cross join lateral (
      select coalesce(t.seleccionado_ant->>'email' ~ '[[:alnum:]]@[[:alnum:]]', false) as tiene_mail,
             coalesce(length(regexp_replace(coalesce(t.seleccionado_ant->>'telms',''), '\D', '', 'g'))>=8
                   or length(regexp_replace(coalesce(t.seleccionado_ant->>'movil',''), '\D', '', 'g'))>=8, false) as tiene_tel
    ) c
  group by 1
  order by 1;
