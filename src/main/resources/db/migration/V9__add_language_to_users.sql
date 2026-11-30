-- Idioma da conta (PT = portugues e reais, EN = ingles e dolares). Contas antigas continuam em portugues.
ALTER TABLE users ADD COLUMN language VARCHAR(2) DEFAULT 'PT' NOT NULL;
