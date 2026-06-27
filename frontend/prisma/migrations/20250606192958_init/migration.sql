-- CreateTable
CREATE TABLE `admin` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `display` VARCHAR(99) NOT NULL,
    `username` VARCHAR(45) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `password` VARCHAR(191) NOT NULL,
    `totpSecret` TINYTEXT NULL,
    `totpEnabled` BOOLEAN NOT NULL DEFAULT false,

    UNIQUE INDEX `admin_display_key`(`display`),
    UNIQUE INDEX `admin_username_key`(`username`),
    UNIQUE INDEX `admin_password_key`(`password`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `platformincome` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `inUsd` DOUBLE NOT NULL,
    `incomeType` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `txAddress` VARCHAR(191) NULL,
    `chain` VARCHAR(191) NULL,
    `userId` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `security` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `answer` VARCHAR(191) NOT NULL,
    `userId` INTEGER NOT NULL,
    `questionId` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `question` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `question` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `display` VARCHAR(110) NOT NULL,
    `username` VARCHAR(88) NOT NULL,
    `introduction` VARCHAR(230) NOT NULL DEFAULT '',
    `password` VARCHAR(99) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `totpSecret` TINYTEXT NULL,
    `totpEnabled` BOOLEAN NOT NULL DEFAULT false,
    `subscriptionId` INTEGER NULL,
    `contact` VARCHAR(130) NULL,
    `contactOn` BOOLEAN NOT NULL DEFAULT false,
    `lastViewCraft` VARCHAR(191) NULL,
    `lastViewFiction` VARCHAR(191) NULL,
    `realname` VARCHAR(191) NULL,
    `selfie` VARCHAR(191) NULL,
    `idCard` VARCHAR(191) NULL,
    `kycVerified` BOOLEAN NOT NULL DEFAULT false,
    `kycSubmittedAt` DATETIME(3) NULL,
    `kycVerifiedAt` DATETIME(3) NULL,
    `cryptoAddress` VARCHAR(191) NULL,

    UNIQUE INDEX `user_display_key`(`display`),
    UNIQUE INDEX `user_username_key`(`username`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `subscription` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `status` ENUM('active', 'expired', 'cancelled') NOT NULL,
    `startDateThisRound` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `endDateThisRound` DATETIME(3) NOT NULL,
    `paymentMethod` ENUM('visa', 'master', 'union', 'american_express', 'bank_transfer', 'crypto') NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `planId` INTEGER NOT NULL,
    `autorenew` BOOLEAN NOT NULL DEFAULT false,
    `mode` ENUM('monthly', 'annual') NOT NULL,
    `userId` INTEGER NOT NULL,
    `digiGridLim` INTEGER NOT NULL DEFAULT 0,
    `gridImgLim` INTEGER NOT NULL DEFAULT 0,
    `preColLim` INTEGER NOT NULL DEFAULT 0,
    `ownColLim` INTEGER NULL DEFAULT 0,
    `ownWdLim` INTEGER NOT NULL DEFAULT 0,
    `refunded` BOOLEAN NOT NULL DEFAULT false,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `plan` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(120) NOT NULL,
    `price` DOUBLE NOT NULL,
    `firstRate` INTEGER NOT NULL,
    `thirdRate` INTEGER NOT NULL,
    `digiGridLim` INTEGER NOT NULL,
    `digiGridUp` DOUBLE NOT NULL,
    `gridImgLim` INTEGER NOT NULL,
    `preColLim` INTEGER NOT NULL,
    `preColUp` DOUBLE NOT NULL,
    `ownColLim` INTEGER NULL,
    `ownColUp` DOUBLE NOT NULL,
    `ownWdLim` INTEGER NOT NULL,
    `ownWdUp` DOUBLE NOT NULL,
    `slotPricingLim` INTEGER NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `purchase` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `paidAmount` DOUBLE NOT NULL,
    `moneyAfterCut` DOUBLE NOT NULL,
    `purchasedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `contentId` INTEGER NOT NULL,
    `userId` INTEGER NOT NULL,
    `royaltyRate` DOUBLE NULL,
    `royaltyPaid` DOUBLE NOT NULL DEFAULT 0,
    `buyer` VARCHAR(191) NULL,
    `seller` VARCHAR(191) NULL,
    `status` ENUM('pending', 'completed', 'refunded', 'failed') NOT NULL DEFAULT 'pending',
    `iapType` VARCHAR(50) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `license_type` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `contentId` INTEGER NOT NULL,
    `type` ENUM('web_commercial', 'editorial', 'entertainment', 'print_commercial', 'resale_extended', 'enterprise_sitewide') NOT NULL,
    `price` DOUBLE NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `licensed_media` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `purchaseId` INTEGER NOT NULL,
    `mediaId` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `license_agreement` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `purchaseId` INTEGER NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `documentUrl` VARCHAR(150) NOT NULL,
    `licenseType` ENUM('web_commercial', 'editorial', 'entertainment', 'print_commercial', 'resale_extended', 'enterprise_sitewide') NOT NULL,
    `agreedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `media` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `url` VARCHAR(150) NOT NULL,
    `originalUrl` VARCHAR(150) NULL,
    `contentId` INTEGER NOT NULL,
    `type` ENUM('png', 'jpg', 'gif', 'svg') NOT NULL,
    `isSecondarySale` BOOLEAN NOT NULL DEFAULT false,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `image_hash` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `hash` VARCHAR(191) NOT NULL,
    `contentId` INTEGER NOT NULL,
    `mediaId` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `creatorId` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `content` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `title` VARCHAR(150) NOT NULL,
    `sold` BOOLEAN NOT NULL DEFAULT false,
    `authorId` INTEGER NOT NULL,
    `descrip` VARCHAR(850) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `price` DOUBLE NOT NULL DEFAULT 1.0,
    `listingType` ENUM('photography', 'digital_art', 'mix_bundle') NOT NULL,
    `like` INTEGER NOT NULL DEFAULT 0,
    `view` INTEGER NOT NULL DEFAULT 0,
    `isSecondarySale` BOOLEAN NOT NULL DEFAULT false,
    `forSale` BOOLEAN NOT NULL DEFAULT true,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `content_view` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `contentId` INTEGER NOT NULL,
    `finger` LONGTEXT NOT NULL,
    `updated` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `writing` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `title` VARCHAR(80) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `text` LONGTEXT NOT NULL,
    `storyId` INTEGER NOT NULL,
    `live` BOOLEAN NOT NULL DEFAULT false,
    `wordCount` INTEGER NOT NULL DEFAULT 0,
    `free` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `writing_title_key`(`title`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `writing_view` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `writingId` INTEGER NOT NULL,
    `finger` LONGTEXT NOT NULL,
    `updated` DATETIME(3) NOT NULL,
    `focused` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `story` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `title` VARCHAR(105) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `description` VARCHAR(220) NOT NULL,
    `userId` INTEGER NOT NULL,
    `twLim` INTEGER NOT NULL,
    `genre` ENUM('romance', 'scifi', 'philosophy', 'political', 'mythical', 'poetry', 'drama', 'utopian', 'dystopian', 'fable', 'tragedy', 'comedy', 'thriller', 'non_fiction') NULL,
    `numFree` INTEGER NOT NULL DEFAULT 0,
    `requireFree` INTEGER NOT NULL DEFAULT 3,

    UNIQUE INDEX `story_title_key`(`title`),
    UNIQUE INDEX `story_description_key`(`description`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `story_emotion` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `storyId` INTEGER NOT NULL,
    `like` LONGTEXT NULL,
    `indifferent` LONGTEXT NULL,
    `updated` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `forum` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `subforum` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(130) NOT NULL,
    `description` VARCHAR(200) NOT NULL,
    `forumId` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `hot` INTEGER NOT NULL DEFAULT 0,

    UNIQUE INDEX `subforum_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `topic` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `title` VARCHAR(177) NOT NULL,
    `description` VARCHAR(200) NOT NULL,
    `subforumId` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `heat` INTEGER NOT NULL DEFAULT 0,
    `banned` BOOLEAN NOT NULL DEFAULT false,

    UNIQUE INDEX `topic_title_key`(`title`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `topic_view` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `topicId` INTEGER NOT NULL,
    `finger` LONGTEXT NOT NULL,
    `updated` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `comment` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `forReplyId` VARCHAR(90) NOT NULL,
    `text` TEXT NULL,
    `topicId` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `replyToId` VARCHAR(90) NULL,
    `hostile` BOOLEAN NOT NULL DEFAULT false,

    UNIQUE INDEX `comment_forReplyId_topicId_key`(`forReplyId`, `topicId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `comment_vote` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `commentId` INTEGER NOT NULL,
    `support` LONGTEXT NULL,
    `reject` LONGTEXT NULL,
    `updated` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `label` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(80) NOT NULL,

    UNIQUE INDEX `label_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `report` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `header` TINYTEXT NOT NULL,
    `reportContent` TEXT NOT NULL,
    `solid` BOOLEAN NULL DEFAULT false,
    `resultSummary` VARCHAR(191) NULL DEFAULT '',
    `userId` INTEGER NOT NULL,
    `listId` INTEGER NULL,
    `storyId` INTEGER NULL,
    `noteId` INTEGER NULL,
    `topicId` INTEGER NULL,
    `commentId` INTEGER NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_content_labels` (
    `A` INTEGER NOT NULL,
    `B` INTEGER NOT NULL,

    UNIQUE INDEX `_content_labels_AB_unique`(`A`, `B`),
    INDEX `_content_labels_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_topic_labels` (
    `A` INTEGER NOT NULL,
    `B` INTEGER NOT NULL,

    UNIQUE INDEX `_topic_labels_AB_unique`(`A`, `B`),
    INDEX `_topic_labels_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_collection_labels` (
    `A` INTEGER NOT NULL,
    `B` INTEGER NOT NULL,

    UNIQUE INDEX `_collection_labels_AB_unique`(`A`, `B`),
    INDEX `_collection_labels_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_note_labels` (
    `A` INTEGER NOT NULL,
    `B` INTEGER NOT NULL,

    UNIQUE INDEX `_note_labels_AB_unique`(`A`, `B`),
    INDEX `_note_labels_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `platformincome` ADD CONSTRAINT `platformincome_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `security` ADD CONSTRAINT `security_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `security` ADD CONSTRAINT `security_questionId_fkey` FOREIGN KEY (`questionId`) REFERENCES `question`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `subscription` ADD CONSTRAINT `subscription_planId_fkey` FOREIGN KEY (`planId`) REFERENCES `plan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `subscription` ADD CONSTRAINT `subscription_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `purchase` ADD CONSTRAINT `purchase_contentId_fkey` FOREIGN KEY (`contentId`) REFERENCES `content`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `purchase` ADD CONSTRAINT `purchase_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `license_type` ADD CONSTRAINT `license_type_contentId_fkey` FOREIGN KEY (`contentId`) REFERENCES `content`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `licensed_media` ADD CONSTRAINT `licensed_media_purchaseId_fkey` FOREIGN KEY (`purchaseId`) REFERENCES `purchase`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `licensed_media` ADD CONSTRAINT `licensed_media_mediaId_fkey` FOREIGN KEY (`mediaId`) REFERENCES `media`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `license_agreement` ADD CONSTRAINT `license_agreement_purchaseId_fkey` FOREIGN KEY (`purchaseId`) REFERENCES `purchase`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `media` ADD CONSTRAINT `media_contentId_fkey` FOREIGN KEY (`contentId`) REFERENCES `content`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `image_hash` ADD CONSTRAINT `image_hash_contentId_fkey` FOREIGN KEY (`contentId`) REFERENCES `content`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `image_hash` ADD CONSTRAINT `image_hash_mediaId_fkey` FOREIGN KEY (`mediaId`) REFERENCES `media`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `image_hash` ADD CONSTRAINT `image_hash_creatorId_fkey` FOREIGN KEY (`creatorId`) REFERENCES `user`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `content` ADD CONSTRAINT `content_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `content_view` ADD CONSTRAINT `content_view_contentId_fkey` FOREIGN KEY (`contentId`) REFERENCES `content`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `writing` ADD CONSTRAINT `writing_storyId_fkey` FOREIGN KEY (`storyId`) REFERENCES `story`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `writing_view` ADD CONSTRAINT `writing_view_writingId_fkey` FOREIGN KEY (`writingId`) REFERENCES `writing`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `story` ADD CONSTRAINT `story_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `story_emotion` ADD CONSTRAINT `story_emotion_storyId_fkey` FOREIGN KEY (`storyId`) REFERENCES `story`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `subforum` ADD CONSTRAINT `subforum_forumId_fkey` FOREIGN KEY (`forumId`) REFERENCES `forum`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `topic` ADD CONSTRAINT `topic_subforumId_fkey` FOREIGN KEY (`subforumId`) REFERENCES `subforum`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `topic_view` ADD CONSTRAINT `topic_view_topicId_fkey` FOREIGN KEY (`topicId`) REFERENCES `topic`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `comment` ADD CONSTRAINT `comment_topicId_fkey` FOREIGN KEY (`topicId`) REFERENCES `topic`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `comment_vote` ADD CONSTRAINT `comment_vote_commentId_fkey` FOREIGN KEY (`commentId`) REFERENCES `comment`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `report` ADD CONSTRAINT `report_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `report` ADD CONSTRAINT `report_topicId_fkey` FOREIGN KEY (`topicId`) REFERENCES `topic`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `report` ADD CONSTRAINT `report_commentId_fkey` FOREIGN KEY (`commentId`) REFERENCES `comment`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `report` ADD CONSTRAINT `report_noteId_fkey` FOREIGN KEY (`noteId`) REFERENCES `writing`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `report` ADD CONSTRAINT `report_storyId_fkey` FOREIGN KEY (`storyId`) REFERENCES `story`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `report` ADD CONSTRAINT `report_listId_fkey` FOREIGN KEY (`listId`) REFERENCES `content`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_content_labels` ADD CONSTRAINT `_content_labels_A_fkey` FOREIGN KEY (`A`) REFERENCES `content`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_content_labels` ADD CONSTRAINT `_content_labels_B_fkey` FOREIGN KEY (`B`) REFERENCES `label`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_topic_labels` ADD CONSTRAINT `_topic_labels_A_fkey` FOREIGN KEY (`A`) REFERENCES `label`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_topic_labels` ADD CONSTRAINT `_topic_labels_B_fkey` FOREIGN KEY (`B`) REFERENCES `topic`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_collection_labels` ADD CONSTRAINT `_collection_labels_A_fkey` FOREIGN KEY (`A`) REFERENCES `label`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_collection_labels` ADD CONSTRAINT `_collection_labels_B_fkey` FOREIGN KEY (`B`) REFERENCES `story`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_note_labels` ADD CONSTRAINT `_note_labels_A_fkey` FOREIGN KEY (`A`) REFERENCES `label`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_note_labels` ADD CONSTRAINT `_note_labels_B_fkey` FOREIGN KEY (`B`) REFERENCES `writing`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
