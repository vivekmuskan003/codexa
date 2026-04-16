-- AlterTable
ALTER TABLE "User" ADD COLUMN     "githubRefreshToken" TEXT,
ADD COLUMN     "gmailAccessToken" TEXT,
ADD COLUMN     "gmailRefreshToken" TEXT;
