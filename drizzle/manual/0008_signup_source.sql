-- 合併前在 TiDB Cloud SQL Editor 選擇 waveshare 資料庫執行。
ALTER TABLE `users` ADD COLUMN IF NOT EXISTS `signupSource` varchar(32);
