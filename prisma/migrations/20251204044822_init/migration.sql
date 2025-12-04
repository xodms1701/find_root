-- CreateTable
CREATE TABLE "Surname" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Surname_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Clan" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "surnameId" INTEGER NOT NULL,

    CONSTRAINT "Clan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Branch" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "clanId" INTEGER NOT NULL,

    CONSTRAINT "Branch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Hangyeol" (
    "id" SERIAL NOT NULL,
    "generation" INTEGER NOT NULL,
    "character" TEXT NOT NULL,
    "branchId" INTEGER NOT NULL,

    CONSTRAINT "Hangyeol_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Surname_name_key" ON "Surname"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Clan_name_surnameId_key" ON "Clan"("name", "surnameId");

-- CreateIndex
CREATE UNIQUE INDEX "Branch_name_clanId_key" ON "Branch"("name", "clanId");

-- AddForeignKey
ALTER TABLE "Clan" ADD CONSTRAINT "Clan_surnameId_fkey" FOREIGN KEY ("surnameId") REFERENCES "Surname"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Branch" ADD CONSTRAINT "Branch_clanId_fkey" FOREIGN KEY ("clanId") REFERENCES "Clan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Hangyeol" ADD CONSTRAINT "Hangyeol_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
