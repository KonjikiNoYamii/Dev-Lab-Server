declare module "sql.js" {
  interface QueryExecResult {
    columns: string[]
    values: any[][]
  }
  interface Database {
    run(sql: string): Database
    exec(sql: string): QueryExecResult[]
    getRowsModified(): number
    close(): void
  }
  interface SqlJsStatic {
    Database: new () => Database
  }
  export type { Database }
  export default function initSqlJs(config?: any): Promise<SqlJsStatic>
}
