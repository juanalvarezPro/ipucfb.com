-- AlterTable
ALTER TABLE "YouthTeamMember" ADD COLUMN     "logoId" TEXT;

-- CreateTable
CREATE TABLE "YouthLogo" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "src" TEXT NOT NULL,
    "authorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "YouthLogo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "YouthLogo_src_key" ON "YouthLogo"("src");

-- AddForeignKey
ALTER TABLE "YouthTeamMember" ADD CONSTRAINT "YouthTeamMember_logoId_fkey" FOREIGN KEY ("logoId") REFERENCES "YouthLogo"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YouthLogo" ADD CONSTRAINT "YouthLogo_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "YouthTeamMember"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- El logo de partida entra a la votación
INSERT INTO "YouthLogo" ("id", "title", "src") VALUES ('partida', 'Batería encendida', '/brand/stamina/logo.svg');
