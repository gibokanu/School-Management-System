-- Money is stored as exact decimals.
ALTER TABLE "StudentFeeAccount" ALTER COLUMN "openingBalance" SET DATA TYPE DECIMAL(14,2);
ALTER TABLE "FeeLedgerEntry" ALTER COLUMN "debit" SET DATA TYPE DECIMAL(14,2),
ALTER COLUMN "credit" SET DATA TYPE DECIMAL(14,2);
ALTER TABLE "Payment" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(14,2);
ALTER TABLE "Receipt" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(14,2);

-- Records without a term must still be unique, so NULL terms count as equal.
DROP INDEX "FeeStructure_schoolId_academicYearId_termId_classLevelId_na_key";
CREATE UNIQUE INDEX "FeeStructure_schoolId_academicYearId_termId_classLevelId_na_key"
  ON "FeeStructure"("schoolId", "academicYearId", "termId", "classLevelId", "name")
  NULLS NOT DISTINCT;
DROP INDEX "TeachingAssignment_schoolId_teacherId_academicYearId_termId_key";
CREATE UNIQUE INDEX "TeachingAssignment_schoolId_teacherId_academicYearId_termId_key"
  ON "TeachingAssignment"("schoolId", "teacherId", "academicYearId", "termId", "classLevelId", "streamId", "subjectId")
  NULLS NOT DISTINCT;

-- At most one active year per school, one active term per year and one default
-- grading scale per school.
CREATE UNIQUE INDEX "AcademicYear_one_active_per_school"
  ON "AcademicYear"("schoolId") WHERE "status" = 'active';
CREATE UNIQUE INDEX "Term_one_active_per_year"
  ON "Term"("schoolId", "academicYearId") WHERE "status" = 'active';
CREATE UNIQUE INDEX "GradingScale_one_default_per_school"
  ON "GradingScale"("schoolId") WHERE "isDefault";
