-- AlterTable
ALTER TABLE "YouthEvent" ADD COLUMN     "cleaning" TEXT,
ADD COLUMN     "host" TEXT;

-- CreateTable
CREATE TABLE "YouthEventNote" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "authorId" TEXT,
    "text" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "YouthEventNote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "YouthEventNote_eventId_createdAt_idx" ON "YouthEventNote"("eventId", "createdAt");

-- AddForeignKey
ALTER TABLE "YouthEventNote" ADD CONSTRAINT "YouthEventNote_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "YouthEvent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YouthEventNote" ADD CONSTRAINT "YouthEventNote_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "YouthTeamMember"("id") ON DELETE SET NULL ON UPDATE CASCADE;

