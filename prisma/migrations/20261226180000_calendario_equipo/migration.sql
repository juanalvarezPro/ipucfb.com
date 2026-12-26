-- CreateEnum
CREATE TYPE "YouthReviewVote" AS ENUM ('OK', 'CHANGE');

-- AlterTable
ALTER TABLE "YouthEvent" ADD COLUMN     "editedAt" TIMESTAMP(3),
ADD COLUMN     "editedById" TEXT,
ADD COLUMN     "goal" TEXT,
ADD COLUMN     "lead" TEXT,
ADD COLUMN     "place" TEXT,
ADD COLUMN     "titleMeaning" TEXT;

-- AlterTable
ALTER TABLE "YouthTeamMember" ADD COLUMN     "mottoId" TEXT;

-- CreateTable
CREATE TABLE "YouthEventReview" (
    "teamId" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "vote" "YouthReviewVote" NOT NULL,
    "note" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "YouthEventReview_pkey" PRIMARY KEY ("teamId","eventId")
);

-- CreateTable
CREATE TABLE "YouthMotto" (
    "id" TEXT NOT NULL,
    "phrase" TEXT NOT NULL,
    "verse" TEXT,
    "authorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "YouthMotto_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "YouthMotto_phrase_key" ON "YouthMotto"("phrase");

-- AddForeignKey
ALTER TABLE "YouthEvent" ADD CONSTRAINT "YouthEvent_editedById_fkey" FOREIGN KEY ("editedById") REFERENCES "YouthTeamMember"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YouthTeamMember" ADD CONSTRAINT "YouthTeamMember_mottoId_fkey" FOREIGN KEY ("mottoId") REFERENCES "YouthMotto"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YouthEventReview" ADD CONSTRAINT "YouthEventReview_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "YouthTeamMember"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YouthEventReview" ADD CONSTRAINT "YouthEventReview_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "YouthEvent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YouthMotto" ADD CONSTRAINT "YouthMotto_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "YouthTeamMember"("id") ON DELETE SET NULL ON UPDATE CASCADE;

