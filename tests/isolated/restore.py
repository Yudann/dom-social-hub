"""Restore a synthetic database into a NEW database; retain both databases.

This proves SQL/schema restore only, never hosted Auth or Storage file recovery.
"""
import subprocess
import re
from pathlib import Path
import psycopg
from psycopg import sql


def normalized_check(definition):
    if not definition.startswith("CHECK ("): return definition
    def tree(text):
        text = text.strip()
        # Remove only a pair enclosing the whole expression; preserve arithmetic grouping.
        while text.startswith("("):
            depth = 0; quoted = False; closes = None
            for index, char in enumerate(text):
                if char == "'": quoted = not quoted
                if quoted: continue
                if char == "(": depth += 1
                if char == ")":
                    depth -= 1
                    if depth == 0: closes = index; break
            if closes != len(text) - 1: break
            text = text[1:-1].strip()
        for operator in ("OR", "AND"):
            parts = []; start = 0; depth = 0; quoted = False
            for index, char in enumerate(text):
                if char == "'": quoted = not quoted
                if quoted: continue
                if char == "(": depth += 1
                elif char == ")": depth -= 1
                elif depth == 0 and text[index:index+len(operator)+2] == " " + operator + " ":
                    parts.append(text[start:index]); start = index + len(operator) + 2
            if parts:
                parts.append(text[start:]); children = []
                for part in parts:
                    parsed = tree(part)
                    if isinstance(parsed, tuple) and parsed[0] == operator: children.extend(parsed[1])
                    else: children.append(parsed)
                return (operator, tuple(sorted(children, key=repr)))
        return text
    return tree(definition[6:])


def snapshot(dsn):
    with psycopg.connect(dsn, connect_timeout=5) as c:
        names = c.execute("""select schemaname,tablename from pg_tables
          where schemaname in ('public','private','auth','storage') order by 1,2""").fetchall()
        tables = {}
        for schema, table in names:
            count, digest = c.execute(sql.SQL("select count(*),md5(coalesce(string_agg(to_jsonb(t)::text,',' order by to_jsonb(t)::text),'')) from {}.{} t").format(sql.Identifier(schema), sql.Identifier(table))).fetchone()
            tables[schema + "." + table] = {"rows": count, "digest": digest}
        policies = c.execute("select schemaname,tablename,policyname,permissive,roles,cmd,qual,with_check from pg_policies order by 1,2,3").fetchall()
        indexes = c.execute("select schemaname,tablename,indexname,indexdef from pg_indexes where schemaname in ('public','private','auth','storage') order by 1,2,3").fetchall()
        constraints = c.execute("""select n.nspname,r.relname,c.conname,pg_get_constraintdef(c.oid),c.convalidated
          from pg_constraint c join pg_class r on r.oid=c.conrelid join pg_namespace n on n.oid=r.relnamespace
          where n.nspname in ('public','private','auth','storage') order by 1,2,3""").fetchall()
        routines = c.execute("""select n.nspname,p.proname,pg_get_functiondef(p.oid),p.proacl::text from pg_proc p join pg_namespace n on n.oid=p.pronamespace
          where n.nspname in ('public','private','auth','storage') and p.prokind='f' order by 1,2,3""").fetchall()
        grants_rls = c.execute("""select n.nspname,c.relname,c.relrowsecurity,c.relforcerowsecurity,array(select item::text from unnest(coalesce(c.relacl,acldefault('r',c.relowner))) item order by item::text)
          from pg_class c join pg_namespace n on n.oid=c.relnamespace where c.relkind='r'
          and n.nspname in ('public','private','auth','storage') order by 1,2""").fetchall()
        constraints = [(schema, table, name, normalized_check(definition), valid) for schema, table, name, definition, valid in constraints]
        return {"tables": tables, "policies": policies, "indexes": indexes, "constraints": constraints, "routines": routines, "grants_rls": grants_rls}


def run(config, pg_bin, suffix):
    target = config["database"] + "_restore"
    assert target != config["database"] and len(target) <= 63
    source = snapshot(config["dsn"])
    with psycopg.connect(config["maintenance_dsn"], autocommit=True) as c:
        # CREATE fails if target exists; never overwrite or --clean a database.
        c.execute(sql.SQL("create database {}").format(sql.Identifier(target)))
    target_dsn = "postgresql://domtest@127.0.0.1:55439/" + target
    directory = Path(config["run_dir"])
    archive = directory / "synthetic-backup.dump"
    with (directory / "restore.log").open("w", encoding="utf-8") as log:
        subprocess.run([str(pg_bin / ("pg_dump" + suffix)), "--format=custom", "--file", str(archive), config["dsn"]], check=True, stdout=log, stderr=log)
        subprocess.run([str(pg_bin / ("pg_restore" + suffix)), "--exit-on-error", "--no-owner", "--dbname", target_dsn, str(archive)], check=True, stdout=log, stderr=log)
    restored = snapshot(target_dsn)
    assert restored == source, "Restore differs: inspect private retained databases"
    return {"success": True, "tables": len(source["tables"]), "rows": sum(t["rows"] for t in source["tables"].values()),
            "comparisons": ["all SQL rows/digests", "indexes", "constraints (normalized boolean grouping)", "policies", "routine bodies/grants", "table grants/RLS"],
            "retained": True, "production_access": False,
            "limitations": ["Synthetic Auth/Storage SQL contracts only", "No hosted Auth users/credentials or Storage object bytes", "Not a production disaster-recovery signoff"]}
