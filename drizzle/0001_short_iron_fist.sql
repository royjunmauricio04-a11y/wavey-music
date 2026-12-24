CREATE TABLE `user_libraries` (
	`userId` int NOT NULL,
	`data` json NOT NULL,
	`revision` int NOT NULL DEFAULT 1,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `user_libraries_userId` PRIMARY KEY(`userId`)
);
