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
PROMPT ADT is not rerun here because it was already installed with adt.sql.
PROMPT Run @subquery.sql separately for the nested-query demonstrations.
PROMPT ===============================================
