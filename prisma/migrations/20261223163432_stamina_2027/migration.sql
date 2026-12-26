-- CreateEnum
CREATE TYPE "YouthEventType" AS ENUM ('CULTO', 'MACRO', 'CAMPAMENTO', 'AYUNO', 'REJUV', 'CHECKPOINT', 'SEMANA', 'INTERCAMBIO', 'EVANGELISMO');

-- CreateEnum
CREATE TYPE "YouthEventStatus" AS ENUM ('CONFIRMED', 'PROPOSED', 'PENDING', 'CANCELLED');

-- CreateEnum
CREATE TYPE "YouthTeamRole" AS ENUM ('DIRECTIVA', 'AUXILIAR');

-- CreateEnum
CREATE TYPE "YouthArrival" AS ENUM ('EARLY', 'ON_TIME', 'LATE');

-- CreateEnum
CREATE TYPE "YouthCheckInSource" AS ENUM ('QR', 'TEAM');

-- CreateEnum
CREATE TYPE "YouthStamReason" AS ENUM ('ATTENDANCE', 'EARLY', 'STREAK', 'SERVE', 'FRIEND', 'TALENT', 'WEEK', 'ADJUST', 'REDEEM');

-- CreateTable
CREATE TABLE "YouthEvent" (
    "id" TEXT NOT NULL,
    "type" "YouthEventType" NOT NULL,
    "status" "YouthEventStatus" NOT NULL DEFAULT 'PROPOSED',
    "format" TEXT,
    "series" TEXT,
    "title" TEXT NOT NULL,
    "theme" TEXT,
    "focus" TEXT[],
    "verse" TEXT,
    "verseUrl" TEXT,
    "note" TEXT,
    "preacher" TEXT,
    "worship" TEXT,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "endsAt" TIMESTAMPTZ(3) NOT NULL,
    "timeConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "stams" INTEGER NOT NULL,
    "earlyBonus" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "YouthEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "YouthAccount" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "whatsapp" TEXT NOT NULL,
    "pinHash" TEXT NOT NULL,
    "failedLogins" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "dataConsentAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "YouthAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "YouthTeamMember" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "YouthTeamRole" NOT NULL DEFAULT 'DIRECTIVA',
    "passwordHash" TEXT,
    "inviteHash" TEXT,
    "inviteExpiresAt" TIMESTAMP(3),
    "failedLogins" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "YouthTeamMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "YouthSession" (
    "tokenHash" TEXT NOT NULL,
    "accountId" TEXT,
    "teamId" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "YouthSession_pkey" PRIMARY KEY ("tokenHash")
);

-- CreateTable
CREATE TABLE "YouthCheckIn" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "arrivedAt" TIMESTAMPTZ(3) NOT NULL,
    "arrival" "YouthArrival" NOT NULL,
    "source" "YouthCheckInSource" NOT NULL DEFAULT 'QR',

    CONSTRAINT "YouthCheckIn_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "YouthStamEntry" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "reason" "YouthStamReason" NOT NULL,
    "eventId" TEXT,
    "checkInId" TEXT,
    "rewardId" TEXT,
    "teamId" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "YouthStamEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "YouthReward" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "cost" INTEGER NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "YouthReward_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "YouthEvent_startsAt_idx" ON "YouthEvent"("startsAt");

-- CreateIndex
CREATE UNIQUE INDEX "YouthAccount_whatsapp_key" ON "YouthAccount"("whatsapp");

-- CreateIndex
CREATE UNIQUE INDEX "YouthTeamMember_email_key" ON "YouthTeamMember"("email");

-- CreateIndex
CREATE UNIQUE INDEX "YouthTeamMember_inviteHash_key" ON "YouthTeamMember"("inviteHash");

-- CreateIndex
CREATE INDEX "YouthSession_accountId_idx" ON "YouthSession"("accountId");

-- CreateIndex
CREATE INDEX "YouthSession_teamId_idx" ON "YouthSession"("teamId");

-- CreateIndex
CREATE INDEX "YouthCheckIn_eventId_arrivedAt_idx" ON "YouthCheckIn"("eventId", "arrivedAt");

-- CreateIndex
CREATE UNIQUE INDEX "YouthCheckIn_accountId_eventId_key" ON "YouthCheckIn"("accountId", "eventId");

-- CreateIndex
CREATE INDEX "YouthStamEntry_accountId_createdAt_idx" ON "YouthStamEntry"("accountId", "createdAt");

-- AddForeignKey
ALTER TABLE "YouthSession" ADD CONSTRAINT "YouthSession_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "YouthAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YouthSession" ADD CONSTRAINT "YouthSession_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "YouthTeamMember"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YouthCheckIn" ADD CONSTRAINT "YouthCheckIn_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "YouthAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YouthCheckIn" ADD CONSTRAINT "YouthCheckIn_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "YouthEvent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YouthStamEntry" ADD CONSTRAINT "YouthStamEntry_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "YouthAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YouthStamEntry" ADD CONSTRAINT "YouthStamEntry_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "YouthEvent"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YouthStamEntry" ADD CONSTRAINT "YouthStamEntry_checkInId_fkey" FOREIGN KEY ("checkInId") REFERENCES "YouthCheckIn"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YouthStamEntry" ADD CONSTRAINT "YouthStamEntry_rewardId_fkey" FOREIGN KEY ("rewardId") REFERENCES "YouthReward"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YouthStamEntry" ADD CONSTRAINT "YouthStamEntry_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "YouthTeamMember"("id") ON DELETE SET NULL ON UPDATE CASCADE;
