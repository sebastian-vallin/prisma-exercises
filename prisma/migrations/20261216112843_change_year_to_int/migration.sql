/*
  Warnings:

  - Added the required column `year` to the `Movie` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Movie" DROP COLUMN "year",
ADD COLUMN     "year" INTEGER NOT NULL;
