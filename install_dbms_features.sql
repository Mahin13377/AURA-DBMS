
-- KI KORE: DBMS objects correct dependency order-e install kore.
-- KOTHAI CALL HOY: Backend theke call hoy na; developer SQLPlus-e manually run kore.
-- EXACT MANUAL CALL: @install_dbms_features.sql
-- INTERNAL CALLS: @@sequences.sql, @@constraints.sql, @@indexes.sql, @@function.sql, @@view.sql, @@group_functions.sql, @@plsql.sql, @@cursor.sql, @@exception_handling.sql, @@trigger.sql



SET SERVEROUTPUT ON
SET DEFINE OFF
WHENEVER SQLERROR EXIT SQL.SQLCODE

PROMPT ===============================================
PROMPT Installing AURA DBMS feature objects
PROMPT Oracle 11g XE compatible
PROMPT ===============================================

@@sequences.sql
@@constraints.sql
@@indexes.sql
@@function.sql
@@view.sql
@@group_functions.sql
@@plsql.sql
@@cursor.sql
@@exception_handling.sql
@@trigger.sql

PROMPT ===============================================
PROMPT Installation completed successfully.
PROMPT Run @check_dbms_features.sql to verify objects.
PROMPT ADT is not rerun here because table_final.sql loads adt.sql.
PROMPT Run @subquery.sql separately for nested-query demonstrations.
PROMPT ===============================================
