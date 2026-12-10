-- Actualización a dmencu 3.11.1 sobre una base con dmencu 3.9.13 ya instalado.
-- Adapta a ggs los scripts de dmencu:
--   operaciones/2026-11-26-actualizar_controlar_fexp_tem.sql
--   operaciones/2026-12-02-actualizar_funciones_sieh1.sql
--   operaciones/2026-12-02-actualizar_tabla_datos_unidades.sql
-- Se puede correr más de una vez.
set role ggs2026_owner; -- adecuar al entorno
set search_path = base;

-- 1. una encuesta sin rea positiva no lleva factor de expansión
CREATE OR REPLACE FUNCTION controlar_fexp_tem_trg()
    RETURNS trigger
    LANGUAGE 'plpgsql'
AS $BODY$
begin
    if tg_op = 'UPDATE' and old.fexp is not distinct from new.fexp then
        return new;
    end if;
    if not exists (select 1 from rea r where r.operativo = new.operativo and r.rea = new.rea and r.es_positiva) then
        if tg_op = 'INSERT' then
            raise exception 'Error: la encuesta % del operativo % no existe; no se puede crear con factor de expansión sin rea positiva', new.enc, new.operativo;
        else
            raise exception 'Error: la encuesta % del operativo % no tiene rea positiva, no puede tener factor de expansión', new.enc, new.operativo;
        end if;
    end if;
    return new;
end;
$BODY$;

DROP TRIGGER IF EXISTS controlar_fexp_tem_trg ON tem;
CREATE TRIGGER controlar_fexp_tem_trg
   BEFORE INSERT OR UPDATE OF fexp
   ON tem
   FOR EACH ROW
   WHEN (new.fexp is not null)
   EXECUTE PROCEDURE controlar_fexp_tem_trg();

-- 2. funciones de SIEH 1 que pueden usar las variables calculadas
create or replace function comun.negado(pboolonull boolean) returns boolean
  language sql immutable as $$ select pboolonull is not true $$;

-- 1 si el valor está en el rango, 0 si no (sirve para contar)
create or replace function comun.enrango(p_valor bigint, p_minimo bigint, p_maximo bigint) returns integer
  language sql immutable as $$ select case when (p_valor >= p_minimo and p_valor <= p_maximo) then 1 else 0 end $$;

-- el valor si está en el rango, 0 si no (sirve para sumar)
create or replace function comun.rango(p_valor bigint, p_minimo bigint, p_maximo bigint) returns bigint
  language sql immutable as $$ select case when (p_valor >= p_minimo and p_valor <= p_maximo) then p_valor else 0 end $$;

create or replace function comun.nulo_a_neutro(bigint) returns bigint
  language sql immutable as $$ select coalesce($1, 0) $$;
create or replace function comun.nulo_a_neutro(numeric) returns numeric
  language sql immutable as $$ select coalesce($1, 0) $$;
create or replace function comun.nulo_a_neutro(text) returns text
  language sql immutable as $$ select coalesce($1, '') $$;

-- Número de una columna de texto con código numérico. Vacío, null o no entero -> null.
create or replace function comun.texto_a_numero(p_texto text) returns bigint
  language sql immutable as $$
    select case when trim(p_texto) ~ '^-?[0-9]+$' then trim(p_texto)::bigint end
  $$;

-- 3. alta en tabla_datos y variables (clase interna) de la tem y las tablas de cada unidad de análisis.
-- sql2tabla_datos sólo agrega lo que falta.
set search_path = base, comun;

select sql2tabla_datos('base', x.tabla, x.operativo)
  from (select distinct ua.operativo, 'tem' as tabla, 0 as orden from unidad_analisis ua
        union all
        select ua.operativo, ua.unidad_analisis, ua.orden::integer from unidad_analisis ua) x
  where exists (select 1 from information_schema.tables t where t.table_schema = 'base' and t.table_name = x.tabla)
  order by x.operativo, x.orden;
