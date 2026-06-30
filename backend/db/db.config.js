import mysql from "mysql2/promise";

const sslConfig =
  process.env.DB_SSL === "true"
    ? process.env.DB_CA_CERT
      ? { ca: process.env.DB_CA_CERT }
      : { rejectUnauthorized: false }
    : undefined;

const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  ...(sslConfig ? { ssl: sslConfig } : {}),
});

export default db;
