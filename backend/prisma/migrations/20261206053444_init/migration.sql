-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'USER',
    "onboardingCompleted" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "UserProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "fullName" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "location" TEXT,
    "linkedinUrl" TEXT,
    "githubUrl" TEXT,
    "portfolioUrl" TEXT,
    "university" TEXT,
    "degree" TEXT,
    "graduationYear" INTEGER,
    "previousEducation" TEXT,
    "academicActivities" TEXT,
    "companies" TEXT,
    "positions" TEXT,
    "experienceDuration" TEXT,
    "responsibilities" TEXT,
    "achievements" TEXT,
    "internships" TEXT,
    "languages" TEXT,
    "frameworks" TEXT,
    "backendTech" TEXT,
    "frontendTech" TEXT,
    "databases" TEXT,
    "cloudTech" TEXT,
    "aiTools" TEXT,
    "technicalSkills" TEXT,
    "projectsJson" TEXT,
    "professionalInterests" TEXT,
    "careerPreferences" TEXT,
    "startupPreferences" TEXT,
    "outreachPreferences" TEXT,
    "preferredLocations" TEXT,
    "dreamStartupAnswer" TEXT,
    "engineeringProblemsAnswer" TEXT,
    "networkingGoalAnswer" TEXT,
    "valuePropositionAnswer" TEXT,
    "resumeText" TEXT,
    "summary" TEXT,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "UserProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Resume" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "mimeType" TEXT NOT NULL,
    "rawText" TEXT NOT NULL,
    "extractedJson" TEXT NOT NULL,
    "confirmed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Resume_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Startup" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "website" TEXT,
    "description" TEXT NOT NULL,
    "industry" TEXT NOT NULL,
    "headquarters" TEXT,
    "foundedYear" INTEGER,
    "stage" TEXT,
    "companySize" TEXT,
    "careersPage" TEXT,
    "linkedinUrl" TEXT,
    "productInfo" TEXT,
    "technologyFocus" TEXT,
    "sourceUrlsJson" TEXT,
    "verificationStatus" TEXT NOT NULL DEFAULT 'Verified',
    "lastVerifiedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Founder" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "startupId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "designation" TEXT,
    "background" TEXT,
    "previousExperience" TEXT,
    "education" TEXT,
    "linkedinUrl" TEXT,
    "biography" TEXT,
    "imageUrl" TEXT,
    "sourceUrlsJson" TEXT,
    "verificationStatus" TEXT NOT NULL DEFAULT 'Verified',
    "lastVerifiedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Founder_startupId_fkey" FOREIGN KEY ("startupId") REFERENCES "Startup" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FounderSource" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "founderId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL,
    "verifiedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FounderSource_founderId_fkey" FOREIGN KEY ("founderId") REFERENCES "Founder" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FounderEmail" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "founderId" TEXT NOT NULL,
    "email" TEXT,
    "sourceUrl" TEXT,
    "discoveryMethod" TEXT,
    "verificationMethod" TEXT,
    "verifiedAt" DATETIME,
    "confidence" TEXT NOT NULL DEFAULT 'Unknown',
    "status" TEXT NOT NULL DEFAULT 'Unknown',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FounderEmail_founderId_fkey" FOREIGN KEY ("founderId") REFERENCES "Founder" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Match" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "founderId" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "rank" INTEGER NOT NULL DEFAULT 0,
    "breakdownJson" TEXT NOT NULL,
    "strongestConnectionsJson" TEXT NOT NULL,
    "evidenceJson" TEXT NOT NULL,
    "missingInfoJson" TEXT NOT NULL,
    "explanation" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Match_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Match_founderId_fkey" FOREIGN KEY ("founderId") REFERENCES "Founder" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SavedFounder" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "founderId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SavedFounder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SavedFounder_founderId_fkey" FOREIGN KEY ("founderId") REFERENCES "Founder" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "EmailDraft" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "founderId" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "tone" TEXT NOT NULL DEFAULT 'Professional',
    "status" TEXT NOT NULL DEFAULT 'Draft',
    "generationStatus" TEXT NOT NULL DEFAULT 'Completed',
    "factsUsedJson" TEXT,
    "additionalContext" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "EmailDraft_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "EmailDraft_founderId_fkey" FOREIGN KEY ("founderId") REFERENCES "Founder" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Outreach" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "founderId" TEXT NOT NULL,
    "draftId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Not contacted',
    "notes" TEXT,
    "followUpDate" DATETIME,
    "lastContactedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Outreach_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Outreach_founderId_fkey" FOREIGN KEY ("founderId") REFERENCES "Founder" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "OutreachActivity" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "outreachId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "details" TEXT,
    "isSimulated" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OutreachActivity_outreachId_fkey" FOREIGN KEY ("outreachId") REFERENCES "Outreach" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FollowUp" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "outreachId" TEXT NOT NULL,
    "founderId" TEXT NOT NULL,
    "cadenceDay" INTEGER NOT NULL,
    "dueDate" DATETIME NOT NULL,
    "suggestedSubject" TEXT NOT NULL,
    "suggestedBody" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "FollowUp_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "FollowUp_outreachId_fkey" FOREIGN KEY ("outreachId") REFERENCES "Outreach" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "FollowUp_founderId_fkey" FOREIGN KEY ("founderId") REFERENCES "Founder" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Meeting" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "founderId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "scheduledAt" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Scheduled',
    "preparationNotes" TEXT,
    "meetingNotes" TEXT,
    "followUpNotes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Meeting_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Meeting_founderId_fkey" FOREIGN KEY ("founderId") REFERENCES "Founder" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "TestEmailLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "draftId" TEXT,
    "recipientEmail" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "message" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TestEmailLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "UserProfile_userId_key" ON "UserProfile"("userId");

-- CreateIndex
CREATE INDEX "Resume_userId_idx" ON "Resume"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Startup_name_key" ON "Startup"("name");

-- CreateIndex
CREATE INDEX "Startup_industry_idx" ON "Startup"("industry");

-- CreateIndex
CREATE INDEX "Startup_stage_idx" ON "Startup"("stage");

-- CreateIndex
CREATE INDEX "Founder_startupId_idx" ON "Founder"("startupId");

-- CreateIndex
CREATE UNIQUE INDEX "Founder_startupId_name_key" ON "Founder"("startupId", "name");

-- CreateIndex
CREATE INDEX "FounderSource_founderId_idx" ON "FounderSource"("founderId");

-- CreateIndex
CREATE INDEX "FounderEmail_founderId_idx" ON "FounderEmail"("founderId");

-- CreateIndex
CREATE INDEX "Match_userId_score_idx" ON "Match"("userId", "score");

-- CreateIndex
CREATE INDEX "Match_userId_rank_idx" ON "Match"("userId", "rank");

-- CreateIndex
CREATE UNIQUE INDEX "Match_userId_founderId_key" ON "Match"("userId", "founderId");

-- CreateIndex
CREATE UNIQUE INDEX "SavedFounder_userId_founderId_key" ON "SavedFounder"("userId", "founderId");

-- CreateIndex
CREATE INDEX "EmailDraft_userId_updatedAt_idx" ON "EmailDraft"("userId", "updatedAt");

-- CreateIndex
CREATE INDEX "EmailDraft_userId_founderId_idx" ON "EmailDraft"("userId", "founderId");

-- CreateIndex
CREATE INDEX "Outreach_userId_status_idx" ON "Outreach"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Outreach_userId_founderId_key" ON "Outreach"("userId", "founderId");

-- CreateIndex
CREATE INDEX "OutreachActivity_outreachId_idx" ON "OutreachActivity"("outreachId");

-- CreateIndex
CREATE INDEX "FollowUp_userId_status_idx" ON "FollowUp"("userId", "status");

-- CreateIndex
CREATE INDEX "Meeting_userId_scheduledAt_idx" ON "Meeting"("userId", "scheduledAt");

-- CreateIndex
CREATE INDEX "TestEmailLog_userId_createdAt_idx" ON "TestEmailLog"("userId", "createdAt");
