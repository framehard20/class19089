-- Tabla de la base de datos D1 `yiltec-avisos`
CREATE TABLE launch_list (
  email TEXT PRIMARY KEY,
  consent TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- Envío al que pertenece y cuándo se apartó. Se rellenan justo antes de enviar
  notice_id TEXT,
  notice_at TEXT,
  -- Cuándo lo aceptó Resend
  notified_at TEXT
);
