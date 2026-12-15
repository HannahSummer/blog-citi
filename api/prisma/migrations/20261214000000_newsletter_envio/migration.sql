-- ============================================================
-- Envio da newsletter pelo painel (/blog/admin/newsletter). Ver docs/15-NEWSLETTER.md.
-- Só acrescenta colunas e uma tabela: nenhum dado existente é apagado ou alterado.
-- ============================================================

-- Cada inscrito ganha um código para o link "Cancelar inscrição" do e-mail.
-- Os inscritos que já existem recebem um código novo na hora da migração (DEFAULT).
ALTER TABLE "newsletter_inscricoes"
  ADD COLUMN "token_cancelamento" UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD COLUMN "cancelado_em" TIMESTAMPTZ(6);

-- CreateIndex
CREATE UNIQUE INDEX "newsletter_inscricoes_token_cancelamento_key" ON "newsletter_inscricoes"("token_cancelamento");

-- Histórico das edições disparadas para a lista (os e-mails de teste não entram aqui).
-- CreateTable
CREATE TABLE "newsletter_edicoes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "criado_em" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "assunto" TEXT NOT NULL,
    "conteudo" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'enviando',
    "total" INTEGER NOT NULL DEFAULT 0,
    "enviados" INTEGER NOT NULL DEFAULT 0,
    "falhas" INTEGER NOT NULL DEFAULT 0,
    "enviada_por" TEXT NOT NULL,
    "concluida_em" TIMESTAMPTZ(6),

    CONSTRAINT "newsletter_edicoes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "newsletter_edicoes_criado_em_idx" ON "newsletter_edicoes"("criado_em" DESC);

-- Regras do banco (CHECK)
ALTER TABLE "newsletter_edicoes"
  ADD CONSTRAINT "newsletter_edicoes_status_check" CHECK ("status" IN ('enviando','concluida','interrompida')),
  ADD CONSTRAINT "newsletter_edicoes_assunto_check" CHECK (char_length("assunto") BETWEEN 1 AND 120);
